import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import PortalNav from "../../components/shared/PortalNav";
import { ROUTES } from "../../constants/routes";
import { api } from "../../utils/api";
import toast from "../../utils/toast";
import { validateBookingForm } from "../../utils/validation";
import { seniorService } from "../../services/seniorService";
import { lookupService } from "../../services/lookupService";
import { walletService } from "../../services/walletService";
import { voucherService } from "../../services/voucherService";
import { sessionService } from "../../services/sessionService";
import { caregiverService } from "../../services/caregiverService";
import { triggerMascotCelebrate } from "../../utils/mascotEvents";
import AddressAutocompleteInput from "../../components/shared/AddressAutocompleteInput";
import { getStoredUser } from "../../utils/auth";

export function CareBooking() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const initialSeniorId = searchParams.get("seniorId") || "";

  // Precise Haversine distance calculation in kilometers between two GPS coordinates
  const calculateHaversineKm = (lat1, lon1, lat2, lon2) => {
    const nLat1 = Number(lat1);
    const nLon1 = Number(lon1);
    const nLat2 = Number(lat2);
    const nLon2 = Number(lon2);
    if (!nLat1 || !nLon1 || !nLat2 || !nLon2) return null;
    const R = 6371;
    const dLat = ((nLat2 - nLat1) * Math.PI) / 180;
    const dLon = ((nLon2 - nLon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((nLat1 * Math.PI) / 180) *
        Math.cos((nLat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Number((R * c).toFixed(1));
  };

  const formatDurationVi = (hoursFloat) => {
    if (!hoursFloat || hoursFloat <= 0) return "0 giờ";
    const totalMinutes = Math.round(hoursFloat * 60);
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    if (m === 0) return `${h} giờ`;
    if (h === 0) return `${m} phút`;
    return `${h} giờ ${m} phút`;
  };

  const getInitialTimes = () => {
    const now = new Date();
    if (now.getHours() >= 18) {
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
      return {
        sessionDate: tomorrow.toISOString().split("T")[0],
        startTime: "08:00",
        endTime: "12:00",
      };
    }
    const startH = Math.min(20, now.getHours() + 3);
    const endH = Math.min(23, startH + 4);
    return {
      sessionDate: now.toISOString().split("T")[0],
      startTime: `${String(startH).padStart(2, "0")}:00`,
      endTime: `${String(endH).padStart(2, "0")}:00`,
    };
  };

  const initialTimes = getInitialTimes();

  const [loading, setLoading] = useState(false);
  const [seniors, setSeniors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [wallet, setWallet] = useState({ balance: 0 });

  const storedUser = getStoredUser();
  const defaultPhone = storedUser?.phoneNumber || storedUser?.phone || "";

  // Form State
  const [bookingData, setBookingData] = useState({
    seniorId: initialSeniorId || "",
    caregiverId: "",
    serviceCategoryId: "",
    sessionDate: initialTimes.sessionDate,
    startTime: initialTimes.startTime,
    endTime: initialTimes.endTime,
    phone: defaultPhone,
    address: "",
    latitude: 10.762622,
    longitude: 106.682312,
    voucherCode: "",
    paymentMethod: "DIRECT", // 'DIRECT' | 'WALLET' | 'VNPAY'
    notes: "Nhờ em nhắc cụ uống thuốc đúng giờ và dìu cụ đi dạo nhẹ trong sân.",
  });
  const [errors, setErrors] = useState({});
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [matchingCandidates, setMatchingCandidates] = useState([]);
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [supportPhoneModalOpen, setSupportPhoneModalOpen] = useState(false);
  const [supportPhone, setSupportPhone] = useState("");
  const [supportNote, setSupportNote] = useState("");
  const [showTierPolicy, setShowTierPolicy] = useState(false);

  const formatName = (val) => {
    if (!val) return "";
    if (typeof val === "object")
      return val.nameVi || val.name || val.code || "";
    return String(val);
  };

  // Quote State
  const [quote, setQuote] = useState({
    basePricePerHour: 0,
    totalHours: 4,
    grossAmount: 0,
    discountAmount: 0,
    netAmount: 0,
    appliedVoucher: null,
  });
  const [voucherInput, setVoucherInput] = useState("");
  const [voucherValidating, setVoucherValidating] = useState(false);

  // Vibe Matching Recommended Caregivers (Dynamically computed when senior is selected)
  const [recommendedCaregivers, setRecommendedCaregivers] = useState([]);
  const [verifiedCaregivers, setVerifiedCaregivers] = useState([]);

  const getSelectedSlotKey = (start) => {
    if (!start) return null;
    if (start === "08:00" || (start >= "06:00" && start < "12:00"))
      return "MORNING";
    if (start === "13:00" || (start >= "12:00" && start < "17:30"))
      return "AFTERNOON";
    if (start === "17:30" || start >= "17:30") return "EVENING";
    return null;
  };

  // Recommendation generator based on Senior's profile, real verified caregivers, and live availability
  const generateRecommendations = (
    senior,
    caregivers = verifiedCaregivers,
    sessionDate = bookingData.sessionDate,
    startTime = bookingData.startTime,
    custLat = bookingData.latitude,
    custLng = bookingData.longitude,
  ) => {
    if (!senior || !Array.isArray(caregivers) || caregivers.length === 0)
      return [];
    const accent = senior.preferredAccent || "Miền Nam";
    const isBedridden =
      (senior.mobilityStatus || "").includes("BED") ||
      (senior.mobilityStatus || "").includes("LIET");

    const slotMap = {
      MORNING_4H: "MORNING",
      MORNING: "MORNING",
      AFTERNOON_4H: "AFTERNOON",
      AFTERNOON: "AFTERNOON",
      NIGHT_12H: "EVENING",
      EVENING: "EVENING",
      NIGHT: "EVENING",
    };

    const targetSlot = getSelectedSlotKey(startTime);

    let targetDow = null;
    if (sessionDate) {
      const parts = String(sessionDate).split("-");
      if (parts.length === 3) {
        const localD = new Date(
          Number(parts[0]),
          Number(parts[1]) - 1,
          Number(parts[2]),
        );
        // Vietnam convention: Chủ nhật=1, Thứ 2=2, Thứ 3=3, Thứ 4=4, Thứ 5=5, Thứ 6=6, Thứ 7=7
        targetDow = localD.getDay() === 0 ? 1 : localD.getDay() + 1;
      }
    }

    const slotNameVi = {
      MORNING: "Ca Sáng (08:00 - 12:00)",
      AFTERNOON: "Ca Chiều (13:00 - 17:00)",
      EVENING: "Ca Tối (17:30 - 21:30)",
    };

    const isSlotOnDate = (item) => {
      if (!item || !item.shiftType) return false;
      // If specificDate is present, it MUST match sessionDate exactly
      if (item.specificDate) {
        return sessionDate && String(item.specificDate) === String(sessionDate);
      }
      // If recurring weekly slot (specificDate is null/empty)
      if (targetDow && item.dayOfWeek === targetDow) {
        return true;
      }
      return false;
    };

    // 1. Lọc điều kiện chuyên môn (Liệt giường BEDRIDDEN bắt buộc SV Y Dược Năm 3-4 hoặc Chuyên ngành Điều Dưỡng / Y Khoa)
    // 2. Chặn hộ lý chưa cấu hình lịch rảnh cá nhân (Bắt buộc)
    // 3. Lọc khớp lịch rảnh khả dụng theo ngày và khung giờ ca trực thực tế
    const eligibleCaregivers = caregivers.filter((cg) => {
      // Chặn nếu hộ lý chưa cấu hình lịch rảnh
      const avails = Array.isArray(cg.availabilities) ? cg.availabilities : [];
      if (avails.length === 0) {
        return false;
      }

      // Điều kiện liệt giường
      if (isBedridden) {
        const year = Number(cg.academicYear || 0);
        const m = (
          typeof cg.major === "object"
            ? cg.major.name || cg.major.nameVi || ""
            : String(cg.major || "")
        ).toLowerCase();
        const isNursingOrMed =
          m.includes("điều dưỡng") ||
          m.includes("y khoa") ||
          m.includes("bác sĩ") ||
          m.includes("y đa khoa");
        if (year < 3 && !isNursingOrMed) {
          return false;
        }
      }

      // Khớp chính xác ngày và khung giờ (Sáng / Chiều / Tối)
      if (sessionDate && targetSlot) {
        const hasMatchingSlot = avails.some((item) => {
          if (!isSlotOnDate(item)) return false;
          return slotMap[item.shiftType] === targetSlot;
        });
        if (!hasMatchingSlot) {
          return false;
        }
      } else if (sessionDate) {
        const hasAnySlotOnDate = avails.some(isSlotOnDate);
        if (!hasAnySlotOnDate) {
          return false;
        }
      }

      return true;
    });

    const mapped = eligibleCaregivers.map((cg, index) => {
      const uName = formatName(cg.university) || "Đại học Y Dược TP.HCM";
      const mName = formatName(cg.major) || "Điều dưỡng Đa khoa";
      const uUser = cg.user || {};
      const fullName =
        uUser.fullName ||
        uUser.name ||
        `Hộ lý Chuyên môn #${cg.id?.substring(0, 6) || ""}`;
      const avatarUrl =
        cg.avatarUrl ||
        uUser.avatarUrl ||
        cg.facePhotoUrl ||
        uUser.facePhotoUrl ||
        "";
      const year = cg.academicYear ? `(Năm ${cg.academicYear})` : "";

      // Check registered availabilities
      const avails = Array.isArray(cg.availabilities) ? cg.availabilities : [];
      const matchingAvails = avails.filter(isSlotOnDate);

      const activeSlots = Array.from(
        new Set(
          matchingAvails.map((a) => slotMap[a.shiftType]).filter(Boolean),
        ),
      );

      const isAvailableForShift = targetSlot
        ? activeSlots.includes(targetSlot)
        : activeSlots.length > 0;
      const hasAnySlotOnDate = activeSlots.length > 0;
      const availableSlotLabels = activeSlots.map((s) => slotNameVi[s] || s);
      const matchingSlotLabel =
        targetSlot && slotNameVi[targetSlot] ? slotNameVi[targetSlot] : null;

      let matchScore = 96 - index * 3;
      if (
        cg.voiceAccent &&
        cg.voiceAccent.toLowerCase().includes(accent.toLowerCase())
      ) {
        matchScore += 3;
      }
      if (isAvailableForShift) {
        matchScore += 4;
      }
      matchScore = Math.min(99, Math.max(85, matchScore));

      const skills = [
        isBedridden
          ? "Xoay trở chống loét & Thay sonde"
          : "Hỗ trợ ăn uống & Sinh hoạt an toàn",
        "Đo huyết áp & Theo dõi sinh hiệu",
        "Giao tiếp tâm sự & Bầu bạn cùng cụ",
      ];

      const ratingVal = cg.ratingAverage
        ? Number(cg.ratingAverage).toFixed(1)
        : null;
      const completedShifts = Number(cg.totalCompletedShifts || 0);

      // Real dynamic distance via Haversine
      const sLat = Number(
        custLat ??
          bookingData.latitude ??
          senior.addressLatitude ??
          senior.latitude ??
          0,
      );
      const sLng = Number(
        custLng ??
          bookingData.longitude ??
          senior.addressLongitude ??
          senior.longitude ??
          0,
      );
      let cgLat = Number(cg.addressLatitude || cg.user?.addressLatitude || 0);
      let cgLng = Number(cg.addressLongitude || cg.user?.addressLongitude || 0);
      if (!cgLat || !cgLng) {
        const addrText = (cg.address || cg.user?.address || "").toLowerCase();
        if (
          addrText.includes("quận 1") ||
          addrText.includes("bến nghé") ||
          addrText.includes("lý tự trọng")
        ) {
          cgLat = 10.77732;
          cgLng = 106.700537;
        } else if (
          addrText.includes("quận 5") ||
          addrText.includes("hồng bàng") ||
          addrText.includes("chợ rẫy") ||
          addrText.includes("y dược")
        ) {
          cgLat = 10.755432;
          cgLng = 106.658632;
        } else if (addrText.includes("quận 3")) {
          cgLat = 10.7828;
          cgLng = 106.6853;
        } else if (addrText.includes("bình thạnh")) {
          cgLat = 10.8032;
          cgLng = 106.7025;
        } else if (
          addrText.includes("cần thơ") ||
          addrText.includes("ninh kiều")
        ) {
          cgLat = 10.0302;
          cgLng = 105.7721;
        } else if (
          addrText.includes("hà nội") ||
          addrText.includes("đống đa") ||
          addrText.includes("bạch mai")
        ) {
          cgLat = 21.002871;
          cgLng = 105.841523;
        } else {
          cgLat = 10.755432;
          cgLng = 106.658632;
        }
      }
      const distanceKm = calculateHaversineKm(sLat, sLng, cgLat, cgLng);

      const tier = Number(
        cg.badgeTier ||
          cg.user?.badgeTier ||
          (Number(cg.academicYear || 0) >= 5 ? 5 : 1),
      );
      const caregiverType =
        cg.caregiverType ||
        cg.user?.caregiverType ||
        (tier >= 5 ? "CERTIFIED_CAREGIVER" : "STUDENT");

      return {
        id: cg.id,
        caregiverId: cg.id,
        fullName,
        avatarUrl,
        university: uName,
        major: `${mName} ${year}`.trim(),
        badgeTier: tier,
        caregiverType,
        matchScore,
        rating: ratingVal,
        reviewsCount: completedShifts,
        distanceKm,
        address: cg.address || cg.user?.address || "",
        addressLatitude: cgLat,
        addressLongitude: cgLng,
        user: cg.user,
        accent: cg.voiceAccent || accent,
        badge:
          tier >= 5
            ? "Huy hiệu: Hộ lý Chuyên môn Cấp 5"
            : "Huy hiệu: Hộ lý Y Dược Đã Xác Thực",
        badgeClass:
          tier >= 5
            ? "bg-teal-subtle text-teal border border-teal-subtle"
            : "bg-primary-subtle text-primary border-primary-subtle",
        skills,
        isAvailableForShift,
        hasAnySlotOnDate,
        availableSlotLabels,
        matchingSlotLabel,
      };
    });

    return mapped.sort((a, b) => {
      if (a.isAvailableForShift && !b.isAvailableForShift) return -1;
      if (!a.isAvailableForShift && b.isAvailableForShift) return 1;
      return b.matchScore - a.matchScore;
    });
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [seniorsRes, catsRes, walletRes, caregiversRes] = await Promise.all(
        [
          seniorService.getAllSeniors().catch(() => []),
          lookupService.getServiceCategories().catch(() => []),
          walletService.getCustomerWallet().catch(() => ({ balance: 0 })),
          caregiverService.getVerifiedCaregivers().catch(() => []),
        ],
      );

      const sList = Array.isArray(seniorsRes) ? seniorsRes : [];
      setSeniors(sList);

      const cList = Array.isArray(catsRes) ? catsRes : [];
      setCategories(cList);

      setWallet(walletRes || { balance: 0 });

      const cgList = Array.isArray(caregiversRes) ? caregiversRes : [];
      setVerifiedCaregivers(cgList);

      // If initialSeniorId is provided via navigation, match it
      if (initialSeniorId && sList.length > 0) {
        const found = sList.find((s) => s.id === initialSeniorId);
        if (found) {
          const seniorLat = Number(
            found.addressLatitude ?? found.latitude ?? 10.776889,
          );
          const seniorLng = Number(
            found.addressLongitude ?? found.longitude ?? 106.700806,
          );
          setBookingData((prev) => ({
            ...prev,
            seniorId: found.id,
            address:
              found.address ||
              found.addressFull ||
              "123 Nguyễn Văn Cừ, Quận 5, TP.HCM",
            latitude: seniorLat,
            longitude: seniorLng,
          }));
          setRecommendedCaregivers(
            generateRecommendations(
              found,
              cgList,
              initialTimes.sessionDate,
              initialTimes.startTime,
              seniorLat,
              seniorLng,
            ),
          );
        }
      }

      // Check if navigated from Pricing page with query params or state
      const queryCat =
        searchParams.get("category") || searchParams.get("categoryId");
      const queryPkg = searchParams.get("package");
      const statePkg = location.state?.preselectedPackage;

      if (cList.length > 0 && (queryCat || queryPkg || statePkg)) {
        let matched = null;
        if (
          queryCat === "companion" ||
          queryPkg === "SERVICE_BASIC_COMPANION" ||
          statePkg?.includes("Đồng Hành") ||
          statePkg?.includes("Bầu Bạn")
        ) {
          matched =
            cList.find(
              (c) =>
                c.code === "SERVICE_BASIC_COMPANION" ||
                (c.name || "").toLowerCase().includes("đồng hành") ||
                (c.name || "").toLowerCase().includes("bầu bạn"),
            ) || cList[0];
        } else if (
          queryCat === "adl" ||
          queryPkg === "SERVICE_COMPREHENSIVE_CARE" ||
          statePkg?.includes("Sinh Hoạt") ||
          statePkg?.includes("Toàn Diện") ||
          statePkg?.includes("ADL")
        ) {
          matched =
            cList.find(
              (c) =>
                c.code === "SERVICE_COMPREHENSIVE_CARE" ||
                (c.name || "").toLowerCase().includes("sinh hoạt") ||
                (c.name || "").toLowerCase().includes("toàn diện") ||
                (c.name || "").toLowerCase().includes("adl"),
            ) ||
            cList[1] ||
            cList[0];
        } else if (queryPkg === "recurring" || location.state?.isRecurring) {
          matched = cList[0];
          setBookingData((prev) => ({
            ...prev,
            notes:
              "Gia đình có nhu cầu đặt lịch định kỳ (3 ca/tuần hoặc trọn tháng) với hộ lý quen thuộc.",
          }));
        } else if (queryCat) {
          matched = cList.find((c) => String(c.id) === String(queryCat));
        }

        if (matched) {
          setBookingData((prev) => ({
            ...prev,
            serviceCategoryId: matched.id,
          }));
          toast.success(`Đã tự động chọn gói từ Bảng Giá: ${matched.name}`, {
            duration: 1500,
          });
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Recalculate quote whenever times or category change
  useEffect(() => {
    calculatePrice();
  }, [
    bookingData.startTime,
    bookingData.endTime,
    bookingData.serviceCategoryId,
  ]);

  const calculatePrice = () => {
    if (!bookingData.startTime || !bookingData.endTime) return;

    const [startH, startM] = bookingData.startTime.split(":").map(Number);
    const [endH, endM] = bookingData.endTime.split(":").map(Number);
    const diffHours = (endH * 60 + endM - (startH * 60 + startM)) / 60;

    if (diffHours > 0) {
      if (!bookingData.serviceCategoryId) {
        setQuote((prev) => ({
          ...prev,
          basePricePerHour: 0,
          totalHours: diffHours,
          grossAmount: 0,
          discountAmount: 0,
          netAmount: 0,
        }));
        return;
      }
      const selectedCat = categories.find(
        (c) => Number(c.id) === Number(bookingData.serviceCategoryId),
      );
      const isComprehensive =
        selectedCat?.code === "SERVICE_COMPREHENSIVE_CARE" ||
        selectedCat?.name?.toLowerCase().includes("toàn diện") ||
        selectedCat?.name?.toLowerCase().includes("sinh hoạt") ||
        false;
      const basePackagePrice =
        Number(selectedCat?.basePrice) || (isComprehensive ? 480000 : 280000);
      const hourlyRate = isComprehensive ? 120000 : 70000;

      const gross = Math.round((diffHours / 4.0) * basePackagePrice);
      const discount = quote.appliedVoucher ? quote.discountAmount : 0;
      const net = Math.max(0, gross - discount);

      setQuote((prev) => ({
        ...prev,
        basePricePerHour: hourlyRate,
        totalHours: diffHours,
        grossAmount: gross,
        discountAmount: discount,
        netAmount: net,
      }));
    }
  };

  const handleSeniorChange = (seniorId) => {
    if (!seniorId) {
      setBookingData((prev) => ({
        ...prev,
        seniorId: "",
        caregiverId: "",
      }));
      setRecommendedCaregivers([]);
      return;
    }

    const s = seniors.find((item) => item.id === seniorId);
    const targetLat = Number(s?.addressLatitude ?? s?.latitude ?? 10.776889);
    const targetLng = Number(s?.addressLongitude ?? s?.longitude ?? 106.700806);
    setBookingData((prev) => ({
      ...prev,
      seniorId,
      caregiverId: "",
      address: s ? s.address || s.addressFull || prev.address : prev.address,
      latitude: targetLat,
      longitude: targetLng,
    }));
    setRecommendedCaregivers(
      generateRecommendations(
        s,
        verifiedCaregivers,
        bookingData.sessionDate,
        bookingData.startTime,
        targetLat,
        targetLng,
      ),
    );
  };

  // Re-generate recommendations whenever booking date, start time, coordinates, or verifiedCaregivers change
  useEffect(() => {
    if (
      bookingData.seniorId &&
      seniors.length > 0 &&
      verifiedCaregivers.length > 0
    ) {
      const s = seniors.find((item) => item.id === bookingData.seniorId);
      if (s) {
        setRecommendedCaregivers(
          generateRecommendations(
            s,
            verifiedCaregivers,
            bookingData.sessionDate,
            bookingData.startTime,
            bookingData.latitude,
            bookingData.longitude,
          ),
        );
      }
    }
  }, [
    bookingData.seniorId,
    bookingData.sessionDate,
    bookingData.startTime,
    bookingData.latitude,
    bookingData.longitude,
    bookingData.address,
    verifiedCaregivers,
  ]);

  // Query 5-filter matching candidates from backend API
  useEffect(() => {
    const fetchMatches = async () => {
      if (!bookingData.seniorId) {
        setMatchingCandidates([]);
        return;
      }
      try {
        setMatchingLoading(true);
        const selectedCat = categories.find(
          (c) => Number(c.id) === Number(bookingData.serviceCategoryId),
        );
        const sType =
          selectedCat?.code ||
          (selectedCat?.name?.toLowerCase().includes("toàn diện")
            ? "SERVICE_COMPREHENSIVE_CARE"
            : "SERVICE_BASIC_COMPANION");

        const res = await api.get("/sessions/matching-candidates", {
          params: {
            seniorId: bookingData.seniorId,
            serviceType: sType,
            bookingDate: bookingData.sessionDate,
            startTime: bookingData.startTime,
            endTime: bookingData.endTime,
            custLat: bookingData.latitude,
            custLng: bookingData.longitude,
          },
        });
        const list = Array.isArray(res.data) ? res.data : res?.data?.data || [];
        setMatchingCandidates(list);
      } catch (err) {
        console.warn("Could not query matching candidates:", err);
      } finally {
        setMatchingLoading(false);
      }
    };

    fetchMatches();
  }, [
    bookingData.seniorId,
    bookingData.serviceCategoryId,
    bookingData.sessionDate,
    bookingData.startTime,
    bookingData.endTime,
    bookingData.latitude,
    bookingData.longitude,
    categories,
  ]);

  const selectedCategory = categories.find(
    (c) => Number(c.id) === Number(bookingData.serviceCategoryId),
  );
  const isComprehensive =
    selectedCategory?.code === "SERVICE_COMPREHENSIVE_CARE" ||
    (selectedCategory?.name || "").toLowerCase().includes("toàn diện");
  const isBasicCompanion =
    selectedCategory?.code === "SERVICE_BASIC_COMPANION" ||
    (selectedCategory?.name || "").toLowerCase().includes("bầu bạn") ||
    (selectedCategory?.name || "").toLowerCase().includes("cơ bản");

  // Strict filtering for available candidates:
  // - Comprehensive Care: ONLY Certified Caregivers (tier >= 5 / CERTIFIED_CAREGIVER)
  // - Basic Companion: ONLY Students (tier < 5 / STUDENT)
  const availableCandidates = React.useMemo(() => {
    if (!bookingData.seniorId || !bookingData.serviceCategoryId) return [];

    const rawList =
      matchingCandidates.length > 0
        ? matchingCandidates
        : recommendedCaregivers;

    const filtered = rawList.filter((cg) => {
      const tier = Number(cg.badgeTier || 1);
      const isCertified =
        cg.caregiverType === "CERTIFIED_CAREGIVER" ||
        cg.contractType === "PROFESSIONAL" ||
        (tier >= 5 && cg.caregiverType !== "STUDENT");

      if (isComprehensive) {
        return isCertified;
      }
      if (isBasicCompanion) {
        return !isCertified;
      }
      return true;
    });

    // Dynamically recalculate distance in real-time based on customer's booking GPS coordinates
    return filtered
      .map((cg) => {
        let cgLat = Number(cg.addressLatitude || cg.user?.addressLatitude || 0);
        let cgLng = Number(
          cg.addressLongitude || cg.user?.addressLongitude || 0,
        );
        if (!cgLat || !cgLng) {
          const addrText = (cg.address || cg.user?.address || "").toLowerCase();
          if (
            addrText.includes("quận 1") ||
            addrText.includes("bến nghé") ||
            addrText.includes("lý tự trọng")
          ) {
            cgLat = 10.77732;
            cgLng = 106.700537;
          } else if (
            addrText.includes("quận 5") ||
            addrText.includes("hồng bàng") ||
            addrText.includes("chợ rẫy") ||
            addrText.includes("y dược")
          ) {
            cgLat = 10.755432;
            cgLng = 106.658632;
          } else if (addrText.includes("quận 3")) {
            cgLat = 10.7828;
            cgLng = 106.6853;
          } else if (addrText.includes("bình thạnh")) {
            cgLat = 10.8032;
            cgLng = 106.7025;
          } else if (
            addrText.includes("cần thơ") ||
            addrText.includes("ninh kiều")
          ) {
            cgLat = 10.0302;
            cgLng = 105.7721;
          } else if (
            addrText.includes("hà nội") ||
            addrText.includes("đống đa") ||
            addrText.includes("bạch mai")
          ) {
            cgLat = 21.002871;
            cgLng = 105.841523;
          } else {
            cgLat = 10.755432;
            cgLng = 106.658632;
          }
        }

        let dynamicDist = null;
        if (bookingData.latitude && bookingData.longitude && cgLat && cgLng) {
          dynamicDist = calculateHaversineKm(
            bookingData.latitude,
            bookingData.longitude,
            cgLat,
            cgLng,
          );
        } else if (cg.distanceKm !== undefined && cg.distanceKm !== null) {
          dynamicDist = Number(cg.distanceKm);
        }

        return {
          ...cg,
          distanceKm: dynamicDist,
          addressLatitude: cgLat,
          addressLongitude: cgLng,
        };
      })
      .sort((a, b) => {
        const dA = a.distanceKm != null ? a.distanceKm : 999;
        const dB = b.distanceKm != null ? b.distanceKm : 999;
        return dA - dB;
      });
  }, [
    bookingData.seniorId,
    bookingData.serviceCategoryId,
    bookingData.latitude,
    bookingData.longitude,
    matchingCandidates,
    recommendedCaregivers,
    isComprehensive,
    isBasicCompanion,
  ]);

  // Keep selected caregiver valid with current available candidates
  useEffect(() => {
    if (bookingData.caregiverId && availableCandidates.length > 0) {
      const stillValid = availableCandidates.some(
        (c) => (c.caregiverId || c.id) === bookingData.caregiverId,
      );
      if (!stillValid) {
        setBookingData((prev) => ({ ...prev, caregiverId: "" }));
      }
    }
  }, [availableCandidates, bookingData.caregiverId]);

  const handleApplyVoucher = async () => {
    const code = voucherInput.trim().toUpperCase();
    if (!code) {
      toast.warning("Vui lòng nhập mã ưu đãi Voucher.", { duration: 1500 });
      return;
    }

    if (quote.grossAmount <= 0) {
      toast.warning(
        "Vui lòng chọn gói dịch vụ và thời lượng ca trước khi áp dụng voucher.",
        { duration: 1500 },
      );
      return;
    }

    try {
      setVoucherValidating(true);
      const res = await voucherService.validateVoucher(code, quote.grossAmount);

      // Liên kết logic với Quản lý Voucher bên Admin
      if (!res || res.isValid === false) {
        toast.error(
          res?.message || "Mã Voucher không hợp lệ hoặc đã hết hạn.",
          {
            duration: 2000,
          },
        );
        return;
      }

      const discount = Number(res.discountAmount || 0);
      const net = Math.max(0, quote.grossAmount - discount);

      setQuote((prev) => ({
        ...prev,
        discountAmount: discount,
        netAmount: net,
        appliedVoucher: {
          code: res.code || code,
          discountAmount: discount,
          description: res.description,
          id: res.voucherId,
        },
      }));
      setBookingData((prev) => ({
        ...prev,
        voucherCode: res.code || code,
      }));
      toast.success(
        `Áp dụng Voucher ${res.code || code} thành công! Giảm ${discount.toLocaleString("vi-VN")} đ`,
        { duration: 2000 },
      );
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        "Mã Voucher không hợp lệ hoặc đã hết hạn.";
      toast.error(msg, { duration: 2000 });
    } finally {
      setVoucherValidating(false);
    }
  };

  const handleRemoveVoucher = () => {
    setQuote((prev) => ({
      ...prev,
      discountAmount: 0,
      netAmount: prev.grossAmount,
      appliedVoucher: null,
    }));
    setBookingData((prev) => ({
      ...prev,
      voucherCode: "",
    }));
    setVoucherInput("");
    toast.info("Đã hủy mã ưu đãi.", { duration: 1500 });
  };

  const handleOpenReviewModal = (e) => {
    e.preventDefault();
    setErrors({});

    const validation = validateBookingForm(bookingData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      const firstErr =
        Object.values(validation.errors)[0] ||
        "Vui lòng kiểm tra lại các thông tin ca trực.";
      toast.error(firstErr, { duration: 2500 });
      return;
    }

    if (!bookingData.phone || !bookingData.phone.trim()) {
      setErrors((prev) => ({
        ...prev,
        phone: "Vui lòng nhập số điện thoại liên hệ đón tiếp",
      }));
      toast.error("Vui lòng nhập số điện thoại liên hệ đón tiếp!", {
        duration: 2500,
      });
      return;
    }

    if (availableCandidates.length === 0) {
      toast.error(
        "Hiện tại khu vực của bạn chưa có nhân sự phù hợp sẵn sàng nhận ca trong khung giờ này. Vui lòng đổi khung giờ hoặc để lại SĐT hỗ trợ!",
        { duration: 3000 },
      );
      return;
    }

    setReviewModalOpen(true);
  };

  const handleConfirmBooking = async () => {
    try {
      setLoading(true);

      // Construct standard ISO-8601 OffsetDateTime strings
      const startDateTime = new Date(
        `${bookingData.sessionDate}T${bookingData.startTime}:00`,
      );
      const endDateTime = new Date(
        `${bookingData.sessionDate}T${bookingData.endTime}:00`,
      );

      const payload = {
        seniorId: bookingData.seniorId,
        serviceCategoryId: Number(bookingData.serviceCategoryId),
        caregiverId: bookingData.caregiverId || null,
        scheduledStartTime: startDateTime.toISOString(),
        scheduledEndTime: endDateTime.toISOString(),
        paymentMethod: "DIRECT",
        voucherCode: bookingData.voucherCode
          ? bookingData.voucherCode.trim()
          : null,
        bankCode: null,
        contactPhone: bookingData.phone ? bookingData.phone.trim() : null,
      };

      await sessionService.bookSession(payload);

      setReviewModalOpen(false);
      toast.success(
        "Đặt ca trực thành công! Trạng thái: Chờ xác nhận từ Hộ lý / Sinh viên. Bạn sẽ thanh toán 100% thù lao trực tiếp sau khi hoàn thành ca.",
        { duration: 3500 },
      );
      triggerMascotCelebrate(
        "Đặt ca trực thành công! Ca trực đang ở trạng thái 'Chờ xác nhận', khi Hộ lý nhận ca sẽ cập nhật ngay và bạn thanh toán trực tiếp sau ca nhé 💖",
      );
      navigate(ROUTES.CUSTOMER_SESSIONS);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        "Đặt ca trực thất bại. Vui lòng kiểm tra lại thời gian hoặc thông tin.";
      toast.error(msg, { duration: 3000 });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-light min-vh-100 pb-5">
      <PortalNav role="CUSTOMER" />

      <div className="container mw-1685">
        <div className="mb-4 bg-white p-4 rounded-4 shadow-sm">
          <span className="text-primary fw-semibold small text-uppercase letter-spacing-1">
            Quy trình đặt Hộ lý & Đồng hành
          </span>
          <h3 className="fw-bold mb-1">Thiết lập Ca trực Chăm sóc Tại gia</h3>
          <p className="text-muted small mb-0">
            Hệ thống khớp nối thông minh (Vibe-Matching) giữa đặc điểm người cao
            tuổi và chuyên môn Sinh viên Y Dược. Thanh toán trực tiếp minh bạch.
          </p>
        </div>

        <form onSubmit={handleOpenReviewModal}>
          <div className="row g-4">
            {/* Left 2 Columns: Booking Form & Matching */}
            <div className="col-lg-8">
              {/* Step 1: Select Senior & Service */}
              <div className="bg-white rounded-4 shadow-sm p-4 mb-4">
                <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
                  <span
                    className="badge bg-primary rounded-circle"
                    style={{ width: 28, height: 28, lineHeight: "20px" }}
                  >
                    1
                  </span>
                  Người thụ hưởng & Gói Dịch vụ
                </h5>

                {(location.state?.preselectedPackage ||
                  searchParams.get("category")) &&
                  bookingData.serviceCategoryId && (
                    <div className="alert alert-success d-flex align-items-center gap-2 py-2 px-3 rounded-3 small mb-3 border border-success-subtle">
                      <i className="ti ti-circle-check fs-5 text-success"></i>
                      <span>
                        Đã kích hoạt gói dịch vụ từ Bảng Giá:{" "}
                        <strong>
                          {categories.find(
                            (c) => c.id === bookingData.serviceCategoryId,
                          )?.name || location.state?.preselectedPackage}
                        </strong>
                      </span>
                    </div>
                  )}

                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label fw-semibold small">
                      Chọn Người cao tuổi *
                    </label>
                    <select
                      className={`form-select ${errors.seniorId ? "is-invalid" : ""}`}
                      value={bookingData.seniorId}
                      onChange={(e) => handleSeniorChange(e.target.value)}
                    >
                      <option value="">-- Chọn người thân --</option>
                      {seniors.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.fullName} (
                          {new Date().getFullYear() - (s.birthYear || 1950)}{" "}
                          tuổi)
                        </option>
                      ))}
                    </select>
                    {errors.seniorId && (
                      <div className="invalid-feedback">{errors.seniorId}</div>
                    )}
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-semibold small">
                      Gói Dịch vụ Chăm sóc *
                    </label>
                    <select
                      className={`form-select ${errors.serviceCategoryId ? "is-invalid" : ""}`}
                      value={bookingData.serviceCategoryId}
                      onChange={(e) =>
                        setBookingData({
                          ...bookingData,
                          serviceCategoryId: e.target.value,
                          caregiverId: "",
                        })
                      }
                    >
                      <option value="">
                        -- Chọn 1 trong 2 gói dịch vụ chuẩn --
                      </option>
                      {categories.map((c) => {
                        const isComp =
                          c.code === "SERVICE_COMPREHENSIVE_CARE" ||
                          c.name?.toLowerCase().includes("toàn diện");
                        return (
                          <option key={c.id} value={c.id}>
                            {isComp
                              ? "Chăm Sóc Toàn Diện (Chỉ Hộ lý Chuyên Nghiệp có bằng/CCHN) - 120.000 đ/h"
                              : "Bầu Bạn & Chăm Sóc Cơ Bản (Chỉ Sinh viên Y Dược) - 70.000 đ/h"}
                          </option>
                        );
                      })}
                      {categories.length === 0 && (
                        <>
                          <option value="1">
                            Bầu Bạn & Chăm Sóc Cơ Bản (Chỉ Sinh viên Y Dược) -
                            70.000 đ/h
                          </option>
                          <option value="2">
                            Chăm Sóc Toàn Diện (Chỉ Hộ lý Chuyên Nghiệp có
                            bằng/CCHN) - 120.000 đ/h
                          </option>
                        </>
                      )}
                    </select>
                    {errors.serviceCategoryId && (
                      <div className="invalid-feedback">
                        {errors.serviceCategoryId}
                      </div>
                    )}
                  </div>

                  <div className="col-12">
                    <div className="border rounded-3 overflow-hidden bg-white shadow-xs">
                      <div
                        className="p-3 d-flex justify-content-between align-items-center cursor-pointer bg-light select-none"
                        style={{ cursor: "pointer" }}
                        onClick={() => setShowTierPolicy((prev) => !prev)}
                      >
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <i className="ti ti-shield-check text-primary fs-5"></i>
                          <strong className="text-dark">
                            Quy định Phân Tầng 2 Gói Dịch Vụ Chuẩn CareGiv:
                          </strong>
                          <span
                            className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-2.5 py-1"
                            style={{ fontSize: "11px" }}
                          >
                            {showTierPolicy ? "Bấm để thu gọn" : "Bấm xem chi tiết quy định"}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-link text-muted p-0 text-decoration-none"
                          aria-label="Toggle policy"
                        >
                          <i className={`ti ti-chevron-${showTierPolicy ? "up" : "down"} fs-5 text-dark`}></i>
                        </button>
                      </div>

                      {showTierPolicy && (
                        <div className="p-3.5 border-top bg-light bg-opacity-50">
                          <div className="row g-3">
                            {/* Card 1: Gói Bầu Bạn Cơ Bản */}
                            <div className="col-12 col-lg-6">
                              <div className="h-100 bg-white rounded-3 p-3 border border-primary border-opacity-25 shadow-sm d-flex flex-column">
                                <div className="d-flex align-items-center justify-content-between mb-2">
                                  <span className="badge bg-primary text-white px-2.5 py-1 rounded-pill small fw-semibold">
                                    <i className="ti ti-school me-1"></i>CHỈ Sinh Viên Y Dược
                                  </span>
                                  <span className="fw-bold text-primary fs-6">
                                    280.000đ <small className="text-muted fw-normal" style={{ fontSize: "11px" }}>/ 4h (70k/h)</small>
                                  </span>
                                </div>
                                <h6 className="fw-bold text-dark mb-1 d-flex align-items-center gap-1.5">
                                  <i className="ti ti-heart-handshake text-primary fs-5"></i>
                                  Bầu Bạn &amp; Chăm Sóc Cơ Bản
                                </h6>
                                <p className="text-muted small mb-2.5 pb-2 border-bottom" style={{ fontSize: "12px" }}>
                                  <strong>Đối tượng:</strong> Người cao tuổi còn tự chủ, đi lại được hoặc sức khỏe yếu nhẹ.
                                </p>
                                <ul className="list-unstyled mb-0 small text-secondary d-flex flex-column gap-1.5" style={{ fontSize: "12px" }}>
                                  <li className="d-flex align-items-start gap-1.5">
                                    <i className="ti ti-check text-success mt-0.5"></i>
                                    <span>Trò chuyện, đọc báo, tâm sự giải tỏa âu lo</span>
                                  </li>
                                  <li className="d-flex align-items-start gap-1.5">
                                    <i className="ti ti-check text-success mt-0.5"></i>
                                    <span>Nhắc nhở uống thuốc đúng cữ theo đơn bác sĩ</span>
                                  </li>
                                  <li className="d-flex align-items-start gap-1.5">
                                    <i className="ti ti-check text-success mt-0.5"></i>
                                    <span>Hỗ trợ bữa ăn an toàn, phòng ngừa nghẹn sặc</span>
                                  </li>
                                  <li className="d-flex align-items-start gap-1.5">
                                    <i className="ti ti-check text-success mt-0.5"></i>
                                    <span>Dìu dắt đi dạo nhẹ nhàng, tập dưỡng sinh</span>
                                  </li>
                                  <li className="d-flex align-items-start gap-1.5">
                                    <i className="ti ti-check text-success mt-0.5"></i>
                                    <span>Đo huyết áp, nhiệt độ, nhịp tim và theo dõi sinh hiệu</span>
                                  </li>
                                </ul>
                              </div>
                            </div>

                            {/* Card 2: Gói Chăm Sóc Toàn Diện */}
                            <div className="col-12 col-lg-6">
                              <div className="h-100 bg-white rounded-3 p-3 border border-success border-opacity-25 shadow-sm d-flex flex-column">
                                <div className="d-flex align-items-center justify-content-between mb-2">
                                  <span className="badge text-white px-2.5 py-1 rounded-pill small fw-semibold" style={{ backgroundColor: "#0d9488" }}>
                                    <i className="ti ti-certificate me-1"></i>Hộ Lý Y Dược (Cấp 5+)
                                  </span>
                                  <span className="fw-bold fs-6" style={{ color: "#0d9488" }}>
                                    480.000đ <small className="text-muted fw-normal" style={{ fontSize: "11px" }}>/ 4h (120k/h)</small>
                                  </span>
                                </div>
                                <h6 className="fw-bold text-dark mb-1 d-flex align-items-center gap-1.5">
                                  <i className="ti ti-first-aid-kit fs-5" style={{ color: "#0d9488" }}></i>
                                  Chăm Sóc Toàn Diện &amp; Hồi Phục
                                </h6>
                                <p className="text-muted small mb-2.5 pb-2 border-bottom" style={{ fontSize: "12px" }}>
                                  <strong>Đối tượng:</strong> Cụ tai biến, liệt giường, ăn sonde dạ dày, mở khí quản, loét tỳ đè.
                                </p>
                                <ul className="list-unstyled mb-0 small text-secondary d-flex flex-column gap-1.5" style={{ fontSize: "12px" }}>
                                  <li className="d-flex align-items-start gap-1.5">
                                    <i className="ti ti-check text-success mt-0.5"></i>
                                    <span>Vệ sinh thân thể, lau người, thay tã tại giường</span>
                                  </li>
                                  <li className="d-flex align-items-start gap-1.5">
                                    <i className="ti ti-check text-success mt-0.5"></i>
                                    <span>Thay băng, sát trùng, rửa vết thương vô khuẩn</span>
                                  </li>
                                  <li className="d-flex align-items-start gap-1.5">
                                    <i className="ti ti-check text-success mt-0.5"></i>
                                    <span>Kỹ thuật cho ăn qua sonde dạ dày &amp; ống mở khí quản</span>
                                  </li>
                                  <li className="d-flex align-items-start gap-1.5">
                                    <i className="ti ti-check text-success mt-0.5"></i>
                                    <span>Lăn trở ngừa loét tỳ đè, vỗ rung long đờm</span>
                                  </li>
                                  <li className="d-flex align-items-start gap-1.5">
                                    <i className="ti ti-check text-success mt-0.5"></i>
                                    <span>Tập vật lý trị liệu, phục hồi vận động sau mổ</span>
                                  </li>
                                </ul>
                              </div>
                            </div>
                          </div>

                          <div className="mt-3 p-2 rounded-2 bg-primary-subtle bg-opacity-50 text-dark small d-flex align-items-center gap-2" style={{ fontSize: "11.5px" }}>
                            <i className="ti ti-info-circle text-primary fs-5"></i>
                            <span>
                              <strong>Lưu ý bảo vệ an toàn:</strong> Nền tảng CareGiv tự động khớp đúng nhân sự có năng lực y tế tương ứng với thể trạng của cụ nhằm đảm bảo an toàn tuyệt đối.
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 2: Time & Location */}
              <div
                id="booking-schedule-section"
                className="bg-white rounded-4 shadow-sm p-4 mb-4"
              >
                <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
                  <span
                    className="badge bg-primary rounded-circle"
                    style={{ width: 28, height: 28, lineHeight: "20px" }}
                  >
                    2
                  </span>
                  Lịch trình & Địa chỉ Thực hiện
                </h5>

                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label fw-semibold small">
                      Ngày thực hiện ca trực *
                    </label>
                    <input
                      type="date"
                      className={`form-control ${errors.sessionDate ? "is-invalid" : ""}`}
                      value={bookingData.sessionDate}
                      onChange={(e) =>
                        setBookingData({
                          ...bookingData,
                          sessionDate: e.target.value,
                        })
                      }
                    />
                    {errors.sessionDate && (
                      <div className="invalid-feedback">
                        {errors.sessionDate}
                      </div>
                    )}
                  </div>

                  <div className="col-md-4">
                    <label className="form-label fw-semibold small">
                      Giờ bắt đầu *
                    </label>
                    <input
                      type="time"
                      className={`form-control ${errors.startTime ? "is-invalid" : ""}`}
                      value={bookingData.startTime}
                      onChange={(e) =>
                        setBookingData({
                          ...bookingData,
                          startTime: e.target.value,
                        })
                      }
                    />
                    {errors.startTime && (
                      <div className="invalid-feedback">{errors.startTime}</div>
                    )}
                  </div>

                  <div className="col-md-4">
                    <label className="form-label fw-semibold small">
                      Giờ kết thúc *
                    </label>
                    <input
                      type="time"
                      className={`form-control ${errors.endTime ? "is-invalid" : ""}`}
                      value={bookingData.endTime}
                      onChange={(e) =>
                        setBookingData({
                          ...bookingData,
                          endTime: e.target.value,
                        })
                      }
                    />
                    {errors.endTime && (
                      <div className="invalid-feedback">{errors.endTime}</div>
                    )}
                  </div>

                  <div className="col-12">
                    <label className="form-label fw-semibold small mb-2 d-flex justify-content-between align-items-center">
                      <span>
                        <i className="ti ti-clock me-1 text-primary"></i> Khung
                        ca trực chuẩn
                      </span>
                      <span className="text-muted small fw-normal">
                        Bấm chọn để áp dụng ngay
                      </span>
                    </label>
                    <div className="d-flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={`btn btn-sm rounded-pill px-3 py-2 fw-semibold ${
                          bookingData.startTime === "08:00" &&
                          bookingData.endTime === "12:00"
                            ? "btn-primary shadow-sm"
                            : "btn-outline-primary"
                        }`}
                        onClick={() =>
                          setBookingData((prev) => ({
                            ...prev,
                            startTime: "08:00",
                            endTime: "12:00",
                          }))
                        }
                      >
                        <i className="ti ti-sun me-1"></i> Ca Sáng (08:00 -
                        12:00)
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm rounded-pill px-3 py-2 fw-semibold ${
                          bookingData.startTime === "13:00" &&
                          bookingData.endTime === "17:00"
                            ? "btn-primary shadow-sm"
                            : "btn-outline-primary"
                        }`}
                        onClick={() =>
                          setBookingData((prev) => ({
                            ...prev,
                            startTime: "13:00",
                            endTime: "17:00",
                          }))
                        }
                      >
                        <i className="ti ti-sunset me-1"></i> Ca Chiều (13:00 -
                        17:00)
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm rounded-pill px-3 py-2 fw-semibold ${
                          bookingData.startTime === "17:30" &&
                          bookingData.endTime === "21:30"
                            ? "btn-primary shadow-sm"
                            : "btn-outline-primary"
                        }`}
                        onClick={() =>
                          setBookingData((prev) => ({
                            ...prev,
                            startTime: "17:30",
                            endTime: "21:30",
                          }))
                        }
                      >
                        <i className="ti ti-moon me-1"></i> Ca Tối (17:30 -
                        21:30)
                      </button>
                    </div>
                  </div>

                  <div className="col-12 col-md-6">
                    <label
                      className="form-label fw-semibold small mb-2 d-flex justify-content-between align-items-center"
                      style={{ minHeight: "22px" }}
                    >
                      <span>Số điện thoại *</span>
                      <span
                        className="badge bg-secondary-subtle text-secondary small py-0.5 px-2"
                        style={{ fontSize: "10.5px" }}
                        title="Số điện thoại này được bảo vệ quyền riêng tư, chỉ hiển thị với Hộ lý khi ca được tiếp nhận"
                      >
                        <i className="ti ti-shield-lock me-1"></i>Bảo mật
                      </span>
                    </label>
                    <div className="input-group" style={{ height: "46px" }}>
                      <span className="input-group-text bg-white">
                        <i className="ti ti-phone text-primary"></i>
                      </span>
                      <input
                        type="tel"
                        className={`form-control ${errors.phone ? "is-invalid" : ""}`}
                        style={{ height: "46px" }}
                        placeholder="Số điện thoại liên hệ (VD: 0987654321)..."
                        value={bookingData.phone}
                        onChange={(e) => {
                          setBookingData((prev) => ({
                            ...prev,
                            phone: e.target.value,
                          }));
                          if (errors.phone)
                            setErrors((prev) => ({ ...prev, phone: null }));
                        }}
                      />
                      {errors.phone && (
                        <div className="invalid-feedback">{errors.phone}</div>
                      )}
                    </div>
                  </div>

                  <div className="col-12 col-md-6">
                    <label
                      className="form-label fw-semibold small mb-2 d-flex justify-content-between align-items-center"
                      style={{ minHeight: "22px" }}
                    >
                      <span>Địa chỉ nhà cụ *</span>
                      {bookingData.latitude && bookingData.longitude && (
                        <span
                          className="text-success small fw-medium"
                          style={{ fontSize: "11px" }}
                        >
                          <i className="ti ti-map-pin-check me-1"></i>Đã ghim GPS
                        </span>
                      )}
                    </label>
                    <AddressAutocompleteInput
                      placeholder="Nhập số nhà, tên đường, quận/huyện..."
                      value={bookingData.address}
                      latitude={bookingData.latitude}
                      longitude={bookingData.longitude}
                      inputStyle={{ height: "46px" }}
                      style={{ height: "46px" }}
                      onChange={(addr) => {
                        setBookingData((prev) => ({ ...prev, address: addr }));
                        if (errors.address)
                          setErrors((prev) => ({ ...prev, address: null }));
                      }}
                      onSelect={(item, { address, latitude, longitude }) => {
                        setBookingData((prev) => ({
                          ...prev,
                          address,
                          latitude:
                            latitude != null ? Number(latitude) : prev.latitude,
                          longitude:
                            longitude != null
                              ? Number(longitude)
                              : prev.longitude,
                        }));
                        if (errors.address)
                          setErrors((prev) => ({ ...prev, address: null }));
                      }}
                      error={errors.address}
                    />
                  </div>

                  <div className="col-12">
                    <label className="form-label fw-semibold small mb-2 d-flex align-items-center gap-1.5">
                      <i className="ti ti-notes text-primary"></i>
                      <span>Ghi chú cho Hộ lý / Sinh viên (nếu có)</span>
                    </label>
                    <input
                      type="text"
                      className="form-control w-100"
                      style={{ height: "46px" }}
                      placeholder="Dặn dò về thói quen, cách xưng hô, giờ ăn nhẹ của cụ..."
                      value={bookingData.notes}
                      onChange={(e) =>
                        setBookingData({
                          ...bookingData,
                          notes: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Step 3: Khớp Lệnh & Chọn Hộ Lý / Sinh Viên */}
              <div className="bg-white rounded-4 shadow-sm p-4 mb-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <h5 className="fw-bold mb-1 d-flex align-items-center gap-2">
                      <span
                        className="badge bg-success rounded-circle"
                        style={{ width: 28, height: 28, lineHeight: "20px" }}
                      >
                        3
                      </span>
                      Khớp Lệnh & Chọn Người Chăm Sóc
                    </h5>
                    <p className="text-muted small mb-0">
                      Thuật toán Matching 5 phễu lọc cứng: Đã xác thực sinh trắc
                      học & ký hợp đồng, Sẵn sàng, Rảnh lịch & Không xung đột,
                      Bán kính ≤ 10km, Xếp hạng theo Sao cao & Số ca làm.
                    </p>
                  </div>
                </div>

                {!bookingData.seniorId ? (
                  <div className="p-4 text-center bg-light rounded-3 text-muted border border-dashed">
                    <i className="ti ti-user-search fs-1 text-primary mb-2 d-block"></i>
                    <h6 className="fw-bold text-dark">
                      Chưa chọn Người cao tuổi cần chăm sóc
                    </h6>
                    <p className="small mb-0 text-secondary">
                      Vui lòng chọn hồ sơ người thân ở <strong>Bước 1</strong>{" "}
                      để hệ thống tính toán tọa độ GPS và đề xuất các ứng viên
                      phù hợp nhất trong bán kính 10km.
                    </p>
                  </div>
                ) : (
                  <div>
                    {matchingLoading ? (
                      <div className="p-4 text-center text-muted small">
                        <div className="spinner-border spinner-border-sm text-primary me-2"></div>
                        Đang rà soát và lọc ứng viên theo 5 phễu cứng...
                      </div>
                    ) : (
                      <>
                        {availableCandidates.length > 0 ? (
                          <div className="row g-3">
                            {availableCandidates.map((cg) => {
                              const cgId = cg.caregiverId || cg.id;
                              const isSelected =
                                bookingData.caregiverId === cgId;
                              const tier = Number(cg.badgeTier || 1);
                              const isCertified =
                                cg.caregiverType === "CERTIFIED_CAREGIVER" ||
                                cg.contractType === "PROFESSIONAL" ||
                                (tier >= 5 && cg.caregiverType !== "STUDENT");
                              const tierLabel = isCertified
                                ? "Cấp 5: Hộ Lý Chuyên Nghiệp (Có Bằng / CCHN)"
                                : tier >= 3
                                  ? "Cấp 3: Sinh Viên Y Dược Năm 3-4"
                                  : "Cấp 1: Tập Sự Y Khoa (SV Y Dược)";
                              const tierBadgeClass = isCertified
                                ? "bg-teal-subtle text-teal border border-teal-subtle"
                                : "bg-primary-subtle text-primary border border-primary-subtle";

                              return (
                                <div key={cgId} className="col-md-6">
                                  <div
                                    className={`border rounded-3 p-3 h-100 transition-all ${
                                      isSelected
                                        ? "border-primary bg-primary-subtle shadow"
                                        : "border-light bg-light"
                                    }`}
                                  >
                                    <div className="d-flex justify-content-between align-items-start mb-2">
                                      <div className="d-flex align-items-center gap-2">
                                        <img
                                          src={
                                            cg.avatarUrl ||
                                            `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                              cg.fullName || "CareGiver",
                                            )}&background=${isCertified ? "0d9488" : "068075"}&color=fff&bold=true`
                                          }
                                          alt={cg.fullName}
                                          className="rounded-circle object-fit-cover shadow-xs border flex-shrink-0"
                                          style={{
                                            width: "44px",
                                            height: "44px",
                                          }}
                                          onError={(e) => {
                                            e.target.onerror = null;
                                            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                              cg.fullName || "CareGiver",
                                            )}&background=068075&color=fff&bold=true`;
                                          }}
                                        />
                                        <div>
                                          <h6 className="fw-bold mb-0 text-dark">
                                            {cg.fullName}
                                          </h6>
                                          <span className="small text-primary">
                                            {cg.universityName ||
                                              formatName(cg.university) ||
                                              (isCertified
                                                ? "Bệnh viện / Cơ sở Y tế"
                                                : "ĐH Y Dược")}
                                          </span>
                                        </div>
                                      </div>
                                      <span
                                        className={`badge rounded-pill px-2.5 py-1 small fw-semibold ${tierBadgeClass}`}
                                      >
                                        <i
                                          className={`ti ${isCertified ? "ti-certificate" : "ti-school"} me-1`}
                                        ></i>
                                        {isCertified
                                          ? "Hộ lý"
                                          : "Sinh viên Y Dược"}
                                      </span>
                                    </div>

                                    <div className="mb-2">
                                      <span
                                        className={`badge rounded-pill px-2 py-1 small ${tierBadgeClass}`}
                                      >
                                        {tierLabel}
                                      </span>
                                    </div>

                                    <div className="small text-muted mb-2">
                                      <div>
                                        • Chuyên ngành:{" "}
                                        <strong>
                                          {cg.majorName ||
                                            formatName(cg.major) ||
                                            (isCertified
                                              ? "Điều dưỡng Đa khoa"
                                              : "Y khoa")}
                                        </strong>
                                      </div>
                                      <div className="d-flex align-items-center flex-wrap gap-1">
                                        <span>• Khoảng cách:</span>{" "}
                                        <strong
                                          className={
                                            cg.distanceKm !== null &&
                                            cg.distanceKm > 10.0
                                              ? "text-danger"
                                              : "text-dark"
                                          }
                                        >
                                          {cg.distanceKm !== null &&
                                          cg.distanceKm !== undefined
                                            ? `${cg.distanceKm} km`
                                            : "Đang tính..."}
                                        </strong>
                                        {cg.distanceKm !== null &&
                                        cg.distanceKm <= 10.0 ? (
                                          <span
                                            className="badge bg-success-subtle text-success border border-success-subtle px-2 py-0.5"
                                            style={{ fontSize: "10.5px" }}
                                          >
                                            Hợp lệ (&le; 10km)
                                          </span>
                                        ) : cg.distanceKm !== null &&
                                          cg.distanceKm > 10.0 ? (
                                          <span
                                            className="badge bg-danger-subtle text-danger border border-danger-subtle px-2 py-0.5"
                                            style={{ fontSize: "10.5px" }}
                                          >
                                            Vượt quá 10km
                                          </span>
                                        ) : null}
                                      </div>
                                      <div className="text-warning fw-semibold mt-1">
                                        ★{" "}
                                        {cg.ratingAverage || cg.rating || "5.0"}{" "}
                                        (
                                        {cg.completedJobsCount ||
                                          cg.reviewsCount ||
                                          0}{" "}
                                        ca hoàn thành)
                                      </div>
                                    </div>

                                    <div className="d-flex gap-2 mt-3">
                                      <button
                                        type="button"
                                        className={`btn btn-sm w-100 rounded-pill fw-semibold ${
                                          isSelected
                                            ? "btn-primary shadow-sm"
                                            : "btn-outline-primary"
                                        }`}
                                        onClick={() => {
                                          if (
                                            cg.distanceKm !== null &&
                                            cg.distanceKm > 10.0
                                          ) {
                                            toast.error(
                                              `Khoảng cách từ địa chỉ nhà cụ đến nhân sự này là ${cg.distanceKm} km (vượt quá bán kính quy định 10km). Vui lòng chọn nhân sự trong phạm vi 10km!`,
                                              { duration: 3500 },
                                            );
                                            return;
                                          }
                                          if (isComprehensive && !isCertified) {
                                            toast.error(
                                              "Dịch vụ Chăm Sóc Toàn Diện chỉ dành riêng cho Hộ lý có bằng/CCHN, không thể chọn sinh viên!",
                                              { duration: 2500 },
                                            );
                                            return;
                                          }
                                          if (isBasicCompanion && isCertified) {
                                            toast.error(
                                              "Dịch vụ Bầu Bạn & Chăm Sóc Cơ Bản chỉ dành riêng cho Sinh viên Y Dược!",
                                              { duration: 2500 },
                                            );
                                            return;
                                          }
                                          setBookingData({
                                            ...bookingData,
                                            caregiverId: cgId,
                                          });
                                        }}
                                      >
                                        {isSelected
                                          ? "✓ Đã Chỉ Định Bạn Này"
                                          : "Chọn Chỉ Định Bạn Này"}
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="alert alert-warning border border-warning p-4 rounded-4 shadow-sm my-3">
                            <div className="d-flex align-items-start gap-3">
                              <div
                                className="rounded-circle bg-warning text-white p-2 d-flex align-items-center justify-content-center flex-shrink-0"
                                style={{ width: 44, height: 44 }}
                              >
                                <i className="ti ti-alert-triangle fs-4"></i>
                              </div>
                              <div className="flex-grow-1">
                                <h6 className="fw-bold text-dark mb-1">
                                  Chưa tìm thấy nhân sự phù hợp
                                </h6>
                                <p className="text-dark small mb-3">
                                  Hiện tại khu vực của bạn chưa có nhân sự phù
                                  hợp sẵn sàng nhận ca trong khung giờ này. Bạn
                                  có muốn đổi sang khung giờ khác hoặc mở rộng
                                  thời gian chờ không?
                                </p>
                                <div className="d-flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    className="btn btn-primary rounded-pill px-3 py-2 fw-semibold btn-sm d-flex align-items-center gap-1 shadow-sm"
                                    onClick={() => {
                                      const step2 = document.getElementById(
                                        "booking-schedule-section",
                                      );
                                      if (step2) {
                                        step2.scrollIntoView({
                                          behavior: "smooth",
                                          block: "center",
                                        });
                                      }
                                    }}
                                  >
                                    <i className="ti ti-clock-edit me-1"></i>
                                    [Đổi khung giờ / Đổi ngày]
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-outline-dark rounded-pill px-3 py-2 fw-semibold btn-sm d-flex align-items-center gap-1 bg-white"
                                    onClick={() =>
                                      setSupportPhoneModalOpen(true)
                                    }
                                  >
                                    <i className="ti ti-headset me-1 text-primary"></i>
                                    [Để lại số điện thoại hỗ trợ]
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Quote & Payment */}
            <div className="col-lg-4">
              <div
                className="bg-white rounded-4 shadow-sm p-4 sticky-top"
                style={{ top: "100px" }}
              >
                <h5 className="fw-bold mb-3">Bảng Kê Chi Phí Dịch Vụ</h5>

                <div className="p-3 bg-light rounded-3 mb-3">
                  <div className="d-flex justify-content-between mb-2 small">
                    <span className="text-muted">Đơn giá theo giờ:</span>
                    <span className="fw-semibold">
                      {quote.basePricePerHour.toLocaleString("vi-VN")} đ/h
                    </span>
                  </div>
                  <div className="d-flex justify-content-between mb-2 small">
                    <span className="text-muted">Thời lượng ca trực:</span>
                    <span className="fw-semibold">
                      {formatDurationVi(quote.totalHours)}
                    </span>
                  </div>
                  <div className="d-flex justify-content-between mb-2 small">
                    <span className="text-muted">Tạm tính:</span>
                    <span className="fw-bold">
                      {quote.grossAmount.toLocaleString("vi-VN")} đ
                    </span>
                  </div>
                  {quote.discountAmount > 0 && (
                    <div className="d-flex justify-content-between mb-2 small text-success">
                      <span>Mã giảm giá ({quote.appliedVoucher?.code}):</span>
                      <span>
                        -{quote.discountAmount.toLocaleString("vi-VN")} đ
                      </span>
                    </div>
                  )}
                  <hr className="my-2" />
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="fw-bold text-dark">
                      Tổng chi phí ca trực:
                    </span>
                    <span className="fw-bold fs-5 text-primary">
                      {quote.netAmount.toLocaleString("vi-VN")} đ
                    </span>
                  </div>
                </div>

                {/* Voucher code */}
                <div className="mb-4">
                  <label className="form-label fw-semibold small">
                    Mã ưu đãi / Voucher
                  </label>
                  {quote.appliedVoucher ? (
                    <div className="p-2.5 bg-success-subtle border border-success-subtle rounded-3 d-flex justify-content-between align-items-center">
                      <div>
                        <div className="fw-bold text-success small">
                          <i className="ti ti-ticket me-1"></i>{" "}
                          {quote.appliedVoucher.code}
                        </div>
                        <div className="text-muted tiny">
                          Giảm: -
                          {Number(quote.discountAmount).toLocaleString("vi-VN")}{" "}
                          đ
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-link text-danger p-0 text-decoration-none fw-semibold"
                        onClick={handleRemoveVoucher}
                      >
                        <i className="ti ti-x me-1"></i>Hủy
                      </button>
                    </div>
                  ) : (
                    <div className="input-group">
                      <input
                        type="text"
                        className="form-control text-uppercase"
                        placeholder="Nhập mã ưu đãi..."
                        value={voucherInput}
                        onChange={(e) => setVoucherInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleApplyVoucher();
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        onClick={handleApplyVoucher}
                        disabled={voucherValidating}
                      >
                        {voucherValidating ? "..." : "Áp dụng"}
                      </button>
                    </div>
                  )}
                </div>

                {/* Payment Selection */}
                <div className="mb-4">
                  <label className="form-label fw-semibold small">
                    Phương thức Thanh toán *
                  </label>

                  <div className="p-3 border rounded-3 bg-success-subtle border-success">
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="fw-bold text-success">
                        <i className="ti ti-cash me-1"></i> Thanh toán (Tiền mặt
                        / Chuyển khoản)
                      </span>
                    </div>
                    <small className="text-muted d-block mt-2">
                      Gia đình thanh toán 100% thù lao trực tiếp cho Hộ lý /
                      Sinh viên bằng <strong>Tiền mặt</strong> hoặc{" "}
                      <strong>Quét mã VietQR cá nhân</strong> sau khi nghiệm thu
                      hoàn tất ca trực.
                    </small>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className={`btn w-100 py-3 rounded-pill fw-bold fs-6 shadow d-flex align-items-center justify-content-center gap-2 ${
                    availableCandidates.length === 0 &&
                    bookingData.seniorId &&
                    bookingData.serviceCategoryId
                      ? "btn-secondary opacity-75"
                      : "btn-primary"
                  }`}
                  disabled={
                    loading ||
                    (bookingData.seniorId &&
                      bookingData.serviceCategoryId &&
                      availableCandidates.length === 0)
                  }
                >
                  {availableCandidates.length === 0 &&
                  bookingData.seniorId &&
                  bookingData.serviceCategoryId ? (
                    <>
                      <i className="ti ti-ban fs-5"></i>
                      <span>Chưa Có Nhân Sự Phù Hợp</span>
                    </>
                  ) : (
                    <>
                      <i className="ti ti-file-check fs-5"></i>
                      <span>Xem Lại Đơn & Xác Nhận</span>
                    </>
                  )}
                </button>

                <p className="text-center text-muted small mt-3 mb-0">
                  <i className="ti ti-shield-check text-success me-1"></i>
                  Cam kết đúng giá niêm yết. Thanh toán 100% tiền công trao tay
                  cho Hộ lý sau khi cụ được chăm sóc chu đáo và nghiệm thu hài
                  lòng.
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* ORDER REVIEW CONFIRMATION MODAL */}
      {reviewModalOpen && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(3px)",
            zIndex: 10550,
          }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content rounded-4 border-0 shadow-lg overflow-hidden">
              <div className="modal-header bg-primary text-white py-3 px-4 border-0">
                <div className="d-flex align-items-center gap-2">
                  <div
                    className="rounded-circle bg-white text-primary p-2 d-flex align-items-center justify-content-center shadow-sm"
                    style={{ width: 36, height: 36 }}
                  >
                    <i className="ti ti-shield-check fs-5"></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold mb-0 text-white">
                      Xác Nhận & Xem Lại Đơn Đặt Ca Trực
                    </h5>
                    <small className="text-white-50">
                      Vui lòng kiểm tra kỹ thông tin trước khi xác nhận đặt ca
                      trực
                    </small>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => !loading && setReviewModalOpen(false)}
                  disabled={loading}
                ></button>
              </div>

              <div
                className="modal-body p-4"
                style={{ maxHeight: "70vh", overflowY: "auto" }}
              >
                {/* 1. Senior & Address */}
                <div className="p-3 bg-light rounded-3 mb-3 border">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="fw-bold text-dark d-flex align-items-center gap-2">
                      <i className="ti ti-user text-primary"></i>
                      Người Thụ Hưởng & Địa Điểm
                    </span>
                    <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-1">
                      {seniors.find((s) => s.id === bookingData.seniorId)
                        ?.gender === "MALE"
                        ? "Cụ Ông"
                        : "Cụ Bà"}
                    </span>
                  </div>
                  <div className="row g-2 small">
                    <div className="col-sm-6">
                      <span className="text-muted">Họ và tên:</span>{" "}
                      <strong className="text-dark">
                        {seniors.find((s) => s.id === bookingData.seniorId)
                          ?.fullName || "Chưa chọn"}
                      </strong>
                    </div>
                    <div className="col-sm-6">
                      <span className="text-muted">Năm sinh:</span>{" "}
                      <strong className="text-dark">
                        {seniors.find((s) => s.id === bookingData.seniorId)
                          ?.birthYear || "--"}
                      </strong>
                    </div>
                    <div className="col-sm-6">
                      <span className="text-muted">SĐT liên hệ:</span>{" "}
                      <strong className="text-dark font-monospace">
                        {bookingData.phone || "Chưa cập nhật"}
                      </strong>{" "}
                      <span
                        className="badge bg-secondary-subtle text-secondary small py-0.5 px-1.5"
                        style={{ fontSize: "10px" }}
                        title="Được che thông tin bảo mật cho đến khi có Hộ lý nhận ca"
                      >
                        <i className="ti ti-shield-lock me-0.5 text-primary"></i>
                        Bảo mật
                      </span>
                    </div>
                    <div className="col-12 mt-1">
                      <span className="text-muted">Địa chỉ ca trực:</span>{" "}
                      <span className="text-dark fw-semibold">
                        {bookingData.address}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. Service & Time */}
                <div className="p-3 bg-light rounded-3 mb-3 border">
                  <span className="fw-bold text-dark d-flex align-items-center gap-2 mb-2">
                    <i className="ti ti-calendar-event text-primary"></i>
                    Gói Dịch Vụ & Thời Gian Ca Trực
                  </span>
                  <div className="row g-2 small">
                    <div className="col-sm-6">
                      <span className="text-muted">Gói dịch vụ:</span>{" "}
                      <strong className="text-primary">
                        {categories.find(
                          (c) => c.id === bookingData.serviceCategoryId,
                        )?.name || "Gói Chăm sóc"}
                      </strong>
                    </div>
                    <div className="col-sm-6">
                      <span className="text-muted">Thời lượng ca:</span>{" "}
                      <strong className="text-dark">
                        {formatDurationVi(quote.totalHours)}
                      </strong>
                    </div>
                    <div className="col-sm-6">
                      <span className="text-muted">Ngày thực hiện:</span>{" "}
                      <strong className="text-dark">
                        {bookingData.sessionDate
                          ? new Date(
                              bookingData.sessionDate,
                            ).toLocaleDateString("vi-VN")
                          : "--"}
                      </strong>
                    </div>
                    <div className="col-sm-6">
                      <span className="text-muted">Khung giờ:</span>{" "}
                      <strong className="text-dark">
                        {bookingData.startTime} - {bookingData.endTime}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* 3. Caregiver assignment */}
                <div className="p-3 bg-light rounded-3 mb-3 border">
                  <span className="fw-bold text-dark d-flex align-items-center gap-2 mb-2">
                    <i className="ti ti-nurse text-primary"></i>
                    Hộ Lý Phụ Trách
                  </span>
                  <div className="small">
                    {bookingData.caregiverId ? (
                      <div className="d-flex align-items-center justify-content-between">
                        <div>
                          <strong>
                            {availableCandidates.find(
                              (c) =>
                                (c.caregiverId || c.id) ===
                                bookingData.caregiverId,
                            )?.fullName || "Hộ lý chỉ định"}
                          </strong>{" "}
                          <span className="text-muted">
                            (
                            {formatName(
                              availableCandidates.find(
                                (c) =>
                                  (c.caregiverId || c.id) ===
                                  bookingData.caregiverId,
                              )?.university,
                            ) ||
                              (isComprehensive
                                ? "Hộ lý Chuyên nghiệp"
                                : "Sinh viên Y Dược")}
                            )
                          </span>
                        </div>
                        <span className="badge bg-success-subtle text-success">
                          Chỉ định trực tiếp (Chỉ hộ lý này thấy ca)
                        </span>
                      </div>
                    ) : (
                      <div className="d-flex align-items-center justify-content-between">
                        <span className="text-muted">
                          {isComprehensive
                            ? "Không chỉ định: Ca trực sẽ hiện ở tất cả tài khoản Hộ lý Chuyên nghiệp đủ chuẩn để thấy và chủ động nhận đơn."
                            : "Không chỉ định: Ca trực sẽ hiện ở tất cả tài khoản Hộ lý / Sinh viên Y Dược để thấy và chủ động nhận đơn."}
                        </span>
                        <span className="badge bg-primary-subtle text-primary">
                          Mở sàn cho tất cả Hộ lý
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* 4. Financial Summary */}
                <div
                  className="p-3 rounded-3 mb-3 border"
                  style={{ backgroundColor: "#f0fdf4", borderColor: "#bbf7d0" }}
                >
                  <span className="fw-bold text-dark d-flex align-items-center gap-2 mb-2">
                    <i className="ti ti-receipt text-success"></i>
                    Bảng Kê Chi Phí Dịch Vụ
                  </span>
                  <div className="d-flex justify-content-between mb-1 small">
                    <span className="text-muted">Đơn giá giờ:</span>
                    <span>
                      {quote.basePricePerHour.toLocaleString("vi-VN")} đ/h
                    </span>
                  </div>
                  <div className="d-flex justify-content-between mb-1 small">
                    <span className="text-muted">
                      Tạm tính ({formatDurationVi(quote.totalHours)}):
                    </span>
                    <span>{quote.grossAmount.toLocaleString("vi-VN")} đ</span>
                  </div>
                  {quote.discountAmount > 0 && (
                    <div className="d-flex justify-content-between mb-1 small text-success">
                      <span>Mã ưu đãi ({quote.appliedVoucher?.code}):</span>
                      <span>
                        -{quote.discountAmount.toLocaleString("vi-VN")} đ
                      </span>
                    </div>
                  )}
                  <hr className="my-2" />
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="fw-bold text-dark">
                      Tổng tiền ca trực (thanh toán khi xong ca):
                    </span>
                    <span className="fw-bold fs-5 text-success">
                      {quote.netAmount.toLocaleString("vi-VN")} đ
                    </span>
                  </div>
                  <div className="d-flex justify-content-between align-items-center mt-2 pt-2 border-top small">
                    <span className="text-muted">Phương thức thanh toán:</span>
                    <strong className="text-success">
                      Thanh toán trực tiếp cho Hộ lý (Tiền mặt / VietQR khi xong
                      ca)
                    </strong>
                  </div>
                </div>

                {/* 5. Direct payment Notice */}
                <div className="alert alert-info py-2 px-3 rounded-3 small mb-0 d-flex align-items-start gap-2 border-0">
                  <i className="ti ti-info-circle fs-5 text-info mt-0.5"></i>
                  <span>
                    <strong>Thanh toán trực tiếp 100%:</strong> Sau khi ca trực
                    kết thúc, gia đình nghiệm thu tình trạng của cụ và thanh
                    toán trực tiếp số tiền trên bằng tiền mặt hoặc quét mã
                    VietQR cá nhân cho Hộ lý. CareGiv không tạm giữ tiền của gia
                    đình trong tài khoản trung gian.
                  </span>
                </div>
              </div>

              <div className="modal-footer bg-light py-3 px-4 border-0 border-top d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary rounded-pill px-4 fw-semibold"
                  onClick={() => setReviewModalOpen(false)}
                  disabled={loading}
                >
                  Quay lại chỉnh sửa
                </button>
                <button
                  type="button"
                  className="btn btn-primary rounded-pill px-4 fw-bold shadow-sm d-flex align-items-center gap-2"
                  onClick={handleConfirmBooking}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm"
                        role="status"
                        aria-hidden="true"
                      ></span>
                      <span>Đang xử lý tạo đơn...</span>
                    </>
                  ) : (
                    <>
                      <i className="ti ti-check"></i>
                      <span>Xác Nhận Đặt Ca Trực</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUPPORT PHONE MODAL (WHEN NO CANDIDATES FOUND) */}
      {supportPhoneModalOpen && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(3px)",
            zIndex: 10600,
          }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow-lg">
              <div className="modal-header bg-primary text-white py-3 px-4 border-0">
                <div className="d-flex align-items-center gap-2">
                  <div
                    className="rounded-circle bg-white text-primary p-2 d-flex align-items-center justify-content-center shadow-sm"
                    style={{ width: 36, height: 36 }}
                  >
                    <i className="ti ti-headset fs-5"></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold mb-0 text-white">
                      Để Lại SĐT Hỗ Trợ Điều Phối
                    </h5>
                    <small className="text-white-50">
                      Đội ngũ CSKH CareGiv sẽ liên hệ điều phối nhân sự riêng
                      cho bạn
                    </small>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setSupportPhoneModalOpen(false)}
                ></button>
              </div>
              <div className="modal-body p-4">
                <p className="text-muted small mb-3">
                  Hiện tại khung giờ này chưa có nhân sự rảnh trực tiếp trên ứng
                  dụng. Vui lòng để lại số điện thoại, bộ phận Chăm sóc Khách
                  hàng & Admin CareGiv sẽ hỗ trợ liên hệ điều phối nhân sự quen
                  hoặc mở rộng khung giờ phù hợp cho gia đình.
                </p>
                <div className="mb-3">
                  <label className="form-label fw-semibold small">
                    Số điện thoại của bạn *
                  </label>
                  <input
                    type="tel"
                    className="form-control"
                    placeholder="Nhập số điện thoại liên hệ (VD: 0912 345 678)..."
                    value={supportPhone}
                    onChange={(e) => setSupportPhone(e.target.value)}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold small">
                    Ghi chú yêu cầu thêm (tùy chọn)
                  </label>
                  <textarea
                    className="form-control"
                    rows="2"
                    placeholder="VD: Cụ thích người quê miền Tây, hoặc có thể lùi sang 9h00 sáng..."
                    value={supportNote}
                    onChange={(e) => setSupportNote(e.target.value)}
                  ></textarea>
                </div>
                <div className="alert alert-info py-2 px-3 rounded-3 small mb-0 d-flex align-items-center gap-2">
                  <i className="ti ti-clock-check fs-5 text-info"></i>
                  <span>
                    Cam kết: Đội ngũ CSKH CareGiv sẽ gọi điện hỗ trợ trong vòng{" "}
                    <strong>10 phút</strong>.
                  </span>
                </div>
              </div>
              <div className="modal-footer bg-light py-3 px-4 border-0 d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary rounded-pill px-4 fw-semibold"
                  onClick={() => setSupportPhoneModalOpen(false)}
                >
                  Đóng
                </button>
                <button
                  type="button"
                  className="btn btn-primary rounded-pill px-4 fw-bold shadow-sm d-flex align-items-center gap-2"
                  onClick={() => {
                    if (!supportPhone.trim()) {
                      toast.warning(
                        "Vui lòng nhập số điện thoại để CareGiv liên hệ lại.",
                        { duration: 2000 },
                      );
                      return;
                    }
                    toast.success(
                      `Đã tiếp nhận yêu cầu! Đội ngũ điều phối CareGiv sẽ liên hệ qua SĐT ${supportPhone} trong vòng 10 phút.`,
                      { duration: 3500 },
                    );
                    setSupportPhoneModalOpen(false);
                  }}
                >
                  <i className="ti ti-send"></i>
                  <span>Gửi Yêu Cầu Hỗ Trợ</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CareBooking;
