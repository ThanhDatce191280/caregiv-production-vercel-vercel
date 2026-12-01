import React, { useState, useEffect } from "react";
import PortalNav from "../../components/shared/PortalNav";
import { api } from "../../utils/api";
import toast from "../../utils/toast";
import {
  validateSeniorProfile,
  validateMedicationSchedule,
  validateSeniorPreference,
  validateFamilyPermission,
} from "../../utils/validation";
import { seniorService } from "../../services/seniorService";
import { getFullImageUrl } from "../../utils/imageUrl";
import { Pagination } from "../../components/shared/Pagination";

const DEFAULT_AVATAR_FEMALE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
  <rect width="100" height="100" rx="50" fill="#E6F4EA"/>
  <circle cx="50" cy="22" r="12" fill="#CFD8DC"/>
  <circle cx="50" cy="46" r="22" fill="#FFE0B2"/>
  <path d="M28 42 C28 28 40 22 50 22 C60 22 72 28 72 42 C72 32 62 26 50 26 C38 26 28 32 28 42 Z" fill="#B0BEC5"/>
  <circle cx="43" cy="46" r="2" fill="#455A64"/>
  <circle cx="57" cy="46" r="2" fill="#455A64"/>
  <path d="M44 54 Q50 60 56 54" stroke="#D84315" stroke-width="2" stroke-linecap="round" fill="none"/>
  <circle cx="39" cy="52" r="3" fill="#FFAB91" opacity="0.6"/>
  <circle cx="61" cy="52" r="3" fill="#FFAB91" opacity="0.6"/>
  <circle cx="43" cy="46" r="6" stroke="#90A4AE" stroke-width="1.5" fill="none"/>
  <circle cx="57" cy="46" r="6" stroke="#90A4AE" stroke-width="1.5" fill="none"/>
  <path d="M49 46 L51 46" stroke="#90A4AE" stroke-width="1.5"/>
  <path d="M22 92 C22 72 35 68 50 68 C65 68 78 72 78 92 Z" fill="#068075"/>
  <path d="M45 68 L50 78 L55 68 Z" fill="#FFF"/>
</svg>
`);

const DEFAULT_AVATAR_MALE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
  <rect width="100" height="100" rx="50" fill="#E0F2F1"/>
  <circle cx="50" cy="46" r="22" fill="#FFE0B2"/>
  <path d="M28 42 C27 34 32 28 38 28 C34 34 32 40 32 48 Z" fill="#CFD8DC"/>
  <path d="M72 42 C73 34 68 28 62 28 C66 34 68 40 68 48 Z" fill="#CFD8DC"/>
  <circle cx="43" cy="46" r="2" fill="#455A64"/>
  <circle cx="57" cy="46" r="2" fill="#455A64"/>
  <rect x="36" y="40" width="13" height="11" rx="2" stroke="#607D8B" stroke-width="1.5" fill="none"/>
  <rect x="51" y="40" width="13" height="11" rx="2" stroke="#607D8B" stroke-width="1.5" fill="none"/>
  <path d="M49 45 L51 45" stroke="#607D8B" stroke-width="1.5"/>
  <path d="M44 55 Q50 60 56 55" stroke="#D84315" stroke-width="2" stroke-linecap="round" fill="none"/>
  <path d="M42 52 Q46 50 50 52 Q54 50 58 52" stroke="#B0BEC5" stroke-width="2" stroke-linecap="round" fill="none"/>
  <path d="M22 92 C22 72 35 68 50 68 C65 68 78 72 78 92 Z" fill="#00695C"/>
  <path d="M44 68 L50 80 L56 68 Z" fill="#FFF"/>
  <path d="M50 72 L50 88" stroke="#FF7043" stroke-width="2"/>
</svg>
`);

export const getSeniorAvatar = (seniorOrGender, avatarUrl) => {
  const url =
    typeof seniorOrGender === "object" ? seniorOrGender?.avatarUrl : avatarUrl;
  const gender =
    typeof seniorOrGender === "object"
      ? seniorOrGender?.gender
      : seniorOrGender;
  if (url && typeof url === "string" && url.trim().length > 0) {
    return getFullImageUrl(url);
  }
  return gender === "MALE" ? DEFAULT_AVATAR_MALE : DEFAULT_AVATAR_FEMALE;
};

const removeAccents = (str) => {
  if (!str) return "";
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
};

const DEFAULT_POPULAR_ADDRESSES = [
  {
    displayName: "Quận 1, TP. Hồ Chí Minh",
    shortName: "Quận 1, TP.HCM",
    latitude: 10.776889,
    longitude: 106.700806,
  },
  {
    displayName: "Quận 3, TP. Hồ Chí Minh",
    shortName: "Quận 3, TP.HCM",
    latitude: 10.784347,
    longitude: 106.684379,
  },
  {
    displayName: "Quận 7, TP. Hồ Chí Minh",
    shortName: "Quận 7, TP.HCM",
    latitude: 10.734034,
    longitude: 106.721897,
  },
  {
    displayName: "Quận Bình Thạnh, TP. Hồ Chí Minh",
    shortName: "Bình Thạnh, TP.HCM",
    latitude: 10.810583,
    longitude: 106.709142,
  },
  {
    displayName: "Quận Gò Vấp, TP. Hồ Chí Minh",
    shortName: "Gò Vấp, TP.HCM",
    latitude: 10.838678,
    longitude: 106.665213,
  },
  {
    displayName: "Thành phố Thủ Đức, TP. Hồ Chí Minh",
    shortName: "TP. Thủ Đức",
    latitude: 10.849409,
    longitude: 106.753705,
  },
  {
    displayName: "Đường Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
    shortName: "Nguyễn Huệ, Q1",
    latitude: 10.774431,
    longitude: 106.703759,
  },
  {
    displayName:
      "Đường Điện Biên Phủ, Phường 25, Quận Bình Thạnh, TP. Hồ Chí Minh",
    shortName: "Điện Biên Phủ, Bình Thạnh",
    latitude: 10.800542,
    longitude: 106.711823,
  },
  {
    displayName:
      "Bệnh viện Chợ Rẫy, 201B Nguyễn Chí Thanh, Phường 12, Quận 5, TP. Hồ Chí Minh",
    shortName: "BV Chợ Rẫy, Q5",
    latitude: 10.757829,
    longitude: 106.659524,
  },
  {
    displayName:
      "Bệnh viện Đại học Y Dược TP.HCM, 215 Hồng Bàng, Phường 11, Quận 5, TP. Hồ Chí Minh",
    shortName: "BV ĐH Y Dược, Q5",
    latitude: 10.755672,
    longitude: 106.661234,
  },
  {
    displayName: "Quận Hoàn Kiếm, TP. Hà Nội",
    shortName: "Hoàn Kiếm, Hà Nội",
    latitude: 21.028511,
    longitude: 105.854444,
  },
  {
    displayName: "Quận Cầu Giấy, TP. Hà Nội",
    shortName: "Cầu Giấy, Hà Nội",
    latitude: 21.031313,
    longitude: 105.793802,
  },
  {
    displayName:
      "Bệnh viện Bạch Mai, 78 Giải Phóng, Phương Mai, Đống Đa, TP. Hà Nội",
    shortName: "BV Bạch Mai, Hà Nội",
    latitude: 21.002871,
    longitude: 105.841523,
  },
  {
    displayName: "Quận Hải Châu, TP. Đà Nẵng",
    shortName: "Hải Châu, Đà Nẵng",
    latitude: 16.054456,
    longitude: 108.220832,
  },
  {
    displayName: "Quận Ninh Kiều, TP. Cần Thơ",
    shortName: "Ninh Kiều, Cần Thơ",
    latitude: 10.033451,
    longitude: 105.782341,
  },
];

export function SeniorManagement() {
  const [seniors, setSeniors] = useState([]);
  const [selectedSenior, setSelectedSenior] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("PROFILE"); // 'PROFILE' | 'PRESCRIPTION' | 'PREFERENCE' | 'PERMISSIONS'
  const [seniorPage, setSeniorPage] = useState(1);
  const pageSize = 10;

  // Add/Edit senior modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSeniorId, setEditingSeniorId] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [seniorToDelete, setSeniorToDelete] = useState(null);
  const [formData, setFormData] = useState({
    fullName: "",
    birthYear: "1955",
    gender: "FEMALE",
    address: "",
    latitude: 10.762622,
    longitude: 106.682312,
    weightKg: "",
    heightCm: "",
    avatarUrl: "",
    medicalConditions: "",
    allergies: "",
  });
  const [formErrors, setFormErrors] = useState({});

  // Address search autocomplete
  const [addressSuggestions, setAddressSuggestions] = useState([]);
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const [showAddressSuggestions, setShowAddressSuggestions] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Prescription / Medical Vault
  const [medicalVaultFiles, setMedicalVaultFiles] = useState([]);
  const [medications, setMedications] = useState([]);
  const [uploadingPrescription, setUploadingPrescription] = useState(false);
  const [prescriptionPreviewUrl, setPrescriptionPreviewUrl] = useState(null);
  const [prescriptionList, setPrescriptionList] = useState([]);
  const [selectedPrescriptionIndex, setSelectedPrescriptionIndex] = useState(0);
  const [prescriptionModalOpen, setPrescriptionModalOpen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [ocrResultSummary, setOcrResultSummary] = useState(null);

  // Preference
  const [preferenceData, setPreferenceData] = useState({
    mobilityLevel: "CAN_WALK_ASSISTED", // 'INDEPENDENT', 'CAN_WALK_ASSISTED', 'BEDRIDDEN'
    regionAccent: "MIEN_NAM",
    communicationStyle: "TALKATIVE",
    dietaryHabit: "LOW_SALT",
  });
  const [prefErrors, setPrefErrors] = useState({});

  // Permissions
  const [permissions, setPermissions] = useState([]);
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberRole, setNewMemberRole] = useState("VIEWER");
  const [permErrors, setPermErrors] = useState({});

  useEffect(() => {
    fetchSeniors();
  }, []);

  const fetchSeniors = async (targetIdToSelect = null) => {
    try {
      setLoading(true);
      const res = await seniorService.getAllSeniors();
      const list = Array.isArray(res) ? res : [];
      setSeniors(list);
      if (list.length > 0) {
        if (targetIdToSelect) {
          const match = list.find((s) => s.id === targetIdToSelect);
          if (match) selectSenior(match);
          else selectSenior(list[0]);
        } else if (!selectedSenior) {
          selectSenior(list[0]);
        } else {
          const currentMatch = list.find((s) => s.id === selectedSenior.id);
          if (currentMatch) selectSenior(currentMatch);
          else selectSenior(list[0]);
        }
      } else {
        setSelectedSenior(null);
      }
    } catch (err) {
      toast.error("Không thể tải danh sách người cao tuổi.", {
        duration: 1500,
      });
    } finally {
      setLoading(false);
    }
  };

  const selectSenior = (senior) => {
    setSelectedSenior(senior);
    setOcrResultSummary(null);
    setPrescriptionPreviewUrl(null);
    setPrescriptionList([]);
    setSelectedPrescriptionIndex(0);
    if (!senior?.id) return;

    // Cập nhật cấu hình tâm lý & thói quen sinh hoạt từ hồ sơ đã chọn
    setPreferenceData({
      mobilityLevel: senior.mobilityStatus || "CAN_WALK_ASSISTED",
      regionAccent: senior.preferredAccent || "MIEN_NAM",
      communicationStyle: senior.communicationStyle || "TALKATIVE",
      dietaryHabit: senior.dietaryNotes || "LOW_SALT",
    });

    // Non-blocking parallel load of medications, permissions & medical vault
    Promise.allSettled([
      seniorService.getMedications(senior.id),
      seniorService.getFamilyPermissions(senior.id),
      seniorService.getMedicalVault(senior.id),
    ]).then(([medsRes, permsRes, vaultRes]) => {
      if (medsRes.status === "fulfilled" && Array.isArray(medsRes.value)) {
        setMedications(medsRes.value);
      } else {
        setMedications([]);
      }
      if (permsRes.status === "fulfilled" && Array.isArray(permsRes.value)) {
        setPermissions(permsRes.value);
      } else {
        setPermissions([]);
      }
      if (
        vaultRes.status === "fulfilled" &&
        vaultRes.value?.prescriptionImageUrls
      ) {
        try {
          const raw = vaultRes.value.prescriptionImageUrls;
          const urls = typeof raw === "string" ? JSON.parse(raw) : raw;
          if (Array.isArray(urls) && urls.length > 0) {
            setPrescriptionList(urls);
            setPrescriptionPreviewUrl(urls[urls.length - 1]);
            setSelectedPrescriptionIndex(urls.length - 1);
          } else {
            setPrescriptionList([]);
            setPrescriptionPreviewUrl(null);
          }
        } catch (e) {
          // ignore json parse error
        }
      }
    });
  };

  // Debounced Address Search via Backend API with instant local fallback
  useEffect(() => {
    if (!showAddressSuggestions) {
      setAddressSuggestions([]);
      return;
    }
    const rawQuery = (formData.address || "").trim();
    if (rawQuery.length < 2) {
      // Show default popular choices immediately on focus/short text
      setAddressSuggestions(DEFAULT_POPULAR_ADDRESSES.slice(0, 6));
      return;
    }

    // Immediately filter local catalog so user sees instant results without delay
    const norm = removeAccents(rawQuery.toLowerCase());
    const immediateMatches = DEFAULT_POPULAR_ADDRESSES.filter(
      (loc) =>
        removeAccents(loc.displayName.toLowerCase()).includes(norm) ||
        removeAccents(loc.shortName.toLowerCase()).includes(norm),
    );
    if (immediateMatches.length > 0) {
      setAddressSuggestions(immediateMatches);
    }

    const timer = setTimeout(async () => {
      setIsSearchingAddress(true);
      try {
        const res = await seniorService.getAddressSuggestions(rawQuery);
        if (Array.isArray(res) && res.length > 0) {
          setAddressSuggestions(res);
        } else if (immediateMatches.length > 0) {
          setAddressSuggestions(immediateMatches);
        } else {
          setAddressSuggestions(DEFAULT_POPULAR_ADDRESSES.slice(0, 4));
        }
      } catch (err) {
        console.warn("Address suggestions lookup error:", err);
        if (immediateMatches.length > 0) {
          setAddressSuggestions(immediateMatches);
        } else {
          setAddressSuggestions(DEFAULT_POPULAR_ADDRESSES.slice(0, 4));
        }
      } finally {
        setIsSearchingAddress(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [formData.address, showAddressSuggestions]);

  const handleSelectAddressSuggestion = (item) => {
    const fullAddr =
      item.displayName ||
      item.display_name ||
      item.address ||
      item.shortName ||
      "";
    const lat = parseFloat(item.latitude ?? item.lat ?? 10.776889);
    const lon = parseFloat(item.longitude ?? item.lon ?? 106.700806);

    setFormData((prev) => ({
      ...prev,
      address: fullAddr,
      latitude: isNaN(lat) ? 10.776889 : lat,
      longitude: isNaN(lon) ? 106.700806 : lon,
    }));
    setShowAddressSuggestions(false);
    setAddressSuggestions([]);
  };

  const handleAvatarFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      setUploadingAvatar(true);
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.upload("/api/upload", fd);
      if (res?.url) {
        setFormData((prev) => ({ ...prev, avatarUrl: res.url }));
        toast.success("Tải ảnh đại diện thành công!", { duration: 1500 });
      }
    } catch (err) {
      toast.error(err.message || "Tải ảnh đại diện thất bại.", {
        duration: 1500,
      });
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  };

  const handleOpenAddModal = () => {
    setEditingSeniorId(null);
    setFormData({
      fullName: "",
      birthYear: "1950",
      gender: "FEMALE",
      address: "",
      latitude: 10.776889,
      longitude: 106.700806,
      weightKg: "",
      heightCm: "",
      avatarUrl: "",
      medicalConditions: "",
      allergies: "",
    });
    setFormErrors({});
    setShowAddressSuggestions(false);
    setAddressSuggestions([]);
    setModalOpen(true);
  };

  const handleOpenEditModal = (senior) => {
    setEditingSeniorId(senior.id);
    setFormData({
      fullName: senior.fullName || "",
      birthYear: String(senior.birthYear || senior.yearOfBirth || "1950"),
      gender: senior.gender || "FEMALE",
      address: senior.address || senior.addressFull || "",
      latitude: senior.latitude || senior.addressLatitude || 10.762622,
      longitude: senior.longitude || senior.addressLongitude || 106.682312,
      weightKg:
        senior.weightKg != null && senior.weightKg !== ""
          ? String(senior.weightKg)
          : "",
      heightCm:
        senior.heightCm != null && senior.heightCm !== ""
          ? String(senior.heightCm)
          : "",
      avatarUrl: senior.avatarUrl || "",
      medicalConditions: senior.medicalConditions || "",
      allergies: Array.isArray(senior.allergies)
        ? senior.allergies.join(", ")
        : senior.allergies || "",
    });
    setFormErrors({});
    setShowAddressSuggestions(false);
    setAddressSuggestions([]);
    setModalOpen(true);
  };

  const handleSaveSenior = async (e) => {
    e.preventDefault();
    setFormErrors({});
    const validation = validateSeniorProfile(formData);
    if (!validation.isValid) {
      setFormErrors(validation.errors);
      return;
    }

    try {
      setLoading(true);
      if (editingSeniorId) {
        await seniorService.updateSenior(editingSeniorId, formData);
        toast.success("Cập nhật hồ sơ người cao tuổi thành công!", {
          duration: 1500,
        });
        setModalOpen(false);
        await fetchSeniors(editingSeniorId);
      } else {
        const res = await seniorService.createSenior(formData);
        toast.success("Lưu hồ sơ người cao tuổi thành công!", {
          duration: 1500,
        });
        setModalOpen(false);
        await fetchSeniors(res?.id);
      }
    } catch (err) {
      toast.error(err.message || "Lỗi lưu hồ sơ.", { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSenior = async () => {
    if (!seniorToDelete?.id) return;
    try {
      setLoading(true);
      await seniorService.deleteSenior(seniorToDelete.id);
      toast.success("Đã xóa hồ sơ người cao tuổi thành công!", {
        duration: 1500,
      });
      setDeleteConfirmOpen(false);
      setSeniorToDelete(null);
      await fetchSeniors();
    } catch (err) {
      toast.error(err.message || "Lỗi khi xóa hồ sơ.", { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  const handlePrescriptionUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!selectedSenior) {
      toast.warning("Vui lòng chọn người cao tuổi trước.", { duration: 1500 });
      return;
    }

    try {
      setUploadingPrescription(true);
      const res = await seniorService.ocrScanPrescription(
        selectedSenior.id,
        file,
      );

      if (
        Array.isArray(res?.prescriptionUrls) &&
        res.prescriptionUrls.length > 0
      ) {
        setPrescriptionList(res.prescriptionUrls);
        setPrescriptionPreviewUrl(
          res.prescriptionUrls[res.prescriptionUrls.length - 1],
        );
        setSelectedPrescriptionIndex(res.prescriptionUrls.length - 1);
      } else if (res?.prescriptionUrl) {
        setPrescriptionPreviewUrl(res.prescriptionUrl);
        setPrescriptionList((prev) => [
          ...prev.filter((u) => u !== res.prescriptionUrl),
          res.prescriptionUrl,
        ]);
        setSelectedPrescriptionIndex((prev) => prev);
      }

      toast.success("Tải lên và lưu trữ toa thuốc thành công!", {
        duration: 1500,
      });
    } catch (err) {
      toast.error(err.message || "Tải lên toa thuốc thất bại.", {
        duration: 1500,
      });
    } finally {
      setUploadingPrescription(false);
      e.target.value = "";
    }
  };

  const handleSavePreference = async (e) => {
    e.preventDefault();
    setPrefErrors({});
    const validation = validateSeniorPreference(preferenceData);
    if (!validation.isValid) {
      setPrefErrors(validation.errors);
      return;
    }

    if (!selectedSenior?.id) {
      toast.error("Vui lòng chọn người thân trước khi lưu cấu hình.");
      return;
    }

    try {
      await seniorService.updateSenior(selectedSenior.id, {
        ...selectedSenior,
        fullName: selectedSenior.fullName,
        yearOfBirth: selectedSenior.yearOfBirth,
        gender: selectedSenior.gender,
        addressFull: selectedSenior.addressFull || selectedSenior.address || "TP. Hồ Chí Minh",
        emergencyContactPhone: selectedSenior.emergencyContactPhone || selectedSenior.emergencyPhone || "0901234567",
        mobilityStatus: preferenceData.mobilityLevel,
        preferredAccent: preferenceData.regionAccent,
        communicationStyle: preferenceData.communicationStyle,
        dietaryNotes: preferenceData.dietaryHabit,
      });
      toast.success("Đã lưu cấu hình tâm lý & thói quen người cao tuổi!", {
        duration: 1500,
      });
      await fetchSeniors(selectedSenior.id);
    } catch (err) {
      toast.error(err.message || "Lỗi lưu cấu hình.", { duration: 1500 });
    }
  };

  const handleAddPermission = async (e) => {
    e.preventDefault();
    setPermErrors({});
    const validation = validateFamilyPermission({
      memberEmail: newMemberEmail,
      permissionRole: newMemberRole,
    });
    if (!validation.isValid) {
      setPermErrors(validation.errors);
      return;
    }

    try {
      await seniorService.addFamilyPermission(selectedSenior.id, {
        memberEmail: newMemberEmail.trim(),
        email: newMemberEmail.trim(),
        phoneNumber: newMemberEmail.trim(),
        permissionRole: newMemberRole,
        roleLevel: newMemberRole,
      });
      toast.success("Đã phân quyền thành viên gia đình thành công!", {
        duration: 1500,
      });
      setNewMemberEmail("");
      const perms = await seniorService
        .getFamilyPermissions(selectedSenior.id)
        .catch(() => []);
      setPermissions(Array.isArray(perms) ? perms : []);
    } catch (err) {
      toast.error(err.message || "Không thể chia sẻ quyền.", {
        duration: 1500,
      });
    }
  };

  return (
    <div className="bg-light min-vh-100 pb-5">
      <PortalNav role="CUSTOMER" />

      <div className="container mw-1685">
        <div className="d-flex justify-content-between align-items-center mb-4 bg-white p-4 rounded-4 shadow-sm">
          <div>
            <h3 className="fw-bold mb-1">
              Quản lý Hồ sơ Người cao tuổi & Sức khỏe
            </h3>
            <p className="text-muted small mb-0">
              Lưu trữ bệnh án, số hóa đơn thuốc OCR, thiết lập tính cách & chia
              sẻ quyền giám sát gia đình.
            </p>
          </div>
          <button
            className="btn btn-primary rounded-pill px-4 fw-semibold shadow-sm"
            onClick={handleOpenAddModal}
          >
            <i className="ti ti-user-plus me-1"></i> Thêm Người thân Mới
          </button>
        </div>

        <div className="row g-4">
          {/* Left Column: Seniors List */}
          <div className="col-lg-4">
            <div className="bg-white rounded-4 shadow-sm p-3">
              <h5 className="fw-bold mb-3 px-2">
                Danh sách ({seniors.length})
              </h5>
              {seniors.length === 0 ? (
                <div className="text-center py-4 text-muted small">
                  Chưa có người thân nào. Nhấn nút "Thêm Người thân Mới" để bắt
                  đầu.
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {seniors
                    .slice((seniorPage - 1) * pageSize, seniorPage * pageSize)
                    .map((s) => {
                      const isSelected = selectedSenior?.id === s.id;
                      const birthYear = s.birthYear || s.yearOfBirth || 1950;
                      const age = new Date().getFullYear() - birthYear;
                      const addressStr =
                        s.address || s.addressFull || "Chưa cập nhật địa chỉ";
                      return (
                        <div
                          key={s.id}
                          onClick={() => selectSenior(s)}
                          className={`p-3 rounded-3 border cursor-pointer transition-all ${
                            isSelected
                              ? "border-primary bg-primary-subtle shadow-sm"
                              : "bg-white hover-bg-light"
                          }`}
                          style={{ cursor: "pointer" }}
                        >
                          <div className="d-flex align-items-center gap-2.5">
                            <div
                              className="position-relative flex-shrink-0"
                              style={{ width: 44, height: 44 }}
                            >
                              <img
                                src={getSeniorAvatar(s)}
                                alt={s.fullName}
                                className="rounded-circle border"
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "cover",
                                }}
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.src = s.gender === "MALE" ? DEFAULT_AVATAR_MALE : DEFAULT_AVATAR_FEMALE;
                                }}
                              />
                            </div>
                            <div className="flex-grow-1 overflow-hidden">
                              <div className="d-flex justify-content-between align-items-center mb-1">
                                <h6 className="fw-bold mb-0 text-dark text-truncate">
                                  {s.fullName}
                                </h6>
                                <span className="badge bg-white text-primary border small flex-shrink-0 ms-1">
                                  {age} tuổi
                                </span>
                              </div>
                              <p className="small text-muted mb-1 text-truncate">
                                <i className="ti ti-map-pin me-1"></i>{" "}
                                {addressStr}
                              </p>
                              <div className="d-flex gap-1 flex-wrap">
                                <span className="badge bg-secondary-subtle text-dark small">
                                  {s.gender === "FEMALE" ? "Nữ" : "Nam"}
                                </span>
                                {s.weightKg && (
                                  <span className="badge bg-light text-muted border small">
                                    {s.weightKg} kg
                                  </span>
                                )}
                                {s.heightCm && (
                                  <span className="badge bg-light text-muted border small">
                                    {s.heightCm} cm
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}

              {/* Phân trang danh sách người thân */}
              <div className="mt-3">
                <Pagination
                  currentPage={seniorPage}
                  totalItems={seniors.length}
                  pageSize={pageSize}
                  onPageChange={setSeniorPage}
                />
              </div>
            </div>
          </div>

          {/* Right Column: Senior Details Tabs */}
          <div className="col-lg-8">
            {selectedSenior ? (
              <div className="bg-white rounded-4 shadow-sm p-4">
                {/* Senior Header & Actions */}
                <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 pb-3 border-bottom">
                  <div className="d-flex align-items-center gap-3">
                    <div
                      className="position-relative flex-shrink-0"
                      style={{ width: 60, height: 60 }}
                    >
                      <img
                        src={getSeniorAvatar(selectedSenior)}
                        alt={selectedSenior.fullName}
                        className="rounded-circle border shadow-sm"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = selectedSenior?.gender === "MALE" ? DEFAULT_AVATAR_MALE : DEFAULT_AVATAR_FEMALE;
                        }}
                      />
                      <span
                        className="position-absolute bottom-0 end-0 bg-success border border-white rounded-circle"
                        style={{ width: 13, height: 13 }}
                        title="Hồ sơ hoạt động"
                      ></span>
                    </div>
                    <div>
                      <div className="d-flex align-items-center gap-2">
                        <h4 className="fw-bold mb-0 text-dark">
                          {selectedSenior.fullName}
                        </h4>
                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                          {new Date().getFullYear() -
                            (selectedSenior.birthYear ||
                              selectedSenior.yearOfBirth ||
                              1950)}{" "}
                          tuổi
                        </span>
                        <span className="badge bg-light text-secondary border">
                          {selectedSenior.gender === "FEMALE" ? "Nữ" : "Nam"}
                        </span>
                      </div>
                      <div className="text-muted small mt-1">
                        <i className="ti ti-map-pin me-1 text-danger"></i>{" "}
                        {selectedSenior.address ||
                          selectedSenior.addressFull ||
                          "Chưa cập nhật địa chỉ"}
                      </div>
                    </div>
                  </div>
                  <div className="d-flex gap-2 mt-2 mt-sm-0">
                    <button
                      type="button"
                      className="btn btn-outline-primary rounded-pill px-3 py-1 btn-sm fw-semibold"
                      onClick={() => handleOpenEditModal(selectedSenior)}
                    >
                      <i className="ti ti-edit me-1"></i> Chỉnh sửa
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-danger rounded-pill px-3 py-1 btn-sm fw-semibold"
                      onClick={() => {
                        setSeniorToDelete(selectedSenior);
                        setDeleteConfirmOpen(true);
                      }}
                    >
                      <i className="ti ti-trash me-1"></i> Xóa hồ sơ
                    </button>
                  </div>
                </div>

                {/* Tabs */}
                <ul className="nav nav-pills gap-2 border-bottom pb-3 mb-4">
                  <li className="nav-item">
                    <button
                      className={`nav-link rounded-pill px-3 py-2 fw-semibold ${activeTab === "PROFILE" ? "active" : ""}`}
                      onClick={() => setActiveTab("PROFILE")}
                    >
                      <i className="ti ti-id me-1"></i> Lý lịch Y tế
                    </button>
                  </li>
                  <li className="nav-item">
                    <button
                      className={`nav-link rounded-pill px-3 py-2 fw-semibold ${activeTab === "PRESCRIPTION" ? "active" : ""}`}
                      onClick={() => setActiveTab("PRESCRIPTION")}
                    >
                      <i className="ti ti-file-text me-1"></i> Toa Thuốc Đã Tải
                      Lên
                    </button>
                  </li>
                  <li className="nav-item">
                    <button
                      className={`nav-link rounded-pill px-3 py-2 fw-semibold ${activeTab === "PREFERENCE" ? "active" : ""}`}
                      onClick={() => setActiveTab("PREFERENCE")}
                    >
                      <i className="ti ti-heart-handshake me-1"></i> Tính cách &
                      Thói quen
                    </button>
                  </li>
                  <li className="nav-item">
                    <button
                      className={`nav-link rounded-pill px-3 py-2 fw-semibold ${activeTab === "PERMISSIONS" ? "active" : ""}`}
                      onClick={() => setActiveTab("PERMISSIONS")}
                    >
                      <i className="ti ti-share me-1"></i> Quyền Gia đình
                    </button>
                  </li>
                </ul>

                {/* TAB 1: PROFILE */}
                {activeTab === "PROFILE" && (
                  <div>
                    <h5 className="fw-bold mb-3 text-primary">
                      Thông tin Cơ bản & Bệnh nền
                    </h5>
                    <div className="row g-3 mb-4">
                      <div className="col-md-6">
                        <label className="text-muted small">Họ và tên</label>
                        <div className="fw-bold fs-6">
                          {selectedSenior.fullName}
                        </div>
                      </div>
                      <div className="col-md-3">
                        <label className="text-muted small">Năm sinh</label>
                        <div className="fw-bold fs-6">
                          {selectedSenior.birthYear ||
                            selectedSenior.yearOfBirth ||
                            "1950"}{" "}
                        </div>
                      </div>
                      <div className="col-md-3">
                        <label className="text-muted small">Giới tính</label>
                        <div className="fw-bold fs-6">
                          {selectedSenior.gender === "FEMALE" ? "Nữ" : "Nam"}
                        </div>
                      </div>
                      <div className="col-md-6">
                        <label className="text-muted small">
                          Chiều cao / Cân nặng
                        </label>
                        <div className="fw-bold fs-6">
                          {selectedSenior.heightCm
                            ? `${selectedSenior.heightCm} cm`
                            : "Chưa cập nhật"}{" "}
                          -{" "}
                          {selectedSenior.weightKg
                            ? `${selectedSenior.weightKg} kg`
                            : "Chưa cập nhật"}
                        </div>
                      </div>
                      <div className="col-12">
                        <label className="text-muted small">
                          Địa chỉ nơi ở
                        </label>
                        <div className="fw-bold fs-6">
                          {selectedSenior.address}
                        </div>
                      </div>
                    </div>

                    <div className="p-3 bg-light rounded-3 mb-3 border">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <h6 className="fw-bold text-dark mb-0">
                          <i className="ti ti-notes text-primary me-1"></i> Bệnh nền đã ghi nhận:
                        </h6>
                        {selectedSenior.medicalConditions && (
                          <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                            Đã đồng bộ
                          </span>
                        )}
                      </div>
                      {selectedSenior.medicalConditions ? (
                        <div className="d-flex flex-wrap gap-1 mt-1">
                          {selectedSenior.medicalConditions
                            .split(/[,;\n]+/)
                            .map((c) => c.trim())
                            .filter(Boolean)
                            .map((cond, idx) => (
                              <span
                                key={idx}
                                className="badge bg-danger-subtle text-danger border border-danger-subtle px-2 py-1 fw-medium"
                              >
                                <i className="ti ti-activity me-1"></i>
                                {cond}
                              </span>
                            ))}
                        </div>
                      ) : (
                        <p className="mb-0 text-secondary small">
                          Không có ghi nhận bệnh nền nguy hiểm.
                        </p>
                      )}
                    </div>

                    <div className="p-3 bg-light rounded-3">
                      <h6 className="fw-bold text-danger mb-2">
                        <i className="ti ti-alert-triangle text-danger me-1"></i>{" "}
                        Tiền sử Dị ứng:
                      </h6>
                      <p className="mb-0 text-secondary">
                        {selectedSenior.allergies ||
                          "Không ghi nhận dị ứng thuốc hoặc thức ăn."}
                      </p>
                    </div>
                  </div>
                )}

                {/* TAB 2: TOA THUỐC SỐ HÓA ĐÃ TẢI LÊN */}
                {activeTab === "PRESCRIPTION" && (
                  <div>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <div>
                        <h5 className="fw-bold mb-1">
                          Toa Thuốc Số Hóa Đã Tải Lên
                        </h5>
                        <p className="text-muted small mb-0">
                          Lưu trữ hình ảnh toa thuốc an toàn trong Hồ sơ Y tế để
                          Hộ lý và Bác sĩ tham khảo khi chăm sóc.
                        </p>
                      </div>
                      <div>
                        <label className="btn btn-primary rounded-pill px-3 py-2 cursor-pointer shadow-sm">
                          <i className="ti ti-upload me-1"></i>{" "}
                          {uploadingPrescription
                            ? "Đang lưu trữ..."
                            : "Tải Lên Toa Thuốc Mới"}
                          <input
                            type="file"
                            accept="image/*"
                            className="d-none"
                            onChange={handlePrescriptionUpload}
                            disabled={uploadingPrescription}
                          />
                        </label>
                      </div>
                    </div>

                    {prescriptionList.length > 0 || prescriptionPreviewUrl ? (
                      <div className="p-3 bg-light rounded-4 mb-4 border shadow-sm">
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-2">
                          <div className="d-flex align-items-center gap-3">
                            <div
                              className="position-relative cursor-pointer rounded-3 border overflow-hidden bg-white shadow-sm"
                              style={{ width: 80, height: 80 }}
                              onClick={() => {
                                setZoomLevel(1);
                                setPrescriptionModalOpen(true);
                              }}
                              title="Bấm để phóng to xem chi tiết toa thuốc"
                            >
                              <img
                                src={getFullImageUrl(
                                  prescriptionList[selectedPrescriptionIndex] ||
                                    prescriptionPreviewUrl,
                                )}
                                alt="Toa thuốc gốc"
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "cover",
                                }}
                                onError={(e) => {
                                  e.target.src =
                                    "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=200&q=80";
                                }}
                              />
                              <div
                                className="position-absolute bottom-0 end-0 bg-dark text-white px-1.5 py-0.5 small rounded-start"
                                style={{ fontSize: "10px", opacity: 0.85 }}
                              >
                                <i className="ti ti-zoom-in"></i>
                              </div>
                            </div>
                            <div>
                              <div className="d-flex align-items-center gap-2">
                                <h6 className="fw-bold mb-0">
                                  Toa Thuốc Số Hóa Đã Lưu Trữ
                                </h6>
                                <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill">
                                  {prescriptionList.length > 1
                                    ? `${prescriptionList.length} tài liệu`
                                    : "Đã lưu trữ an toàn"}
                                </span>
                              </div>
                              <span className="small text-muted d-block mt-0.5">
                                Dữ liệu y tế bảo mật, hỗ trợ hộ lý và gia đình
                                theo dõi đơn thuốc chuẩn y khoa.
                              </span>
                            </div>
                          </div>

                          <div className="d-flex align-items-center gap-2">
                            <button
                              type="button"
                              className="btn btn-sm btn-primary rounded-pill px-3 fw-semibold shadow-sm d-flex align-items-center gap-1.5"
                              onClick={() => {
                                setZoomLevel(1);
                                setPrescriptionModalOpen(true);
                              }}
                            >
                              <i className="ti ti-eye fs-6"></i> Xem Toa Thuốc
                            </button>
                            <a
                              href={getFullImageUrl(
                                prescriptionList[selectedPrescriptionIndex] ||
                                  prescriptionPreviewUrl,
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-sm btn-outline-secondary rounded-pill px-3 d-flex align-items-center gap-1"
                              title="Mở ảnh gốc trong tab mới"
                            >
                              <i className="ti ti-external-link"></i> Tab mới
                            </a>
                          </div>
                        </div>

                        {/* Thumbnail gallery if multiple files exist */}
                        {prescriptionList.length > 1 && (
                          <div className="d-flex align-items-center gap-2 pt-2 border-top mt-2 overflow-auto">
                            <span className="small text-muted me-1 text-nowrap">
                              Danh sách ảnh ({prescriptionList.length}):
                            </span>
                            {prescriptionList.map((url, idx) => (
                              <button
                                key={idx}
                                type="button"
                                className={`btn btn-sm p-1 rounded-2 border ${selectedPrescriptionIndex === idx ? "border-primary ring-2" : "border-light-subtle"} bg-white`}
                                style={{ width: 48, height: 48, flexShrink: 0 }}
                                onClick={() => {
                                  setSelectedPrescriptionIndex(idx);
                                  setPrescriptionPreviewUrl(url);
                                }}
                              >
                                <img
                                  src={getFullImageUrl(url)}
                                  alt={`Toa thuốc ${idx + 1}`}
                                  style={{
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                  }}
                                  onError={(e) => {
                                    e.target.src =
                                      "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=100&q=80";
                                  }}
                                />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-5 bg-light rounded-4 border text-muted">
                        <i className="ti ti-file-upload fs-1 text-secondary mb-2 d-block"></i>
                        <div className="fw-semibold mb-1">
                          Chưa có toa thuốc nào được lưu trữ
                        </div>
                        <p className="small mb-3">
                          Nhấn nút "Tải Lên Toa Thuốc Mới" ở trên để chụp hoặc
                          tải ảnh đơn thuốc của cụ.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: PREFERENCE */}
                {activeTab === "PREFERENCE" && (
                  <form onSubmit={handleSavePreference}>
                    <h5 className="fw-bold mb-2">
                      Hồ sơ Tính cách & Thói quen Sinh hoạt
                    </h5>
                    <p className="text-muted small mb-4">
                      Dữ liệu phục vụ thuật toán Vibe-Matching để ghép Hộ lý có
                      chuyên môn và tính cách tương thích nhất với cụ.
                    </p>

                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label fw-semibold small">
                          Mức độ vận động của cụ
                        </label>
                        <select
                          className={`form-select ${prefErrors.mobilityLevel ? "is-invalid" : ""}`}
                          value={preferenceData.mobilityLevel}
                          onChange={(e) =>
                            setPreferenceData({
                              ...preferenceData,
                              mobilityLevel: e.target.value,
                            })
                          }
                        >
                          <option value="INDEPENDENT">
                            Cụ còn tự đi lại, sinh hoạt được
                          </option>
                          <option value="CAN_WALK_ASSISTED">
                            Đi lại yếu, cần người dìu đỡ
                          </option>
                          <option value="BEDRIDDEN">
                            Nằm bất động / Liệt giường một chỗ
                          </option>
                        </select>
                        {prefErrors.mobilityLevel && (
                          <div className="invalid-feedback">
                            {prefErrors.mobilityLevel}
                          </div>
                        )}
                      </div>

                      <div className="col-md-6">
                        <label className="form-label fw-semibold small">
                          Vùng miền / Giọng nói ưu tiên
                        </label>
                        <select
                          className={`form-select ${prefErrors.regionAccent ? "is-invalid" : ""}`}
                          value={preferenceData.regionAccent}
                          onChange={(e) =>
                            setPreferenceData({
                              ...preferenceData,
                              regionAccent: e.target.value,
                            })
                          }
                        >
                          <option value="MIEN_NAM">Giọng Miền Nam</option>
                          <option value="MIEN_TAY">
                            Giọng Miền Tây (dễ mến, ngọt ngào)
                          </option>
                          <option value="MIEN_TRUNG">Giọng Miền Trung</option>
                          <option value="MIEN_BAC">Giọng Miền Bắc</option>
                        </select>
                        {prefErrors.regionAccent && (
                          <div className="invalid-feedback">
                            {prefErrors.regionAccent}
                          </div>
                        )}
                      </div>

                      <div className="col-md-6">
                        <label className="form-label fw-semibold small">
                          Sở thích giao tiếp & Bầu bạn
                        </label>
                        <select
                          className="form-select"
                          value={preferenceData.communicationStyle}
                          onChange={(e) =>
                            setPreferenceData({
                              ...preferenceData,
                              communicationStyle: e.target.value,
                            })
                          }
                        >
                          <option value="TALKATIVE">
                            Thích người nói nhiều, rôm rả tâm sự
                          </option>
                          <option value="QUIET">
                            Thích không gian yên tĩnh, nhẹ nhàng
                          </option>
                          <option value="OLD_STORIES">
                            Thích nghe kể chuyện đời xưa, đọc báo
                          </option>
                          <option value="RADIO_TV">
                            Thích nghe đài, xem ti vi cùng
                          </option>
                        </select>
                      </div>

                      <div className="col-md-6">
                        <label className="form-label fw-semibold small">
                          Thói quen ăn uống
                        </label>
                        <select
                          className="form-select"
                          value={preferenceData.dietaryHabit}
                          onChange={(e) =>
                            setPreferenceData({
                              ...preferenceData,
                              dietaryHabit: e.target.value,
                            })
                          }
                        >
                          <option value="NORMAL">
                            Ăn bình thường theo gia đình
                          </option>
                          <option value="LOW_SALT">
                            Ăn nhạt (giảm muối cho bệnh tim mạch)
                          </option>
                          <option value="VEGETARIAN">Ăn chay định kỳ</option>
                          <option value="PUREED">
                            Ăn xay nhuyễn / cháo súp (tránh sặc)
                          </option>
                        </select>
                      </div>

                      <div className="col-12 mt-4">
                        <button
                          type="submit"
                          className="btn btn-primary rounded-pill px-4 fw-semibold"
                        >
                          Lưu Cấu Hình Tính Cách
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {/* TAB 4: PERMISSIONS */}
                {activeTab === "PERMISSIONS" && (
                  <div>
                    <h5 className="fw-bold mb-1">
                      Chia sẻ Quyền Giám sát Gia đình
                    </h5>
                    <p className="text-muted small mb-4">
                      Cấp quyền cho con cháu, người thân trong nhà cùng theo dõi
                      dòng thời gian ca trực và nhận cảnh báo khẩn cấp.
                    </p>

                    <form
                      onSubmit={handleAddPermission}
                      className="p-3 bg-light rounded-3 mb-4"
                    >
                      <div className="row g-2 align-items-end">
                        <div className="col-md-6">
                          <label className="form-label fw-semibold small mb-1">
                            Email thành viên cần chia sẻ
                          </label>
                          <input
                            type="email"
                            className={`form-control ${permErrors.memberEmail ? "is-invalid" : ""}`}
                            style={{ height: "40px" }}
                            placeholder="congai@gmail.com..."
                            value={newMemberEmail}
                            onChange={(e) => setNewMemberEmail(e.target.value)}
                          />
                          {permErrors.memberEmail && (
                            <div className="invalid-feedback">
                              {permErrors.memberEmail}
                            </div>
                          )}
                        </div>
                        <div className="col-md-4">
                          <label className="form-label fw-semibold small mb-1">
                            Vai trò / Quyền hạn
                          </label>
                          <select
                            className={`form-select ${permErrors.permissionRole ? "is-invalid" : ""}`}
                            style={{ height: "40px" }}
                            value={newMemberRole}
                            onChange={(e) => setNewMemberRole(e.target.value)}
                          >
                            <option value="VIEWER">Viewer</option>
                            <option value="OWNER">Owner</option>
                          </select>
                          {permErrors.permissionRole && (
                            <div className="invalid-feedback">
                              {permErrors.permissionRole}
                            </div>
                          )}
                        </div>
                        <div className="col-md-2">
                          <button
                            type="submit"
                            className="btn btn-primary w-100 rounded-pill fw-semibold"
                            style={{ height: "40px" }}
                          >
                            Gửi Lời Mời
                          </button>
                        </div>
                      </div>
                    </form>

                    <h6 className="fw-bold mb-2">
                      Thành viên có quyền truy cập
                    </h6>
                    <div className="list-group">
                      <div className="list-group-item d-flex justify-content-between align-items-center">
                        <div>
                          <div className="fw-bold text-dark">Bạn (Chủ hộ)</div>
                          <span className="text-muted small">
                            Toàn quyền quản lý, thanh toán và khiếu nại
                          </span>
                        </div>
                        <span className="badge bg-primary rounded-pill">
                          Owner
                        </span>
                      </div>
                      {permissions.map((p, idx) => (
                        <div
                          key={idx}
                          className="list-group-item d-flex justify-content-between align-items-center"
                        >
                          <div>
                            <div className="fw-bold text-dark">
                              {p.memberEmail || p.email || p.phoneNumber}
                            </div>
                            <span className="text-muted small">
                              {p.permissionRole === "OWNER"
                                ? "Chủ hộ"
                                : "Người quan sát"}
                            </span>
                          </div>
                          <span
                            className={`badge ${p.permissionRole === "OWNER" ? "bg-primary" : "bg-secondary"} rounded-pill`}
                          >
                            {p.permissionRole}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-4 shadow-sm p-5 text-center text-muted">
                Vui lòng chọn hoặc thêm hồ sơ người cao tuổi bên trái.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal: Add Senior Profile */}
      {modalOpen && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10500 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-md">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header py-2.5 px-3 border-0 border-bottom bg-light">
                <h6 className="modal-title fw-bold text-dark mb-0">
                  <i className="ti ti-user-plus me-1.5 text-primary"></i>
                  {editingSeniorId
                    ? "Chỉnh Sửa Hồ Sơ Người Cao Tuổi"
                    : "Thêm Hồ Sơ Người Cao Tuổi"}
                </h6>
                <button
                  type="button"
                  className="btn-close btn-sm"
                  onClick={() => setModalOpen(false)}
                ></button>
              </div>
              <form onSubmit={handleSaveSenior}>
                <div
                  className="modal-body p-3"
                  style={{ maxHeight: "75vh", overflowY: "auto" }}
                >
                  {/* Avatar Upload with Friendly Default Preview */}
                  <div className="d-flex align-items-center gap-3 mb-3 p-2.5 bg-light rounded-3 border">
                    <div
                      className="position-relative flex-shrink-0"
                      style={{ width: 68, height: 68 }}
                    >
                      <img
                        src={getSeniorAvatar(
                          formData.gender,
                          formData.avatarUrl,
                        )}
                        alt="Ảnh đại diện cụ"
                        className="rounded-circle border shadow-sm bg-white"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = formData.gender === "MALE" ? DEFAULT_AVATAR_MALE : DEFAULT_AVATAR_FEMALE;
                        }}
                      />
                      {uploadingAvatar && (
                        <div className="position-absolute top-0 start-0 w-100 h-100 rounded-circle bg-dark bg-opacity-50 d-flex align-items-center justify-content-center text-white small">
                          <span
                            className="spinner-border spinner-border-sm"
                            role="status"
                          ></span>
                        </div>
                      )}
                    </div>
                    <div className="flex-grow-1">
                      <label className="form-label fw-bold small mb-1 d-block">
                        Ảnh đại diện người cao tuổi
                      </label>
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <label className="btn btn-sm btn-outline-primary rounded-pill px-3 py-1 cursor-pointer mb-0">
                          <i className="ti ti-camera me-1"></i>
                          {uploadingAvatar
                            ? "Đang tải ảnh..."
                            : formData.avatarUrl
                              ? "Đổi ảnh đại diện"
                              : "Tải ảnh đại diện"}
                          <input
                            type="file"
                            accept="image/*"
                            className="d-none"
                            onChange={handleAvatarFileChange}
                            disabled={uploadingAvatar}
                          />
                        </label>
                        {formData.avatarUrl && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-1"
                            onClick={() =>
                              setFormData({ ...formData, avatarUrl: "" })
                            }
                            title="Dùng ảnh mặc định"
                          >
                            <i className="ti ti-trash me-1"></i>Dùng mặc định
                          </button>
                        )}
                      </div>
                      <span className="text-muted" style={{ fontSize: "11px" }}>
                        {formData.avatarUrl
                          ? "Đã có ảnh tải lên."
                          : "Nếu chưa tải ảnh, hệ thống hiển thị ảnh đại diện mặc định thân thiện."}
                      </span>
                    </div>
                  </div>

                  <div className="mb-2">
                    <label className="form-label fw-bold small mb-1">
                      Họ và tên cụ *
                    </label>
                    <input
                      type="text"
                      className={`form-control form-control-sm rounded-3 ${formErrors.fullName ? "is-invalid" : ""}`}
                      placeholder="Ví dụ: Nguyễn Thị Hoa"
                      value={formData.fullName}
                      onChange={(e) =>
                        setFormData({ ...formData, fullName: e.target.value })
                      }
                    />
                    {formErrors.fullName && (
                      <div className="invalid-feedback">
                        {formErrors.fullName}
                      </div>
                    )}
                  </div>

                  <div className="row g-2 mb-2">
                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Năm sinh *
                      </label>
                      <input
                        type="number"
                        className={`form-control form-control-sm rounded-3 ${formErrors.birthYear ? "is-invalid" : ""}`}
                        placeholder="1950"
                        value={formData.birthYear}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            birthYear: e.target.value,
                          })
                        }
                      />
                      {formErrors.birthYear && (
                        <div className="invalid-feedback">
                          {formErrors.birthYear}
                        </div>
                      )}
                    </div>

                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Giới tính *
                      </label>
                      <select
                        className={`form-select form-select-sm rounded-3 ${formErrors.gender ? "is-invalid" : ""}`}
                        value={formData.gender}
                        style={{ height: "60px" }}
                        onChange={(e) =>
                          setFormData({ ...formData, gender: e.target.value })
                        }
                      >
                        <option value="MALE">Nam</option>
                        <option value="FEMALE">Nữ</option>
                      </select>
                      {formErrors.gender && (
                        <div className="invalid-feedback">
                          {formErrors.gender}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mb-2 position-relative">
                    <label className="form-label fw-bold small mb-1">
                      Địa chỉ *
                    </label>
                    <div className="input-group input-group-sm">
                      <input
                        type="text"
                        className={`form-control form-control-sm rounded-end-3 ${formErrors.address ? "is-invalid" : ""}`}
                        placeholder="Nhập quận/huyện, tên đường, phường/xã để hệ thống gợi ý..."
                        value={formData.address}
                        autoComplete="off"
                        onChange={(e) => {
                          setFormData({ ...formData, address: e.target.value });
                          setShowAddressSuggestions(true);
                        }}
                        onFocus={() => {
                          setShowAddressSuggestions(true);
                        }}
                      />
                    </div>
                    {formErrors.address && (
                      <div className="invalid-feedback d-block">
                        {formErrors.address}
                      </div>
                    )}

                    {/* Address Autocomplete Dropdown */}
                    {showAddressSuggestions &&
                      addressSuggestions.length > 0 && (
                        <div
                          className="position-absolute start-0 end-0 bg-white border rounded-3 shadow-lg p-1 mt-1 z-3"
                          style={{
                            maxHeight: "220px",
                            overflowY: "auto",
                            zIndex: 10550,
                          }}
                        >
                          <div className="px-2 py-1 small text-muted border-bottom d-flex justify-content-between align-items-center">
                            <span>
                              <i className="ti ti-sparkles text-warning me-1"></i>
                              Gợi ý địa chỉ từ bản đồ (
                              {addressSuggestions.length})
                            </span>
                            <button
                              type="button"
                              className="btn-close btn-sm"
                              style={{ fontSize: "8px" }}
                              onClick={() => setShowAddressSuggestions(false)}
                            ></button>
                          </div>
                          {addressSuggestions.map((item, idx) => {
                            const mainName =
                              item.shortName ||
                              (
                                item.displayName ||
                                item.display_name ||
                                ""
                              ).split(",")[0] ||
                              "Địa chỉ";
                            const fullAddr =
                              item.displayName ||
                              item.display_name ||
                              item.address ||
                              mainName;
                            return (
                              <div
                                key={idx}
                                className="p-2 small rounded-2 hover-bg-light cursor-pointer border-bottom border-light text-dark"
                                style={{ cursor: "pointer" }}
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  handleSelectAddressSuggestion(item);
                                }}
                              >
                                <div className="d-flex align-items-start gap-2">
                                  <i className="ti ti-map-pin-filled text-danger mt-0.5 flex-shrink-0"></i>
                                  <div className="flex-grow-1 min-w-0">
                                    <div
                                      className="fw-semibold text-truncate"
                                      style={{ maxWidth: "380px" }}
                                    >
                                      {mainName}
                                    </div>
                                    <div
                                      className="text-muted text-truncate"
                                      style={{
                                        fontSize: "11px",
                                        maxWidth: "380px",
                                      }}
                                    >
                                      {fullAddr}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                  </div>

                  <div className="row g-2 mb-2">
                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Chiều cao (cm)
                      </label>
                      <input
                        type="number"
                        className={`form-control form-control-sm rounded-3 ${formErrors.heightCm ? "is-invalid" : ""}`}
                        placeholder="160"
                        value={formData.heightCm}
                        onChange={(e) =>
                          setFormData({ ...formData, heightCm: e.target.value })
                        }
                      />
                      {formErrors.heightCm && (
                        <div className="invalid-feedback">
                          {formErrors.heightCm}
                        </div>
                      )}
                    </div>

                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Cân nặng (kg)
                      </label>
                      <input
                        type="number"
                        className={`form-control form-control-sm rounded-3 ${formErrors.weightKg ? "is-invalid" : ""}`}
                        placeholder="55"
                        value={formData.weightKg}
                        onChange={(e) =>
                          setFormData({ ...formData, weightKg: e.target.value })
                        }
                      />
                      {formErrors.weightKg && (
                        <div className="invalid-feedback">
                          {formErrors.weightKg}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small mb-1">
                      Bệnh nền cần lưu ý
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm rounded-3 mb-2"
                      placeholder="Ví dụ: Cao huyết áp, Đái tháo đường, Sa sút trí tuệ..."
                      value={formData.medicalConditions}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          medicalConditions: e.target.value,
                        })
                      }
                    />
                    <div className="d-flex flex-wrap gap-1 align-items-center">
                      <span className="text-muted small me-1" style={{ fontSize: "0.75rem" }}>
                        Gợi ý nhanh:
                      </span>
                      {[
                        "Cao huyết áp",
                        "Đái tháo đường",
                        "Phục hồi sau tai biến",
                        "Sa sút trí tuệ",
                        "Bệnh tim mạch",
                        "Viêm khớp",
                      ].map((tag) => {
                        const isSelected = (formData.medicalConditions || "")
                          .toLowerCase()
                          .includes(tag.toLowerCase());
                        return (
                          <button
                            key={tag}
                            type="button"
                            className={`btn btn-xs py-0 px-2 rounded-pill ${
                              isSelected
                                ? "btn-teal text-white"
                                : "btn-outline-secondary"
                            }`}
                            style={{
                              fontSize: "0.75rem",
                              backgroundColor: isSelected ? "#068075" : "transparent",
                              borderColor: isSelected ? "#068075" : "#ced4da",
                              color: isSelected ? "#ffffff" : "#495057",
                            }}
                            onClick={() => {
                              const current = (formData.medicalConditions || "")
                                .split(/[,;]+/)
                                .map((s) => s.trim())
                                .filter(Boolean);
                              let next;
                              if (isSelected) {
                                next = current.filter(
                                  (item) =>
                                    item.toLowerCase() !== tag.toLowerCase()
                                );
                              } else {
                                next = [...current, tag];
                              }
                              setFormData({
                                ...formData,
                                medicalConditions: next.join(", "),
                              });
                            }}
                          >
                            {isSelected ? `✓ ${tag}` : `+ ${tag}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mb-1">
                    <label className="form-label fw-bold small mb-1">
                      Tiền sử dị ứng thuốc / thức ăn
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm rounded-3"
                      placeholder="Ví dụ: Dị ứng Penicillin, dị ứng hải sản..."
                      value={formData.allergies}
                      onChange={(e) =>
                        setFormData({ ...formData, allergies: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div className="modal-footer py-2 px-3 border-0 border-top bg-light rounded-bottom-4">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setModalOpen(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary rounded-pill px-4 fw-semibold"
                    disabled={loading}
                  >
                    {loading
                      ? "Đang lưu..."
                      : editingSeniorId
                        ? "Cập nhật"
                        : "Lưu Hồ Sơ"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirm Delete Senior */}
      {deleteConfirmOpen && seniorToDelete && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10600 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-sm">
            <div className="modal-content rounded-4 border-0 shadow text-center p-3">
              <div className="modal-body">
                <div className="text-danger mb-3">
                  <i className="ti ti-alert-triangle fs-1"></i>
                </div>
                <h5 className="fw-bold mb-2">Xác nhận xóa hồ sơ?</h5>
                <p className="text-muted small mb-4">
                  Bạn có chắc chắn muốn xóa hồ sơ của{" "}
                  <strong>{seniorToDelete.fullName}</strong>? Dữ liệu lịch sử
                  chăm sóc sẽ được lưu trữ an toàn.
                </p>
                <div className="d-flex gap-2 justify-content-center">
                  <button
                    type="button"
                    className="btn btn-light rounded-pill px-3"
                    onClick={() => {
                      setDeleteConfirmOpen(false);
                      setSeniorToDelete(null);
                    }}
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger rounded-pill px-3 fw-semibold"
                    onClick={handleDeleteSenior}
                    disabled={loading}
                  >
                    {loading ? "Đang xóa..." : "Xác nhận xóa"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Full Prescription Viewer Lightbox */}
      {prescriptionModalOpen && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.75)", zIndex: 10700 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPrescriptionModalOpen(false);
          }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
            <div className="modal-content rounded-4 border-0 shadow-lg overflow-hidden">
              <div className="modal-header bg-light py-2.5 px-4 border-bottom">
                <div className="d-flex align-items-center gap-2">
                  <div className="bg-primary-subtle text-primary p-2 rounded-circle d-flex align-items-center justify-content-center">
                    <i className="ti ti-file-text fs-5"></i>
                  </div>
                  <div>
                    <h6 className="modal-title fw-bold mb-0">
                      Chi Tiết Toa Thuốc Số Hóa —{" "}
                      {selectedSenior?.fullName || "Người cao tuổi"}
                    </h6>
                    <span className="small text-muted">
                      Medical Vault &bull;{" "}
                      {prescriptionList.length > 0
                        ? `Ảnh ${selectedPrescriptionIndex + 1} / ${prescriptionList.length}`
                        : "Ảnh toa thuốc"}
                    </span>
                  </div>
                </div>

                <div className="d-flex align-items-center gap-2">
                  {/* Zoom controls */}
                  <div className="btn-group btn-group-sm bg-white rounded-pill border p-0.5 shadow-xs">
                    <button
                      type="button"
                      className="btn btn-sm btn-light border-0 rounded-circle"
                      style={{ width: 28, height: 28, padding: 0 }}
                      onClick={() =>
                        setZoomLevel((z) =>
                          Math.max(0.6, Number((z - 0.2).toFixed(1))),
                        )
                      }
                      title="Thu nhỏ"
                    >
                      <i className="ti ti-zoom-out"></i>
                    </button>
                    <span className="px-2 py-0.5 small fw-semibold text-muted d-flex align-items-center">
                      {Math.round(zoomLevel * 100)}%
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-light border-0 rounded-circle"
                      style={{ width: 28, height: 28, padding: 0 }}
                      onClick={() =>
                        setZoomLevel((z) =>
                          Math.min(2.5, Number((z + 0.2).toFixed(1))),
                        )
                      }
                      title="Phóng to"
                    >
                      <i className="ti ti-zoom-in"></i>
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-light border-0 rounded-circle text-muted"
                      style={{ width: 28, height: 28, padding: 0 }}
                      onClick={() => setZoomLevel(1)}
                      title="Đặt lại 100%"
                    >
                      <i className="ti ti-refresh"></i>
                    </button>
                  </div>

                  {/* Open raw */}
                  <a
                    href={getFullImageUrl(
                      prescriptionList[selectedPrescriptionIndex] ||
                        prescriptionPreviewUrl,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-1 d-flex align-items-center gap-1"
                    title="Mở tab mới"
                  >
                    <i className="ti ti-external-link"></i> Tab mới
                  </a>

                  <button
                    type="button"
                    className="btn-close ms-1"
                    onClick={() => setPrescriptionModalOpen(false)}
                    aria-label="Close"
                  ></button>
                </div>
              </div>

              <div
                className="modal-body p-3 bg-dark-subtle d-flex flex-column align-items-center justify-content-center overflow-auto"
                style={{ minHeight: "420px", maxHeight: "72vh" }}
              >
                {/* Multi-image thumbnails strip inside modal */}
                {prescriptionList.length > 1 && (
                  <div className="d-flex align-items-center gap-2 mb-3 bg-white p-2 rounded-pill shadow-sm">
                    <span className="small text-muted px-2">Chọn ảnh:</span>
                    {prescriptionList.map((url, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className={`btn btn-sm rounded-pill px-3 py-1 fw-semibold ${
                          selectedPrescriptionIndex === idx
                            ? "btn-primary shadow-sm"
                            : "btn-outline-secondary border-0"
                        }`}
                        onClick={() => {
                          setSelectedPrescriptionIndex(idx);
                          setPrescriptionPreviewUrl(url);
                        }}
                      >
                        Toa #{idx + 1}
                      </button>
                    ))}
                  </div>
                )}

                <div
                  className="rounded-3 shadow-sm bg-white p-2 d-flex align-items-center justify-content-center"
                  style={{
                    maxWidth: "100%",
                    overflow: "auto",
                    transition: "all 0.2s ease",
                  }}
                >
                  <img
                    src={getFullImageUrl(
                      prescriptionList[selectedPrescriptionIndex] ||
                        prescriptionPreviewUrl,
                    )}
                    alt="Toa thuốc chi tiết"
                    style={{
                      transform: `scale(${zoomLevel})`,
                      transformOrigin: "center center",
                      transition: "transform 0.18s ease-out",
                      maxWidth: "100%",
                      maxHeight: "62vh",
                      objectFit: "contain",
                      display: "block",
                      borderRadius: "6px",
                    }}
                    onError={(e) => {
                      e.target.src =
                        "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=80";
                    }}
                  />
                </div>
              </div>

              <div className="modal-footer py-2 px-3 bg-light border-top d-flex justify-content-between align-items-center">
                <div className="small text-muted d-flex align-items-center gap-1.5">
                  <i className="ti ti-shield-check text-success fs-5"></i>
                  <span>
                    Dữ liệu nhị phân y tế được bảo mật trong Medical Vault &
                    liên kết lịch nhắc thuốc của Hộ lý.
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary rounded-pill px-4"
                  onClick={() => setPrescriptionModalOpen(false)}
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SeniorManagement;
