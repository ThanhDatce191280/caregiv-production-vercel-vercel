import React, { useState, useEffect } from "react";
import {
  getStoredUser,
  getUserRole,
  getToken,
  setStoredAuth,
} from "../../utils/auth";
import { userService } from "../../services/userService";
import { validateChangePasswordForm } from "../../utils/validation";
import toast from "../../utils/toast";
import AddressAutocompleteInput from "./AddressAutocompleteInput";

const isMockBank = (accNum) => !accNum || accNum === "0123456789";
const isMockName = (accName) => !accName || accName === "LE THI MAI";

export function ProfileModal({ isOpen, onClose }) {
  // Mode: 'VIEW' (default) | 'EDIT' | 'PASSWORD'
  const [mode, setMode] = useState("VIEW");
  const [loading, setLoading] = useState(false);

  // Profile info state
  const [profileData, setProfileData] = useState(() => {
    const user = getStoredUser() || {};
    return {
      fullName: user?.fullName || "",
      phone: user?.phoneNumber || user?.phone || "",
      email: user?.email || "",
      avatarUrl: user?.avatarUrl || "",
      role: getUserRole() || "CUSTOMER",
      address: user?.address || "",
      addressLatitude: user?.addressLatitude || null,
      addressLongitude: user?.addressLongitude || null,
      bankBin: user?.bankBin || "970436",
      bankAccountNumber: isMockBank(user?.bankAccountNumber) ? "" : user.bankAccountNumber,
      bankAccountName: isMockName(user?.bankAccountName) ? "" : user.bankAccountName,
      bankName: user?.bankName || "Vietcombank",
      hospitalOrFacility: user?.hospitalOrFacility || "",
      universityName: user?.universityName || "",
      totalCompletedShifts: user?.totalCompletedShifts || 0,
      ratingAverage: user?.ratingAverage || null,
      totalCareHours: user?.totalCareHours || 0,
      ratingCount: user?.ratingCount || 0,
      reputationScore: user?.reputationScore || 100,
    };
  });

  const [avatarPreview, setAvatarPreview] = useState("");

  // Password state
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [passErrors, setPassErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      setMode("VIEW");
      setPassErrors({});
      setAvatarPreview("");
      const user = getStoredUser() || {};
      setProfileData({
        fullName: user?.fullName || "",
        phone: user?.phoneNumber || user?.phone || "",
        email: user?.email || "",
        avatarUrl: user?.avatarUrl || "",
        role: getUserRole() || "CUSTOMER",
        caregiverType: user?.caregiverType || "",
        contractType: user?.contractType || "",
        badgeTier: user?.badgeTier || 1,
        address: user?.address || "",
        addressLatitude: user?.addressLatitude || null,
        addressLongitude: user?.addressLongitude || null,
        bankBin: user?.bankBin || "970436",
        bankAccountNumber: isMockBank(user?.bankAccountNumber) ? "" : user.bankAccountNumber,
        bankAccountName: isMockName(user?.bankAccountName) ? "" : user.bankAccountName,
        bankName: user?.bankName || "Vietcombank",
        hospitalOrFacility: user?.hospitalOrFacility || "",
        universityName: user?.universityName || "",
        totalCompletedShifts: user?.totalCompletedShifts || 0,
        ratingAverage: user?.ratingAverage || null,
        totalCareHours: user?.totalCareHours || 0,
        ratingCount: user?.ratingCount || 0,
        reputationScore: user?.reputationScore || 100,
      });
      // Non-blocking background sync
      userService
        .getProfile()
        .then((res) => {
          if (res) {
            setProfileData((prev) => {
              const rawAccNum = res.bankAccountNumber || prev.bankAccountNumber || "";
              const cleanAccNum = isMockBank(rawAccNum) ? "" : rawAccNum;
              const rawAccName = res.bankAccountName || prev.bankAccountName || "";
              const cleanAccName = isMockName(rawAccName) ? "" : rawAccName;
              return {
                ...prev,
                fullName: res.fullName || prev.fullName,
                phone: res.phone || res.phoneNumber || prev.phone,
                email: res.email || prev.email,
                avatarUrl: res.avatarUrl || prev.avatarUrl,
                caregiverType: res.caregiverType || prev.caregiverType,
                contractType: res.contractType || prev.contractType,
                badgeTier:
                  res.badgeTier !== undefined ? res.badgeTier : prev.badgeTier,
                address: res.address || prev.address || "",
                addressLatitude: res.addressLatitude || prev.addressLatitude,
                addressLongitude: res.addressLongitude || prev.addressLongitude,
                bankBin: res.bankBin || prev.bankBin || "970436",
                bankAccountNumber: cleanAccNum,
                bankAccountName: cleanAccName,
                bankName: res.bankName || prev.bankName || "Vietcombank",
                hospitalOrFacility:
                  res.hospitalOrFacility || prev.hospitalOrFacility || "",
                universityName: res.universityName || prev.universityName || "",
                totalCompletedShifts:
                  res.totalCompletedShifts !== undefined
                    ? res.totalCompletedShifts
                    : (res.completedShiftsCount !== undefined ? res.completedShiftsCount : prev.totalCompletedShifts),
                ratingAverage:
                  res.ratingAverage !== undefined
                    ? res.ratingAverage
                    : prev.ratingAverage,
                totalCareHours:
                  res.totalCareHours !== undefined
                    ? res.totalCareHours
                    : prev.totalCareHours,
                ratingCount:
                  res.ratingCount !== undefined
                    ? res.ratingCount
                    : prev.ratingCount,
                reputationScore:
                  res.reputationScore !== undefined
                    ? res.reputationScore
                    : prev.reputationScore,
              };
            });
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Popular banks in Vietnam
  const VIETNAM_BANKS = [
    { bin: "970436", name: "Vietcombank", shortName: "VCB" },
    { bin: "970422", name: "MBBank (Quân Đội)", shortName: "MB" },
    { bin: "970407", name: "Techcombank", shortName: "TCB" },
    { bin: "970415", name: "VietinBank", shortName: "CTG" },
    { bin: "970418", name: "BIDV", shortName: "BIDV" },
    { bin: "970432", name: "VPBank", shortName: "VPB" },
    { bin: "970416", name: "ACB (Á Châu)", shortName: "ACB" },
    { bin: "970423", name: "TPBank", shortName: "TPB" },
    { bin: "970441", name: "VIB", shortName: "VIB" },
    { bin: "970403", name: "Sacombank", shortName: "STB" },
    { bin: "970448", name: "OCB", shortName: "OCB" },
    { bin: "970424", name: "Shinhan Bank", shortName: "SHBVN" },
  ];

  // Handle binary avatar file upload (NOT LINK)
  const handleAvatarFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
        setProfileData((prev) => ({ ...prev, avatarUrl: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!profileData.fullName.trim()) {
      toast.warning("Vui lòng nhập họ và tên.", { duration: 1500 });
      return;
    }

    if (profileData.role === "CAREGIVER") {
      if (!profileData.address || !profileData.address.trim()) {
        toast.warning(
          "Hộ lý/Sinh viên y dược bắt buộc phải cập nhật Địa chỉ để hệ thống tính bán kính gần nhất ghép ca!",
          { duration: 2500 },
        );
        return;
      }
      if (
        profileData.bankAccountNumber &&
        profileData.bankAccountNumber.trim().length > 0 &&
        profileData.bankAccountNumber.trim().length < 6
      ) {
        toast.warning(
          "Số tài khoản ngân hàng không hợp lệ (tối thiểu 6 chữ số).",
          { duration: 2500 },
        );
        return;
      }
    }

    try {
      setLoading(true);
      const res = await userService.updateProfile({
        fullName: profileData.fullName.trim(),
        phone: profileData.phone.trim(),
        avatarUrl: profileData.avatarUrl,
        address: profileData.address,
        addressLatitude: profileData.addressLatitude,
        addressLongitude: profileData.addressLongitude,
        bankBin: profileData.bankBin,
        bankAccountNumber: profileData.bankAccountNumber?.trim(),
        bankAccountName: profileData.bankAccountName?.trim().toUpperCase(),
        bankName: profileData.bankName,
        hospitalOrFacility: profileData.hospitalOrFacility?.trim() || null,
        universityName: profileData.universityName?.trim() || null,
      });

      // Update local storage and trigger global sync event across Header and Layouts
      const curr = getStoredUser() || {};
      const updatedUser = {
        ...curr,
        fullName: profileData.fullName.trim(),
        phoneNumber: profileData.phone.trim(),
        avatarUrl: res?.avatarUrl || profileData.avatarUrl,
        address: profileData.address,
        addressLatitude: profileData.addressLatitude,
        addressLongitude: profileData.addressLongitude,
        bankBin: profileData.bankBin,
        bankAccountNumber: profileData.bankAccountNumber?.trim(),
        bankAccountName: profileData.bankAccountName?.trim().toUpperCase(),
        bankName: profileData.bankName,
        hospitalOrFacility: profileData.hospitalOrFacility?.trim() || "",
        universityName: profileData.universityName?.trim() || "",
      };
      const token = getToken();
      if (token) {
        setStoredAuth(token, updatedUser);
      }

      setProfileData((prev) => ({
        ...prev,
        avatarUrl: res?.avatarUrl || profileData.avatarUrl,
        address: profileData.address,
        addressLatitude: profileData.addressLatitude,
        addressLongitude: profileData.addressLongitude,
        bankBin: profileData.bankBin,
        bankAccountNumber: profileData.bankAccountNumber?.trim(),
        bankAccountName: profileData.bankAccountName?.trim().toUpperCase(),
        bankName: profileData.bankName,
        hospitalOrFacility: profileData.hospitalOrFacility?.trim() || "",
        universityName: profileData.universityName?.trim() || "",
      }));

      toast.success("Cập nhật thông tin cá nhân thành công!", {
        duration: 1500,
      });
      setMode("VIEW");
    } catch (err) {
      toast.error(err.message || "Lỗi cập nhật hồ sơ.", { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPassErrors({});
    const validation = validateChangePasswordForm(passwordData);
    if (!validation.isValid) {
      setPassErrors(validation.errors);
      return;
    }

    try {
      setLoading(true);
      await userService.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      toast.success("Đổi mật khẩu thành công!", { duration: 1500 });
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setMode("VIEW");
    } catch (err) {
      toast.error(err.message || "Đổi mật khẩu thất bại.", { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  const getRoleLabel = (role) => {
    const normalized = (role || "").replace(/^ROLE_/, "").toUpperCase();
    const isCertified =
      profileData?.caregiverType === "CERTIFIED_CAREGIVER" ||
      profileData?.contractType === "PROFESSIONAL" ||
      (Number(profileData?.badgeTier) >= 5 &&
        profileData?.caregiverType !== "STUDENT");

    switch (normalized) {
      case "ADMIN":
        return { text: "Quản Trị Viên Hệ Thống", bg: "bg-danger text-white" };
      case "CAREGIVER":
        return {
          text: isCertified ? "Hộ Lý Y Dược" : "Sinh viên Y Dược",
          bg: isCertified ? "bg-info text-white" : "bg-success text-white",
        };
      default:
        return { text: "Gia Đình / Khách Hàng", bg: "bg-primary text-white" };
    }
  };

  const roleInfo = getRoleLabel(profileData.role);

  return (
    <div
      className="modal fade show d-block"
      tabIndex="-1"
      style={{ backgroundColor: "rgba(0,0,0,0.6)", zIndex: 10600 }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content rounded-4 border-0 shadow-lg overflow-hidden">
          {/* Header */}
          <div className="modal-header bg-dark text-white px-3 py-2.5 border-0">
            <div>
              <h6 className="modal-title fw-bold text-white mb-0 d-flex align-items-center gap-1.5">
                <i className="ti ti-user-cog text-primary me-1"></i>
                Hồ Sơ Tài Khoản CareGiv
              </h6>
            </div>
            <button
              type="button"
              className="btn-close btn-close-white btn-sm"
              onClick={onClose}
              disabled={loading}
            ></button>
          </div>

          {/* Modal Body */}
          <div
            className="modal-body p-3"
            style={{ maxHeight: "75vh", overflowY: "auto" }}
          >
            {/* ======================================================== */}
            {/* VIEW MODE: DEFAULT VIEW WITH 2 ACTION BUTTONS */}
            {/* ======================================================== */}
            {mode === "VIEW" && (
              <div>
                <div className="text-center mb-4">
                  <div className="position-relative d-inline-block">
                    {profileData.avatarUrl ? (
                      <img
                        src={profileData.avatarUrl}
                        alt={profileData.fullName}
                        className="rounded-circle object-fit-cover shadow-sm border border-3 border-primary-subtle"
                        style={{ width: 88, height: 88 }}
                      />
                    ) : (
                      <div
                        className="rounded-circle d-inline-flex align-items-center justify-content-center text-white fw-bold shadow-sm"
                        style={{
                          width: 88,
                          height: 88,
                          fontSize: "2rem",
                          background:
                            "linear-gradient(135deg, #068075 0%, #10b981 100%)",
                        }}
                      >
                        {profileData.fullName
                          ? profileData.fullName.charAt(0).toUpperCase()
                          : "U"}
                      </div>
                    )}
                  </div>
                  <h5 className="fw-bold text-dark mt-2 mb-0">
                    {profileData.fullName || "Người dùng CareGiv"}
                  </h5>
                  <div className="text-muted small">{profileData.email}</div>
                  <div className="mt-2">
                    <span
                      className={`badge ${roleInfo.bg} px-3 py-1 rounded-pill small`}
                    >
                      {roleInfo.text}
                    </span>
                  </div>
                </div>

                {/* Details Card */}
                <div className="bg-light p-3 rounded-3 mb-4 border">
                  <div className="row g-3">
                    <div className="col-sm-6">
                      <label className="text-muted small mb-0 d-block">
                        Họ và tên
                      </label>
                      <div className="fw-bold text-dark">
                        {profileData.fullName || "Chưa cập nhật"}
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <label className="text-muted small mb-0 d-block">
                        Số điện thoại
                      </label>
                      <div className="fw-bold text-dark">
                        {profileData.phone || "Chưa cập nhật"}
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <label className="text-muted small mb-0 d-block">
                        Địa chỉ Email
                      </label>
                      <div className="fw-bold text-dark text-break">
                        {profileData.email}
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <label className="text-muted small mb-0 d-block">
                        Trạng thái hồ sơ
                      </label>
                      <div>
                        <span className="badge bg-success-subtle text-success border border-success-subtle">
                          <i className="ti ti-circle-check me-1"></i> Đã xác thực
                        </span>
                      </div>
                    </div>
                    <div className="col-12">
                      <label className="text-muted small mb-0 d-block">
                        <i className="ti ti-map-pin text-primary me-1"></i> Địa
                        chỉ nơi ở / Khu vực
                      </label>
                      <div className="fw-semibold text-dark">
                        {profileData.address || "Chưa cập nhật địa chỉ"}
                      </div>
                    </div>

                    {profileData.role === "CAREGIVER" && (
                      <>
                        {(profileData.caregiverType === "STUDENT" || profileData.universityName) && (
                          <div className="col-12 mt-2 pt-2 border-top">
                            <label className="text-muted small mb-0 d-block">
                              <i className="ti ti-school text-primary me-1"></i> Trường Đại học/Cao đẳng Y Dược đang theo học
                            </label>
                            <div className="fw-semibold text-dark">
                              {profileData.universityName || "Chưa cập nhật"}
                            </div>
                          </div>
                        )}
                        {(profileData.caregiverType === "CERTIFIED_CAREGIVER" || profileData.hospitalOrFacility) && (
                          <div className="col-12 mt-2 pt-2 border-top">
                            <label className="text-muted small mb-0 d-block">
                              <i className="ti ti-building-hospital text-danger me-1"></i> Nơi công tác / Bệnh viện / Cơ sở y tế
                            </label>
                            <div className="fw-semibold text-dark">
                              {profileData.hospitalOrFacility || "Chưa cập nhật"}
                            </div>
                          </div>
                        )}
                        {/* Real-time Work Performance & Reputation metrics */}
                        <div className="col-12 mt-2 pt-2 border-top">
                          <label className="text-muted small mb-2 d-block fw-bold">
                            <i className="ti ti-chart-bar text-info me-1"></i> Hiệu suất ca trực &amp; Đánh giá uy tín thực tế
                          </label>
                          <div className="row g-2">
                            <div className="col-6">
                              <div className="p-2 bg-light rounded-3 text-center border">
                                <small className="text-muted d-block" style={{ fontSize: "11px" }}>
                                  Ca trực hoàn thành
                                </small>
                                <span className="fw-bold text-dark fs-6">
                                  {profileData.totalCompletedShifts || 0} Ca
                                </span>
                              </div>
                            </div>
                            <div className="col-6">
                              <div className="p-2 bg-light rounded-3 text-center border">
                                <small className="text-muted d-block" style={{ fontSize: "11px" }}>
                                  Đánh giá thực tế
                                </small>
                                <span className="fw-bold text-warning fs-6">
                                  {profileData.totalCompletedShifts > 0 && profileData.ratingAverage
                                    ? `★ ${Number(profileData.ratingAverage).toFixed(1)} (${profileData.ratingCount || 0} lượt)`
                                    : "Chưa có đánh giá"}
                                </span>
                              </div>
                            </div>
                            <div className="col-6">
                              <div className="p-2 bg-light rounded-3 text-center border">
                                <small className="text-muted d-block" style={{ fontSize: "11px" }}>
                                  Giờ chăm sóc tích lũy
                                </small>
                                <span className="fw-bold text-primary fs-6">
                                  {profileData.totalCareHours || 0} Giờ
                                </span>
                              </div>
                            </div>
                            <div className="col-6">
                              <div className="p-2 bg-light rounded-3 text-center border">
                                <small className="text-muted d-block" style={{ fontSize: "11px" }}>
                                  Điểm uy tín hệ thống
                                </small>
                                <span className="fw-bold text-success fs-6">
                                  {profileData.reputationScore || 100} / 100
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="col-12 mt-2 pt-2 border-top">
                          <div className="d-flex align-items-center justify-content-between mb-1">
                            <label className="text-muted small mb-0 fw-bold">
                              <i className="ti ti-building-bank text-success me-1"></i>{" "}
                              Tài khoản nhận thanh toán VietQR
                            </label>
                          {!profileData.bankAccountNumber && (
                            <span className="badge bg-secondary-subtle text-secondary rounded-pill small">
                              Chưa cập nhật
                            </span>
                          )}
                        </div>
                        {profileData.bankAccountNumber ? (
                          <div className="p-2.5 bg-light rounded-3 small">
                            <div>
                              Ngân hàng:{" "}
                              <strong>
                                {profileData.bankName}
                              </strong>
                            </div>
                            <div>
                              Số tài khoản:{" "}
                              <strong className="font-monospace text-primary">
                                {profileData.bankAccountNumber}
                              </strong>
                            </div>
                            <div>
                              Chủ tài khoản:{" "}
                              <strong className="text-uppercase">
                                {profileData.bankAccountName ||
                                  profileData.fullName}
                              </strong>
                            </div>
                          </div>
                        ) : (
                          <div className="alert alert-light border py-2 px-3 small mb-0 rounded-3 text-muted">
                            <i className="ti ti-info-circle me-1 text-primary"></i> Chưa
                            cập nhật tài khoản ngân hàng. Bạn có thể bấm "Chỉnh sửa thông tin cá nhân" bên dưới để bổ sung tài khoản nhận tiền khi kết thúc ca trực.
                          </div>
                        )}
                      </div>
                    </>
                  )}
                  </div>
                </div>

                {/* 2 Primary Actions: Chỉnh sửa thông tin & Đổi mật khẩu */}
                <div className="d-grid gap-2">
                  <button
                    type="button"
                    className="btn btn-primary py-2 rounded-pill fw-semibold shadow-sm d-flex align-items-center justify-content-center gap-2"
                    onClick={() => setMode("EDIT")}
                  >
                    <i className="ti ti-edit fs-5"></i>
                    <span>Chỉnh sửa thông tin cá nhân</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary py-2 rounded-pill fw-semibold d-flex align-items-center justify-content-center gap-2"
                    onClick={() => setMode("PASSWORD")}
                  >
                    <i className="ti ti-lock fs-5"></i>
                    <span>Đổi mật khẩu tài khoản</span>
                  </button>
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* EDIT MODE: EDIT FULLNAME, PHONE & UPLOAD BINARY AVATAR   */}
            {/* ======================================================== */}
            {mode === "EDIT" && (
              <form onSubmit={handleUpdateProfile}>
                <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2">
                  <button
                    type="button"
                    className="btn btn-link p-0 text-decoration-none small text-muted d-flex align-items-center"
                    onClick={() => setMode("VIEW")}
                  >
                    <i className="ti ti-arrow-left me-1"></i> Quay lại
                  </button>
                  <span className="fw-bold text-dark small">
                    Chỉnh sửa hồ sơ
                  </span>
                </div>

                {/* Avatar Binary Upload (NOT LINK) */}
                <div className="text-center mb-3">
                  <div className="position-relative d-inline-block">
                    {avatarPreview || profileData.avatarUrl ? (
                      <img
                        src={avatarPreview || profileData.avatarUrl}
                        alt="Avatar Preview"
                        className="rounded-circle object-fit-cover shadow-sm border border-2 border-primary"
                        style={{ width: 84, height: 84 }}
                      />
                    ) : (
                      <div
                        className="rounded-circle d-inline-flex align-items-center justify-content-center text-white fw-bold shadow-sm"
                        style={{
                          width: 84,
                          height: 84,
                          fontSize: "1.75rem",
                          background:
                            "linear-gradient(135deg, #068075 0%, #10b981 100%)",
                        }}
                      >
                        {profileData.fullName
                          ? profileData.fullName.charAt(0).toUpperCase()
                          : "U"}
                      </div>
                    )}
                    <label
                      className="position-absolute bottom-0 end-0 bg-primary text-white rounded-circle shadow-sm cursor-pointer"
                      style={{
                        width: 32,
                        height: 32,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                      }}
                      title="Tải ảnh mới từ máy tính"
                    >
                      <i
                        className="ti ti-camera"
                        style={{ fontSize: "0.9rem" }}
                      ></i>
                      <input
                        type="file"
                        accept="image/*"
                        className="d-none"
                        onChange={handleAvatarFileChange}
                      />
                    </label>
                  </div>
                  <div
                    className="text-muted mt-2"
                    style={{ fontSize: "0.75rem" }}
                  >
                    Nhấn vào biểu tượng máy ảnh để tải ảnh đại diện từ thiết bị
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold text-secondary small">
                    Họ và tên <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Nhập họ và tên đầy đủ"
                    value={profileData.fullName}
                    onChange={(e) =>
                      setProfileData({
                        ...profileData,
                        fullName: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold text-secondary small">
                    Số điện thoại <span className="text-danger">*</span>
                  </label>
                  <input
                    type="tel"
                    className="form-control"
                    placeholder="0987654321"
                    value={profileData.phone}
                    onChange={(e) =>
                      setProfileData({ ...profileData, phone: e.target.value })
                    }
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold text-secondary small">
                    Địa chỉ nơi ở / Khu vực hoạt động
                  </label>
                  <AddressAutocompleteInput
                    value={profileData.address}
                    placeholder="Nhập địa chỉ của bạn (VD: 123 Nguyễn Huệ, Quận 1, TP.HCM)..."
                    onChange={(addr) =>
                      setProfileData((prev) => ({ ...prev, address: addr }))
                    }
                    onSelect={(item, { address, latitude, longitude }) => {
                      setProfileData((prev) => ({
                        ...prev,
                        address,
                        addressLatitude: latitude,
                        addressLongitude: longitude,
                      }));
                    }}
                  />
                  {profileData.role === "CAREGIVER" && !profileData.address && (
                    <small className="text-danger d-block mt-1">
                      * Bắt buộc: Hệ thống sử dụng địa chỉ để tính toán bán kính
                      gần nhất và ghép ca trực!
                    </small>
                  )}
                </div>

                {profileData.role === "CAREGIVER" && (
                  <div className="p-3 bg-light rounded-3 mb-3 border">
                    <h6 className="fw-bold text-dark mb-2 d-flex align-items-center gap-2">
                      <i className="ti ti-certificate text-primary fs-5"></i>
                      Đơn vị đào tạo &amp; Nơi công tác Y Dược
                    </h6>
                    {profileData.caregiverType === "STUDENT" || !profileData.hospitalOrFacility ? (
                      <div className="mb-2">
                        <label className="form-label fw-semibold text-secondary small">
                          Trường Đại học/Cao đẳng Y Dược đang theo học
                        </label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Ví dụ: Đại học Y Dược TP.HCM, ĐH Y Hà Nội..."
                          value={profileData.universityName || ""}
                          onChange={(e) =>
                            setProfileData((prev) => ({
                              ...prev,
                              universityName: e.target.value,
                            }))
                          }
                        />
                      </div>
                    ) : null}
                    {profileData.caregiverType === "CERTIFIED_CAREGIVER" || profileData.hospitalOrFacility ? (
                      <div className="mb-2">
                        <label className="form-label fw-semibold text-secondary small">
                          Nơi công tác / Bệnh viện / Cơ sở y tế
                        </label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Ví dụ: Bệnh viện Chợ Rẫy, BV Bạch Mai, Phòng khám đa khoa..."
                          value={profileData.hospitalOrFacility || ""}
                          onChange={(e) =>
                            setProfileData((prev) => ({
                              ...prev,
                              hospitalOrFacility: e.target.value,
                            }))
                          }
                        />
                      </div>
                    ) : null}
                  </div>
                )}

                {profileData.role === "CAREGIVER" && (
                  <div className="p-3 bg-light rounded-3 mb-3 border">
                    <h6 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                      <i className="ti ti-building-bank text-primary fs-5"></i>
                      Tài khoản ngân hàng nhận tiền VietQR
                    </h6>
                    <small
                      className="text-muted d-block mb-3"
                      style={{ fontSize: "0.78rem" }}
                    >
                      Hệ thống tự động sinh mã VietQR từ thông tin này khi
                      bạn hoàn thành ca để khách hàng quét chuyển 100% thẳng về
                      tài khoản của bạn.
                    </small>

                    <div className="mb-2">
                      <label className="form-label fw-semibold text-secondary small">
                        Ngân hàng
                      </label>
                      <select
                        className="form-select form-select-sm"
                        value={profileData.bankBin}
                        onChange={(e) => {
                          const chosen = VIETNAM_BANKS.find(
                            (b) => b.bin === e.target.value,
                          );
                          setProfileData((prev) => ({
                            ...prev,
                            bankBin: e.target.value,
                            bankName: chosen ? chosen.name : prev.bankName,
                          }));
                        }}
                      >
                        {VIETNAM_BANKS.map((b) => (
                          <option key={b.bin} value={b.bin}>
                            {b.name} ({b.shortName})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="row g-2">
                      <div className="col-sm-6">
                        <label className="form-label fw-semibold text-secondary small">
                          Số tài khoản
                        </label>
                        <input
                          type="text"
                          className="form-control form-control-sm font-monospace"
                          placeholder="Ví dụ: 0123456789"
                          value={profileData.bankAccountNumber || ""}
                          onChange={(e) =>
                            setProfileData((prev) => ({
                              ...prev,
                              bankAccountNumber: e.target.value.replace(
                                /[^0-9]/g,
                                "",
                              ),
                            }))
                          }
                        />
                      </div>
                      <div className="col-sm-6">
                        <label className="form-label fw-semibold text-secondary small">
                          Tên chủ tài khoản
                        </label>
                        <input
                          type="text"
                          className="form-control form-control-sm text-uppercase"
                          placeholder="VD: NGUYEN VAN A"
                          value={profileData.bankAccountName || ""}
                          onChange={(e) =>
                            setProfileData((prev) => ({
                              ...prev,
                              bankAccountName: e.target.value.toUpperCase(),
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="mb-3">
                  <label className="form-label fw-semibold text-secondary small">
                    Địa chỉ Email
                  </label>
                  <input
                    type="email"
                    className="form-control bg-light"
                    value={profileData.email}
                    disabled
                  />
                  <small
                    className="text-muted d-block mt-1"
                    style={{ fontSize: "0.75rem" }}
                  >
                    * Email dùng làm định danh đăng nhập và bảo mật OTP, không
                    thể thay đổi.
                  </small>
                </div>

                <div className="d-flex justify-content-end gap-2 mt-4">
                  <button
                    type="button"
                    className="btn btn-outline-secondary px-4 rounded-pill"
                    onClick={() => setMode("VIEW")}
                    disabled={loading}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary px-4 rounded-pill fw-semibold"
                    disabled={loading}
                  >
                    {loading ? "Đang lưu..." : "Lưu Thay Đổi"}
                  </button>
                </div>
              </form>
            )}

            {/* ======================================================== */}
            {/* PASSWORD MODE: CHANGE PASSWORD FORM                      */}
            {/* ======================================================== */}
            {mode === "PASSWORD" && (
              <form onSubmit={handleChangePassword}>
                <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2">
                  <button
                    type="button"
                    className="btn btn-link p-0 text-decoration-none small text-muted d-flex align-items-center"
                    onClick={() => setMode("VIEW")}
                  >
                    <i className="ti ti-arrow-left me-1"></i> Quay lại
                  </button>
                  <span className="fw-bold text-dark small">
                    Đổi mật khẩu tài khoản
                  </span>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold text-secondary small">
                    Mật khẩu hiện tại <span className="text-danger">*</span>
                  </label>
                  <div className="password-input-wrap">
                    <input
                      type={showCurrentPass ? "text" : "password"}
                      className={`form-control ${passErrors.currentPassword ? "is-invalid" : ""}`}
                      placeholder="Nhập mật khẩu đang dùng"
                      value={passwordData.currentPassword}
                      onChange={(e) =>
                        setPasswordData({
                          ...passwordData,
                          currentPassword: e.target.value,
                        })
                      }
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowCurrentPass(!showCurrentPass)}
                    >
                      <i
                        className={`ti ${showCurrentPass ? "ti-eye-off" : "ti-eye"}`}
                      ></i>
                    </button>
                  </div>
                  {passErrors.currentPassword && (
                    <div className="text-danger small mt-1">
                      {passErrors.currentPassword}
                    </div>
                  )}
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold text-secondary small">
                    Mật khẩu mới <span className="text-danger">*</span>
                  </label>
                  <div className="password-input-wrap">
                    <input
                      type={showNewPass ? "text" : "password"}
                      className={`form-control ${passErrors.newPassword ? "is-invalid" : ""}`}
                      placeholder="Tối thiểu 8 ký tự (chữ + số)..."
                      value={passwordData.newPassword}
                      onChange={(e) =>
                        setPasswordData({
                          ...passwordData,
                          newPassword: e.target.value,
                        })
                      }
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowNewPass(!showNewPass)}
                    >
                      <i
                        className={`ti ${showNewPass ? "ti-eye-off" : "ti-eye"}`}
                      ></i>
                    </button>
                  </div>
                  {passErrors.newPassword && (
                    <div className="text-danger small mt-1">
                      {passErrors.newPassword}
                    </div>
                  )}
                  <small
                    className="text-muted d-block mt-1"
                    style={{ fontSize: "0.75rem" }}
                  >
                    * Mật khẩu phải có ít nhất 8 ký tự, gồm ít nhất 1 chữ cái và
                    1 chữ số.
                  </small>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold text-secondary small">
                    Xác nhận mật khẩu mới <span className="text-danger">*</span>
                  </label>
                  <div className="password-input-wrap">
                    <input
                      type={showConfirmPass ? "text" : "password"}
                      className={`form-control ${passErrors.confirmPassword ? "is-invalid" : ""}`}
                      placeholder="Nhập lại mật khẩu mới"
                      value={passwordData.confirmPassword}
                      onChange={(e) =>
                        setPasswordData({
                          ...passwordData,
                          confirmPassword: e.target.value,
                        })
                      }
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                    >
                      <i
                        className={`ti ${showConfirmPass ? "ti-eye-off" : "ti-eye"}`}
                      ></i>
                    </button>
                  </div>
                  {passErrors.confirmPassword && (
                    <div className="text-danger small mt-1">
                      {passErrors.confirmPassword}
                    </div>
                  )}
                </div>

                <div className="d-flex justify-content-end gap-2 mt-4">
                  <button
                    type="button"
                    className="btn btn-outline-secondary px-4 rounded-pill"
                    onClick={() => setMode("VIEW")}
                    disabled={loading}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary px-4 rounded-pill fw-semibold"
                    disabled={loading}
                  >
                    {loading ? "Đang cập nhật..." : "Đổi Mật Khẩu"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfileModal;
