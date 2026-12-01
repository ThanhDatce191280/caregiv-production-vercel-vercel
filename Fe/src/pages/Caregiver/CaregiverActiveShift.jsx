import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate, useLocation } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import { api } from "../../utils/api";
import toast from "../../utils/toast";
import {
  validateCheckInLocation,
  validateVitalSigns,
  validateMealAntiCheat,
} from "../../utils/validation";
import { sessionService } from "../../services/sessionService";
import { commerceService } from "../../services/commerceService";
import { getFullImageUrl } from "../../utils/imageUrl";
import { getStoredUser } from "../../utils/auth";
import { SessionChatModal } from "../../components/chat/SessionChatModal";

export function CaregiverActiveShift() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const sessionIdParam = searchParams.get("sessionId");

  const [loading, setLoading] = useState(true);
  const [noActiveShift, setNoActiveShift] = useState(false);
  const [shift, setShift] = useState(null);
  const [availableShifts, setAvailableShifts] = useState([]);
  const [showChatModal, setShowChatModal] = useState(false);

  const currentUser = getStoredUser() || {};
  const isCertifiedCaregiver =
    currentUser?.caregiverType === "CERTIFIED_CAREGIVER" ||
    currentUser?.contractType === "PROFESSIONAL" ||
    (Number(currentUser?.badgeTier) >= 5 &&
      currentUser?.caregiverType !== "STUDENT");
  const isStudent = !isCertifiedCaregiver;

  // Step 1: Check-in
  const [selfieFile, setSelfieFile] = useState(null);
  const [checkInError, setCheckInError] = useState("");

  // Step 2: Tasks Checklist
  const [tasks, setTasks] = useState([]);

  // Step 3: Vitals
  const [vitals, setVitals] = useState({
    systolicBp: "",
    diastolicBp: "",
    heartRateBpm: "",
    spo2Percent: "",
    bloodGlucoseMgDl: "",
    bodyTempCelsius: "",
    notes: "",
  });
  const [vitalsErrors, setVitalsErrors] = useState({});
  const [vitalsWarnings, setVitalsWarnings] = useState([]);

  // Step 4: Meal Anti-Cheat
  const [beforeMealTime, setBeforeMealTime] = useState(null);
  const [beforeMealPhoto, setBeforeMealPhoto] = useState(null);
  const [beforeMealPhotoPreview, setBeforeMealPhotoPreview] = useState(null);
  const [afterMealPhoto, setAfterMealPhoto] = useState(null);
  const [afterMealPhotoPreview, setAfterMealPhotoPreview] = useState(null);
  const [mealNotes, setMealNotes] = useState("");

  // Step 4: Nhật Ký Hoạt Động Người Cao Tuổi (Ảnh & Video theo thời gian thực)
  const [activityCategory, setActivityCategory] = useState("Bữa ăn dinh dưỡng");
  const [activityNote, setActivityNote] = useState("");
  const [activityMediaFile, setActivityMediaFile] = useState(null);
  const [activityMediaPreview, setActivityMediaPreview] = useState(null);
  const [activityIsVideo, setActivityIsVideo] = useState(false);
  const [careLogsList, setCareLogsList] = useState([]);

  // Step 5: Commerce & Affiliate Supplies (B2B Local Dispatch & TMĐT Combos)
  const [proposals, setProposals] = useState([]);
  const [urgentSuppliesCatalog, setUrgentSuppliesCatalog] = useState([]);
  const [affiliateCombosCatalog, setAffiliateCombosCatalog] = useState([]);

  // Modals
  const [urgentModalOpen, setUrgentModalOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [urgentQty, setUrgentQty] = useState(1);
  const [urgentNote, setUrgentNote] = useState("");
  const [urgentProofPhoto, setUrgentProofPhoto] = useState(null);

  const [comboModalOpen, setComboModalOpen] = useState(false);
  const [selectedComboId, setSelectedComboId] = useState("");
  const [comboNote, setComboNote] = useState("");

  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [selectedProposalForReceipt, setSelectedProposalForReceipt] =
    useState(null);
  const [receiptPhoto, setReceiptPhoto] = useState(null);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  useEffect(() => {
    // Dynamic vitals warnings check
    const res = validateVitalSigns(vitals);
    setVitalsWarnings(res.abnormalWarnings || []);
  }, [vitals]);

  useEffect(() => {
    loadSession();
  }, [sessionIdParam, location.key]);

  const resetShiftState = () => {
    setShift(null);
    setTasks([]);
    setVitals({
      systolicBp: "",
      diastolicBp: "",
      heartRateBpm: "",
      spo2Percent: "",
      bloodGlucoseMgDl: "",
      bodyTempCelsius: "",
      notes: "",
    });
    setVitalsErrors({});
    setVitalsWarnings([]);
    setBeforeMealTime(null);
    setBeforeMealPhoto(null);
    setBeforeMealPhotoPreview(null);
    setAfterMealPhoto(null);
    setAfterMealPhotoPreview(null);
    setMealNotes("");
    setActivityCategory("Bữa ăn dinh dưỡng");
    setActivityNote("");
    setActivityMediaFile(null);
    setActivityMediaPreview(null);
    setActivityIsVideo(false);
    setCareLogsList([]);
    setProposals([]);
    setSelfieFile(null);
    setCheckInError("");
  };

  const loadSession = async () => {
    setLoading(true);
    setNoActiveShift(false);
    resetShiftState();
    try {
      // Tải tất cả các ca trực đang hoạt động để làm danh sách chuyển đổi ca
      const sessionsRes = await sessionService
        .getMySessions()
        .catch(() => []);
      const list = Array.isArray(sessionsRes)
        ? sessionsRes
        : sessionsRes?.content || [];
      const now = new Date();
      const nowMs = now.getTime();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const todayEnd = todayStart + 24 * 3600 * 1000;

      const activeShifts = list.filter((s) => {
        if (!["IN_PROGRESS", "CONFIRMED", "PENDING_CHECKIN", "LATE_CONFIRMED", "ASSIGNED", "PENDING_APPROVAL"].includes(s.status)) return false;

        let startMs = s.scheduledStartTime ? new Date(s.scheduledStartTime).getTime() : 0;
        let endMs = s.scheduledEndTime ? new Date(s.scheduledEndTime).getTime() : 0;
        if (!endMs && startMs) endMs = startMs + 4 * 3600 * 1000;

        // 1. Quá giờ kết thúc -> không còn là ca trực hiện tại
        if (endMs && endMs <= nowMs) return false;

        // 2. Ca của các ngày trong quá khứ (ví dụ 23/11 mà hôm nay 24/11) -> loại bỏ
        if (startMs && startMs < todayStart) return false;

        // 3. Nếu chưa IN_PROGRESS -> chỉ nhận ca của HÔM NAY
        if (s.status !== "IN_PROGRESS") {
          if (startMs && startMs > todayEnd) return false;
        }

        return true;
      });
      setAvailableShifts(activeShifts);

      let targetId = sessionIdParam;
      if (!targetId) {
        // Ưu tiên: ca IN_PROGRESS -> ca CONFIRMED/ASSIGNED hợp lệ gần thời điểm hiện tại nhất
        const inProgress = activeShifts.find((s) => s.status === "IN_PROGRESS");
        const upcomingConfirmed = activeShifts
          .filter((s) => s.status === "CONFIRMED" || s.status === "ASSIGNED")
          .sort((a, b) => {
            const timeA = new Date(a.scheduledStartTime || 0).getTime();
            const timeB = new Date(b.scheduledStartTime || 0).getTime();
            return timeA - timeB;
          })[0];
        const pendingApproval = activeShifts.find(
          (s) => s.status === "PENDING_APPROVAL",
        );

        const active = inProgress || upcomingConfirmed || pendingApproval || activeShifts[0];

        if (active && active.id) {
          targetId = active.id;
        } else {
          setShift(null);
          setNoActiveShift(true);
          setLoading(false);
          return;
        }
      }

      const success = await fetchShiftDetails(targetId);
      if (success) {
        await fetchCommerceData(targetId);
      } else {
        setShift(null);
        setNoActiveShift(true);
      }
    } catch (err) {
      console.error("Lỗi khi tải thông tin ca trực:", err);
      setShift(null);
      setNoActiveShift(true);
    } finally {
      setLoading(false);
    }
  };

  const fetchShiftDetails = async (targetId) => {
    try {
      const res = await sessionService
        .getSessionDetails(targetId)
        .catch(() => null);
      if (res && (res.session || res.id)) {
        const s = res.session || res;

        // If navigated directly without a specific query param, do not render expired or completed/cancelled shifts as active
        if (!sessionIdParam) {
          const endMs = s.scheduledEndTime ? new Date(s.scheduledEndTime).getTime() : 0;
          if (endMs && endMs < Date.now()) {
            setShift(null);
            setNoActiveShift(true);
            return false;
          }
          if (["COMPLETED", "CANCELLED", "MISSED", "CANCELLED_NO_SHOW"].includes(s.status)) {
            setShift(null);
            setNoActiveShift(true);
            return false;
          }
        }

        const senior = res.senior || s.senior || {};
        const cat = res.category || s.serviceCategory || {};
        const startTimeStr = s.scheduledStartTime
          ? new Date(s.scheduledStartTime).toLocaleTimeString("vi-VN", {
              hour: "2-digit",
              minute: "2-digit",
            })
          : "08:00";
        const endTimeStr = s.scheduledEndTime
          ? new Date(s.scheduledEndTime).toLocaleTimeString("vi-VN", {
              hour: "2-digit",
              minute: "2-digit",
            })
          : "12:00";

        const price = s.totalPrice || s.grossAmount || 280000;
        const bBin = res.bankBin || s.bankBin || "970436";
        const bNum =
          res.bankAccountNumber || s.bankAccountNumber || "0123456789";
        const bName = res.bankAccountName || s.bankAccountName || "LE THI MAI";
        const bankName = res.bankName || s.bankName || "Vietcombank";
        const vQr =
          res.vietQrUrl ||
          s.vietQrUrl ||
          `https://img.vietqr.io/image/${bBin}-${bNum}-compact2.png?amount=${price}&addInfo=CAREGIV_${(s.id || targetId).substring(0, 8).toUpperCase()}&accountName=${encodeURIComponent(bName)}`;

        const sessionDateFormatted = s.scheduledStartTime
          ? new Date(s.scheduledStartTime).toLocaleDateString("vi-VN")
          : s.sessionDate || new Date().toLocaleDateString("vi-VN");

        setShift({
          id: s.id || targetId,
          seniorId: senior.id,
          seniorName: senior.fullName || "Người cao tuổi",
          seniorAvatar:
            senior.avatarUrl || senior.photoUrl || s.seniorAvatar || "",
          address: senior.addressFull || senior.address || "Địa chỉ theo hồ sơ",
          serviceCategoryName: cat.name || "Dịch vụ Chăm sóc",
          startTime: startTimeStr,
          endTime: endTimeStr,
          sessionDate: sessionDateFormatted,
          status: s.status || "CONFIRMED",
          isCheckedIn: !!s.actualCheckinTime || s.status === "IN_PROGRESS",
          checkInTime: s.actualCheckinTime
            ? new Date(s.actualCheckinTime).toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              })
            : null,
          distanceMeters: 25,
          totalPrice: price,
          bankBin: bBin,
          bankAccountNumber: bNum,
          bankAccountName: bName,
          bankName: bankName,
          vietQrUrl: vQr,
        });

        // Load tasks
        if (Array.isArray(res.tasks) && res.tasks.length > 0) {
          setTasks(
            res.tasks.map((t) => ({
              id: t.id,
              name: t.taskName || t.name,
              completed: !!t.isCompleted,
            })),
          );
        } else {
          setTasks([]);
        }

        // Load vitals (take latest recorded if available)
        if (Array.isArray(res.vitals) && res.vitals.length > 0) {
          const latest = res.vitals[res.vitals.length - 1];
          setVitals({
            systolicBp:
              latest.systolicBp != null ? String(latest.systolicBp) : "",
            diastolicBp:
              latest.diastolicBp != null ? String(latest.diastolicBp) : "",
            heartRateBpm:
              latest.heartRateBpm != null ? String(latest.heartRateBpm) : "",
            spo2Percent:
              latest.spo2Percent != null ? String(latest.spo2Percent) : "",
            bloodGlucoseMgDl:
              latest.bloodGlucoseMgDl != null
                ? String(latest.bloodGlucoseMgDl)
                : "",
            bodyTempCelsius:
              latest.bodyTempCelsius != null
                ? String(latest.bodyTempCelsius)
                : "",
            notes: latest.clinicalNotes || latest.notes || "",
          });
        }

        // Check care logs & activities
        if (Array.isArray(res.careLogs)) {
          setCareLogsList(res.careLogs);
          const mealBefore = res.careLogs.find(
            (l) => l.logType === "MEAL_BEFORE",
          );
          if (mealBefore) {
            setBeforeMealTime(mealBefore.loggedAt || mealBefore.createdAt);
            if (mealBefore.photoUrl) {
              setBeforeMealPhotoPreview(getFullImageUrl(mealBefore.photoUrl));
            }
          }
          const mealAfter = res.careLogs.find(
            (l) => l.logType === "MEAL_AFTER",
          );
          if (mealAfter && mealAfter.photoUrl) {
            setAfterMealPhotoPreview(getFullImageUrl(mealAfter.photoUrl));
          }
        }
        return true;
      } else {
        setShift(null);
        setNoActiveShift(true);
        return false;
      }
    } catch (e) {
      console.error("Lỗi khi tải chi tiết ca trực:", e);
      setShift(null);
      setNoActiveShift(true);
      return false;
    }
  };

  const fetchCommerceData = async (targetId) => {
    try {
      const [suppliesRes, combosRes, proposalsRes] = await Promise.allSettled([
        commerceService.getUrgentProducts("ALL"),
        commerceService.getAffiliateCombos("ALL"),
        commerceService.getSessionProposals(targetId),
      ]);
      if (
        suppliesRes.status === "fulfilled" &&
        Array.isArray(suppliesRes.value)
      ) {
        setUrgentSuppliesCatalog(suppliesRes.value);
        if (suppliesRes.value.length > 0)
          setSelectedProductId(suppliesRes.value[0].id);
      }
      if (combosRes.status === "fulfilled" && Array.isArray(combosRes.value)) {
        setAffiliateCombosCatalog(combosRes.value);
        if (combosRes.value.length > 0)
          setSelectedComboId(combosRes.value[0].id);
      }
      if (
        proposalsRes.status === "fulfilled" &&
        Array.isArray(proposalsRes.value)
      ) {
        setProposals(proposalsRes.value);
      }
    } catch (e) {
      console.error("Error fetching commerce data:", e);
    }
  };

  const handleCheckIn = async (e) => {
    e.preventDefault();
    setCheckInError("");

    // BR-CG04.2: Chỉ được check-in trước tối đa 15 phút so với giờ bắt đầu
    if (shift?.scheduledStartTime) {
      const scheduledStart = new Date(shift.scheduledStartTime);
      const earlyWindow = new Date(scheduledStart.getTime() - 15 * 60 * 1000);
      const now = new Date();
      if (now < earlyWindow) {
        const msg = `Chưa đến thời điểm điểm danh. Theo BR-CG04.2, bạn chỉ có thể điểm danh trước tối đa 15 phút (từ ${earlyWindow.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}).`;
        setCheckInError(msg);
        toast.warning(msg, { duration: 3000 });
        return;
      }
    }

    const distanceValidation = validateCheckInLocation({
      distanceMeters: shift?.distanceMeters || 0,
      maxAllowedMeters: 150,
    });

    if (!distanceValidation.isValid) {
      setCheckInError(distanceValidation.message);
      toast.error(distanceValidation.message, { duration: 1500 });
      return;
    }

    if (!selfieFile) {
      setCheckInError("Bắt buộc chụp ảnh Selfie cửa nhà để xác thực check-in.");
      toast.error("Bắt buộc chụp ảnh Selfie cửa nhà!", { duration: 1500 });
      return;
    }

    try {
      setLoading(true);
      let lat = 10.762622;
      let lng = 106.682312;

      if (navigator.geolocation) {
        try {
          const pos = await new Promise((res, rej) => {
            navigator.geolocation.getCurrentPosition(res, rej, {
              timeout: 8000,
            });
          });
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
        } catch (geoErr) {
          console.warn(
            "Không lấy được tọa độ GPS tự động, sử dụng mặc định:",
            geoErr,
          );
        }
      }

      await sessionService.checkIn(shift.id, lat, lng, selfieFile);
      setShift((prev) => ({
        ...prev,
        isCheckedIn: true,
        checkInTime: new Date().toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        status: "IN_PROGRESS",
      }));
      toast.success(
        "Check-in vị trí & ảnh thành công! Bắt đầu tính giờ ca trực.",
        { duration: 1500 },
      );
    } catch (err) {
      toast.error(err.message || "Lỗi check-in.", { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTask = async (taskId) => {
    // BR: Bắt buộc phải check-in mới được tích chọn nhiệm vụ
    if (shift?.status !== "IN_PROGRESS" && !shift?.checkedIn) {
      toast.warning(
        "Bạn cần Điểm danh (Check-in) trước khi thực hiện và tích chọn nhiệm vụ!",
        {
          duration: 2500,
        },
      );
      return;
    }

    const currentTask = tasks.find((t) => t.id === taskId);
    if (!currentTask) return;
    const nextCompleted = !currentTask.completed;

    // Optimistically update
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, completed: nextCompleted } : t,
      ),
    );

    try {
      await sessionService.completeTask(shift.id, taskId, nextCompleted);
      toast.success(
        nextCompleted
          ? "Đã đánh dấu hoàn thành nhiệm vụ."
          : "Đã hủy đánh dấu hoàn thành.",
        { duration: 1500 },
      );
    } catch (e) {
      // Revert if error
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId ? { ...t, completed: !nextCompleted } : t,
        ),
      );
      toast.error(
        e?.response?.data?.message || "Lỗi khi cập nhật trạng thái nhiệm vụ.",
      );
    }
  };

  const handleSaveVitals = async (e) => {
    e.preventDefault();
    setVitalsErrors({});

    const validation = validateVitalSigns(vitals);
    if (!validation.isValid) {
      setVitalsErrors(validation.errors);
      toast.error("Thông số sinh hiệu không hợp lệ, vui lòng kiểm tra lại.", {
        duration: 1500,
      });
      return;
    }

    if (validation.isAbnormal) {
      toast.warning(
        `Cảnh báo sinh hiệu bất thường: ${validation.abnormalWarnings.join(", ")}`,
        { duration: 1500 },
      );
    }

    try {
      setLoading(true);
      await sessionService.recordVitals(shift.id, vitals);
      toast.success("Lưu nhật ký sinh hiệu lâm sàng thành công!", {
        duration: 1500,
      });
    } catch (err) {
      toast.error("Lỗi lưu sinh hiệu.", { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  const handleAddActivityLog = async (e) => {
    e?.preventDefault?.();
    if (!shift?.id) return;
    if (!shift?.isCheckedIn && shift?.status !== "IN_PROGRESS") {
      toast.warning(
        "Vui lòng Check-in điểm danh ca trực trước khi ghi nhận nhật ký hoạt động!",
        { duration: 2500 },
      );
      return;
    }
    if (!activityMediaFile && !activityNote.trim()) {
      toast.warning(
        "Vui lòng chọn ảnh/video hoặc nhập nội dung ghi chú hoạt động của cụ!",
        { duration: 2000 },
      );
      return;
    }

    try {
      setLoading(true);
      const res = await sessionService.recordCareLog(shift.id, {
        logType: activityCategory,
        description:
          activityNote.trim() || `Ghi nhận hoạt động: ${activityCategory}`,
        logPhoto: activityMediaFile,
      });

      toast.success("Đã ghi nhận nhật ký hoạt động của cụ thành công!", {
        duration: 2500,
      });
      const newLog = {
        id: res?.id || Date.now(),
        logType: activityCategory,
        description:
          activityNote.trim() || `Ghi nhận hoạt động: ${activityCategory}`,
        photoUrls:
          res?.photoUrls ||
          (activityMediaPreview ? [activityMediaPreview] : []),
        photoUrl: res?.photoUrl || activityMediaPreview || null,
        loggedAt: new Date().toISOString(),
      };
      setCareLogsList((prev) => [newLog, ...prev]);
      setActivityNote("");
      setActivityMediaFile(null);
      setActivityMediaPreview(null);
      setActivityIsVideo(false);
    } catch (err) {
      toast.error(err.message || "Lỗi ghi nhận nhật ký hoạt động.", {
        duration: 2000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUploadMealBefore = async (e) => {
    e.preventDefault();
    if (!beforeMealPhoto) {
      toast.warning("Vui lòng chụp hoặc chọn ảnh mâm cơm trước khi ăn.");
      return;
    }

    try {
      setLoading(true);
      await sessionService.recordCareLog(shift.id, {
        logType: "MEAL_BEFORE",
        description: mealNotes || "Mâm cơm chuẩn bị trước khi ăn",
        logPhoto: beforeMealPhoto,
      });
      const nowIso = new Date().toISOString();
      setBeforeMealTime(nowIso);
      setBeforeMealPhotoPreview(URL.createObjectURL(beforeMealPhoto));
      toast.success(
        "Đã ghi nhận ảnh mâm cơm trước khi ăn! Bắt đầu đếm thời gian dùng bữa (tối thiểu 20 phút).",
        {
          duration: 2500,
        },
      );
    } catch (err) {
      toast.error("Lỗi tải ảnh mâm cơm trước ăn.", { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  const handleUploadMealAfter = async (e) => {
    e.preventDefault();

    if (!beforeMealTime) {
      toast.warning("Vui lòng ghi nhận ảnh mâm cơm TRƯỚC khi ăn trước!");
      return;
    }

    const now = new Date().toISOString();
    const antiCheat = validateMealAntiCheat({
      beforeTime: beforeMealTime,
      afterTime: now,
      minDiffMinutes: 20,
    });

    if (!antiCheat.isValid) {
      toast.error(antiCheat.message, { duration: 2500 });
      return;
    }

    if (!afterMealPhoto) {
      toast.warning("Vui lòng chụp ảnh khay cơm sau bữa ăn.", {
        duration: 1500,
      });
      return;
    }

    try {
      setLoading(true);
      await sessionService.recordCareLog(shift.id, {
        logType: "MEAL_AFTER",
        description: mealNotes || "Cụ đã dùng bữa hoàn tất",
        logPhoto: afterMealPhoto,
      });
      setAfterMealPhotoPreview(URL.createObjectURL(afterMealPhoto));
      toast.success("Xác thực mâm cơm chuẩn 20 phút thành công!", {
        duration: 1500,
      });
    } catch (err) {
      toast.error("Lỗi tải ảnh mâm cơm.", { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenUrgentModal = () => {
    if (!shift?.isCheckedIn && shift?.status !== "IN_PROGRESS") {
      toast.warning(
        "BR-COM01.1: Bạn chỉ được tạo đề xuất vật tư khi ca trực đang ở trạng thái IN_PROGRESS (đã Check-in hợp lệ).",
        { duration: 2000 },
      );
      return;
    }
    setUrgentModalOpen(true);
  };

  const handleSendUrgentProposal = async (e) => {
    e.preventDefault();
    if (!selectedProductId) {
      toast.error("Vui lòng chọn sản phẩm y tế.");
      return;
    }
    try {
      setLoading(true);
      let proofUrl = null;
      if (urgentProofPhoto) {
        const uploadData = new FormData();
        uploadData.append("file", urgentProofPhoto);
        const upRes = await api
          .upload("/api/upload", uploadData)
          .catch(() => null);
        if (upRes?.url) proofUrl = upRes.url;
      }

      await commerceService.proposeUrgentSupplies(shift.id, {
        productId: Number(selectedProductId),
        quantity: Number(urgentQty),
        note: urgentNote,
        proofImageUrl: proofUrl,
      });
      toast.success("Đã gửi đề xuất 1-Click đến gia đình!", { duration: 1500 });
      setUrgentModalOpen(false);
      setUrgentNote("");
      setUrgentProofPhoto(null);
      fetchCommerceData(shift.id);
    } catch (err) {
      toast.error(err.message || "Lỗi gửi đề xuất.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendComboProposal = async (e) => {
    e.preventDefault();
    if (!selectedComboId) {
      toast.error("Vui lòng chọn combo định kỳ.");
      return;
    }
    try {
      setLoading(true);
      await commerceService.proposeAffiliateCombo(shift.id, {
        combo_catalog_id: Number(selectedComboId),
        senior_id: shift.seniorId,
        note: comboNote,
      });
      toast.success("Đã gửi gợi ý combo tiết kiệm đến điện thoại khách hàng!", {
        duration: 1500,
      });
      setComboModalOpen(false);
      setComboNote("");
      fetchCommerceData(shift.id);
    } catch (err) {
      toast.error(err.message || "Lỗi gửi gợi ý combo.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReceipt = async (e) => {
    e.preventDefault();
    if (!selectedProposalForReceipt) return;
    try {
      setLoading(true);
      let proofUrl = null;
      if (receiptPhoto) {
        const uploadData = new FormData();
        uploadData.append("file", receiptPhoto);
        const upRes = await api
          .upload("/api/upload", uploadData)
          .catch(() => null);
        if (upRes?.url) proofUrl = upRes.url;
      }

      await commerceService.completeUrgentDelivery(
        shift.id,
        selectedProposalForReceipt.id,
        proofUrl,
      );
      toast.success("Đã nghiệm thu gói hàng tại nhà cụ thành công!", {
        duration: 1500,
      });
      setReceiptModalOpen(false);
      setReceiptPhoto(null);
      fetchCommerceData(shift.id);
    } catch (err) {
      toast.error(err.message || "Lỗi nghiệm thu.");
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOut = async () => {
    if (
      !window.confirm(
        "Bạn có chắc chắn muốn hoàn thành ca trực và nộp báo cáo cho gia đình?",
      )
    ) {
      return;
    }

    try {
      setLoading(true);
      await sessionService.checkOut(shift.id);
      setShift((prev) => ({ ...prev, status: "PENDING_PAYMENT" }));
      setQrModalOpen(true);
      toast.success(
        "Hoàn thành ca trực! Vui lòng đưa mã VietQR cho Khách hàng quét thanh toán trực tiếp 100%.",
        { duration: 3500 },
      );
    } catch (err) {
      toast.error(err.message || "Lỗi kết thúc ca.", { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPaymentReceived = async () => {
    try {
      setLoading(true);
      await sessionService.confirmPayment(shift.id);
      setShift((prev) => ({ ...prev, status: "COMPLETED" }));
      setQrModalOpen(false);
      toast.success(
        "Xác nhận đã nhận đủ tiền thành công! Ca trực đã hoàn tất trọn vẹn.",
        { duration: 3500 },
      );
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || "Lỗi xác nhận thanh toán.",
        { duration: 3000 },
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReportPaymentDispute = async () => {
    const reason = window.prompt(
      "Nhập lý do khách chưa thanh toán (hoặc bấm OK để báo cáo):",
      "Khách chưa thanh toán thù lao hoặc app ngân hàng lỗi",
    );
    if (reason === null) return;

    try {
      setLoading(true);
      await sessionService.reportPaymentDispute(shift.id, reason);
      setShift((prev) => ({ ...prev, status: "PAYMENT_DISPUTE" }));
      setQrModalOpen(false);
      toast.error(
        "Đã kích hoạt còi cảnh báo thanh toán lên Ban Quản Trị để can thiệp hỗ trợ thu hồi công nợ cho bạn!",
        { duration: 5000 },
      );
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || "Lỗi báo cáo sự cố.",
        { duration: 3000 },
      );
    } finally {
      setLoading(false);
    }
  };

  if (!loading && (noActiveShift || !shift)) {
    return (
      <div className="bg-light min-vh-100 pb-5">
        <div className="container mw-1685 pt-5">
          <div
            className="card shadow-sm border-0 rounded-4 p-5 text-center bg-white mx-auto"
            style={{ maxWidth: 640 }}
          >
            <div className="text-primary mb-3">
              <i
                className="ti ti-calendar-off"
                style={{ fontSize: "3.5rem" }}
              ></i>
            </div>
            <h4 className="fw-bold mb-2">
              Không Có Ca Trực Nào Đang Hoạt Động
            </h4>
            <p className="text-muted mb-4">
              Bạn chưa có ca trực nào đang diễn ra hoặc được phân công tại thời
              điểm này. Hãy truy cập Sàn Việc Làm để nhận ca trực mới!
            </p>
            <div className="d-flex justify-content-center gap-3">
              <button
                className="btn btn-outline-secondary rounded-pill px-4"
                onClick={() => navigate(ROUTES.CAREGIVER_DASHBOARD)}
              >
                Về Bảng Điều Khiển
              </button>
              <button
                className="btn btn-primary rounded-pill px-4"
                onClick={() => navigate(ROUTES.CAREGIVER_JOB_BOARD)}
              >
                <i className="ti ti-briefcase me-1"></i> Đến Sàn Việc Làm
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-light min-vh-100 pb-5">
      <div className="container mw-1685 pt-3">
        {/* Header Shift Info */}
        <div className="bg-white p-4 rounded-4 shadow-sm mb-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div className="d-flex align-items-center gap-3">
            <img
              src={
                shift?.seniorAvatar ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(
                  shift?.seniorName || "Cụ",
                )}&background=fde047&color=713f12&bold=true`
              }
              alt={shift?.seniorName}
              className="rounded-circle object-fit-cover shadow-xs border flex-shrink-0"
              style={{ width: "56px", height: "56px" }}
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                  shift?.seniorName || "Cụ",
                )}&background=fde047&color=713f12&bold=true`;
              }}
            />
            <div>
              <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                <span className="badge bg-primary px-3 py-1">
                  Không Gian Làm Việc Trực Tuyến
                </span>
                {availableShifts.length > 1 && (
                  <div className="d-flex align-items-center gap-1.5 ms-2">
                    <span className="small text-muted fw-semibold">Đổi ca trực:</span>
                    <select
                      className="form-select form-select-sm rounded-pill border-primary bg-primary-subtle text-primary fw-bold"
                      style={{ maxWidth: "340px", fontSize: "0.82rem" }}
                      value={shift?.id || ""}
                      onChange={(e) => {
                        if (e.target.value) {
                          navigate(`${ROUTES.CAREGIVER_ACTIVE_SHIFT}?sessionId=${e.target.value}`);
                        }
                      }}
                    >
                      {availableShifts.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.senior?.fullName || s.seniorName || "Cụ"} ({s.scheduledStartTime ? new Date(s.scheduledStartTime).toLocaleDateString("vi-VN") : "Hôm nay"}) - {s.status === "IN_PROGRESS" ? "Đang trực" : s.status === "PENDING_APPROVAL" ? "Chờ duyệt" : "Đã nhận"}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <h3 className="fw-bold mb-1">
                {shift?.seniorName || "Người cao tuổi"} —{" "}
                {shift?.serviceCategoryName || "Dịch vụ"}
              </h3>
              <p className="text-muted small mb-0">
                <i className="ti ti-map-pin text-danger me-1"></i>{" "}
                {shift?.address || "Địa chỉ"} |{" "}
                <i className="ti ti-calendar text-primary me-1"></i> Ngày:{" "}
                <strong>{shift?.sessionDate || "Hôm nay"}</strong> | Khung giờ:{" "}
                <strong>
                  {shift?.startTime || "--:--"} - {shift?.endTime || "--:--"}
                </strong>
              </p>
            </div>
          </div>

          <div className="d-flex align-items-center gap-3">
            <button
              type="button"
              className="btn btn-outline-primary rounded-pill px-3 py-2 fw-semibold d-flex align-items-center gap-1.5 shadow-sm"
              onClick={() => setShowChatModal(true)}
            >
              <i className="ti ti-messages fs-5"></i>
              <span>Nhắn Tin</span>
            </button>
            {shift?.status === "PENDING_APPROVAL" ? (
              <div className="d-flex align-items-center gap-2">
                <span className="badge bg-warning text-dark px-3 py-2.5 fs-6 rounded-pill">
                  Đã Hoàn Thành — Chờ Thu Tiền & Duyệt
                </span>
                <button
                  className="btn btn-success rounded-pill px-3 py-2 fw-bold shadow-sm d-flex align-items-center gap-1.5"
                  onClick={() => setQrModalOpen(true)}
                >
                  <i className="ti ti-qrcode fs-5"></i>
                  <span>Hiện Mã VietQR Thu Tiền</span>
                </button>
              </div>
            ) : shift?.status === "COMPLETED" ? (
              <div className="d-flex align-items-center gap-2">
                <span className="badge bg-success text-white px-3 py-2.5 fs-6 rounded-pill">
                  Ca Trực Đã Kết Thúc & Nghiệm Thu
                </span>
                <button
                  className="btn btn-outline-success rounded-pill px-3 py-2 fw-semibold btn-sm d-flex align-items-center gap-1"
                  onClick={() => setQrModalOpen(true)}
                >
                  <i className="ti ti-qrcode"></i>
                  <span>Xem Lại Mã VietQR</span>
                </button>
              </div>
            ) : shift?.status === "CANCELLED" ? (
              <span className="badge bg-danger text-white px-4 py-3 fs-6 rounded-pill">
                Ca Trực Đã Bị Hủy
              </span>
            ) : (
              <button
                className="btn btn-danger rounded-pill px-4 py-2 fw-bold shadow-sm"
                onClick={handleCheckOut}
                disabled={loading}
              >
                <i className="ti ti-flag me-1"></i> Kết thúc ca trực
              </button>
            )}
          </div>
        </div>

        {shift?.status === "PENDING_APPROVAL" && (
          <div className="alert alert-success border-success border-2 shadow-sm mb-4 d-flex align-items-center justify-content-between p-3 rounded-4">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-circle bg-success text-white p-2 d-flex align-items-center justify-content-center"
                style={{ width: 44, height: 44 }}
              >
                <i className="ti ti-qrcode fs-3"></i>
              </div>
              <div>
                <strong className="text-success fs-6">
                  Ca trực đã hoàn thành! Thu tiền trực tiếp 100% từ Khách hàng.
                </strong>
                <p className="text-muted small mb-0">
                  Gia đình có thể trả Tiền mặt hoặc Quét mã VietQR động để
                  chuyển khoản thẳng 100% vào tài khoản của bạn ngay lập tức.
                </p>
              </div>
            </div>
            <button
              className="btn btn-success rounded-pill px-4 py-2 fw-bold shadow-sm d-flex align-items-center gap-2"
              onClick={() => setQrModalOpen(true)}
            >
              <i className="ti ti-qrcode fs-5"></i>
              <span>Mở Mã VietQR Thu Tiền</span>
            </button>
          </div>
        )}

        {(shift?.status === "COMPLETED" || shift?.status === "CANCELLED") && (
          <div className="alert alert-secondary border-0 shadow-sm mb-4 d-flex align-items-center gap-3 p-3 rounded-4">
            <i className="ti ti-info-circle fs-3 text-secondary"></i>
            <div>
              <strong>Lưu ý:</strong> Ca trực này đã{" "}
              {shift?.status === "COMPLETED"
                ? "kết thúc và hoàn tất nghiệm thu"
                : "bị hủy"}
              . Toàn bộ thông tin được lưu trữ và hiển thị ở chế độ chỉ xem.
            </div>
          </div>
        )}

        <div className="row g-4">
          {/* Left Column: Step 1 Checkin & Step 2 Checklist */}
          <div className="col-lg-6">
            {/* Step 1: Geofence Check-in */}
            <div className="bg-white rounded-4 shadow-sm p-4 mb-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0 text-primary d-flex align-items-center gap-2">
                  <span
                    className="badge bg-primary rounded-circle"
                    style={{ width: 26, height: 26, lineHeight: "18px" }}
                  >
                    1
                  </span>
                  Check-in Vị Trí Đến Nơi
                </h5>
                {shift?.isCheckedIn ? (
                  <span className="badge bg-success rounded-pill px-3 py-1">
                    Đã Check-in ({shift?.checkInTime || "Đã xác nhận"})
                  </span>
                ) : (
                  <span className="badge bg-warning text-dark rounded-pill px-3 py-1">
                    Chưa Check-in
                  </span>
                )}
              </div>

              <div className="p-3 bg-light rounded-3 mb-3 small">
                <div className="d-flex justify-content-between mb-1">
                  <span>Khoảng cách tới nhà người cao tuổi:</span>
                  <strong className="text-success">
                    {shift?.distanceMeters || 0} mét (&le; 150m cho phép)
                  </strong>
                </div>
                <div className="text-muted">
                  Bắt buộc chụp ảnh Selfie trước cửa nhà người cao tuổi để xác
                  nhận sự hiện diện thực tế.
                </div>
              </div>

              {!shift?.isCheckedIn && (
                <form onSubmit={handleCheckIn}>
                  <div className="mb-3">
                    <label className="form-label fw-semibold small">
                      Chụp ảnh Selfie tại cửa nhà *
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      capture="user"
                      className="form-control"
                      onChange={(e) => {
                        setSelfieFile(e.target.files[0]);
                        setCheckInError("");
                      }}
                    />
                    {checkInError && (
                      <div className="text-danger small mt-1">
                        {checkInError}
                      </div>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary w-100 rounded-pill fw-semibold"
                    disabled={loading}
                  >
                    <i className="ti ti-map-pin-check me-1"></i> Xác Thực Vị Trí
                    & Bắt Đầu Ca
                  </button>
                </form>
              )}
            </div>

            {/* Step 2: Task Checklist */}
            <div className="bg-white rounded-4 shadow-sm p-4">
              <h5 className="fw-bold mb-3 text-primary d-flex align-items-center gap-2">
                <span
                  className="badge bg-primary rounded-circle"
                  style={{ width: 26, height: 26, lineHeight: "18px" }}
                >
                  2
                </span>
                Danh Sách Việc Cần Làm (Task Checklist)
              </h5>
              <p className="text-muted small mb-3">
                Đánh dấu các hạng mục bạn đã hoàn thành để đồng bộ lên màn hình
                gia đình theo thời gian thực:
              </p>

              {tasks.length === 0 ? (
                <div className="text-muted small text-center py-3 bg-light rounded-3">
                  Chưa có nhiệm vụ cụ thể nào được cấu hình cho ca trực này.
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {tasks.map((task) => (
                    <div
                      key={task.id}
                      onClick={() => handleToggleTask(task.id)}
                      className={`p-3 border rounded-3 d-flex align-items-center justify-content-between cursor-pointer transition-all ${
                        task.completed
                          ? "bg-success-subtle border-success"
                          : "bg-light"
                      }`}
                      style={{ cursor: "pointer" }}
                    >
                      <div className="d-flex align-items-center gap-2">
                        <i
                          className={`ti ${
                            task.completed
                              ? "ti-circle-check-filled text-success fs-5"
                              : "ti-circle text-muted fs-5"
                          }`}
                        ></i>
                        <span
                          className={`small fw-medium ${
                            task.completed
                              ? "text-success text-decoration-line-through"
                              : "text-dark"
                          }`}
                        >
                          {task.name}
                        </span>
                      </div>
                      <span
                        className={`badge ${
                          task.completed ? "bg-success" : "bg-secondary"
                        } rounded-pill small`}
                      >
                        {task.completed ? "Xong" : "Chưa"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Step 3 Vitals & Step 4 Activity Log */}
          <div className="col-lg-6">
            {/* Step 3: Vitals - Chỉ hiển thị cho Hộ lý có bằng chuyên môn, ẩn với Sinh viên Y Dược */}
            {!isStudent && (
              <div className="bg-white rounded-4 shadow-sm p-4 mb-4">
                <h5 className="fw-bold mb-3 text-primary d-flex align-items-center gap-2">
                  <span
                    className="badge bg-primary rounded-circle"
                    style={{ width: 26, height: 26, lineHeight: "18px" }}
                  >
                    3
                  </span>
                  Đo Chỉ Số Sinh Hiệu Lâm Sàng
                </h5>

                {vitalsWarnings.length > 0 && (
                  <div className="alert alert-warning py-2 px-3 small rounded-3 mb-3">
                    <i className="ti ti-alert-triangle me-1"></i>
                    <strong>Cảnh báo sinh hiệu: </strong>{" "}
                    {vitalsWarnings.join(" | ")}
                  </div>
                )}

                <form onSubmit={handleSaveVitals}>
                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label className="form-label fw-semibold small">
                        Huyết áp Tâm thu (mmHg)
                      </label>
                      <input
                        type="number"
                        className={`form-control ${vitalsErrors.systolicBp ? "is-invalid" : ""}`}
                        placeholder="120"
                        value={vitals.systolicBp}
                        onChange={(e) =>
                          setVitals({ ...vitals, systolicBp: e.target.value })
                        }
                      />
                      {vitalsErrors.systolicBp && (
                        <div className="invalid-feedback">
                          {vitalsErrors.systolicBp}
                        </div>
                      )}
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-semibold small">
                        Huyết áp Tâm trương (mmHg)
                      </label>
                      <input
                        type="number"
                        className={`form-control ${vitalsErrors.diastolicBp ? "is-invalid" : ""}`}
                        placeholder="80"
                        value={vitals.diastolicBp}
                        onChange={(e) =>
                          setVitals({ ...vitals, diastolicBp: e.target.value })
                        }
                      />
                      {vitalsErrors.diastolicBp && (
                        <div className="invalid-feedback">
                          {vitalsErrors.diastolicBp}
                        </div>
                      )}
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-semibold small">
                        Nhịp tim (lần/phút)
                      </label>
                      <input
                        type="number"
                        className={`form-control ${vitalsErrors.heartRateBpm ? "is-invalid" : ""}`}
                        placeholder="75"
                        value={vitals.heartRateBpm}
                        onChange={(e) =>
                          setVitals({ ...vitals, heartRateBpm: e.target.value })
                        }
                      />
                      {vitalsErrors.heartRateBpm && (
                        <div className="invalid-feedback">
                          {vitalsErrors.heartRateBpm}
                        </div>
                      )}
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-semibold small">
                        Nồng độ SpO2 (%)
                      </label>
                      <input
                        type="number"
                        className={`form-control ${vitalsErrors.spo2Percent ? "is-invalid" : ""}`}
                        placeholder="98"
                        value={vitals.spo2Percent}
                        onChange={(e) =>
                          setVitals({ ...vitals, spo2Percent: e.target.value })
                        }
                      />
                      {vitalsErrors.spo2Percent && (
                        <div className="invalid-feedback">
                          {vitalsErrors.spo2Percent}
                        </div>
                      )}
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-semibold small">
                        Đường huyết (mg/dL)
                      </label>
                      <input
                        type="number"
                        className="form-control"
                        placeholder="110"
                        value={vitals.bloodGlucoseMgDl}
                        onChange={(e) =>
                          setVitals({
                            ...vitals,
                            bloodGlucoseMgDl: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-semibold small">
                        Thân nhiệt (&deg;C)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        className="form-control"
                        placeholder="36.8"
                        value={vitals.bodyTempCelsius}
                        onChange={(e) =>
                          setVitals({
                            ...vitals,
                            bodyTempCelsius: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label fw-semibold small">
                        Ghi chú lâm sàng
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Tình trạng tiếp xúc, sức khỏe của cụ..."
                        value={vitals.notes}
                        onChange={(e) =>
                          setVitals({ ...vitals, notes: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-outline-primary w-100 rounded-pill fw-semibold"
                    disabled={loading}
                  >
                    <i className="ti ti-device-heart-monitor me-1"></i> Lưu Chỉ
                    Số Sinh Hiệu
                  </button>
                </form>
              </div>
            )}

            {/* Step 4 (hoặc Step 3 đối với SV): Nhật Ký Hoạt Động Người Cao Tuổi */}
            <div className="bg-white rounded-4 shadow-sm p-4">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h5 className="fw-bold mb-0 text-primary d-flex align-items-center gap-2">
                  <span
                    className="badge bg-primary rounded-circle"
                    style={{ width: 26, height: 26, lineHeight: "18px" }}
                  >
                    {isStudent ? "3" : "4"}
                  </span>
                  Nhật Ký Hoạt Động Người Cao Tuổi
                </h5>
                <span className="badge bg-success-subtle text-success rounded-pill px-2.5 py-1 small fw-semibold">
                  <i className="ti ti-live-photo me-1"></i> Ảnh & Video Thời
                  Gian Thực
                </span>
              </div>

              <p className="text-muted small mb-3">
                Ghi nhận các hoạt động thực tế của cụ (dùng bữa, tập vận động,
                uống thuốc, sinh hoạt cá nhân) để gia đình và khách hàng theo
                dõi trực tiếp theo dòng thời gian ca trực.
              </p>

              {/* Form Ghi Nhận Hoạt Động Mới */}
              <div className="p-3 border rounded-3 bg-light mb-3">
                <div className="mb-3">
                  <label className="form-label small fw-bold text-dark mb-1">
                    Chọn loại hoạt động chăm sóc:
                  </label>
                  <div className="d-flex flex-wrap gap-2">
                    {[
                      { key: "Bữa ăn dinh dưỡng", icon: "ti-bowl" },
                      { key: "Vận động & Đi dạo", icon: "ti-walk" },
                      { key: "Uống thuốc theo toa", icon: "ti-pill" },
                      {
                        key: "Đo sinh hiệu & Bầu bạn",
                        icon: "ti-heart-rate-monitor",
                      },
                      { key: "Vệ sinh cá nhân", icon: "ti-bath" },
                      { key: "Nghỉ ngơi & Khác", icon: "ti-bed" },
                    ].map((cat) => (
                      <button
                        key={cat.key}
                        type="button"
                        className={`btn btn-sm rounded-pill px-3 py-1 ${
                          activityCategory === cat.key
                            ? "btn-primary shadow-sm"
                            : "btn-outline-secondary bg-white"
                        }`}
                        onClick={() => setActivityCategory(cat.key)}
                      >
                        <i className={`ti ${cat.icon} me-1`}></i>
                        {cat.key}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="row g-2 mb-2">
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-dark mb-1">
                      Tải lên Ảnh/Video
                    </label>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      className="form-control form-control-sm"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          setActivityMediaFile(file);
                          setActivityMediaPreview(URL.createObjectURL(file));
                          setActivityIsVideo(file.type.startsWith("video/"));
                        }
                      }}
                    />
                    <small className="text-muted" style={{ fontSize: "11px" }}>
                      Hỗ trợ chụp camera trực tiếp hoặc video ngắn (MP4, WebM,
                      MOV &lt; 5MB)
                    </small>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-dark mb-1">
                      Ghi chú chi tiết hoạt động:
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="VD: Cụ dùng hết 1 bát cháo dinh dưỡng; đi dạo khuôn viên 15 phút..."
                      value={activityNote}
                      onChange={(e) => setActivityNote(e.target.value)}
                    />
                  </div>
                </div>

                {/* Media Preview Box */}
                {activityMediaPreview && (
                  <div className="position-relative d-inline-block mt-2 mb-3">
                    {activityIsVideo ? (
                      <video
                        src={activityMediaPreview}
                        controls
                        className="rounded border"
                        style={{ maxHeight: 150, maxWidth: 260 }}
                      />
                    ) : (
                      <img
                        src={activityMediaPreview}
                        alt="Preview"
                        className="rounded border"
                        style={{ height: 110, width: 160, objectFit: "cover" }}
                      />
                    )}
                    <button
                      type="button"
                      className="btn btn-sm btn-danger rounded-circle position-absolute top-0 end-0 m-1 p-0 d-flex align-items-center justify-content-center"
                      style={{ width: 22, height: 22 }}
                      onClick={() => {
                        setActivityMediaFile(null);
                        setActivityMediaPreview(null);
                        setActivityIsVideo(false);
                      }}
                      title="Xóa tệp đã chọn"
                    >
                      <i className="ti ti-x" style={{ fontSize: 12 }}></i>
                    </button>
                  </div>
                )}

                <div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm rounded-pill px-4 fw-semibold shadow-sm d-flex align-items-center gap-1"
                    onClick={handleAddActivityLog}
                    disabled={
                      loading || (!activityMediaFile && !activityNote.trim())
                    }
                  >
                    <i className="ti ti-device-floppy"></i>
                    <span>Lưu Nhật Ký Hoạt Động</span>
                  </button>
                </div>
              </div>

              {/* Timeline Dòng Thời Gian Nhật Ký Hoạt Động Thực Tế */}
              <div>
                <h6 className="fw-bold small text-dark mb-2 d-flex align-items-center gap-1">
                  <i className="ti ti-timeline text-primary"></i> Dòng Thời Gian
                  Hoạt Động Đã Ghi Nhận ({careLogsList.length})
                </h6>

                {careLogsList.length === 0 ? (
                  <div className="p-3 text-center bg-light rounded-3 border text-muted small">
                    <i className="ti ti-notes text-muted fs-4 d-block mb-1"></i>
                    Chưa có nhật ký hoạt động nào trong ca trực này. Hãy chụp
                    ảnh hoặc quay video ngắn để khách hàng cùng theo dõi.
                  </div>
                ) : (
                  <div
                    className="d-flex flex-column gap-2"
                    style={{ maxHeight: 340, overflowY: "auto" }}
                  >
                    {careLogsList.map((log, idx) => {
                      const timeStr =
                        log.loggedAt || log.createdAt
                          ? new Date(
                              log.loggedAt || log.createdAt,
                            ).toLocaleTimeString("vi-VN", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "Vừa xong";
                      const mediaUrl =
                        log.photoUrl ||
                        (Array.isArray(log.photoUrls) &&
                        log.photoUrls.length > 0
                          ? log.photoUrls[0]
                          : null);
                      const isVid =
                        mediaUrl &&
                        (mediaUrl.endsWith(".mp4") ||
                          mediaUrl.endsWith(".webm") ||
                          mediaUrl.endsWith(".mov") ||
                          mediaUrl.includes("video"));

                      return (
                        <div
                          key={log.id || idx}
                          className="p-2.5 border rounded-3 bg-light shadow-sm"
                        >
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <span className="badge bg-primary-subtle text-primary rounded-pill small fw-bold px-2 py-0.5">
                              {log.logType || "Hoạt động chăm sóc"}
                            </span>
                            <span className="text-muted small">
                              <i className="ti ti-clock me-1"></i>
                              {timeStr}
                            </span>
                          </div>
                          <p className="mb-1 text-dark small fw-medium">
                            {log.description ||
                              "Ghi nhận hoạt động chăm sóc người cao tuổi"}
                          </p>
                          {mediaUrl && (
                            <div className="mt-1">
                              {isVid ? (
                                <video
                                  src={getFullImageUrl(mediaUrl)}
                                  controls
                                  className="rounded border"
                                  style={{ maxHeight: 160, maxWidth: "100%" }}
                                />
                              ) : (
                                <img
                                  src={getFullImageUrl(mediaUrl)}
                                  alt="activity-log"
                                  className="rounded border"
                                  style={{
                                    maxHeight: 120,
                                    maxWidth: 200,
                                    objectFit: "cover",
                                  }}
                                  onError={(e) => {
                                    e.target.style.display = "none";
                                  }}
                                />
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Step 5: Commerce & Affiliate Supplies */}
            <div
              className="bg-white rounded-4 shadow-sm p-4 mt-4"
              style={{ borderLeft: "4px solid #068075" }}
            >
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h5 className="fw-bold mb-0 text-primary d-flex align-items-center gap-2">
                  <span
                    className="badge bg-primary rounded-circle"
                    style={{ width: 26, height: 26, lineHeight: "18px" }}
                  >
                    5
                  </span>
                  Gợi Ý Vật Tư Y Tế & Mua Sắm Tiết Kiệm
                </h5>
                <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2.5 py-1">
                  Hoa hồng B2B & Thưởng 1.5% - 2%
                </span>
              </div>

              <p className="text-muted small mb-3">
                Trong ca trực, khi phát hiện tã dán, sữa chuyên biệt hoặc que
                thử của cụ sắp hết, Hộ lý gửi đề xuất 1-Click để gia đình duyệt
                giao hỏa tốc (FPT Long Châu/Pharmacity) hoặc mua sỉ trên
                Shopee/TikTok.
              </p>

              <div className="d-flex flex-wrap gap-2 mb-3">
                <button
                  type="button"
                  className="btn btn-sm btn-primary rounded-pill px-3 fw-semibold shadow-sm d-flex align-items-center gap-1.5"
                  onClick={handleOpenUrgentModal}
                >
                  <i className="ti ti-bolt fs-6"></i>
                  <span>Gợi Ý Vật Tư Khẩn Cấp (Giao 30–60p)</span>
                </button>

                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold d-flex align-items-center gap-1.5"
                  onClick={() => setComboModalOpen(true)}
                >
                  <i className="ti ti-shopping-cart fs-6"></i>
                  <span>Gợi Ý Combo Tiết Kiệm (Shopee/TikTok)</span>
                </button>
              </div>

              {/* Proposals list in this shift */}
              {proposals.length > 0 && (
                <div className="pt-2 border-top">
                  <span className="small text-muted fw-semibold d-block mb-2">
                    Các đề xuất đã gửi trong ca trực ({proposals.length}):
                  </span>
                  <div className="d-flex flex-column gap-2">
                    {proposals.map((prop) => (
                      <div
                        key={prop.id}
                        className="p-2.5 bg-light rounded-3 border d-flex justify-content-between align-items-center"
                      >
                        <div>
                          <div className="d-flex align-items-center gap-2">
                            <span
                              className={`badge rounded-pill ${
                                prop.proposalType === "URGENT_LOCAL"
                                  ? "bg-danger-subtle text-danger"
                                  : "bg-primary-subtle text-primary"
                              }`}
                            >
                              {prop.proposalType === "URGENT_LOCAL"
                                ? "Hỏa Tốc 30-60p"
                                : "Combo TMĐT"}
                            </span>
                            <strong className="text-dark small">
                              {prop.supplyProduct?.productName ||
                                prop.affiliateCombo?.title}
                            </strong>
                          </div>
                          <span className="small text-muted d-block mt-0.5">
                            Số lượng: {prop.quantity || 1} &bull; Tổng:{" "}
                            {Number(prop.totalAmount || 0).toLocaleString(
                              "vi-VN",
                            )}{" "}
                            đ
                            {prop.caregiverNote &&
                              ` &bull; "${prop.caregiverNote}"`}
                          </span>
                        </div>

                        <div className="d-flex align-items-center gap-2">
                          {prop.status === "PENDING" && (
                            <span className="badge bg-warning-subtle text-warning border border-warning-subtle rounded-pill">
                              Chờ gia đình duyệt
                            </span>
                          )}
                          {prop.status === "DISPATCHED" && (
                            <button
                              type="button"
                              className="btn btn-sm btn-success rounded-pill px-2.5 py-1 fw-semibold d-flex align-items-center gap-1"
                              onClick={() => {
                                setSelectedProposalForReceipt(prop);
                                setReceiptModalOpen(true);
                              }}
                            >
                              <i className="ti ti-package fs-6"></i> Nghiệm thu
                              gói hàng
                            </button>
                          )}
                          {prop.status === "COMPLETED" && (
                            <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill">
                              <i className="ti ti-check me-1"></i> Đã nhận hàng
                            </span>
                          )}
                          {prop.status === "CANCELLED" && (
                            <span className="badge bg-danger-subtle text-danger border rounded-pill">
                              Đã hủy / hoàn tiền
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: PROPOSE URGENT MEDICAL SUPPLIES */}
      {urgentModalOpen && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10600 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow">
              <form onSubmit={handleSendUrgentProposal}>
                <div className="modal-header py-3 px-4 border-bottom">
                  <div className="d-flex align-items-center gap-2">
                    <div className="bg-danger-subtle text-danger p-2 rounded-circle">
                      <i className="ti ti-bolt fs-5"></i>
                    </div>
                    <div>
                      <h5 className="modal-title fw-bold mb-0">
                        Đề Xuất Vật Tư Y Tế Khẩn Cấp
                      </h5>
                      <span className="small text-muted">
                        Giao hỏa tốc tận nhà 30–60 phút qua Long Châu /
                        Pharmacity
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setUrgentModalOpen(false)}
                  ></button>
                </div>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      Chọn vật tư chuẩn hóa từ chuỗi đối tác *
                    </label>
                    <select
                      className="form-select rounded-3"
                      required
                      value={selectedProductId}
                      onChange={(e) => setSelectedProductId(e.target.value)}
                    >
                      {urgentSuppliesCatalog.map((prod) => (
                        <option key={prod.id} value={prod.id}>
                          {prod.productName} —{" "}
                          {Number(prod.price).toLocaleString("vi-VN")} đ /{" "}
                          {prod.unit} ({prod.partner?.name || "FPT Long Châu"})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      Số lượng cần mua ngay (Tối đa 5) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="5"
                      className="form-control rounded-3"
                      required
                      value={urgentQty}
                      onChange={(e) => setUrgentQty(e.target.value)}
                    />
                    <span className="small text-muted">
                      Quy tắc BR-COM01.1: Tối thiểu 1, tối đa 5 đơn vị trên 1
                      lần khẩn cấp.
                    </span>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      Chụp ảnh chứng thực đồ sắp hết (Tùy chọn)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      className="form-control rounded-3"
                      onChange={(e) => setUrgentProofPhoto(e.target.files[0])}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      Ghi chú cho gia đình
                    </label>
                    <textarea
                      className="form-control rounded-3"
                      rows="2"
                      placeholder="Ví dụ: Tã của cụ chỉ còn 1 miếng trong tủ, cần giao gấp để thay trưa nay ạ."
                      value={urgentNote}
                      onChange={(e) => setUrgentNote(e.target.value)}
                    ></textarea>
                  </div>
                </div>
                <div className="modal-footer py-2.5 px-4 bg-light rounded-bottom-4 border-top">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setUrgentModalOpen(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-danger rounded-pill px-4 fw-semibold"
                    disabled={loading}
                  >
                    {loading ? "Đang gửi..." : "Gửi Đề Xuất Cho Gia Đình"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PROPOSE AFFILIATE COMBO */}
      {comboModalOpen && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10600 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow">
              <form onSubmit={handleSendComboProposal}>
                <div className="modal-header py-3 px-4 border-bottom">
                  <div className="d-flex align-items-center gap-2">
                    <div className="bg-primary-subtle text-primary p-2 rounded-circle">
                      <i className="ti ti-shopping-cart fs-5"></i>
                    </div>
                    <div>
                      <h5 className="modal-title fw-bold mb-0">
                        Gợi Ý Mua Sắm Tiết Kiệm / Định Kỳ
                      </h5>
                      <span className="small text-muted">
                        Liên kết chính hãng Shopee Mall / TikTok Shop
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setComboModalOpen(false)}
                  ></button>
                </div>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      Chọn combo định kỳ tiết kiệm *
                    </label>
                    <select
                      className="form-select rounded-3"
                      required
                      value={selectedComboId}
                      onChange={(e) => setSelectedComboId(e.target.value)}
                    >
                      {affiliateCombosCatalog.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} —{" "}
                          {Number(c.referencePrice).toLocaleString("vi-VN")} đ (
                          {c.platform})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      Lời dặn / Ghi chú cho con cái (Tối đa 255 ký tự)
                    </label>
                    <textarea
                      className="form-control rounded-3"
                      rows="3"
                      maxLength={255}
                      required
                      placeholder="Ghi chú số lượng và thời điểm gia đình nên đặt..."
                      value={comboNote}
                      onChange={(e) => setComboNote(e.target.value)}
                    ></textarea>
                    <span className="small text-muted">
                      Quy tắc BR-COM03.2: Giới hạn tối đa 1 đề xuất mỗi 7 ngày
                      cho cùng 1 loại sản phẩm.
                    </span>
                  </div>
                </div>
                <div className="modal-footer py-2.5 px-4 bg-light rounded-bottom-4 border-top">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setComboModalOpen(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary rounded-pill px-4 fw-semibold"
                    disabled={loading}
                  >
                    {loading ? "Đang gửi..." : "Gửi Gợi Ý Tiết Kiệm"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: RECEIPT CONFIRMATION */}
      {receiptModalOpen && selectedProposalForReceipt && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10600 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow">
              <form onSubmit={handleConfirmReceipt}>
                <div className="modal-header py-3 px-4 border-bottom">
                  <h5 className="modal-title fw-bold">
                    Nghiệm Thu Gói Hàng Tại Nhà Cụ
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setReceiptModalOpen(false)}
                  ></button>
                </div>
                <div className="modal-body p-4">
                  <p className="small text-muted mb-3">
                    Shipper đã giao gói hàng đến cửa. Hộ lý vui lòng kiểm tra
                    tem niêm phong còn nguyên vẹn và chụp ảnh gói hàng để lưu
                    vào Care Log.
                  </p>
                  <div className="p-3 bg-light rounded-3 mb-3 border">
                    <div className="fw-bold text-dark">
                      {selectedProposalForReceipt.supplyProduct?.productName}
                    </div>
                    <span className="small text-muted">
                      Số lượng: {selectedProposalForReceipt.quantity} &bull; Nhà
                      thuốc:{" "}
                      {selectedProposalForReceipt.supplyProduct?.partner
                        ?.name || "FPT Long Châu"}
                    </span>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      Chụp ảnh gói hàng đã nhận *
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      className="form-control rounded-3"
                      required
                      onChange={(e) => setReceiptPhoto(e.target.files[0])}
                    />
                  </div>
                </div>
                <div className="modal-footer py-2.5 px-4 bg-light rounded-bottom-4 border-top">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setReceiptModalOpen(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-success rounded-pill px-4 fw-semibold"
                    disabled={loading}
                  >
                    {loading ? "Đang hoàn tất..." : "Xác Nhận Đã Nhận Hàng"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* DYNAMIC VIETQR PAYMENT MODAL (AFTER COMPLETING SHIFT) */}
      {qrModalOpen && shift && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(4px)",
            zIndex: 10650,
          }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow-lg overflow-hidden">
              <div className="modal-header bg-success text-white py-3 px-4 border-0">
                <div className="d-flex align-items-center gap-2">
                  <div
                    className="rounded-circle bg-white text-success p-2 d-flex align-items-center justify-content-center shadow-sm"
                    style={{ width: 38, height: 38 }}
                  >
                    <i className="ti ti-qrcode fs-4"></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold mb-0 text-white">
                      Mã VietQR Thu Tiền Ca Trực
                    </h5>
                    <small className="text-white-50">
                      Khách quét mã bằng App Ngân hàng bất kỳ để trả 100% thù
                      lao
                    </small>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setQrModalOpen(false)}
                ></button>
              </div>

              <div className="modal-body p-4 text-center">
                <div className="mb-3">
                  <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-1.5 rounded-pill fw-semibold">
                    <i className="ti ti-bolt me-1"></i> Chuyển khoản NAPAS 24/7
                    — Tiền về ngay sau 2 giây
                  </span>
                </div>

                {/* Dynamic VietQR Image */}
                <div className="d-inline-block p-2.5 bg-white rounded-3 shadow-sm border border-2 border-success mb-3">
                  <img
                    src={
                      shift.vietQrUrl ||
                      `https://img.vietqr.io/image/${shift.bankBin || "970436"}-${shift.bankAccountNumber || "0123456789"}-compact2.png?amount=${shift.totalPrice || 280000}&addInfo=CAREGIV_${(shift.id || "").substring(0, 8).toUpperCase()}&accountName=${encodeURIComponent(shift.bankAccountName || "LE THI MAI")}`
                    }
                    alt="Mã VietQR Động"
                    className="img-fluid rounded"
                    style={{ maxHeight: 310, minWidth: 260 }}
                  />
                </div>

                <div className="bg-light p-3 rounded-3 text-start small border mb-3">
                  <div className="d-flex justify-content-between py-1 border-bottom">
                    <span className="text-muted">Tổng thù lao ca:</span>
                    <strong className="text-danger fs-6">
                      {(Number(shift.totalPrice) || 280000).toLocaleString(
                        "vi-VN",
                      )}{" "}
                      đ
                    </strong>
                  </div>
                  <div className="d-flex justify-content-between py-1 border-bottom">
                    <span className="text-muted">Ngân hàng:</span>
                    <strong className="text-dark">
                      {shift.bankName || "Vietcombank"}
                    </strong>
                  </div>
                  <div className="d-flex justify-content-between py-1 border-bottom">
                    <span className="text-muted">Số tài khoản:</span>
                    <strong className="text-dark font-monospace">
                      {shift.bankAccountNumber || "0123456789"}
                    </strong>
                  </div>
                  <div className="d-flex justify-content-between py-1 border-bottom">
                    <span className="text-muted">Tên chủ tài khoản:</span>
                    <strong className="text-dark text-uppercase">
                      {shift.bankAccountName || "LE THI MAI"}
                    </strong>
                  </div>
                  <div className="d-flex justify-content-between py-1">
                    <span className="text-muted">Nội dung CK:</span>
                    <strong className="text-primary font-monospace">
                      CAREGIV_{(shift.id || "").substring(0, 8).toUpperCase()}
                    </strong>
                  </div>
                </div>

                <div className="alert alert-info py-2 px-3 rounded-3 small mb-0 text-start d-flex align-items-start gap-2">
                  <i className="ti ti-info-circle fs-5 text-info mt-0.5"></i>
                  <span>
                    <strong>Hướng dẫn:</strong> Đưa màn hình này cho Khách hàng.
                    Khách mở bất kỳ app ngân hàng nào (VCB, MB, Techcombank,
                    MoMo...) quét mã là tự động điền đúng 100% số tiền ca làm,
                    tên người nhận và nội dung chuyển khoản.
                  </span>
                </div>
              </div>

              <div className="modal-footer bg-light py-3 px-4 border-0 d-flex justify-content-between align-items-center flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-outline-danger rounded-pill px-3 py-2 fw-semibold d-flex align-items-center gap-1.5"
                  onClick={handleReportPaymentDispute}
                  disabled={loading}
                >
                  <i className="ti ti-alert-triangle"></i>
                  <span>Khách Chưa Thanh Toán</span>
                </button>
                <button
                  type="button"
                  className="btn btn-success rounded-pill px-4 py-2 fw-bold shadow-sm d-flex align-items-center gap-1.5"
                  onClick={handleConfirmPaymentReceived}
                  disabled={loading}
                >
                  <i className="ti ti-check"></i>
                  <span>Đã Nhận Đủ Tiền (Hoàn Tất Ca)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* 2-way Chat & Call Modal */}
      {shift && (
        <SessionChatModal
          isOpen={showChatModal}
          onClose={() => setShowChatModal(false)}
          sessionId={shift.id}
          sessionCode={(shift.id || "").substring(0, 8).toUpperCase()}
          seniorName={shift.seniorName}
          userRole="CAREGIVER"
          onViewDetails={() => setShowChatModal(false)}
        />
      )}
    </div>
  );
}

export default CaregiverActiveShift;
