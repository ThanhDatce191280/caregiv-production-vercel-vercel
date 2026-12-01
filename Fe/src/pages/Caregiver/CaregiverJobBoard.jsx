import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import { api } from "../../utils/api";
import toast from "../../utils/toast";
import { sessionService } from "../../services/sessionService";
import { caregiverService } from "../../services/caregiverService";
import { walletService } from "../../services/walletService";
import { Pagination } from "../../components/shared/Pagination";
import { CccdDualScannerModal } from "../../components/ekyc/CccdDualScannerModal";
import { ProfileModal } from "../../components/shared/ProfileModal";
import { getStoredUser } from "../../utils/auth";

export function CaregiverJobBoard() {
  const navigate = useNavigate();
  const user = getStoredUser() || {};
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [acceptingId, setAcceptingId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [profile, setProfile] = useState(null);
  const [hasAvailability, setHasAvailability] = useState(true);
  const [showEkycModal, setShowEkycModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [pendingJob, setPendingJob] = useState(null);
  const [topupLoading, setTopupLoading] = useState(false);

  // New flow states: Wallet balance, details popup, VietQR top-up & success popup
  const [walletBalance, setWalletBalance] = useState(0);
  const [selectedJobModal, setSelectedJobModal] = useState(null);
  const [modalView, setModalView] = useState("DETAILS"); // 'DETAILS' | 'TOPUP'
  const [confirmingAccept, setConfirmingAccept] = useState(false);
  const [acceptedSuccessJob, setAcceptedSuccessJob] = useState(null);
  const [expectedArrivalTime, setExpectedArrivalTime] = useState(20);

  const pageSize = 10;

  useEffect(() => {
    fetchJobBoard();
  }, []);

  const fetchJobBoard = async () => {
    try {
      setLoading(true);
      const [res, prof, avails, walletRes] = await Promise.all([
        sessionService.getJobBoard().catch(() => []),
        caregiverService.getMyProfile().catch(() => null),
        caregiverService.getAvailabilities().catch(() => []),
        walletService.getCaregiverWallet().catch(() => null),
      ]);
      if (prof) {
        const cleanBankAcc =
          !prof.bankAccountNumber || prof.bankAccountNumber === "0123456789"
            ? ""
            : prof.bankAccountNumber;
        setProfile({ ...prof, bankAccountNumber: cleanBankAcc });
      }
      const availsList = Array.isArray(avails) ? avails : [];
      setHasAvailability(availsList.length > 0);
      if (walletRes) {
        setWalletBalance(Number(walletRes.availableBalance || 0));
      }

      const data = Array.isArray(res) ? res : res?.data || [];

      if (data.length > 0) {
        const normalized = data.map((item, idx) => {
          const s = item.session || item;
          const startTime = item.scheduledStartTime
            ? new Date(item.scheduledStartTime).toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              })
            : item.startTime || "08:00";
          const endTime = item.scheduledEndTime
            ? new Date(item.scheduledEndTime).toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              })
            : item.endTime || "12:00";
          const sessionDate = item.scheduledStartTime
            ? new Date(item.scheduledStartTime).toLocaleDateString("vi-VN")
            : item.sessionDate || "Hôm nay";
          let durationHours = 4;
          if (item.scheduledStartTime && item.scheduledEndTime) {
            const diffMs =
              new Date(item.scheduledEndTime) -
              new Date(item.scheduledStartTime);
            durationHours = Math.round((diffMs / (1000 * 60 * 60)) * 10) / 10;
          }

          return {
            id: s.id || item.id || `job-${idx + 1}`,
            seniorName:
              item.seniorName ||
              (s.senior ? s.senior.fullName : "Người cao tuổi CareGiv"),
            seniorAvatar:
              item.seniorAvatar ||
              item.seniorAvatarUrl ||
              s.senior?.avatarUrl ||
              s.senior?.photoUrl ||
              "",
            seniorAge:
              item.seniorAge ||
              (s.senior?.yearOfBirth
                ? new Date().getFullYear() - s.senior.yearOfBirth
                : 75),
            address:
              item.address ||
              item.seniorAddress ||
              (s.senior ? s.senior.addressFull : "TP. Hồ Chí Minh"),
            latitude: item.latitude || s.senior?.addressLatitude,
            longitude: item.longitude || s.senior?.addressLongitude,
            distanceKm: item.distanceKm || null,
            contactPhone:
              s.contactPhone ||
              s.customerPhone ||
              item.contactPhone ||
              item.customerPhone ||
              null,
            serviceCategoryName:
              item.serviceName ||
              item.serviceCategoryName ||
              (s.serviceCategory
                ? s.serviceCategory.name
                : "Chăm sóc Toàn diện & ADLs"),
            sessionDate,
            startTime,
            endTime,
            durationHours,
            grossAmount: s.priceTotal || item.grossAmount || 320000,
            payoutAmount:
              item.caregiverPayout ||
              (s.priceTotal ? Number(s.priceTotal) * 0.9 : 288000),
            matchScore: item.matchScore || (item.isDirectMatch ? 100 : 95),
            isDirectMatch: Boolean(item.isDirectMatch || item.customerTargeted),
            customerTargeted: Boolean(item.customerTargeted),
            matchReason:
              item.matchReason ||
              (item.isDirectMatch
                ? "Khách hàng chủ động chọn riêng bạn"
                : "Khớp 100% Lịch rảnh & Kỹ năng"),
            notes:
              s.notes ||
              item.notes ||
              item.medicalConditions ||
              "Hỗ trợ sinh hoạt an toàn và đo sinh hiệu đúng giờ theo SOP.",
            accentPreference: "Miền Nam",
            mobilityLevel:
              item.mobilityStatus || s.senior?.mobilityStatus || "INDEPENDENT",
            isConflicted: Boolean(item.isConflicted),
            conflictReason: item.conflictReason,
          };
        });
        setJobs(normalized);
      } else {
        setJobs([]);
      }
    } catch (e) {
      console.error(e);
      toast.error("Lỗi khi tải danh sách ca trực từ máy chủ.", {
        duration: 1500,
      });
    } finally {
      setLoading(false);
    }
  };

  const isEkycDone = profile?.ekycStatus === "VERIFIED";
  const isRejected = profile?.ekycStatus === "REJECTED";
  const isUnverified = !isEkycDone && !isRejected;
  const isWaitingAdmin = isUnverified && Boolean(profile?.contractSignedAt);

  const handleAcceptJob = async (job) => {
    // 0. Bắt lỗi nhận ca: Kiểm tra nếu ca này bị xung đột lịch hoặc đang có ca trực
    if (job.isConflicted) {
      toast.warning(
        job.conflictReason ||
          "Bạn đang có ca trực đang diễn ra hoặc bị trùng lịch ca đã nhận!",
        { duration: 3500 },
      );
      return;
    }

    try {
      const activeCheck = await sessionService
        .getActiveShift()
        .catch(() => null);
      const activeObj = activeCheck?.session || activeCheck;
      if (activeObj && activeObj.status === "IN_PROGRESS") {
        toast.warning(
          "Bạn đang có một ca trực đang diễn ra. Vui lòng hoàn thành ca trực hiện tại trước khi nhận thêm ca mới!",
          { duration: 3500 },
        );
        return;
      }
    } catch {
      // ignore
    }

    // Kiểm tra điều kiện liệt giường BEDRIDDEN
    if (job.mobilityLevel === "BEDRIDDEN") {
      const year = Number(profile?.academicYear || 0);
      const m = (
        typeof profile?.major === "object"
          ? profile?.major.name || profile?.major.nameVi || ""
          : String(profile?.major || "")
      ).toLowerCase();
      const isNursingOrMed =
        m.includes("điều dưỡng") ||
        m.includes("y khoa") ||
        m.includes("bác sĩ") ||
        m.includes("y đa khoa");
      if (year < 3 && !isNursingOrMed) {
        toast.error(
          "Ca chăm sóc Người cao tuổi Liệt giường (BEDRIDDEN) bắt buộc Hộ lý có chuyên ngành Điều dưỡng hoặc là SV Y Dược năm 3-4!",
          { duration: 4000 },
        );
        return;
      }
    }

    // 1. BƯỚC 1: BẮT BUỘC có Địa chỉ (định vị GPS) & Thông tin Ngân hàng (nhận VietQR)
    const hasAddress = profile?.address && profile.address.trim().length > 0;
    const hasBank = Boolean(
      profile?.bankAccountNumber &&
      profile.bankAccountNumber.trim().length > 0 &&
      profile.bankAccountNumber !== "0123456789"
    );
    if (!hasAddress || !hasBank) {
      toast.warning(
        !hasAddress && !hasBank
          ? "Bước 1 (Bắt buộc): Bạn cần cập nhật Địa chỉ nơi cư trú (GPS) và Thông tin tài khoản ngân hàng VietQR trước khi tiếp tục!"
          : !hasAddress
            ? "Bước 1 (Bắt buộc): Bạn cần cập nhật Địa chỉ nơi cư trú để hệ thống định vị khoảng cách nhận ca!"
            : "Bước 1 (Bắt buộc): Bạn cần cập nhật Thông tin tài khoản ngân hàng để khách thanh toán VietQR!",
        { duration: 4000 },
      );
      setShowProfileModal(true);
      return;
    }

    // 2. BƯỚC 2: Sinh trắc học (CCCD 2 mặt, quét mặt) & Ký hợp đồng điện tử
    if (isRejected) {
      toast.error(
        `Hồ sơ eKYC của bạn bị Admin từ chối: ${profile.rejectionReason || "Chưa đạt chuẩn"}. Vui lòng nộp lại hồ sơ!`,
        { duration: 3000 },
      );
      setShowEkycModal(true);
      return;
    }

    if (isWaitingAdmin) {
      toast.warning(
        "Hồ sơ của bạn đã hoàn tất và đang chờ Quản trị viên (Admin) xét duyệt để bắt đầu nhận ca! Vui lòng chờ thông báo qua chuông hoặc email.",
        { duration: 3500 },
      );
      return;
    }

    if (isUnverified) {
      toast.warning(
        "Bước 2 (Bắt buộc): Bạn cần hoàn tất xác minh danh tính (quét CCCD 2 mặt, sinh trắc học và ký hợp đồng) trước khi nhận việc!",
        { duration: 3000 },
      );
      setPendingJob(job);
      setShowEkycModal(true);
      return;
    }

    // 3. BƯỚC 3: BẮT BUỘC Cài đặt Lịch rảnh khả dụng
    try {
      const avails = await caregiverService.getAvailabilities().catch(() => []);
      const availsList = Array.isArray(avails) ? avails : [];
      if (availsList.length === 0) {
        toast.warning(
          "Bước 3 (Bắt buộc): Bạn cần hoàn thành cài đặt Lịch rảnh khả dụng trước khi nhận ca!",
          { duration: 3000 },
        );
        navigate(ROUTES.CAREGIVER_AVAILABILITY);
        return;
      }
    } catch (e) {
      console.warn("Check availabilities error:", e);
    }

    // Cập nhật số dư ví mới nhất trước khi mở popup chi tiết ca
    try {
      const wRes = await walletService.getCaregiverWallet().catch(() => null);
      if (wRes) {
        setWalletBalance(Number(wRes.availableBalance || 0));
      }
    } catch {
      // ignore
    }

    // Mở POPUP CHI TIẾT CA TRỰC & ĐỐI SOÁT PHÍ SÀN 10%
    setSelectedJobModal(job);
    setModalView("DETAILS");
  };

  const handleConfirmAcceptJob = async () => {
    if (!selectedJobModal) return;
    const job = selectedJobModal;
    const grossPrice = Number(job.priceOriginal || job.grossAmount || 280000);
    const requiredFee = Math.round(grossPrice * 0.1);

    try {
      setConfirmingAccept(true);
      setAcceptingId(job.id);
      await sessionService.acceptShift(job.id, expectedArrivalTime);

      // Cập nhật số dư ví sau khi trừ 10% phí sàn
      setWalletBalance((prev) => Math.max(0, prev - requiredFee));

      // Ẩn ca khỏi danh sách nhận việc
      setJobs((prev) => prev.filter((j) => j.id !== job.id));

      // Đóng popup chi tiết và hiện popup thông báo thành công
      setSelectedJobModal(null);
      setAcceptedSuccessJob({ ...job, expectedArrivalTime });
      toast.success("Nhận ca trực thành công! Trạng thái: Đã nhận ca.", {
        duration: 3000,
      });
    } catch (err) {
      if (err.response?.status === 409) {
        toast.error("Ca trực này đã được người khác nhận! Rất tiếc bạn đã chậm hơn một chút.", {
          duration: 4000,
        });
        setJobs((prev) => prev.filter((j) => j.id !== job.id));
        setSelectedJobModal(null);
        return;
      }
      if (
        err.response?.data?.errorCode === "INSUFFICIENT_WALLET_BALANCE" ||
        err.response?.data?.missingAmount
      ) {
        setModalView("TOPUP");
        return;
      }
      const msg = err.response?.data?.message || err.message || "Lỗi nhận ca.";
      toast.error(msg, { duration: 3000 });
    } finally {
      setConfirmingAccept(false);
      setAcceptingId(null);
    }
  };

  const handleQuickTopUpInModal = async (amountToTopup) => {
    try {
      setTopupLoading(true);
      await walletService.topUpCaregiverWallet(amountToTopup);
      const updated = await walletService
        .getCaregiverWallet()
        .catch(() => null);
      const newBal = Number(
        updated?.availableBalance ?? walletBalance + amountToTopup,
      );
      setWalletBalance(newBal);
      toast.success(
        `Nạp thành công ${amountToTopup.toLocaleString("vi-VN")} đ vào ví! Bạn có thể nhận ca ngay.`,
        { duration: 3000 },
      );
      setModalView("DETAILS");
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || "Lỗi nạp tiền vào ví.",
      );
    } finally {
      setTopupLoading(false);
    }
  };

  const handleEkycSuccess = async () => {
    setShowEkycModal(false);
    toast.success(
      "Hồ sơ eKYC & hợp đồng cam kết đã được gửi thành công và đang chờ Quản trị viên xét duyệt!",
      { duration: 3000 },
    );

    // Refresh caregiver profile state from server
    try {
      const [updatedProf, avails] = await Promise.all([
        caregiverService.getMyProfile().catch(() => null),
        caregiverService.getAvailabilities().catch(() => []),
      ]);
      if (updatedProf) {
        const cleanBankAcc =
          !updatedProf.bankAccountNumber || updatedProf.bankAccountNumber === "0123456789"
            ? ""
            : updatedProf.bankAccountNumber;
        setProfile({ ...updatedProf, bankAccountNumber: cleanBankAcc });
      }
      const availsList = Array.isArray(avails) ? avails : [];
      setHasAvailability(availsList.length > 0);
    } catch (err) {
      // silent
    }
  };

  return (
    <div className="bg-light min-vh-100 pb-5">
      <div className="container mw-1685 pt-3">
        <div className="d-flex justify-content-between align-items-center mb-4 bg-white p-4 rounded-4 shadow-sm flex-wrap gap-3">
          <div>
            <h3 className="fw-bold mb-1">
              {isEkycDone
                ? "Sàn Nhận Ca Trực"
                : "Tất Cả Yêu Cầu Đặt Ca"}
            </h3>
            <p className="text-muted small mb-0">
              {isEkycDone
                ? "Danh sách ca trực phù hợp. Bạn nhận 100% thù lao trực tiếp từ khách khi hoàn thành ca, phí sàn 10% được trừ từ Ví CareGiv."
                : "Danh sách các yêu cầu đặt ca trực từ khách hàng đang chờ tiếp nhận. Bạn thu 100% thù lao trực tiếp từ khách khi hoàn thành ca, phí sàn 10% được trừ từ Ví CareGiv."}
            </p>
          </div>
          <span
            className={`badge ${isEkycDone ? "bg-success-subtle text-success" : "bg-primary-subtle text-primary"} px-3 py-2 fs-6 rounded-pill`}
          >
            {isEkycDone
              ? `Khả dụng: ${jobs.length} ca trực phù hợp`
              : `Đang mở: ${jobs.length} yêu cầu chờ tiếp nhận`}
          </span>
        </div>

        {/* Card eKYC bị từ chối */}
        {profile && isRejected && (
          <div className="alert alert-danger border-0 rounded-4 shadow-sm p-4 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-3 bg-danger-subtle text-dark">
            <div className="d-flex align-items-center gap-3">
              <div
                className="p-3 bg-danger text-white rounded-circle d-flex align-items-center justify-content-center"
                style={{ width: "52px", height: "52px", minWidth: "52px" }}
              >
                <i className="ti ti-alert-triangle fs-3"></i>
              </div>
              <div>
                <div className="d-flex align-items-center gap-2 mb-1">
                  <h5 className="fw-bold mb-0 text-danger">
                    Hồ sơ xác thực CCCD bị Quản trị viên từ chối
                  </h5>
                  <span className="badge bg-danger text-white px-2 py-1 rounded-pill small fw-semibold">
                    BỊ TỪ CHỐI
                  </span>
                </div>
                <p className="mb-0 text-muted small">
                  <strong>Lý do từ chối:</strong>{" "}
                  {profile?.rejectionReason ||
                    "Ảnh thẻ CCCD hoặc giấy tờ chuyên môn chưa rõ nét hoặc không hợp lệ."}
                  <br />
                  Vui lòng chụp lại ảnh CCCD 2 mặt rõ nét và nộp lại hồ sơ để
                  Ban Quản trị phê duyệt lại.
                </p>
              </div>
            </div>
            <button
              className="btn btn-danger fw-bold px-4 py-2 rounded-pill shadow-sm d-flex align-items-center gap-2"
              onClick={() => setShowEkycModal(true)}
            >
              <i className="ti ti-refresh fs-5"></i>
              Quét CCCD &amp; Nộp lại hồ sơ
            </button>
          </div>
        )}

        {/* Card chờ Admin duyệt (CHỈ HIỂN THỊ SAU KHI ĐÃ KÝ HỢP ĐỒNG ĐIỆN TỬ VÀ ĐANG CHỜ DUYỆT) */}
        {profile && isWaitingAdmin && (
          <div className="alert alert-info border-0 rounded-4 shadow-sm p-4 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-3 bg-info-subtle text-dark">
            <div className="d-flex align-items-center gap-3">
              <div
                className="p-3 bg-primary text-white rounded-circle d-flex align-items-center justify-content-center"
                style={{ width: "52px", height: "52px", minWidth: "52px" }}
              >
                <i className="ti ti-clock-hour-4 fs-3"></i>
              </div>
              <div>
                <div className="d-flex align-items-center gap-2 mb-1">
                  <h5 className="fw-bold mb-0 text-dark">
                    Hồ sơ đang chờ Quản trị viên xét duyệt để nhận ca
                  </h5>
                  <span className="badge bg-warning text-dark px-2 py-1 rounded-pill small fw-semibold">
                    ĐANG CHỜ DUYỆT
                  </span>
                </div>
                <p className="mb-0 text-muted small">
                  Bạn đã hoàn tất quét CCCD 2 mặt, xác thực khuôn mặt và ký hợp đồng cam kết ({profile?.contractType === "PROFESSIONAL" ? "Hợp đồng Hộ lý Chuyên nghiệp" : "Hợp đồng Sinh viên Y Dược"}). Hồ sơ đang chờ Quản trị viên phê duyệt. Bạn sẽ nhận được thông báo qua chuông và email khi được kích hoạt!
                </p>
              </div>
            </div>
            <button
              className="btn btn-outline-primary fw-semibold px-4 py-2 rounded-pill shadow-sm"
              onClick={fetchJobBoard}
            >
              <i className="ti ti-refresh me-1"></i> Kiểm tra lại trạng thái
            </button>
          </div>
        )}

        {/* Card yêu cầu BẮT BUỘC Cài đặt Lịch rảnh khi Admin đã duyệt eKYC nhưng chưa có lịch rảnh */}
        {profile && isEkycDone && !hasAvailability && (
          <div className="alert alert-warning border-0 rounded-4 shadow-sm p-4 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-3 bg-warning-subtle text-dark">
            <div className="d-flex align-items-center gap-3">
              <div
                className="p-3 bg-warning text-dark rounded-circle d-flex align-items-center justify-content-center"
                style={{ width: "52px", height: "52px", minWidth: "52px" }}
              >
                <i className="ti ti-calendar-event fs-3"></i>
              </div>
              <div>
                <div className="d-flex align-items-center gap-2 mb-1">
                  <h5 className="fw-bold mb-0 text-dark">
                    Bước tiếp theo (Bắt buộc): Cài đặt Lịch rảnh khả dụng
                  </h5>
                  <span className="badge bg-danger text-white px-2 py-0.5 rounded-pill small fw-semibold">
                    BẮT BUỘC
                  </span>
                </div>
                <p className="mb-0 text-muted small">
                  Hồ sơ xác thực CCCD của bạn đã được Quản trị viên phê duyệt
                  chính thức! Trước khi có thể nhận ca trực, bạn cần cài đặt
                  lịch rảnh khả dụng của mình trên hệ thống.
                </p>
              </div>
            </div>
            <button
              className="btn btn-warning fw-bold px-4 py-2 rounded-pill shadow-sm d-flex align-items-center gap-2"
              onClick={() => navigate(ROUTES.CAREGIVER_AVAILABILITY)}
            >
              <i className="ti ti-calendar-plus fs-5"></i>
              Cài đặt Lịch rảnh ngay
            </button>
          </div>
        )}


        <div className="row g-4">
          {jobs
            .slice((currentPage - 1) * pageSize, currentPage * pageSize)
            .map((job) => {
              const isDirect = Boolean(
                job.isDirectMatch || job.customerTargeted,
              );
              return (
                <div key={job.id} className="col-lg-6">
                  <div
                    className="rounded-4 shadow-sm p-4 border h-100 d-flex flex-column justify-content-between transition-all"
                    style={{
                      backgroundColor: "#ffffff",
                      border: isEkycDone
                        ? "2px solid #068075"
                        : "1px solid #e2e8f0",
                    }}
                  >
                    <div>
                      {/* Card Header */}
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <div className="d-flex align-items-center gap-3">
                          <img
                            src={
                              job.seniorAvatar ||
                              `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                job.seniorName || "Cụ",
                              )}&background=fde047&color=713f12&bold=true`
                            }
                            alt={job.seniorName}
                            className="rounded-circle object-fit-cover shadow-xs border flex-shrink-0"
                            style={{ width: "52px", height: "52px" }}
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                job.seniorName || "Cụ",
                              )}&background=fde047&color=713f12&bold=true`;
                            }}
                          />
                          <div>
                            {isEkycDone ? (
                              isDirect ? (
                                <span
                                  className="badge text-white fw-bold px-2.5 py-1 rounded-pill small mb-1"
                                  style={{ backgroundColor: "#068075" }}
                                >
                                  <i className="ti ti-user-heart me-1"></i>{" "}
                                  Khách Hàng Chọn Riêng Bạn
                                </span>
                              ) : (
                                <span
                                  className="badge text-white fw-bold px-2.5 py-1 rounded-pill small mb-1"
                                  style={{ backgroundColor: "#068075" }}
                                >
                                  <i className="ti ti-sparkles me-1"></i> Khớp
                                  Lịch Rảnh & Kỹ Năng
                                </span>
                              )
                            ) : (
                              <span className="badge bg-secondary-subtle text-secondary px-2.5 py-1 rounded-pill small mb-1">
                                Chờ hộ lý nhận
                              </span>
                            )}
                            <h4 className="fw-bold mb-0 text-dark mt-1">
                              {job.seniorName}
                            </h4>
                            <small className="text-muted">
                              {job.seniorAge} tuổi • Giọng{" "}
                              {job.accentPreference || "Miền Nam"} •{" "}
                              {job.serviceCategoryName}
                            </small>
                          </div>
                        </div>
                        <div className="text-end">
                          <span className="badge bg-success px-3 py-2 fs-6 rounded-pill fw-bold">
                            {job.matchScore}% Match
                          </span>
                          <small className="text-muted d-block mt-1">
                            Độ tương thích AI
                          </small>
                        </div>
                      </div>

                      {/* Address and Distance */}
                      <div className="p-3 bg-light rounded-3 my-3 small">
                        <div className="d-flex align-items-center gap-2 mb-1">
                          <i className="ti ti-map-pin text-danger fs-5"></i>
                          <span className="fw-semibold text-dark">
                            {job.address}
                          </span>
                        </div>
                        <div className="d-flex align-items-center gap-2 text-muted">
                          <i className="ti ti-route text-primary fs-5"></i>
                          <span>
                            Khoảng cách:{" "}
                            <strong>
                              {job.distanceKm
                                ? `${job.distanceKm} km`
                                : "Khu vực TP.HCM"}
                            </strong>{" "}
                            từ trường/nhà bạn
                          </span>
                        </div>
                      </div>

                      {/* Time and Notes */}
                      <div className="row g-2 mb-3 small">
                        <div className="col-6">
                          <span className="text-muted d-block">
                            Ngày thực hiện:
                          </span>
                          <strong>{job.sessionDate}</strong>
                        </div>
                        <div className="col-6">
                          <span className="text-muted d-block">Khung giờ:</span>
                          <strong>
                            {job.startTime} - {job.endTime} ({job.durationHours}
                            h)
                          </strong>
                        </div>
                      </div>

                      <div className="p-3 bg-warning-subtle rounded-3 small text-dark mb-3">
                        <strong>Ghi chú từ gia đình:</strong>
                        <p className="mb-0 mt-1 fst-italic">"{job.notes}"</p>
                      </div>
                    </div>

                    {/* Card Footer: Payout and Action */}
                    <div className="pt-3 border-top d-flex justify-content-between align-items-center flex-wrap gap-2">
                      <div>
                        <div className="d-flex align-items-baseline gap-1">
                          <span className="small text-muted">Thu từ khách (100%):</span>
                          <strong className="text-dark fs-6">{Number(job.grossAmount).toLocaleString("vi-VN")} đ</strong>
                        </div>
                        <div className="d-flex align-items-center gap-1 mt-0.5">
                          <span className="small text-danger fw-semibold" style={{ fontSize: "0.75rem" }}>
                            Phí sàn (10%): -{Number(job.grossAmount * 0.1).toLocaleString("vi-VN")} đ (trừ Ví)
                          </span>
                        </div>
                        <div className="d-flex align-items-baseline gap-1 mt-0.5">
                          <span className="small fw-semibold text-muted">Thực nhận (90%):</span>
                          <h4 className="fw-bold text-success mb-0 d-inline">
                            {Number(job.grossAmount * 0.9).toLocaleString("vi-VN")} đ
                          </h4>
                        </div>
                      </div>
                      <button
                        className={`btn rounded-pill px-4 py-2 fw-bold shadow-sm ${
                          job.isConflicted
                            ? "btn-secondary text-white"
                            : isRejected
                              ? "btn-danger"
                              : isWaitingAdmin
                                ? "btn-warning text-dark"
                                : !isEkycDone
                                  ? "btn-primary"
                                  : !hasAvailability
                                    ? "btn-warning text-dark"
                                    : "btn-success"
                        }`}
                        style={
                          !job.isConflicted && isEkycDone && hasAvailability
                            ? {
                                backgroundColor: "#068075",
                                borderColor: "#068075",
                              }
                            : {}
                        }
                        onClick={() => handleAcceptJob(job)}
                        disabled={acceptingId === job.id || job.isConflicted}
                      >
                        {acceptingId === job.id ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-1"></span>
                            <span>Đang nhận ca...</span>
                          </>
                        ) : job.isConflicted ? (
                          job.conflictReason || "Trùng Giờ Ca Đã Nhận"
                        ) : isRejected ? (
                          "Bị Từ Chối - Cập Nhật"
                        ) : isWaitingAdmin ? (
                          "Chờ Admin Duyệt"
                        ) : !isEkycDone ? (
                          "Nhận Ca (Yêu Cầu Xác Thực)"
                        ) : !hasAvailability ? (
                          "Cài Đặt Lịch Rảnh Để Nhận"
                        ) : isDirect ? (
                          "Đồng Ý Nhận Ca Khách Ghép"
                        ) : (
                          "Chấp Nhận Ca Ghép Này"
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>

        {/* Phân trang danh sách ca trực */}
        <div className="mt-4">
          <Pagination
            currentPage={currentPage}
            totalItems={jobs.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />
        </div>

        {/* Dual CCCD & Biometrics eKYC Scanner Modal */}
        <CccdDualScannerModal
          isOpen={showEkycModal}
          onClose={() => {
            setShowEkycModal(false);
            setPendingJob(null);
          }}
          onVerificationSuccess={handleEkycSuccess}
          initialRole={
            profile?.contractType ||
            user?.groupType ||
            (user?.email &&
              localStorage.getItem(`caregiv_group_type_${user.email}`)) ||
            localStorage.getItem("caregiv_group_type") ||
            "STUDENT"
          }
        />

        {/* POPUP CHI TIẾT CA TRỰC & ĐỐI SOÁT PHÍ SÀN 10% (MODAL CHÍNH) */}
        {selectedJobModal &&
          (() => {
            const price = Number(selectedJobModal.grossAmount || 280000);
            const requiredFee = Math.round(price * 0.1);
            const netIncome = price - requiredFee;
            const isWalletSufficient = walletBalance >= requiredFee;
            const missingAmount = Math.max(0, requiredFee - walletBalance);
            const suggestedTopup = Math.max(
              50000,
              Math.ceil(missingAmount / 10000) * 10000,
            );

            return (
              <div
                className="modal fade show d-block"
                tabIndex="-1"
                style={{
                  backgroundColor: "rgba(15, 23, 42, 0.7)",
                  backdropFilter: "blur(4px)",
                  zIndex: 10550,
                }}
              >
                <div
                  className="modal-dialog modal-dialog-centered"
                  style={{
                    maxWidth: modalView === "TOPUP" ? "460px" : "560px",
                  }}
                >
                  <div className="modal-content rounded-4 border-0 shadow-lg overflow-hidden">
                    {/* MODAL VIEW 1: CHI TIẾT CA & ĐỐI SOÁT DÒNG TIỀN */}
                    {modalView === "DETAILS" ? (
                      <>
                        <div className="modal-header bg-light border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
                          <div className="d-flex align-items-center gap-2">
                            <div
                              className="rounded-circle bg-primary-subtle text-primary p-2 d-flex align-items-center justify-content-center"
                              style={{ width: 36, height: 36 }}
                            >
                              <i className="ti ti-file-certificate fs-5"></i>
                            </div>
                            <div>
                              <h5 className="modal-title fw-bold mb-0 text-dark">
                                Chi Tiết Ca Trực & Đối Soát Nhận Ca
                              </h5>
                              <small className="text-muted">
                                Thu 100% từ khách • Phí sàn 10%
                              </small>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn-close"
                            onClick={() => setSelectedJobModal(null)}
                            disabled={confirmingAccept}
                          ></button>
                        </div>

                        <div className="modal-body p-4">
                          {/* Thông tin Cụ & Ca trực */}
                          <div className="p-3 bg-light rounded-3 border mb-3">
                            <div className="d-flex align-items-center gap-3 mb-2">
                              <img
                                src={
                                  selectedJobModal.seniorAvatar ||
                                  `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                    selectedJobModal.seniorName || "Cụ",
                                  )}&background=068075&color=fff&bold=true`
                                }
                                alt={selectedJobModal.seniorName}
                                className="rounded-circle object-fit-cover border shadow-xs"
                                style={{ width: 48, height: 48 }}
                              />
                              <div>
                                <h6 className="fw-bold mb-0 text-dark">
                                  {selectedJobModal.seniorName} (
                                  {selectedJobModal.seniorAge} tuổi)
                                </h6>
                                <small className="text-muted">
                                  {selectedJobModal.serviceCategoryName} • Giọng{" "}
                                  {selectedJobModal.accentPreference ||
                                    "Miền Nam"}
                                </small>
                              </div>
                            </div>

                            <div className="small text-muted mb-1">
                              <i className="ti ti-map-pin text-danger me-1"></i>{" "}
                              {selectedJobModal.address}
                            </div>
                            <div className="small text-muted mb-1">
                              <i className="ti ti-phone text-secondary me-1"></i> SĐT liên hệ:{" "}
                              <span className="font-monospace fw-semibold text-dark">
                                {selectedJobModal.contactPhone || selectedJobModal.customerPhone
                                  ? `${String(selectedJobModal.contactPhone || selectedJobModal.customerPhone).slice(0, 3)}****${String(selectedJobModal.contactPhone || selectedJobModal.customerPhone).slice(-3)}`
                                  : "098****123"}
                              </span>{" "}
                              <span
                                className="badge bg-secondary-subtle text-secondary small py-0.5 px-1.5"
                                style={{ fontSize: "10px" }}
                                title="Mã hóa bảo mật quyền riêng tư cho đến khi bạn xác nhận nhận ca trực"
                              >
                                <i className="ti ti-shield-lock me-0.5 text-primary"></i>Bảo mật (Hiện khi nhận ca)
                              </span>
                            </div>
                            <div className="small text-muted mb-1">
                              <i className="ti ti-calendar me-1"></i> Ngày:{" "}
                              <strong>{selectedJobModal.sessionDate}</strong> (
                              {selectedJobModal.startTime} -{" "}
                              {selectedJobModal.endTime})
                            </div>
                            {selectedJobModal.notes && (
                              <div className="small bg-white p-2 rounded border mt-2 text-dark">
                                <strong>Ghi chú từ gia đình:</strong> "
                                {selectedJobModal.notes}"
                              </div>
                            )}
                          </div>

                          {/* Bảng phân tích dòng tiền 100% Khách trả & 10% Phí sàn */}
                          <div className="bg-white rounded-3 border p-3 mb-3">
                            <h6 className="fw-bold text-dark mb-2 d-flex align-items-center gap-2">
                              <i className="ti ti-receipt text-primary"></i>
                              Cơ chế thu thù lao & Phí sàn kết nối:
                            </h6>

                            <div className="d-flex justify-content-between align-items-center py-2 border-bottom">
                              <div>
                                <span className="fw-semibold text-dark">
                                  1. Thu trực tiếp từ khách hàng (100%):
                                </span>
                                <small className="text-muted d-block">
                                  Khách quét VietQR động hoặc trả tiền mặt khi
                                  hoàn thành ca
                                </small>
                              </div>
                              <span className="fs-5 fw-bold text-success">
                                +{price.toLocaleString("vi-VN")} đ
                              </span>
                            </div>

                            <div className="d-flex justify-content-between align-items-center py-2 border-bottom">
                              <div>
                                <span className="fw-semibold text-danger">
                                  2. Phí sàn kết nối CareGiv (10%):
                                </span>
                                <small className="text-muted d-block">
                                  Tự động khấu trừ từ Ví CareGiv của bạn khi bấm
                                  Nhận ca
                                </small>
                              </div>
                              <span className="fs-5 fw-bold text-danger">
                                -{requiredFee.toLocaleString("vi-VN")} đ
                              </span>
                            </div>

                            <div className="d-flex justify-content-between align-items-center pt-2">
                              <span className="fw-bold text-dark">
                                Thu nhập thực nhận của bạn:
                              </span>
                              <span className="fs-4 fw-bold text-primary">
                                {netIncome.toLocaleString("vi-VN")} đ
                              </span>
                            </div>
                          </div>

                          {/* Đối soát số dư Ví tín dụng */}
                          {isWalletSufficient ? (
                            <div className="alert alert-success border-0 rounded-3 p-3 mb-0 d-flex align-items-center gap-3">
                              <div
                                className="rounded-circle bg-success text-white p-2 d-flex align-items-center justify-content-center flex-shrink-0"
                                style={{ width: 40, height: 40 }}
                              >
                                <i className="ti ti-wallet fs-4"></i>
                              </div>
                              <div>
                                <div className="d-flex align-items-center gap-2">
                                  <strong className="text-success">
                                    Số dư Ví hiện tại:{" "}
                                    {walletBalance.toLocaleString("vi-VN")} đ
                                  </strong>
                                  <span className="badge bg-success rounded-pill small">
                                    VÍ ĐỦ TIỀN SÀN
                                  </span>
                                </div>
                                <small className="text-muted d-block">
                                  Ví đủ điều kiện trừ{" "}
                                  {requiredFee.toLocaleString("vi-VN")} đ (10%
                                  phí sàn). Số dư sau nhận ca:{" "}
                                  {(walletBalance - requiredFee).toLocaleString(
                                    "vi-VN",
                                  )}{" "}
                                  đ.
                                </small>
                              </div>
                            </div>
                          ) : (
                            <div className="alert alert-warning border-0 rounded-3 p-3 mb-0 d-flex align-items-center gap-3">
                              <div
                                className="rounded-circle bg-warning text-dark p-2 d-flex align-items-center justify-content-center flex-shrink-0"
                                style={{ width: 40, height: 40 }}
                              >
                                <i className="ti ti-alert-triangle fs-4"></i>
                              </div>
                              <div>
                                <div className="d-flex align-items-center gap-2">
                                  <strong className="text-dark">
                                    Số dư Ví hiện tại:{" "}
                                    {walletBalance.toLocaleString("vi-VN")} đ
                                  </strong>
                                  <span className="badge bg-danger text-white rounded-pill small">
                                    VÍ THIẾU TIỀN SÀN
                                  </span>
                                </div>
                                <small className="text-danger fw-semibold d-block">
                                  Cần tối thiểu{" "}
                                  {requiredFee.toLocaleString("vi-VN")} đ để trừ
                                  10% phí sàn (Còn thiếu:{" "}
                                  {missingAmount.toLocaleString("vi-VN")} đ).
                                </small>
                              </div>
                            </div>
                          )}

                          {/* Chọn thời gian có mặt dự kiến (10', 15', 20', 30') */}
                          <div className="mt-3 p-3 bg-white rounded-3 border">
                            <label className="form-label small fw-bold text-dark mb-2 d-flex align-items-center justify-content-between">
                              <span>
                                <i className="ti ti-clock text-primary me-1"></i> Thời gian có mặt dự kiến tại nhà khách:
                              </span>
                              <span className="badge bg-primary text-white rounded-pill px-2.5 py-1">
                                {expectedArrivalTime} phút
                              </span>
                            </label>
                            <div className="d-flex gap-2">
                              {[10, 15, 20, 30].map((mins) => (
                                <button
                                  key={mins}
                                  type="button"
                                  className={`btn btn-sm flex-fill rounded-pill fw-bold ${
                                    expectedArrivalTime === mins
                                      ? "btn-primary text-white shadow-sm"
                                      : "btn-outline-secondary"
                                  }`}
                                  onClick={() => setExpectedArrivalTime(mins)}
                                >
                                  {mins} phút
                                </button>
                              ))}
                            </div>
                            <small className="text-muted d-block mt-1">
                              * Khách hàng sẽ nhận được thông báo thời gian bạn có mặt dự kiến.
                            </small>
                          </div>
                        </div>

                        <div className="modal-footer bg-light border-top py-3 px-4 d-flex justify-content-between align-items-center">
                          <button
                            type="button"
                            className="btn btn-light rounded-pill px-4 fw-semibold border"
                            onClick={() => setSelectedJobModal(null)}
                            disabled={confirmingAccept}
                          >
                            Đóng
                          </button>

                          {isWalletSufficient ? (
                            <button
                              type="button"
                              className="btn btn-success rounded-pill px-4 py-2 fw-bold shadow-sm d-flex align-items-center gap-2"
                              style={{
                                backgroundColor: "#068075",
                                borderColor: "#068075",
                              }}
                              onClick={handleConfirmAcceptJob}
                              disabled={confirmingAccept}
                            >
                              {confirmingAccept ? (
                                <>
                                  <span className="spinner-border spinner-border-sm"></span>
                                  <span>Đang xác nhận...</span>
                                </>
                              ) : (
                                <>
                                  <i className="ti ti-check fs-5"></i>
                                  <span>Xác Nhận Nhận Ca</span>
                                </>
                              )}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-warning rounded-pill px-4 py-2 fw-bold text-dark shadow-sm d-flex align-items-center gap-2"
                              onClick={() => setModalView("TOPUP")}
                            >
                              <i className="ti ti-qrcode fs-5"></i>
                              <span>
                                Nạp thêm {missingAmount.toLocaleString("vi-VN")}{" "}
                                đ để nhận
                              </span>
                            </button>
                          )}
                        </div>
                      </>
                    ) : (
                      /* MODAL VIEW 2: MÀN HÌNH NẠP VIETQR */
                      <>
                        <div className="modal-header bg-light border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
                          <div className="d-flex align-items-center gap-2">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary rounded-circle p-1 me-1"
                              onClick={() => setModalView("DETAILS")}
                              title="Quay lại chi tiết ca"
                            >
                              <i className="ti ti-arrow-left fs-5"></i>
                            </button>
                            <div>
                              <h5 className="modal-title fw-bold mb-0 text-dark">
                                Nạp Tiền Ví CareGiv Qua VietQR
                              </h5>
                              <small className="text-muted">
                                Chuyển khoản Napas 24/7 để bổ sung số dư trừ phí
                                sàn
                              </small>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn-close"
                            onClick={() => setModalView("DETAILS")}
                            disabled={topupLoading}
                          ></button>
                        </div>

                        <div className="modal-body p-4 text-center">
                          <div className="mb-2">
                            <span className="text-muted small d-block">
                              Số tiền nạp đề xuất:
                            </span>
                            <h3 className="fw-bold text-primary mb-1">
                              {suggestedTopup.toLocaleString("vi-VN")} đ
                            </h3>
                            <small className="text-muted">
                              (Đủ bù {missingAmount.toLocaleString("vi-VN")} đ
                              còn thiếu và duy trì số dư ví nhận ca)
                            </small>
                          </div>

                          {/* Mã VietQR Động */}
                          <div className="my-3 d-inline-block p-2 bg-white rounded-3 shadow-sm border border-2 border-primary">
                            <img
                              src={`https://img.vietqr.io/image/970422-0389998888-compact2.png?amount=${suggestedTopup}&addInfo=NAPVI_${(
                                user?.phoneNumber ||
                                user?.id ||
                                "CAREGIV"
                              )
                                .toString()
                                .replace(/[^a-zA-Z0-9]/g, "")
                                .slice(-8)}&accountName=CONG%20TY%20CAREGIV`}
                              alt="VietQR nạp ví"
                              className="img-fluid rounded"
                              style={{ maxHeight: 220 }}
                            />
                          </div>

                          {/* Thông tin tài khoản CareGiv */}
                          <div className="bg-light p-3 rounded-3 text-start small border mb-3">
                            <div className="d-flex justify-content-between mb-1">
                              <span className="text-muted">Ngân hàng:</span>
                              <strong className="text-dark">
                                MBBank (Quân Đội)
                              </strong>
                            </div>
                            <div className="d-flex justify-content-between mb-1">
                              <span className="text-muted">Số tài khoản:</span>
                              <strong className="text-dark font-monospace">
                                0389998888
                              </strong>
                            </div>
                            <div className="d-flex justify-content-between mb-1">
                              <span className="text-muted">Chủ tài khoản:</span>
                              <strong className="text-dark">
                                CONG TY TNHH CAREGIV VIET NAM
                              </strong>
                            </div>
                            <div className="d-flex justify-content-between">
                              <span className="text-muted">Nội dung CK:</span>
                              <strong className="text-primary font-monospace">
                                NAPVI_
                                {(user?.phoneNumber || user?.id || "CAREGIV")
                                  .toString()
                                  .replace(/[^a-zA-Z0-9]/g, "")
                                  .slice(-8)}
                              </strong>
                            </div>
                          </div>

                          <p className="text-muted small mb-0">
                            <i className="ti ti-scan me-1 text-primary"></i>{" "}
                            Quét mã trên App ngân hàng để tự động điền đúng số
                            tiền và nội dung.
                          </p>
                        </div>

                        <div className="modal-footer bg-light border-top py-3 px-4 d-flex justify-content-between align-items-center">
                          <button
                            type="button"
                            className="btn btn-light rounded-pill px-4 fw-semibold border"
                            onClick={() => setModalView("DETAILS")}
                            disabled={topupLoading}
                          >
                            Quay lại
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary rounded-pill px-4 py-2 fw-bold shadow-sm d-flex align-items-center gap-2"
                            onClick={() =>
                              handleQuickTopUpInModal(suggestedTopup)
                            }
                            disabled={topupLoading}
                          >
                            {topupLoading ? (
                              <>
                                <span className="spinner-border spinner-border-sm"></span>
                                <span>Đang nạp tiền...</span>
                              </>
                            ) : (
                              <>
                                <i className="ti ti-bolt fs-5"></i>
                                <span>
                                  Tôi Đã Chuyển Khoản (Nạp Nhanh Demo)
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

        {/* POPUP THÔNG BÁO THÀNH CÔNG (THEO ĐÚNG YÊU CẦU: VUI LÒNG THU ĐỦ 100% TIỀN TỪ KHÁCH KHI HOÀN THÀNH) */}
        {acceptedSuccessJob && (
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            style={{
              backgroundColor: "rgba(15, 23, 42, 0.75)",
              backdropFilter: "blur(4px)",
              zIndex: 10560,
            }}
          >
            <div
              className="modal-dialog modal-dialog-centered"
              style={{ maxWidth: "480px" }}
            >
              <div className="modal-content rounded-4 border-0 shadow-lg p-4 text-center">
                <div className="modal-body p-2">
                  <div
                    className="d-inline-flex align-items-center justify-content-center bg-success-subtle text-success rounded-circle mb-3"
                    style={{ width: 72, height: 72 }}
                  >
                    <i className="ti ti-circle-check fs-1"></i>
                  </div>

                  <h4 className="fw-bold text-success mb-2">
                    Đã Nhận Việc Thành Công!
                  </h4>

                  {/* Thông báo nổi bật theo yêu cầu */}
                  <div className="alert alert-success border-0 rounded-4 p-3 my-3 text-start">
                    <p className="fs-6 fw-bold text-dark mb-2">
                      <i className="ti ti-info-circle text-success me-1 fs-5"></i>
                      Vui lòng thu đủ 100% tiền mặt (
                      {Number(acceptedSuccessJob.grossAmount).toLocaleString(
                        "vi-VN",
                      )}{" "}
                      đ) hoặc chuyển khoản từ khách khi hoàn thành.
                    </p>
                    <small className="text-muted d-block">
                      • Đã trừ 10% phí sàn (
                      {Number(
                        acceptedSuccessJob.grossAmount * 0.1,
                      ).toLocaleString("vi-VN")}{" "}
                      đ) từ Ví CareGiv.
                      <br />• Trạng thái ca trực:{" "}
                      <strong>ĐÃ NHẬN CA (CONFIRMED)</strong>.
                    </small>
                  </div>

                  <div className="bg-light p-3 rounded-3 text-start small border mb-4">
                    <div className="d-flex justify-content-between mb-1">
                      <span className="text-muted">Người cao tuổi:</span>
                      <strong className="text-dark">
                        {acceptedSuccessJob.seniorName}
                      </strong>
                    </div>
                    <div className="d-flex justify-content-between mb-1">
                      <span className="text-muted">Địa chỉ:</span>
                      <strong className="text-dark">
                        {acceptedSuccessJob.address}
                      </strong>
                    </div>
                    <div className="d-flex justify-content-between mb-1">
                      <span className="text-muted">SĐT gia đình đón tiếp:</span>
                      <a
                        href={`tel:${acceptedSuccessJob.contactPhone || acceptedSuccessJob.customerPhone || "0912345678"}`}
                        className="fw-bold text-success text-decoration-none d-flex align-items-center gap-1 font-monospace"
                      >
                        <i className="ti ti-phone-call"></i>
                        {acceptedSuccessJob.contactPhone ||
                          acceptedSuccessJob.customerPhone ||
                          "0912 345 678"}
                      </a>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="text-muted">Khung giờ:</span>
                      <strong className="text-dark">
                        {acceptedSuccessJob.startTime} -{" "}
                        {acceptedSuccessJob.endTime} (
                        {acceptedSuccessJob.sessionDate})
                      </strong>
                    </div>
                  </div>

                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className="btn btn-light rounded-pill flex-grow-1 py-2 fw-semibold border"
                      onClick={() => setAcceptedSuccessJob(null)}
                    >
                      Ở Lại Sàn Nhận Ca
                    </button>
                    <button
                      type="button"
                      className="btn btn-success rounded-pill flex-grow-1 py-2 fw-bold shadow-sm d-flex align-items-center justify-content-center gap-1"
                      style={{
                        backgroundColor: "#068075",
                        borderColor: "#068075",
                      }}
                      onClick={() => {
                        const targetId = acceptedSuccessJob.id;
                        setAcceptedSuccessJob(null);
                        navigate(
                          `${ROUTES.CAREGIVER_ACTIVE_SHIFT}?sessionId=${targetId}`,
                        );
                      }}
                    >
                      <span>Vào Ca Trực Ngay</span>
                      <i className="ti ti-arrow-right"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal cập nhật Hồ sơ (Địa chỉ & Ngân hàng) */}
        <ProfileModal
          isOpen={showProfileModal}
          onClose={() => {
            setShowProfileModal(false);
            fetchJobBoard();
          }}
        />
      </div>
    </div>
  );
}

export default CaregiverJobBoard;
