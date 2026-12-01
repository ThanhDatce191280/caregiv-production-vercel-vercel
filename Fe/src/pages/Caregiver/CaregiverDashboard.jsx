import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import { getStoredUser } from "../../utils/auth";
import { caregiverService } from "../../services/caregiverService";
import { walletService } from "../../services/walletService";
import { sessionService } from "../../services/sessionService";
import toast from "../../utils/toast";
import { CccdDualScannerModal } from "../../components/ekyc/CccdDualScannerModal";
import { ProfileModal } from "../../components/shared/ProfileModal";
import { SessionChatModal } from "../../components/chat/SessionChatModal";
import "../../styles/dashboard-layout.css";

export function CaregiverDashboard() {
  const navigate = useNavigate();
  const user = getStoredUser();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [wallet, setWallet] = useState({
    availableBalance: 0,
    pendingEscrowBalance: 0,
    totalEarned: 0,
  });
  const [activeShift, setActiveShift] = useState(null);
  const [openJobsCount, setOpenJobsCount] = useState(0);
  const [showDashboardChat, setShowDashboardChat] = useState(false);
  const [dashboardChatSession, setDashboardChatSession] = useState(null);
  const [hotJobs, setHotJobs] = useState([]);
  const [allSessions, setAllSessions] = useState([]);
  const [recentSessions, setRecentSessions] = useState([]);
  const [shiftFilter, setShiftFilter] = useState("ALL");
  const [reviews, setReviews] = useState([]);
  const [timeRange, setTimeRange] = useState("7_days");
  const [showEkycModal, setShowEkycModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showRoadmap, setShowRoadmap] = useState(true);
  const [hasAvailability, setHasAvailability] = useState(true);
  const [acceptingId, setAcceptingId] = useState(null);

  useEffect(() => {
    fetchCaregiverData();
  }, []);

  const fetchCaregiverData = async () => {
    try {
      setLoading(true);
      setActiveShift(null); // Clear previous shift to avoid re-rendering stale data

      // 1. Hồ sơ Caregiver Profile & Lịch rảnh
      const [prof, avails] = await Promise.all([
        caregiverService.getMyProfile().catch(() => null),
        caregiverService.getAvailabilities().catch(() => []),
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

      // 2. Ví thu nhập thật
      const w = await walletService.getCaregiverWallet().catch(() => null);
      if (w) {
        setWallet({
          availableBalance: Number(w.availableBalance || 0),
          pendingEscrowBalance: Number(
            w.pendingEscrowBalance ?? w.pendingBalance ?? 0,
          ),
          totalEarned: Number(w.totalEarned || 0),
        });
      }

      // 3. Danh sách yêu cầu đặt ca của khách hàng
      const jobs = await sessionService.getJobBoard().catch(() => []);
      if (Array.isArray(jobs)) {
        setOpenJobsCount(jobs.length);
        setHotJobs(jobs.slice(0, 6));
      }

      // 4. Các ca trực của tôi
      const sessions = await sessionService.getMySessions().catch(() => []);
      if (Array.isArray(sessions)) {
        setAllSessions(sessions);
        setRecentSessions(sessions.slice(0, 5));
        
        // Find active in-progress or closest valid upcoming confirmed shift FOR TODAY
        const now = new Date();
        const nowMs = now.getTime();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const todayEnd = todayStart + 24 * 3600 * 1000;

        const activeList = sessions.filter((s) => {
          if (!["IN_PROGRESS", "CONFIRMED", "PENDING_CHECKIN", "LATE_CONFIRMED"].includes(s.status)) return false;

          let startMs = s.scheduledStartTime ? new Date(s.scheduledStartTime).getTime() : 0;
          let endMs = s.scheduledEndTime ? new Date(s.scheduledEndTime).getTime() : 0;
          if (!endMs && startMs) endMs = startMs + 4 * 3600 * 1000;

          // 1. Quá giờ kết thúc -> loại bỏ ngay lập tức
          if (endMs && endMs <= nowMs) return false;

          // 2. Ca của các ngày trong quá khứ (ví dụ hôm qua 23/11 mà nay 24/11) -> loại bỏ ngay
          if (startMs && startMs < todayStart) return false;

          // 3. Nếu chưa bắt đầu -> chỉ nhận ca của HÔM NAY
          if (s.status !== "IN_PROGRESS") {
            if (startMs && startMs > todayEnd) return false;
          }

          return true;
        });

        activeList.sort((a, b) => {
          if (a.status === "IN_PROGRESS" && b.status !== "IN_PROGRESS") return -1;
          if (b.status === "IN_PROGRESS" && a.status !== "IN_PROGRESS") return 1;
          const tA = new Date(a.scheduledStartTime || 0).getTime();
          const tB = new Date(b.scheduledStartTime || 0).getTime();
          return tA - tB;
        });
        
        if (activeList.length > 0) {
          const s = activeList[0];
          let dateStr = s.sessionDate;
          let startTime = s.startTime;
          let endTime = s.endTime;
          if (s.scheduledStartTime) {
            const d = new Date(s.scheduledStartTime);
            dateStr = d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
            startTime = d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
          }
          if (s.scheduledEndTime) {
            const d = new Date(s.scheduledEndTime);
            endTime = d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
          }
          setActiveShift({
            ...s,
            sessionDate: dateStr,
            startTime: startTime || "08:00",
            endTime: endTime || "12:00",
          });
        } else {
          setActiveShift(null);
        }
      }

      // 5. Đánh giá từ khách hàng nếu có profile ID
      if (prof && prof.id) {
        const revs = await caregiverService
          .getCaregiverReviews(prof.id)
          .catch(() => []);
        if (Array.isArray(revs)) {
          setReviews(revs.slice(0, 3));
        }
      }
    } catch (e) {
      console.error("Lỗi tải dữ liệu dashboard hộ lý:", e);
    } finally {
      setLoading(false);
    }
  };

  const filteredRecentSessions = useMemo(() => {
    if (!Array.isArray(allSessions)) return [];
    if (shiftFilter === "ALL") return allSessions.slice(0, 10);
    if (shiftFilter === "UPCOMING") {
      return allSessions.filter(
        (s) =>
          s.status === "ASSIGNED" ||
          s.status === "CONFIRMED" ||
          s.status === "PENDING",
      );
    }
    if (shiftFilter === "IN_PROGRESS") {
      return allSessions.filter((s) => s.status === "IN_PROGRESS");
    }
    if (shiftFilter === "COMPLETED") {
      return allSessions.filter((s) => s.status === "COMPLETED");
    }
    if (shiftFilter === "CANCELLED") {
      return allSessions.filter((s) => s.status === "CANCELLED");
    }
    return allSessions.slice(0, 10);
  }, [allSessions, shiftFilter]);

  const getUniversityName = (u) => {
    if (!u) return "Chưa cập nhật trường Y Dược";
    if (typeof u === "object")
      return u.name || u.code || "Chưa cập nhật trường Y Dược";
    return String(u);
  };

  const getMajorName = (m) => {
    if (!m) return "Chưa cập nhật chuyên ngành";
    if (typeof m === "object")
      return m.nameVi || m.name || m.code || "Chưa cập nhật chuyên ngành";
    return String(m);
  };

  const formatSessionStatus = (status) => {
    switch (status) {
      case "IN_PROGRESS":
        return (
          <span className="dashboard-status-pill status-active">
            ● Đang trực
          </span>
        );
      case "CONFIRMED":
        return (
          <span className="dashboard-status-pill status-active">
            ● Sắp diễn ra
          </span>
        );
      case "COMPLETED":
        return (
          <span className="dashboard-status-pill status-completed">
            ● Hoàn thành
          </span>
        );
      case "CANCELLED":
        return (
          <span className="dashboard-status-pill status-cancelled">
            ● Đã hủy
          </span>
        );
      default:
        return (
          <span className="dashboard-status-pill">{status || "Chờ nhận"}</span>
        );
    }
  };

  const handleEkycSuccess = async () => {
    setShowEkycModal(false);
    toast.success(
      "Hồ sơ xác thực CCCD & hợp đồng cam kết đã được gửi thành công và đang chờ Quản trị viên xét duyệt!",
      { duration: 3000 },
    );
    fetchCaregiverData();
  };

  const isStep1Done = Boolean(
    profile?.address &&
    profile.address.trim().length > 0 &&
    profile?.bankAccountNumber &&
    profile.bankAccountNumber.trim().length > 0 &&
    profile.bankAccountNumber !== "0123456789"
  );
  const isEkycDone = profile?.ekycStatus === "VERIFIED";
  const isRejected = profile?.ekycStatus === "REJECTED";
  const isUnverified = !isEkycDone && !isRejected;
  const isWaitingAdmin = isUnverified && Boolean(profile?.contractSignedAt);

  // Xử lý logic nghiệp vụ khi bấm "Nhận ca": kiểm tra tuần tự từng điều kiện
  const handleAcceptJob = async (job) => {
    // 0. Bắt lỗi nhận ca: Nếu đang có ca trực đang diễn ra (IN_PROGRESS)
    if (activeShift && activeShift.status === "IN_PROGRESS") {
      toast.warning(
        "Bạn đang có một ca trực đang diễn ra. Vui lòng hoàn thành ca trực hiện tại trước khi nhận thêm ca mới!",
        { duration: 3500 },
      );
      return;
    }

    // 1. Nếu Admin từ chối -> hiển thị lý do và yêu cầu chụp lại
    if (isRejected) {
      toast.error(
        `Hồ sơ eKYC của bạn bị Admin từ chối: ${profile.rejectionReason || "Chưa đạt chuẩn"}. Vui lòng nộp lại hồ sơ!`,
        { duration: 3000 },
      );
      setShowEkycModal(true);
      return;
    }

    // 2. Nếu đang chờ Admin duyệt sau khi đã ký hợp đồng
    if (isWaitingAdmin) {
      toast.warning(
        "Hồ sơ của bạn đã hoàn tất và đang chờ Quản trị viên (Admin) xét duyệt để bắt đầu nhận ca! Vui lòng chờ thông báo qua chuông hoặc email.",
        { duration: 3500 },
      );
      return;
    }

    // 3. Nếu chưa hoàn tất xác minh danh tính (chưa quét CCCD 2 mặt, chưa quét sinh trắc học, chưa ký hợp đồng)
    if (isUnverified) {
      toast.warning(
        "Tài khoản chưa hoàn tất xác minh danh tính. Đang mở quy trình quét CCCD 2 mặt & sinh trắc học...",
        { duration: 2500 },
      );
      setShowEkycModal(true);
      return;
    }

    // 4. Nếu đã được duyệt nhưng chưa cài đặt Lịch rảnh khả dụng (Bắt buộc)
    if (!hasAvailability) {
      toast.warning(
        "Hồ sơ đã được duyệt! Bạn cần hoàn thành cài đặt Lịch rảnh khả dụng (Bắt buộc) trước khi nhận ca!",
        { duration: 3000 },
      );
      navigate(ROUTES.CAREGIVER_AVAILABILITY);
      return;
    }

    // 4.5. BẮT BUỘC có Địa chỉ & Thông tin Ngân hàng nhận thù lao VietQR trước khi nhận ca
    const hasAddress = Boolean(profile?.address && profile.address.trim().length > 0);
    const hasBank = Boolean(
      profile?.bankAccountNumber &&
      profile.bankAccountNumber.trim().length > 0 &&
      profile.bankAccountNumber !== "0123456789"
    );
    if (!hasAddress || !hasBank) {
      toast.warning(
        !hasAddress && !hasBank
          ? "Bạn cần cập nhật Địa chỉ nơi cư trú và Thông tin ngân hàng nhận thù lao trước khi nhận việc!"
          : !hasAddress
          ? "Bạn cần cập nhật Địa chỉ nơi cư trú để hệ thống định vị khoảng cách nhận ca!"
          : "Bạn cần cập nhật Thông tin tài khoản ngân hàng để khách thanh toán VietQR!",
        { duration: 4000 }
      );
      setShowProfileModal(true);
      return;
    }

    // 5. Đủ tất cả điều kiện -> Nhận ca trực ngay trên Dashboard (Không chuyển trang)
    if (!job || !job.id) return;
    const seniorDisplay = job.seniorName || "khách hàng";
    const timeDisplay =
      job.startTime && job.endTime
        ? ` (${job.startTime} - ${job.endTime})`
        : "";

    if (
      !window.confirm(
        `Bạn có chắc chắn muốn nhận ca trực cho ${seniorDisplay}${timeDisplay}?`,
      )
    ) {
      return;
    }

    try {
      setAcceptingId(job.id);
      await sessionService.acceptShift(job.id);

      // Ẩn yêu cầu đặt ca của khách khỏi mục "Tất cả yêu cầu đặt của khách hàng"
      setHotJobs((prev) => prev.filter((j) => j.id !== job.id));
      setOpenJobsCount((prev) => Math.max(0, prev - 1));

      toast.success(
        "Nhận ca trực thành công! Ca trực đã được ghép nối với bạn.",
        { duration: 2500 },
      );
      await fetchCaregiverData();
    } catch (err) {
      const msg =
        err.response?.data?.message || err.message || "Lỗi khi nhận ca.";
      if (
        msg.toLowerCase().includes("lịch rảnh") ||
        msg.toLowerCase().includes("availability")
      ) {
        toast.warning(
          "Bạn cần hoàn thành cài đặt Lịch rảnh khả dụng trước khi nhận ca!",
          { duration: 2500 },
        );
        navigate(ROUTES.CAREGIVER_AVAILABILITY);
      } else if (
        msg.toLowerCase().includes("ekyc") ||
        msg.toLowerCase().includes("xác thực")
      ) {
        toast.warning(
          "Yêu cầu bắt buộc: Quét CCCD & Sinh trắc học trước khi nhận ca!",
          { duration: 1500 },
        );
        setShowEkycModal(true);
      } else {
        toast.error(msg, { duration: 2000 });
      }
    } finally {
      setAcceptingId(null);
    }
  };

  return (
    <div className="dashboard-content-inner">
      {/* 1. Welcome Greeting Row */}
      <div className="dashboard-welcome-row">
        <div>
          <h2 className="dashboard-welcome-title">
            Xin Chào, {user?.fullName || "Hộ Lý Sinh Viên Y Dược"}!
          </h2>
        </div>
        <div className="dashboard-welcome-actions">
          <Link
            to={ROUTES.CAREGIVER_JOB_BOARD}
            className="btn btn-primary rounded-pill px-3.5 py-2 fw-semibold shadow-sm d-flex align-items-center gap-2 text-decoration-none"
          >
            <i className="ti ti-briefcase fs-5"></i>
            <span>Xem Ca Đặt Mới</span>
            {openJobsCount > 0 && (
              <span className="badge bg-white text-primary rounded-pill ms-1 px-2 py-0.5" style={{ fontSize: "11px" }}>
                {openJobsCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Card 1: Khi Quản trị viên từ chối duyệt */}
      {profile && isRejected && (
        <div className="alert alert-danger border-0 rounded-4 shadow-sm p-4 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-3 bg-danger-subtle text-dark">
          <div className="d-flex align-items-center gap-3">
            <div
              className="p-3 bg-danger text-white rounded-circle d-flex align-items-center justify-content-center"
              style={{ width: "48px", height: "48px", minWidth: "48px" }}
            >
              <i className="ti ti-alert-triangle fs-3"></i>
            </div>
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <h5 className="fw-bold mb-0 text-danger">
                  Hồ sơ xác thực CCCD của bạn đã bị Quản trị viên từ chối
                </h5>
                <span className="badge bg-danger text-white px-2 py-0.5 rounded-pill small fw-semibold">
                  BỊ TỪ CHỐI
                </span>
              </div>
              <p className="mb-0 text-muted small">
                <strong>Lý do:</strong>{" "}
                {profile?.rejectionReason ||
                  "Ảnh thẻ CCCD hoặc giấy tờ chuyên môn chưa rõ nét hoặc không hợp lệ."}
                <br />
                Vui lòng chụp lại ảnh CCCD 2 mặt rõ nét và nộp lại hồ sơ để xét duyệt lại.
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

      {/* Card 2: Card chờ Quản trị viên duyệt */}
      {profile && isWaitingAdmin && (
        <div className="alert alert-info border-0 rounded-4 shadow-sm p-4 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-3 bg-info-subtle text-dark">
          <div className="d-flex align-items-center gap-3">
            <div
              className="p-3 bg-primary text-white rounded-circle d-flex align-items-center justify-content-center"
              style={{ width: "48px", height: "48px", minWidth: "48px" }}
            >
              <i className="ti ti-clock-hour-4 fs-3"></i>
            </div>
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <h5 className="fw-bold mb-0 text-dark">
                  Hồ sơ đang chờ Quản trị viên xét duyệt để bắt đầu nhận ca
                </h5>
                <span className="badge bg-warning text-dark px-2 py-0.5 rounded-pill small fw-semibold">
                  ĐANG CHỜ DUYỆT
                </span>
              </div>
              <p className="mb-0 text-muted small">
                Hồ sơ đã gửi thành công ({profile?.contractType === "PROFESSIONAL" ? "Hộ lý Chuyên nghiệp" : "Sinh viên Y Dược"}). Quản trị viên sẽ hoàn tất xét duyệt trong 2-4 giờ. Bạn sẽ nhận được thông báo qua chuông hoặc email để tiếp tục thiết lập lịch rảnh và nhận ca!
              </p>
            </div>
          </div>
          <button
            className="btn btn-outline-primary fw-semibold px-4 py-2 rounded-pill shadow-sm"
            onClick={fetchCaregiverData}
          >
            <i className="ti ti-refresh me-1"></i> Làm mới trạng thái
          </button>
        </div>
      )}

      {/* Card 3: Card yêu cầu BẮT BUỘC Cài đặt Lịch rảnh khi đã duyệt nhưng chưa có lịch rảnh */}
      {profile && isEkycDone && !hasAvailability && (
        <div className="alert alert-warning border-0 rounded-4 shadow-sm p-4 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-3 bg-warning-subtle text-dark">
          <div className="d-flex align-items-center gap-3">
            <div
              className="p-3 bg-warning text-dark rounded-circle d-flex align-items-center justify-content-center"
              style={{ width: "48px", height: "48px", minWidth: "48px" }}
            >
              <i className="ti ti-calendar-event fs-3"></i>
            </div>
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <h5 className="fw-bold mb-0 text-dark">
                  Bước tiếp theo: Cài đặt lịch rảnh nhận ca
                </h5>
                <span className="badge bg-danger text-white px-2 py-0.5 rounded-pill small fw-semibold">
                  BẮT BUỘC
                </span>
              </div>
              <p className="mb-0 text-muted small">
                Hồ sơ xác thực của bạn đã được Quản trị viên phê duyệt chính thức! Vui lòng cài đặt lịch rảnh để bắt đầu nhận ca trực.
              </p>
            </div>
          </div>
          <Link
            to={ROUTES.CAREGIVER_AVAILABILITY}
            className="btn btn-warning fw-bold px-4 py-2 rounded-pill shadow-sm d-flex align-items-center gap-2 text-decoration-none"
          >
            <i className="ti ti-calendar-plus fs-5"></i>
            Cài đặt Lịch rảnh ngay
          </Link>
        </div>
      )}

      {/* ONBOARDING ROADMAP BANNER (CHUẨN 4 BƯỚC TINH GỌN CHO HỘ LÝ / SINH VIÊN) */}
      {(!isStep1Done || !isEkycDone || !hasAvailability) && (
        <div className="card border-0 shadow-sm rounded-4 mb-4 overflow-hidden" style={{ background: "linear-gradient(135deg, #f0fdf4 0%, #e0f2fe 100%)" }}>
          <div className="card-body p-3 p-md-4">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
              <div className="d-flex align-items-center gap-2">
                <div className="rounded-circle bg-success text-white p-2 d-flex align-items-center justify-content-center" style={{ width: 34, height: 34 }}>
                  <i className="ti ti-route fs-5"></i>
                </div>
                <div>
                  <h6 className="fw-bold mb-0 text-dark">Lộ trình hoàn thiện hồ sơ nhận ca</h6>
                  <small className="text-muted">4 bước chuẩn hóa để sẵn sàng nhận việc trên toàn hệ thống</small>
                </div>
              </div>
              <div className="d-flex align-items-center gap-2">
                <span className="badge bg-success-subtle text-success px-3 py-1.5 rounded-pill fw-semibold small d-none d-sm-inline-block">
                  Quy trình chuẩn hóa
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-white bg-white border rounded-pill px-3 py-1 shadow-xs text-secondary fw-semibold d-flex align-items-center gap-1"
                  onClick={() => setShowRoadmap((prev) => !prev)}
                >
                  <i className={`ti ${showRoadmap ? "ti-chevron-up" : "ti-chevron-down"}`}></i>
                  <span>{showRoadmap ? "Thu gọn" : "Xem chi tiết 4 bước"}</span>
                </button>
              </div>
            </div>

            {showRoadmap ? (
              <div className="row g-3">
                {/* Bước 1: Địa chỉ & Ngân hàng (VietQR) */}
                <div className="col-12 col-sm-6 col-xl-3">
                  <div className={`p-3 rounded-3 h-100 border d-flex flex-column justify-content-between ${isStep1Done ? "bg-white border-success" : "bg-white border-warning shadow-xs"}`}>
                    <div>
                      <div className="d-flex align-items-center justify-content-between mb-2">
                        <span
                          className="rounded-circle bg-light text-dark border fw-bold d-inline-flex align-items-center justify-content-center"
                          style={{ width: 26, height: 26, fontSize: "12px" }}
                        >
                          1
                        </span>
                        {isStep1Done ? (
                          <span
                            className="rounded-circle bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center justify-content-center"
                            style={{ width: 26, height: 26 }}
                            title="Đã xác nhận cập nhật địa chỉ & ngân hàng"
                          >
                            <i className="ti ti-check fs-6"></i>
                          </span>
                        ) : (
                          <span
                            className="rounded-circle bg-warning-subtle text-warning-emphasis border border-warning-subtle d-inline-flex align-items-center justify-content-center"
                            style={{ width: 26, height: 26 }}
                            title="Chưa cập nhật địa chỉ hoặc ngân hàng"
                          >
                            <i className="ti ti-alert-circle fs-6"></i>
                          </span>
                        )}
                      </div>
                      <h6 className="fw-bold text-dark mb-1">Địa Chỉ &amp; Ngân Hàng</h6>
                      <p className="small text-muted mb-3" style={{ fontSize: "0.8rem" }}>
                        Bán kính ghép ca &le; 10km và thông tin nhận thanh toán trực tiếp.
                      </p>
                    </div>
                    <button
                      type="button"
                      className={`btn btn-sm w-100 rounded-pill fw-bold ${isStep1Done ? "btn-outline-success" : "btn-warning text-dark"}`}
                      onClick={() => setShowProfileModal(true)}
                    >
                      <i className="ti ti-map-pin me-1"></i> {isStep1Done ? "Xem lại thông tin" : "Cập nhật hồ sơ"}
                    </button>
                  </div>
                </div>

                {/* Bước 2: Sinh trắc học & Hợp đồng */}
                <div className="col-12 col-sm-6 col-xl-3">
                  <div className={`p-3 rounded-3 h-100 border d-flex flex-column justify-content-between ${isEkycDone ? "bg-white border-success" : (isStep1Done ? "bg-white border-primary shadow-xs" : "bg-light border-secondary-subtle opacity-75")}`}>
                    <div>
                      <div className="d-flex align-items-center justify-content-between mb-2">
                        <span
                          className="rounded-circle bg-light text-dark border fw-bold d-inline-flex align-items-center justify-content-center"
                          style={{ width: 26, height: 26, fontSize: "12px" }}
                        >
                          2
                        </span>
                        {isEkycDone ? (
                          <span
                            className="rounded-circle bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center justify-content-center"
                            style={{ width: 26, height: 26 }}
                            title="Đã xác nhận sinh trắc học & hợp đồng"
                          >
                            <i className="ti ti-check fs-6"></i>
                          </span>
                        ) : (
                          <span
                            className="rounded-circle bg-warning-subtle text-warning-emphasis border border-warning-subtle d-inline-flex align-items-center justify-content-center"
                            style={{ width: 26, height: 26 }}
                            title={isWaitingAdmin ? "Đang chờ Admin duyệt" : "Chưa hoàn tất sinh trắc học & hợp đồng"}
                          >
                            <i className="ti ti-alert-circle fs-6"></i>
                          </span>
                        )}
                      </div>
                      <h6 className="fw-bold text-dark mb-1">Sinh Trắc Học &amp; Hợp Đồng</h6>
                      <p className="small text-muted mb-3" style={{ fontSize: "0.8rem" }}>
                        Quét 2 mặt CCCD và ký hợp đồng cam kết chuyên môn.
                      </p>
                    </div>
                    <button
                      type="button"
                      className={`btn btn-sm w-100 rounded-pill fw-bold ${isEkycDone ? "btn-outline-success" : "btn-primary"}`}
                      onClick={() => {
                        if (!isStep1Done) {
                          toast.warning("Bạn cần hoàn thành Bước 1: Cập nhật Địa chỉ nơi cư trú & Thông tin ngân hàng trước!", { duration: 3000 });
                          setShowProfileModal(true);
                          return;
                        }
                        setShowEkycModal(true);
                      }}
                    >
                      <i className="ti ti-scan me-1"></i> {isEkycDone ? "Xem lại hồ sơ CCCD" : "Quét CCCD & Ký Hợp Đồng"}
                    </button>
                  </div>
                </div>

                {/* Bước 3: Cài đặt lịch rảnh */}
                <div className="col-12 col-sm-6 col-xl-3">
                  <div className={`p-3 rounded-3 h-100 border d-flex flex-column justify-content-between ${hasAvailability ? "bg-white border-success" : (isEkycDone ? "bg-white border-warning shadow-xs" : "bg-light border-secondary-subtle opacity-75")}`}>
                    <div>
                      <div className="d-flex align-items-center justify-content-between mb-2">
                        <span
                          className="rounded-circle bg-light text-dark border fw-bold d-inline-flex align-items-center justify-content-center"
                          style={{ width: 26, height: 26, fontSize: "12px" }}
                        >
                          3
                        </span>
                        {hasAvailability ? (
                          <span
                            className="rounded-circle bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center justify-content-center"
                            style={{ width: 26, height: 26 }}
                            title="Đã xác nhận cài đặt lịch rảnh"
                          >
                            <i className="ti ti-check fs-6"></i>
                          </span>
                        ) : (
                          <span
                            className="rounded-circle bg-warning-subtle text-warning-emphasis border border-warning-subtle d-inline-flex align-items-center justify-content-center"
                            style={{ width: 26, height: 26 }}
                            title="Chưa cài đặt lịch rảnh"
                          >
                            <i className="ti ti-alert-circle fs-6"></i>
                          </span>
                        )}
                      </div>
                      <h6 className="fw-bold text-dark mb-1">Lịch Rảnh Nhận Ca</h6>
                      <p className="small text-muted mb-3" style={{ fontSize: "0.8rem" }}>
                        Chọn các ca rảnh (Sáng / Chiều / Tối) để hệ thống ghép ca phù hợp.
                      </p>
                    </div>
                    <button
                      type="button"
                      className={`btn btn-sm w-100 rounded-pill fw-bold ${hasAvailability ? "btn-outline-success" : "btn-warning text-dark"}`}
                      onClick={() => {
                        if (!isEkycDone && !isWaitingAdmin) {
                          toast.warning("Bạn cần hoàn thành Bước 2: Quét CCCD & Ký hợp đồng trước khi cài đặt lịch rảnh!", { duration: 3000 });
                          setShowEkycModal(true);
                          return;
                        }
                        navigate(ROUTES.CAREGIVER_AVAILABILITY);
                      }}
                    >
                      <i className="ti ti-calendar-plus me-1"></i> {hasAvailability ? "Chỉnh sửa lịch" : "Cài đặt lịch rảnh"}
                    </button>
                  </div>
                </div>

                {/* Bước 4: Nhận ca & Trừ 10% ví sàn */}
                <div className="col-12 col-sm-6 col-xl-3">
                  <div className={`p-3 rounded-3 h-100 border d-flex flex-column justify-content-between ${hasAvailability && isEkycDone ? "bg-white border-success shadow-xs" : "bg-light border-secondary-subtle opacity-75"}`}>
                    <div>
                      <div className="d-flex align-items-center justify-content-between mb-2">
                        <span
                          className="rounded-circle bg-light text-dark border fw-bold d-inline-flex align-items-center justify-content-center"
                          style={{ width: 26, height: 26, fontSize: "12px" }}
                        >
                          4
                        </span>
                        {hasAvailability && isEkycDone ? (
                          <span
                            className="rounded-circle bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center justify-content-center"
                            style={{ width: 26, height: 26 }}
                            title="Đã sẵn sàng nhận ca"
                          >
                            <i className="ti ti-check fs-6"></i>
                          </span>
                        ) : (
                          <span
                            className="rounded-circle bg-warning-subtle text-warning-emphasis border border-warning-subtle d-inline-flex align-items-center justify-content-center"
                            style={{ width: 26, height: 26 }}
                            title="Chưa sẵn sàng nhận ca (Cần hoàn tất các bước trước)"
                          >
                            <i className="ti ti-alert-circle fs-6"></i>
                          </span>
                        )}
                      </div>
                      <h6 className="fw-bold text-dark mb-1">Nhận Ca &amp; Phí Sàn</h6>
                      <p className="small text-muted mb-3" style={{ fontSize: "0.8rem" }}>
                        Khách trả 100% thù lao trực tiếp; ví tự trừ 10% phí sàn khi nhận.
                      </p>
                    </div>
                    <Link
                      to={ROUTES.CAREGIVER_JOB_BOARD}
                      className="btn btn-sm btn-outline-success w-100 rounded-pill fw-bold text-decoration-none d-inline-block text-center"
                    >
                      <i className="ti ti-briefcase me-1"></i> Đến Sàn Việc Làm
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div
                className="bg-white rounded-3 border p-2.5 shadow-xs cursor-pointer"
                onClick={() => setShowRoadmap(true)}
                title="Bấm để xem chi tiết 4 bước"
                role="button"
              >
                <div className="row g-2 align-items-center text-center">
                  <div className="col-12 col-sm-6 col-lg-3">
                    <div className="d-flex align-items-center justify-content-center gap-2 py-1">
                      <span
                        className="rounded-circle bg-light text-dark border fw-bold d-inline-flex align-items-center justify-content-center"
                        style={{ width: 22, height: 22, fontSize: "11px" }}
                      >
                        1
                      </span>
                      <span className={`small fw-semibold ${isStep1Done ? "text-success" : "text-dark"}`}>
                        Địa chỉ &amp; STK
                      </span>
                      {isStep1Done ? (
                        <i className="ti ti-check text-success fs-6"></i>
                      ) : (
                        <i className="ti ti-alert-circle text-warning fs-6"></i>
                      )}
                    </div>
                  </div>
                  <div className="col-12 col-sm-6 col-lg-3">
                    <div className="d-flex align-items-center justify-content-center gap-2 py-1">
                      <span
                        className="rounded-circle bg-light text-dark border fw-bold d-inline-flex align-items-center justify-content-center"
                        style={{ width: 22, height: 22, fontSize: "11px" }}
                      >
                        2
                      </span>
                      <span className={`small fw-semibold ${isEkycDone ? "text-success" : "text-dark"}`}>
                        Sinh trắc học &amp; Hợp đồng
                      </span>
                      {isEkycDone ? (
                        <i className="ti ti-check text-success fs-6"></i>
                      ) : (
                        <i className="ti ti-alert-circle text-warning fs-6"></i>
                      )}
                    </div>
                  </div>
                  <div className="col-12 col-sm-6 col-lg-3">
                    <div className="d-flex align-items-center justify-content-center gap-2 py-1">
                      <span
                        className="rounded-circle bg-light text-dark border fw-bold d-inline-flex align-items-center justify-content-center"
                        style={{ width: 22, height: 22, fontSize: "11px" }}
                      >
                        3
                      </span>
                      <span className={`small fw-semibold ${hasAvailability ? "text-success" : "text-dark"}`}>
                        Lịch rảnh nhận ca
                      </span>
                      {hasAvailability ? (
                        <i className="ti ti-check text-success fs-6"></i>
                      ) : (
                        <i className="ti ti-alert-circle text-warning fs-6"></i>
                      )}
                    </div>
                  </div>
                  <div className="col-12 col-sm-6 col-lg-3">
                    <div className="d-flex align-items-center justify-content-center gap-2 py-1">
                      <span
                        className="rounded-circle bg-light text-dark border fw-bold d-inline-flex align-items-center justify-content-center"
                        style={{ width: 22, height: 22, fontSize: "11px" }}
                      >
                        4
                      </span>
                      <span className={`small fw-semibold ${hasAvailability && isEkycDone ? "text-success" : "text-muted"}`}>
                        Nhận ca &amp; Phí sàn
                      </span>
                      {hasAvailability && isEkycDone ? (
                        <i className="ti ti-check text-success fs-6"></i>
                      ) : (
                        <i className="ti ti-alert-circle text-warning fs-6"></i>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. 5 Pastel KPI Stat Cards Grid */}
      <div className="dashboard-kpi-grid">
        {/* Card 1: Số Dư Ví CareGiv */}
        <div className="dashboard-kpi-card pastel-peach">
          <div className="dashboard-kpi-title">Số Dư Ví CareGiv</div>
          <div className="dashboard-kpi-value">
            {Number(wallet.availableBalance || 0).toLocaleString("vi-VN")} đ
          </div>
          <div className="dashboard-kpi-trend">
            <span className="dashboard-pill-badge trend-up">
              <i className="ti ti-wallet"></i> Khấu trừ phí sàn (10%)
            </span>
          </div>
        </div>

        {/* Card 2: Tổng Thù Lao Tích Lũy */}
        <div className="dashboard-kpi-card pastel-green">
          <div className="dashboard-kpi-title">Tổng Thù Lao Tích Lũy</div>
          <div className="dashboard-kpi-value">
            {Number(wallet.totalEarned || 0).toLocaleString("vi-VN")} đ
          </div>
          <div className="dashboard-kpi-trend">
            <span className="dashboard-pill-badge trend-up">
              <i className="ti ti-cash"></i> 100% Thu từ Khách
            </span>
          </div>
        </div>

        {/* Card 3: Ca Trực Hoàn Thành */}
        <div className="dashboard-kpi-card pastel-blue">
          <div className="dashboard-kpi-title">Ca Trực Hoàn Thành</div>
          <div className="dashboard-kpi-value">
            {profile?.completedShiftsCount || 0} Ca
          </div>
          <div className="dashboard-kpi-trend">
            <span className="dashboard-pill-badge trend-up">
              <i className="ti ti-check"></i> Hoàn thành xuất sắc
            </span>
          </div>
        </div>

        {/* Card 4: Điểm Đánh Giá */}
        <div className="dashboard-kpi-card pastel-teal">
          <div className="dashboard-kpi-title">Đánh Giá Uy Tín</div>
          <div className="dashboard-kpi-value">
            {profile?.completedShiftsCount > 0 && profile?.rating
              ? `${Number(profile.rating).toFixed(1)} ★`
              : "Chưa có đánh giá"}
          </div>
          <div className="dashboard-kpi-trend">
            <span
              className={`dashboard-pill-badge ${
                profile?.completedShiftsCount > 0 ? "trend-up" : "text-muted"
              }`}
            >
              <i className="ti ti-star"></i>{" "}
              {profile?.completedShiftsCount > 0
                ? "Đánh giá tích cực"
                : "Hộ lý mới"}
            </span>
          </div>
        </div>

        {/* Card 5: Vibe-Match Score */}
        <div className="dashboard-kpi-card pastel-pink">
          <div className="dashboard-kpi-title">Độ Phù Hợp Ca Trực</div>
          <div className="dashboard-kpi-value">
            {profile?.completedShiftsCount > 0
              ? profile?.matchScore != null
                ? `${profile.matchScore}%`
                : "98.5%"
              : "--"}
          </div>
          <div className="dashboard-kpi-trend">
            <span
              className={`dashboard-pill-badge ${
                profile?.completedShiftsCount > 0 ? "trend-up" : "text-muted"
              }`}
            >
              <i className="ti ti-heart"></i>{" "}
              {profile?.completedShiftsCount > 0
                ? "Tương thích cao"
                : "Chưa có ca trực"}
            </span>
          </div>
        </div>
      </div>

      {/* Active Shift Alert Banner (Chỉ hiện khi có ca trực thật) */}
      {activeShift && (
        <div
          className="bg-white border rounded-4 shadow-sm p-4 mb-4"
          style={{ borderLeft: "5px solid #068075" }}
        >
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <span className="badge bg-success-subtle text-success px-3 py-1 mb-2 fw-bold">
                <i className="ti ti-activity me-1"></i>{" "}
                {activeShift.status === "IN_PROGRESS"
                  ? "Ca trực đang diễn ra"
                  : "Ca trực sắp tới"}
              </span>
              <h5 className="fw-bold text-dark mb-1">
                {activeShift.serviceCategoryName ||
                  activeShift.serviceName ||
                  "Ca Trực Chăm Sóc Người Cao Tuổi"}
              </h5>
              <p className="text-muted small mb-0">
                <i className="ti ti-user me-1"></i>{" "}
                <strong>{activeShift.seniorName || "Người cao tuổi"}</strong>{" "}
                &nbsp;|&nbsp;
                <i className="ti ti-map-pin me-1"></i>{" "}
                {activeShift.address || "Tại nhà người cao tuổi"} &nbsp;|&nbsp;
                <i className="ti ti-calendar me-1 text-primary"></i>{" "}
                <strong className="text-dark">{activeShift.sessionDate || "Hôm nay"}</strong> &nbsp;|&nbsp;
                <i className="ti ti-clock me-1 text-primary"></i>{" "}
                <strong className="text-dark">
                  {activeShift.startTime || "08:00"} - {activeShift.endTime || "12:00"}
                </strong>
              </p>
            </div>
            <Link
              to={`${ROUTES.CAREGIVER_ACTIVE_SHIFT}?sessionId=${activeShift.id}`}
              className="dashboard-primary-dark-btn text-decoration-none"
            >
              <i className="ti ti-player-play"></i>
              <span>Vào Ca Trực Ngay</span>
            </Link>
          </div>
        </div>
      )}

      {/* 3. Middle Row: Summary Chart (68%) & Hot Job Board (32%) */}
      <div className="row g-4 mb-4">
        {/* Left: Summary Chart */}
        <div className="col-lg-8">
          <div className="dashboard-panel">
            <div className="dashboard-panel-header">
              <div className="d-flex align-items-center gap-3 flex-wrap">
                <h5 className="dashboard-panel-title">
                  Tổng quan Thu nhập & Giờ trực
                </h5>
                <div className="d-flex align-items-center gap-3 small fw-semibold text-muted">
                  <span className="d-flex align-items-center gap-1">
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        backgroundColor: "#10b981",
                      }}
                    ></span>
                    Thu nhập ca
                  </span>
                  <span className="d-flex align-items-center gap-1">
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        backgroundColor: "#068075",
                      }}
                    ></span>
                    Số giờ đồng hành
                  </span>
                </div>
              </div>
              <span className="badge bg-light text-secondary border px-3 py-1.5 rounded-pill">
                7 ngày gần nhất
              </span>
            </div>

            {/* SVG Curves Graph */}
            <div
              style={{ position: "relative", width: "100%", height: "260px" }}
            >
              <svg
                viewBox="0 0 700 240"
                style={{ width: "100%", height: "100%", overflow: "visible" }}
              >
                {/* Y-Axis Grid Lines & Labels */}
                <g stroke="#f1f5f9" strokeWidth="1">
                  <line x1="30" y1="20" x2="680" y2="20" />
                  <line x1="30" y1="65" x2="680" y2="65" />
                  <line x1="30" y1="110" x2="680" y2="110" />
                  <line x1="30" y1="155" x2="680" y2="155" />
                  <line x1="30" y1="200" x2="680" y2="200" />
                </g>
                <g
                  fill="#94a3b8"
                  fontSize="11"
                  fontWeight="600"
                  textAnchor="end"
                >
                  <text x="24" y="24">
                    1,000k
                  </text>
                  <text x="24" y="69">
                    750k
                  </text>
                  <text x="24" y="114">
                    500k
                  </text>
                  <text x="24" y="159">
                    250k
                  </text>
                  <text x="24" y="204">
                    0k
                  </text>
                </g>

                {wallet.totalEarned > 0 ? (
                  <>
                    {/* Curve 2: Số giờ đồng hành */}
                    <path
                      d="M 50 180 C 120 170, 200 150, 300 160 C 400 140, 500 130, 670 140"
                      fill="none"
                      stroke="#068075"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    {/* Curve 1: Thu nhập ca */}
                    <path
                      d="M 50 190 C 140 180, 250 130, 380 120 C 480 100, 580 90, 670 80"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <circle
                      cx="670"
                      cy="80"
                      r="5"
                      fill="#10b981"
                      stroke="#ffffff"
                      strokeWidth="2.5"
                    />
                  </>
                ) : (
                  <path
                    d="M 50 200 L 670 200"
                    fill="none"
                    stroke="#cbd5e1"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                )}

                {/* X-Axis Dates */}
                <g
                  fill="#64748b"
                  fontSize="11"
                  fontWeight="600"
                  textAnchor="middle"
                >
                  <text x="60" y="222">
                    T2
                  </text>
                  <text x="160" y="222">
                    T3
                  </text>
                  <text x="260" y="222">
                    T4
                  </text>
                  <text x="360" y="222">
                    T5
                  </text>
                  <text x="460" y="222">
                    T6
                  </text>
                  <text x="560" y="222">
                    T7
                  </text>
                  <text x="660" y="222">
                    CN
                  </text>
                </g>
              </svg>
            </div>
          </div>
        </div>

        {/* Right: Yêu Cầu Đặt Ca / Sàn Nhận Ca Mới */}
        <div className="col-lg-4">
          <div className="dashboard-panel h-100">
            <div className="dashboard-panel-header">
              <div>
                <h5 className="dashboard-panel-title mb-0">
                  {isEkycDone
                    ? "Sàn Nhận Ca Trực Mới"
                    : "Tất Cả Yêu Cầu Chờ Hộ Lý"}
                </h5>
                <small className="text-muted">
                  {isEkycDone
                    ? "Khách chủ động ghép & Khớp lịch rảnh"
                    : "Chưa có hộ lý/SV phù hợp"}
                </small>
              </div>
              <Link
                to={ROUTES.CAREGIVER_JOB_BOARD}
                className="small text-primary fw-bold text-decoration-none"
              >
                Xem Tất Cả ({openJobsCount}) &rarr;
              </Link>
            </div>

            <div className="dashboard-items-list">
              {hotJobs.length === 0 ? (
                <div className="text-center py-5 text-muted">
                  <i className="ti ti-briefcase-off fs-1 d-block mb-2 text-secondary opacity-50"></i>
                  <span>
                    {isEkycDone
                      ? "Hiện chưa có ca ghép mới khớp lịch rảnh."
                      : "Hiện chưa có ca trực nào đang chờ tiếp nhận."}
                  </span>
                </div>
              ) : (
                hotJobs.map((job) => {
                  const isDirect = Boolean(
                    job.isDirectMatch || job.customerTargeted,
                  );
                  return (
                    <div key={job.id} className="dashboard-item-row">
                      <div className="dashboard-item-info">
                        <img
                          src={
                            job.seniorAvatar ||
                            job.session?.senior?.avatarUrl ||
                            `https://ui-avatars.com/api/?name=${encodeURIComponent(
                              job.seniorName || "Cụ"
                            )}&background=fde047&color=713f12&bold=true`
                          }
                          alt=""
                          className="rounded-circle object-fit-cover shadow-xs border flex-shrink-0"
                          style={{ width: "40px", height: "40px" }}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                              job.seniorName || "Cụ"
                            )}&background=fde047&color=713f12&bold=true`;
                          }}
                        />
                        <div>
                          <div className="d-flex align-items-center gap-1">
                            <span
                              className="dashboard-item-title text-truncate"
                              style={{ maxWidth: "140px" }}
                            >
                              {job.seniorName ||
                                job.serviceCategoryName ||
                                job.serviceName ||
                                "Ca Trực Chăm Sóc"}
                            </span>
                            {isDirect && (
                              <span
                                className="badge bg-success-subtle text-success px-1.5 py-0.5 rounded-pill small"
                                style={{ fontSize: "10px" }}
                              >
                                Khách chọn
                              </span>
                            )}
                          </div>
                          <div className="dashboard-item-sub">
                            {job.district || job.address
                              ? job.district || job.address.split(",")[0]
                              : "TP.HCM"}{" "}
                            •{" "}
                            <strong className="text-success">
                              {Number(
                                job.price || job.caregiverPayout || 250000,
                              ).toLocaleString("vi-VN")}{" "}
                              đ
                            </strong>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className={`btn btn-sm rounded-pill px-3 fw-semibold ${
                          isRejected
                            ? "btn-danger"
                            : isWaitingAdmin
                              ? "btn-warning text-dark"
                              : !isEkycDone
                                ? "btn-primary"
                                : !hasAvailability
                                  ? "btn-warning text-dark"
                                  : isDirect
                                    ? "btn-primary"
                                    : "btn-success"
                        }`}
                        style={
                          isEkycDone && hasAvailability && isDirect
                            ? {
                                backgroundColor: "#7e22ce",
                                borderColor: "#7e22ce",
                              }
                            : isEkycDone && hasAvailability
                              ? {
                                  backgroundColor: "#059669",
                                  borderColor: "#059669",
                                }
                              : {}
                        }
                        disabled={acceptingId === job.id}
                        onClick={() => handleAcceptJob(job)}
                      >
                        {acceptingId === job.id ? (
                          <span className="spinner-border spinner-border-sm"></span>
                        ) : isRejected ? (
                          "Bị Từ Chối"
                        ) : isWaitingAdmin ? (
                          "Chờ Duyệt"
                        ) : !isEkycDone ? (
                          "Nhận Ca"
                        ) : !hasAvailability ? (
                          "Lịch Rảnh"
                        ) : isDirect ? (
                          "Nhận Ca Khách"
                        ) : (
                          "Nhận Ca"
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3.5A. DÀNH CHO HỘ LÝ CHƯA DUYỆT: Tất Cả Yêu Cầu (ALL request ghép của khách hàng chưa có hộ lý/SV nào phù hợp) */}
      {!isEkycDone && (
        <div id="customer-requests" className="dashboard-panel mb-4">
          <div className="dashboard-panel-header flex-wrap gap-2">
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <h5 className="dashboard-panel-title mb-0">
                  Tất Cả Yêu Cầu Đặt Ca
                </h5>
              </div>
              <p className="text-muted small mb-0">
                Danh sách yêu cầu đặt ca từ khách hàng. Vui lòng hoàn tất xác thực CCCD để nhận ca trực!
              </p>
            </div>
            <button
              onClick={() => setShowEkycModal(true)}
              className="btn btn-sm btn-warning rounded-pill px-3 fw-bold text-dark d-flex align-items-center gap-1 shadow-sm"
            >
              <i className="ti ti-id"></i> Xác Thực CCCD Để Nhận Ca
            </button>
          </div>

          {hotJobs.length === 0 ? (
            <div className="text-center py-5 text-muted bg-light rounded-3 my-2">
              <i className="ti ti-briefcase-off fs-1 d-block mb-2 text-secondary opacity-50"></i>
              <span className="fw-semibold">
                Hiện chưa có yêu cầu đặt ca nào đang chờ tiếp nhận. Vui lòng
                quay lại sau!
              </span>
            </div>
          ) : (
            <div className="row g-3 mt-1">
              {hotJobs.map((job) => (
                <div key={job.id} className="col-md-4">
                  <div className="border rounded-4 p-3 bg-white h-100 d-flex flex-column justify-content-between shadow-sm hover-shadow transition-all position-relative">
                    <span className="position-absolute top-0 end-0 m-3 badge bg-secondary-subtle text-secondary small">
                      Chờ hộ lý nhận
                    </span>
                    <div>
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <span
                          className="badge bg-teal-subtle text-teal fw-semibold rounded-pill px-2.5 py-1 small"
                          style={{
                            backgroundColor: "#ecfdf5",
                            color: "#059669",
                          }}
                        >
                          {job.serviceCategoryName ||
                            job.serviceName ||
                            "Chăm sóc người cao tuổi"}
                        </span>
                      </div>

                      <h6 className="fw-bold text-dark mb-1 text-truncate">
                        {job.seniorName || "Người cao tuổi CareGiv"}
                      </h6>

                      <div className="small text-muted mb-2">
                        <i className="ti ti-map-pin text-danger me-1"></i>
                        {job.district || job.address
                          ? job.district || job.address.split(",")[0]
                          : "TP. Hồ Chí Minh"}
                      </div>

                      <div className="p-2.5 bg-light rounded-3 small mb-3">
                        <div className="d-flex justify-content-between text-muted">
                          <span>Thời gian:</span>
                          <strong className="text-dark">
                            {job.startTime || "08:00"} -{" "}
                            {job.endTime || "12:00"}
                          </strong>
                        </div>
                        <div className="d-flex justify-content-between text-muted mt-1">
                          <span>Thu từ khách (100%):</span>
                          <strong className="text-success fs-6">
                            {Number(
                              job.price || 280000
                            ).toLocaleString("vi-VN")}{" "}
                            đ
                          </strong>
                        </div>
                        <div className="d-flex justify-content-between text-muted mt-0.5" style={{ fontSize: "0.75rem" }}>
                          <span>Thực nhận (sau phí 10%):</span>
                          <strong className="text-primary">
                            {Number(
                              (job.price ? Number(job.price) * 0.9 : 252000)
                            ).toLocaleString("vi-VN")}{" "}
                            đ
                          </strong>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn btn-sm rounded-pill w-100 fw-bold py-2 shadow-sm d-flex align-items-center justify-content-center gap-1 btn-primary"
                      onClick={() => handleAcceptJob(job)}
                    >
                      <i className="ti ti-lock me-1"></i>
                      <span>Nhận Ca (Yêu Cầu Xác Thực)</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3.5B. DÀNH CHO HỘ LÝ ĐÃ ĐƯỢC ADMIN DUYỆT: Sàn Nhận Ca Trực (Khách Chủ Động Ghép Với Hộ Lý) */}
      {isEkycDone && (
        <div
          id="matched-shifts"
          className="dashboard-panel mb-4"
          style={{ border: "2px solid #068075", borderRadius: "16px" }}
        >
          <div
            className="dashboard-panel-header flex-wrap gap-2 p-3 rounded-top-4"
            style={{ backgroundColor: "#f0fdf9" }}
          >
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <h5 className="dashboard-panel-title mb-0 text-success fw-bold">
                  Sàn Nhận Ca Trực Phù Hợp
                </h5>
              </div>
              <p className="text-muted small mb-0">
                Các ca trực khớp với lịch rảnh hoặc do khách hàng chỉ định.
              </p>
            </div>
            <Link
              to={ROUTES.CAREGIVER_JOB_BOARD}
              className="btn btn-sm text-white rounded-pill px-3 fw-bold shadow-sm"
              style={{ backgroundColor: "#068075" }}
            >
              Xem Toàn Bộ ({openJobsCount}){" "}
              <i className="ti ti-arrow-right ms-1"></i>
            </Link>
          </div>

          <div className="p-3">
            {hotJobs.length === 0 ? (
              <div className="text-center py-5 text-muted bg-light rounded-3 my-2">
                <i className="ti ti-sparkles fs-1 d-block mb-2 text-success opacity-75"></i>
                <h6 className="fw-bold text-dark">
                  Hiện chưa có ca ghép mới khớp với lịch rảnh của bạn
                </h6>
                <p className="small text-muted mb-3">
                  Hãy cập nhật thêm các khung giờ rảnh trong tuần để nhận thêm
                  nhiều đề xuất ghép ca từ các gia đình!
                </p>
                <Link
                  to={ROUTES.CAREGIVER_AVAILABILITY}
                  className="btn btn-sm btn-outline-success rounded-pill px-3 fw-bold"
                >
                  <i className="ti ti-calendar-plus me-1"></i> Cập Nhật Lịch
                  Rảnh Ngay
                </Link>
              </div>
            ) : (
              <div className="row g-3">
                {hotJobs.map((job) => {
                  const isDirect = Boolean(
                    job.isDirectMatch || job.customerTargeted,
                  );
                  return (
                    <div key={job.id} className="col-md-4">
                      <div
                        className="border rounded-4 p-3 bg-white h-100 d-flex flex-column justify-content-between shadow-sm hover-shadow transition-all position-relative"
                        style={{
                          borderColor: "#068075",
                          borderWidth: "2px",
                          backgroundColor: isDirect ? "#f0fdf4" : "#ffffff",
                        }}
                      >
                        <div>
                          <div className="d-flex justify-content-between align-items-start mb-2">
                            {isDirect ? (
                              <span
                                className="badge text-white fw-bold rounded-pill px-2.5 py-1 small"
                                style={{ backgroundColor: "#068075" }}
                              >
                                <i className="ti ti-user-heart me-1"></i> Khách
                                Chọn Riêng Bạn
                              </span>
                            ) : (
                              <span
                                className="badge text-white fw-bold rounded-pill px-2.5 py-1 small"
                                style={{ backgroundColor: "#068075" }}
                              >
                                <i className="ti ti-sparkles me-1"></i> Khớp
                                Lịch Rảnh & Kỹ Năng
                              </span>
                            )}
                            <span className="badge bg-success-subtle text-success small fw-bold">
                              {job.matchScore || (isDirect ? 100 : 98)}% Phù hợp
                            </span>
                          </div>

                          <div className="d-flex align-items-center gap-2 mb-2">
                            <img
                              src={
                                job.seniorAvatar ||
                                job.session?.senior?.avatarUrl ||
                                `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                  job.seniorName || "Cụ"
                                )}&background=fde047&color=713f12&bold=true`
                              }
                              alt={job.seniorName}
                              className="rounded-circle object-fit-cover border shadow-xs flex-shrink-0"
                              style={{ width: "38px", height: "38px" }}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                  job.seniorName || "Cụ"
                                )}&background=fde047&color=713f12&bold=true`;
                              }}
                            />
                            <div className="overflow-hidden">
                              <h6 className="fw-bold text-dark mb-0 text-truncate">
                                {job.seniorName || "Người cao tuổi CareGiv"}
                              </h6>
                              <small className="text-muted">
                                {job.seniorAge ? `${job.seniorAge} tuổi` : "Cao tuổi"}
                              </small>
                            </div>
                          </div>

                          <div className="small text-muted mb-2">
                            <i className="ti ti-map-pin text-danger me-1"></i>
                            {job.district || job.address
                              ? job.district || job.address.split(",")[0]
                              : "TP. Hồ Chí Minh"}
                          </div>

                          <div className="p-2.5 bg-white border rounded-3 small mb-3">
                            <div className="d-flex justify-content-between text-muted">
                              <span>Dịch vụ:</span>
                              <strong
                                className="text-dark text-truncate"
                                style={{ maxWidth: "160px" }}
                              >
                                {job.serviceCategoryName ||
                                  job.serviceName ||
                                  "Chăm sóc sinh hoạt"}
                              </strong>
                            </div>
                            <div className="d-flex justify-content-between text-muted mt-1">
                              <span>Thời gian:</span>
                              <strong className="text-dark">
                                {job.startTime || "08:00"} -{" "}
                                {job.endTime || "12:00"}
                              </strong>
                            </div>
                            <div className="d-flex justify-content-between text-muted mt-1">
                              <span>Thu từ khách (100%):</span>
                              <strong className="text-success fs-6 fw-bold">
                                {Number(
                                  job.price || 280000
                                ).toLocaleString("vi-VN")}{" "}
                                đ
                              </strong>
                            </div>
                            <div className="d-flex justify-content-between text-muted mt-0.5" style={{ fontSize: "0.75rem" }}>
                              <span>Thực nhận (sau phí 10%):</span>
                              <strong className="text-primary">
                                {Number(
                                  (job.price ? Number(job.price) * 0.9 : 252000)
                                ).toLocaleString("vi-VN")}{" "}
                                đ
                              </strong>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          className={`btn btn-sm rounded-pill w-100 fw-bold py-2 shadow-sm d-flex align-items-center justify-content-center gap-1 ${
                            !hasAvailability
                              ? "btn-warning text-dark"
                              : isDirect
                                ? "btn-primary"
                                : "btn-success"
                          }`}
                          style={
                            hasAvailability && isDirect
                              ? {
                                  backgroundColor: "#7e22ce",
                                  borderColor: "#7e22ce",
                                }
                              : hasAvailability
                                ? {
                                    backgroundColor: "#059669",
                                    borderColor: "#059669",
                                  }
                                : {}
                          }
                          disabled={acceptingId === job.id}
                          onClick={() => handleAcceptJob(job)}
                        >
                          {acceptingId === job.id ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-1"></span>
                              <span>Đang xác nhận ca...</span>
                            </>
                          ) : !hasAvailability ? (
                            <>
                              <i className="ti ti-calendar me-1"></i>
                              <span>Cài Đặt Lịch Rảnh Để Nhận</span>
                            </>
                          ) : isDirect ? (
                            <>
                              <i className="ti ti-circle-check me-1"></i>
                              <span>Đồng Ý Nhận Ca Khách Ghép</span>
                            </>
                          ) : (
                            <>
                              <i className="ti ti-circle-check me-1"></i>
                              <span>Chấp Nhận Ca Ghép Này</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. Bottom Row: My Recent Shifts & Customer Reviews */}
      <div className="row g-4">
        {/* Left: Recent Shifts Table */}
        <div className="col-lg-8">
          <div className="dashboard-panel">
            <div className="dashboard-panel-header d-flex flex-wrap justify-content-between align-items-center gap-2">
              <h5 className="dashboard-panel-title mb-0">
                Lịch Trực Gần Đây Của Tôi
              </h5>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <div
                  className="btn-group btn-group-sm rounded-pill p-1 bg-light border"
                  role="group"
                  aria-label="Lọc trạng thái ca trực"
                >
                  {[
                    { key: "ALL", label: "Tất cả" },
                    { key: "UPCOMING", label: "Sắp tới" },
                    { key: "IN_PROGRESS", label: "Đang trực" },
                    { key: "COMPLETED", label: "Đã hoàn thành" },
                    { key: "CANCELLED", label: "Đã hủy" },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      className={`btn btn-sm rounded-pill px-2.5 py-1 fw-semibold border-0 ${
                        shiftFilter === tab.key
                          ? "bg-primary text-white shadow-xs"
                          : "text-secondary hover-text-dark bg-transparent"
                      }`}
                      style={{ fontSize: "0.78rem" }}
                      onClick={() => setShiftFilter(tab.key)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <Link
                  to={ROUTES.CAREGIVER_AVAILABILITY}
                  className="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-semibold"
                >
                  Xem Lịch Rảnh
                </Link>
              </div>
            </div>

            <div className="table-responsive">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Người Thân / Cụ</th>
                    <th>Dịch Vụ</th>
                    <th>Mã Ca</th>
                    <th>Thời Gian</th>
                    <th>Trạng Thái</th>
                    <th className="text-end">Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecentSessions.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-5 text-muted">
                        <i className="ti ti-calendar-off fs-2 d-block mb-2 text-secondary opacity-50"></i>
                        <span>
                          {shiftFilter === "ALL" ? (
                            <>
                              Bạn chưa nhận ca trực nào gần đây. Hãy vào{" "}
                              <Link
                                to={ROUTES.CAREGIVER_JOB_BOARD}
                                className="fw-bold text-primary"
                              >
                                Sàn Nhận Ca
                              </Link>{" "}
                              để nhận ca trực đầu tiên!
                            </>
                          ) : (
                            "Không tìm thấy ca trực nào với trạng thái đã chọn."
                          )}
                        </span>
                      </td>
                    </tr>
                  ) : (
                    filteredRecentSessions.map((s) => (
                      <tr key={s.id}>
                        <td>
                          <span className="fw-semibold text-dark">
                            {s.seniorName || "Người cao tuổi"}
                          </span>
                        </td>
                        <td>
                          {s.serviceCategoryName ||
                            s.serviceName ||
                            "Dịch vụ Chăm sóc"}
                        </td>
                        <td>#{String(s.id).substring(0, 8).toUpperCase()}</td>
                        <td>
                          {s.startTime && s.endTime
                            ? `${s.startTime} - ${s.endTime}`
                            : s.bookingDate || "Hôm nay"}
                        </td>
                        <td>{formatSessionStatus(s.status)}</td>
                        <td className="text-end">
                          <div className="d-flex align-items-center justify-content-end gap-1.5">
                            {["CONFIRMED", "IN_PROGRESS", "ASSIGNED", "PENDING_APPROVAL"].includes(s.status) && (
                              <Link
                                to={`${ROUTES.CAREGIVER_ACTIVE_SHIFT}?sessionId=${s.id}`}
                                className="btn btn-xs btn-primary rounded-pill px-2.5 py-1 text-decoration-none fw-semibold"
                                style={{ fontSize: "0.76rem" }}
                              >
                                <i className="ti ti-player-play me-1"></i>Vào ca
                              </Link>
                            )}
                            <button
                              type="button"
                              className="btn btn-xs btn-outline-primary rounded-pill px-2.5 py-1 fw-semibold d-inline-flex align-items-center gap-1"
                              style={{ fontSize: "0.76rem" }}
                              onClick={() => {
                                setDashboardChatSession(s);
                                setShowDashboardChat(true);
                              }}
                            >
                              <i className="ti ti-messages"></i>
                              <span>Nhắn tin</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Family Reviews */}
        <div className="col-lg-4">
          <div className="dashboard-panel h-100">
            <div className="dashboard-panel-header">
              <h5 className="dashboard-panel-title">Đánh Giá Từ Gia Đình</h5>
            </div>

            <div className="dashboard-items-list">
              {reviews.length === 0 ? (
                <div className="text-center py-5 text-muted">
                  <i className="ti ti-message-circle-off fs-1 d-block mb-2 text-secondary opacity-50"></i>
                  <span>
                    Chưa có đánh giá nào từ gia đình. Hoàn thành các ca trực để
                    nhận đánh giá 5 sao!
                  </span>
                </div>
              ) : (
                reviews.map((rev, idx) => (
                  <div key={rev.id || idx} className="dashboard-item-row">
                    <div className="dashboard-item-info">
                      <div
                        className="rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center fw-bold"
                        style={{ width: 44, height: 44 }}
                      >
                        <i className="ti ti-user"></i>
                      </div>
                      <div>
                        <div className="dashboard-item-title">
                          {rev.customerName || "Gia đình người thân"}
                        </div>
                        <div className="small text-warning">
                          {"★".repeat(rev.rating || 5)}{" "}
                          <span className="text-muted small">
                            ({rev.rating || 5}.0)
                          </span>
                        </div>
                        <div className="dashboard-item-sub mt-1">
                          “{rev.comment || "Hộ lý rất chu đáo, nhẹ nhàng!"}”
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Dual CCCD & Biometrics eKYC Scanner Modal */}
      <CccdDualScannerModal
        isOpen={showEkycModal}
        onClose={() => setShowEkycModal(false)}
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

      {/* Profile Modal for updating Address and Bank Details */}
      <ProfileModal
        isOpen={showProfileModal}
        onClose={() => {
          setShowProfileModal(false);
          fetchCaregiverData();
        }}
      />

      {/* 2-way Session Chat Modal from Dashboard */}
      {dashboardChatSession && (
        <SessionChatModal
          isOpen={showDashboardChat}
          onClose={() => {
            setShowDashboardChat(false);
            setDashboardChatSession(null);
          }}
          sessionId={dashboardChatSession.id}
          sessionCode={String(dashboardChatSession.id).substring(0, 8).toUpperCase()}
          seniorName={dashboardChatSession.seniorName || "Cụ"}
          userRole="CAREGIVER"
          onViewDetails={() => {
            setShowDashboardChat(false);
            navigate(`${ROUTES.CAREGIVER_ACTIVE_SHIFT}?sessionId=${dashboardChatSession.id}`);
          }}
        />
      )}
    </div>
  );
}

export default CaregiverDashboard;
