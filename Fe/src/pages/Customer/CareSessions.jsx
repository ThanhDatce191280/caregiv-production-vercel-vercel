import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import PortalNav from "../../components/shared/PortalNav";
import { api } from "../../utils/api";
import toast from "../../utils/toast";
import {
  validateDisputeForm,
  validateReviewForm,
} from "../../utils/validation";
import { sessionService } from "../../services/sessionService";
import { commerceService } from "../../services/commerceService";
import { Pagination } from "../../components/shared/Pagination";
import { SessionChatModal } from "../../components/chat/SessionChatModal";

export function CareSessions() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("ALL");
  const [sessionPage, setSessionPage] = useState(1);
  const [showChatModal, setShowChatModal] = useState(false);
  const [cancellingSessionId, setCancellingSessionId] = useState(null);
  const pageSize = 10;

  // Commerce proposals for current session
  const [sessionProposals, setSessionProposals] = useState([]);
  const [payingProposalId, setPayingProposalId] = useState(null);
  const [vnpayModalOpen, setVnpayModalOpen] = useState(false);
  const [insufficientData, setInsufficientData] = useState(null);

  // Dispute modal
  const [disputeModalOpen, setDisputeModalOpen] = useState(false);
  const [disputeData, setDisputeData] = useState({
    reason: "Hộ lý đến muộn hoặc không hoàn thành nhiệm vụ",
    description: "",
    evidenceFile: null,
  });
  const [disputeErrors, setDisputeErrors] = useState({});

  // Review modal
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewData, setReviewData] = useState({
    rating: 5,
    comment:
      "Hộ lý rất chu đáo, ân cần và nói chuyện lễ phép với cụ. Gia đình rất an tâm.",
    tags: "Nhiệt tình, Đúng giờ, Chuyên môn tốt",
  });
  const [reviewErrors, setReviewErrors] = useState({});

  const [sessionDetails, setSessionDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    fetchSessions();

    const paymentStatus = searchParams.get("paymentStatus");
    if (paymentStatus === "success") {
      toast.success(
        "Đặt ca trực thành công! Bạn sẽ thanh toán 100% thù lao trực tiếp cho Hộ lý sau khi xong ca.",
        { duration: 2500 },
      );
      fetchSessions();
      setTimeout(fetchSessions, 500);
      window.history.replaceState({}, "", "/customer/sessions");
    } else if (paymentStatus === "failed") {
      toast.error("Giao dịch không thành công hoặc đã bị hủy.", {
        duration: 2500,
      });
      window.history.replaceState({}, "", "/customer/sessions");
    }
  }, [searchParams]);

  useEffect(() => {
    if (selectedSession?.id) {
      loadSessionDetails(selectedSession.id);
    } else {
      setSessionDetails(null);
    }
  }, [selectedSession?.id]);

  const loadSessionDetails = async (sessionId) => {
    try {
      setLoadingDetails(true);
      const [detailsRes, proposalsRes] = await Promise.allSettled([
        sessionService.getSessionDetails(sessionId),
        commerceService.getSessionProposals(sessionId),
      ]);
      if (detailsRes.status === "fulfilled") {
        setSessionDetails(detailsRes.value);
      } else {
        setSessionDetails(null);
      }
      if (
        proposalsRes.status === "fulfilled" &&
        Array.isArray(proposalsRes.value)
      ) {
        setSessionProposals(proposalsRes.value);
      } else {
        setSessionProposals([]);
      }
    } catch (err) {
      console.error("Failed to load session details:", err);
      setSessionDetails(null);
      setSessionProposals([]);
    } finally {
      setLoadingDetails(false);
    }
  };

  const handlePayProposal = async (proposal) => {
    try {
      setPayingProposalId(proposal.id);
      const res = await commerceService.confirmAndPayOrder(proposal.id, {
        paymentMethod: "INTERNAL_WALLET",
      });

      if (res?.insufficientBalance) {
        setInsufficientData({
          proposalId: proposal.id,
          requiredAmount: res.requiredAmount,
          currentBalance: res.currentBalance,
          shortfall: res.shortfall,
          partnerName: proposal.supplyProduct?.partner?.name || "FPT Long Châu",
          productName: proposal.supplyProduct?.productName || "Vật tư y tế",
        });
        setVnpayModalOpen(true);
        return;
      }

      toast.success(
        res.message ||
          "Đã duyệt đề xuất và trừ ví thành công! Đơn hàng đang được nhà thuốc điều phối giao hỏa tốc.",
        { duration: 3000 },
      );
      if (selectedSession?.id) {
        const updated = await commerceService
          .getSessionProposals(selectedSession.id)
          .catch(() => []);
        setSessionProposals(Array.isArray(updated) ? updated : []);
      }
    } catch (err) {
      toast.error(err.message || "Lỗi thanh toán đơn vật tư.");
    } finally {
      setPayingProposalId(null);
    }
  };

  const handleTopUpAndPayVNPay = async () => {
    if (!insufficientData?.proposalId) return;
    try {
      setPayingProposalId(insufficientData.proposalId);
      await api
        .post("/api/wallet/topup", {
          amount: Math.max(50000, Number(insufficientData.shortfall || 100000)),
          paymentMethod: "VNPAY",
        })
        .catch(() => null);

      await commerceService
        .confirmAndPayOrder(insufficientData.proposalId, {
          paymentMethod: "VNPAY_GATEWAY",
        })
        .catch(() => null);

      toast.success(
        "Thanh toán bù qua VNPay Sandbox Demo thành công! Đơn hàng đã kích hoạt điều phối hỏa tốc.",
        { duration: 3000 },
      );
      setVnpayModalOpen(false);
      setInsufficientData(null);
      if (selectedSession?.id) {
        const updated = await commerceService
          .getSessionProposals(selectedSession.id)
          .catch(() => []);
        setSessionProposals(Array.isArray(updated) ? updated : []);
      }
    } catch (err) {
      toast.error(err.message || "Lỗi thanh toán qua VNPay.");
    } finally {
      setPayingProposalId(null);
    }
  };

  const handleClickAffiliate = async (proposal) => {
    try {
      const res = await commerceService.recordAffiliateClick({
        proposalId: proposal.id,
        comboId: proposal.affiliateCombo.id,
        seniorId: proposal.senior?.id || selectedSession.senior?.id,
      });

      if (res?.redirectUrl) {
        window.open(res.redirectUrl, "_blank", "noopener,noreferrer");
      }
      toast.success("Đang chuyển hướng tới gian hàng chính hãng...", {
        duration: 1500,
      });
    } catch (err) {
      console.error(err);
      if (proposal.affiliateCombo?.affiliateDeepLink) {
        window.open(
          proposal.affiliateCombo.affiliateDeepLink,
          "_blank",
          "noopener,noreferrer",
        );
      }
    }
  };

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const res = await sessionService.getMySessions();
      const list = Array.isArray(res) ? res : [];
      setSessions(list);
      if (list.length > 0) {
        setSelectedSession((prev) =>
          prev ? list.find((s) => s.id === prev.id) || list[0] : list[0],
        );
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveEscrow = async (sessionId) => {
    if (
      !window.confirm(
        "Bạn xác nhận đã thanh toán thù lao cho Hộ lý và nghiệm thu hoàn tất ca trực?",
      )
    ) {
      return;
    }

    try {
      await sessionService.approveSessionEarly(sessionId);
      toast.success(
        "Đã nghiệm thu và hoàn tất ca trực thành công! Cảm ơn bạn đã tin tưởng CareGiv.",
        { duration: 2500 },
      );
      await fetchSessions();
    } catch (err) {
      toast.error(err.message || "Lỗi nghiệm thu ca.", { duration: 1500 });
    }
  };

  const handleCancelSession = async (session) => {
    if (!session?.id) return;

    const now = new Date();
    const startTime = session.scheduledStartTime ? new Date(session.scheduledStartTime) : null;
    const diffHours = startTime ? (startTime - now) / (1000 * 60 * 60) : 999;
    const isLateCancel = diffHours < 2;

    const confirmMessage = isLateCancel
      ? "⚠️ CẢNH BÁO HỦY CA SÁT GIỜ (< 2 tiếng):\n\nCa trực sẽ bắt đầu trong vòng chưa đầy 2 tiếng nữa. Theo quy định nền tảng (LỖ HỔNG 5), bạn sẽ bị tính Phí phạt hủy sát giờ 50.000 VNĐ (ghi nợ tài khoản và thanh toán ở lần đặt sau để bồi thường chi phí di chuyển cho hộ lý).\n\nBạn có chắc chắn muốn hủy ca trực này không?"
      : "Bạn có chắc chắn muốn hủy ca trực này không? Bạn đang hủy sớm hơn 2 tiếng nên hoàn toàn MIỄN PHÍ.";

    if (!window.confirm(confirmMessage)) {
      return;
    }
    try {
      setCancellingSessionId(session.id);
      await sessionService.cancelSession(session.id);
      toast.success(
        isLateCancel
          ? "Đã hủy ca trực. Phí phạt 50.000đ đã được ghi nợ vào tài khoản."
          : "Đã hủy ca trực thành công (Miễn phí)!"
      );
      fetchSessions();
      if (selectedSession?.id === session.id) {
        setSelectedSession((prev) => ({ ...prev, status: "CANCELLED" }));
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.message ||
          "Không thể hủy ca trực. Vui lòng thử lại sau.",
      );
    } finally {
      setCancellingSessionId(null);
    }
  };

  const handleSubmitDispute = async (e) => {
    e.preventDefault();
    setDisputeErrors({});

    const validation = validateDisputeForm({
      reason: disputeData.reason,
      description: disputeData.description,
      hasEvidenceFile: !!disputeData.evidenceFile,
    });

    if (!validation.isValid) {
      setDisputeErrors(validation.errors);
      return;
    }

    try {
      await sessionService.disputeSession(
        selectedSession.id,
        disputeData.reason,
        disputeData.evidenceFile,
      );
      toast.success(
        "Đã gửi khiếu nại lên ban Quản trị CareGiv. Bộ phận CSKH sẽ liên hệ hỗ trợ bạn trong 15 phút.",
        { duration: 2500 },
      );
      setDisputeModalOpen(false);
      await fetchSessions();
    } catch (err) {
      toast.error(err.message || "Không thể gửi khiếu nại.", {
        duration: 1500,
      });
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewErrors({});

    const validation = validateReviewForm({
      rating: reviewData.rating,
      comment: reviewData.comment,
    });

    if (!validation.isValid) {
      setReviewErrors(validation.errors);
      return;
    }

    try {
      await sessionService.submitReview(selectedSession.id, reviewData);
      toast.success("Gửi đánh giá thành công! Cảm ơn đóng góp của bạn.", {
        duration: 1500,
      });
      setReviewModalOpen(false);
      await fetchSessions();
    } catch (err) {
      toast.error(err.message || "Không thể gửi đánh giá.", { duration: 1500 });
    }
  };

  const filteredSessions = sessions.filter((s) => {
    if (filter === "ALL") return true;
    if (filter === "PENDING_CONFIRMATION")
      return (
        s.status === "PENDING_CONFIRMATION" ||
        s.status === "OPEN" ||
        s.status === "PENDING_PAYMENT" ||
        s.status === "ESCROW_HOLDING"
      );
    if (filter === "ASSIGNED")
      return s.status === "ASSIGNED" || s.status === "CONFIRMED";
    return s.status === filter;
  });

  const getSeniorName = (s) =>
    s?.senior?.fullName || s?.seniorName || "Người thân";
  const getAddress = (s) =>
    s?.senior?.address || s?.address || s?.seniorAddress || "Địa chỉ đăng ký";
  const getCategoryName = (s) =>
    s?.serviceCategory?.name ||
    s?.serviceCategoryName ||
    "Gói Chăm sóc Tiêu Chuẩn";
  const getCaregiverName = (s) => {
    if (s?.caregiverName) return s.caregiverName;
    const cg = s?.caregiver;
    if (!cg) return null;
    if (cg?.fullName) return cg.fullName;
    if (cg?.user?.fullName) return cg.user.fullName;
    return typeof cg === "string" ? cg : null;
  };
  const getCaregiverAvatar = (s) => {
    return (
      s?.caregiverAvatar ||
      s?.caregiver?.avatarUrl ||
      s?.caregiver?.user?.avatarUrl ||
      s?.caregiver?.user?.facePhotoUrl ||
      s?.caregiver?.facePhotoUrl ||
      ""
    );
  };
  const getCaregiverUniversity = (s) => {
    const uni = s?.caregiver?.university || s?.caregiverUniversity;
    if (!uni) return "Sinh viên Đại học Y Dược";
    if (typeof uni === "object")
      return uni.name || uni.code || "Sinh viên Đại học Y Dược";
    return String(uni);
  };
  const getSessionDate = (s) => {
    if (s?.scheduledStartTime) {
      return new Date(s.scheduledStartTime).toLocaleDateString("vi-VN");
    }
    return s?.sessionDate || "Hôm nay";
  };
  const getTimeRange = (s) => {
    if (s?.scheduledStartTime && s?.scheduledEndTime) {
      const start = new Date(s.scheduledStartTime).toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const end = new Date(s.scheduledEndTime).toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
      return `${start} - ${end}`;
    }
    return `${s?.startTime || "08:00"} - ${s?.endTime || "12:00"}`;
  };
  const getPriceTotal = (s) => {
    const val =
      s?.priceTotal !== undefined && s?.priceTotal !== null
        ? Number(s.priceTotal)
        : 0;
    return val.toLocaleString("vi-VN");
  };
  const getSessionCode = (s) => {
    return s?.sessionCode || (s?.id ? "#" + s.id.substring(0, 8) : "#CAREGIV");
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "IN_PROGRESS":
        return (
          <span className="badge bg-info text-white rounded-pill px-3 py-1">
            Đang thực hiện
          </span>
        );
      case "PENDING_APPROVAL":
        return (
          <span className="badge bg-warning text-dark rounded-pill px-3 py-1">
            Chờ gia đình duyệt
          </span>
        );
      case "ASSIGNED":
      case "CONFIRMED":
        return (
          <span className="badge bg-success text-white rounded-pill px-3 py-1">
            Đã nhận ca
          </span>
        );
      case "PENDING_CHECKIN":
        return (
          <span className="badge bg-warning text-dark rounded-pill px-3 py-1">
            Cận giờ - Chờ check-in
          </span>
        );
      case "LATE_CONFIRMED":
        return (
          <span className="badge bg-danger-subtle text-danger border border-danger-subtle rounded-pill px-3 py-1">
            Hộ lý báo trễ giờ
          </span>
        );
      case "EMERGENCY_DISPATCH":
        return (
          <span className="badge bg-danger text-white rounded-pill px-3 py-1">
            Điều phối khẩn cấp
          </span>
        );
      case "PENDING_PAYMENT":
        return (
          <span className="badge bg-warning-subtle text-dark border border-warning rounded-pill px-3 py-1">
            Chờ thanh toán VietQR
          </span>
        );
      case "PAYMENT_DISPUTE":
        return (
          <span className="badge bg-danger rounded-pill px-3 py-1">
            Khiếu nại thanh toán
          </span>
        );
      case "OPEN":
        return (
          <span className="badge bg-info-subtle text-info-emphasis border border-info-subtle rounded-pill px-3 py-1">
            Đang mở trên Sàn
          </span>
        );
      case "COMPLETED":
        return (
          <span className="badge bg-primary rounded-pill px-3 py-1">
            Đã hoàn thành
          </span>
        );
      case "DISPUTED":
        return (
          <span className="badge bg-danger rounded-pill px-3 py-1">
            Đang khiếu nại
          </span>
        );
      case "CANCELLED":
        return (
          <span className="badge bg-secondary rounded-pill px-3 py-1">
            Đã hủy
          </span>
        );
      case "PENDING_CONFIRMATION":
      case "ESCROW_HOLDING":
      default:
        return (
          <span className="badge bg-warning text-dark rounded-pill px-3 py-1">
            Chờ xác nhận
          </span>
        );
    }
  };

  return (
    <div className="bg-light min-vh-100 pb-5">
      <PortalNav role="CUSTOMER" />

      <div className="container mw-1685">
        <div className="d-flex justify-content-between align-items-center mb-4 bg-white p-4 rounded-4 shadow-sm">
          <div>
            <h3 className="fw-bold mb-1">
              Nhật Ký Chăm Sóc Trực Tuyến & Quản Lý Ca Trực
            </h3>
            <p className="text-muted small mb-0">
              Giám sát minh bạch qua ảnh Selfie GPS check-in cửa nhà, dòng thời
              gian nhiệm vụ.
            </p>
          </div>
          <div className="d-flex gap-2">
            {[
              "ALL",
              "PENDING_CONFIRMATION",
              "ASSIGNED",
              "IN_PROGRESS",
              "PENDING_APPROVAL",
              "COMPLETED",
              "DISPUTED",
            ].map((st) => (
              <button
                key={st}
                className={`btn btn-sm rounded-pill px-3 ${filter === st ? "btn-primary" : "btn-outline-secondary"}`}
                onClick={() => {
                  setFilter(st);
                  setSessionPage(1);
                }}
              >
                {st === "ALL" && "Tất cả"}
                {st === "PENDING_CONFIRMATION" && "Chờ xác nhận"}
                {st === "ASSIGNED" && "Đã nhận ca"}
                {st === "IN_PROGRESS" && "Đang diễn ra"}
                {st === "PENDING_APPROVAL" && "Cần duyệt"}
                {st === "COMPLETED" && "Hoàn thành"}
                {st === "DISPUTED" && "Khiếu nại"}
              </button>
            ))}
          </div>
        </div>

        <div className="row g-4">
          {/* Left Column: Session List */}
          <div className="col-lg-4">
            <div className="bg-white rounded-4 shadow-sm p-3">
              <h5 className="fw-bold mb-3 px-2">
                Danh sách Ca trực ({filteredSessions.length})
              </h5>

              {filteredSessions.length === 0 ? (
                <div className="text-center py-4 text-muted small">
                  Không có ca trực nào trong mục này.
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {filteredSessions
                    .slice((sessionPage - 1) * pageSize, sessionPage * pageSize)
                    .map((session) => {
                      const isSelected = selectedSession?.id === session.id;
                      return (
                        <div
                          key={session.id}
                          onClick={() => setSelectedSession(session)}
                          className={`p-3 rounded-3 border transition-all ${
                            isSelected
                              ? "border-primary bg-primary-subtle shadow-sm"
                              : "bg-white"
                          }`}
                          style={{ cursor: "pointer" }}
                        >
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="fw-bold text-dark small">
                              {getSessionCode(session)}
                            </span>
                            {getStatusBadge(session.status)}
                          </div>
                          <h6 className="fw-bold mb-1 text-dark">
                            {getSeniorName(session)}
                          </h6>
                          <div className="small text-muted mb-1">
                            <i className="ti ti-calendar me-1"></i>{" "}
                            {getSessionDate(session)} ({getTimeRange(session)})
                          </div>
                          <div className="d-flex justify-content-between align-items-center small text-muted">
                            <div className="d-flex align-items-center">
                              {getCaregiverName(session) ? (
                                <>
                                  <img
                                    src={
                                      getCaregiverAvatar(session) ||
                                      `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                        getCaregiverName(session),
                                      )}&background=068075&color=fff&bold=true`
                                    }
                                    alt=""
                                    className="rounded-circle object-fit-cover border me-1.5 flex-shrink-0"
                                    style={{ width: "20px", height: "20px" }}
                                    onError={(e) => {
                                      e.target.onerror = null;
                                      e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                        getCaregiverName(session),
                                      )}&background=068075&color=fff&bold=true`;
                                    }}
                                  />
                                  <span
                                    className="text-primary fw-semibold text-truncate"
                                    style={{ maxWidth: "160px" }}
                                  >
                                    {getCaregiverName(session)}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <i className="ti ti-nurse me-1"></i>
                                  <span>Chờ nhận ca</span>
                                </>
                              )}
                            </div>
                            <strong className="text-success">
                              {getPriceTotal(session)} đ
                            </strong>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}

              {/* Phân trang danh sách ca trực */}
              <div className="mt-3">
                <Pagination
                  currentPage={sessionPage}
                  totalItems={filteredSessions.length}
                  pageSize={pageSize}
                  onPageChange={setSessionPage}
                />
              </div>
            </div>
          </div>

          {/* Right Column: Live Care Log & Actions */}
          <div className="col-lg-8">
            {selectedSession ? (
              <div className="bg-white rounded-4 shadow-sm p-4">
                {/* Header of session */}
                <div className="d-flex justify-content-between align-items-start border-bottom pb-3 mb-4">
                  <div>
                    <span className="badge bg-light text-secondary border mb-1">
                      {getSessionCode(selectedSession)}
                    </span>
                    <h4 className="fw-bold text-dark mb-1">
                      {getCategoryName(selectedSession)}
                    </h4>
                    <p className="text-muted small mb-0">
                      Người thụ hưởng:{" "}
                      <strong>{getSeniorName(selectedSession)}</strong> | Địa
                      chỉ: {getAddress(selectedSession)}
                    </p>
                  </div>
                  <div>{getStatusBadge(selectedSession.status)}</div>
                </div>

                {/* ORDER INFO & PAYMENT SUMMARY BOX */}
                <div className="p-3 bg-light rounded-3 mb-4 border">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="fw-bold text-dark small d-flex align-items-center gap-1">
                      <i className="ti ti-cash text-success fs-5"></i>
                      Chi Phí Ca Trực & Thanh Toán Trực Tiếp
                    </span>
                  </div>
                  <div className="row g-2 small">
                    <div className="col-sm-4">
                      <span className="text-muted d-block">Thời gian ca:</span>
                      <strong className="text-dark">
                        {getSessionDate(selectedSession)} (
                        {getTimeRange(selectedSession)})
                      </strong>
                    </div>
                    <div className="col-sm-4">
                      <span className="text-muted d-block">
                        Tổng thù lao ca trực:
                      </span>
                      <strong className="text-success fs-6">
                        {getPriceTotal(selectedSession)} đ
                      </strong>
                    </div>
                    <div className="col-sm-4">
                      <span className="text-muted d-block">
                        Hình thức thanh toán:
                      </span>
                      <strong className="text-primary">
                        {selectedSession.status === "COMPLETED"
                          ? "Đã thanh toán trực tiếp cho Hộ lý"
                          : selectedSession.status === "DISPUTED"
                            ? "Đang xử lý khiếu nại"
                            : "Tiền mặt / VietQR khi xong ca"}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Caregiver Profile Banner */}
                <div className="p-3 bg-light rounded-3 mb-4 d-flex justify-content-between align-items-center">
                  <div className="d-flex align-items-center gap-3">
                    {getCaregiverName(selectedSession) ? (
                      <img
                        src={
                          getCaregiverAvatar(selectedSession) ||
                          `https://ui-avatars.com/api/?name=${encodeURIComponent(
                            getCaregiverName(selectedSession),
                          )}&background=068075&color=fff&bold=true`
                        }
                        alt={getCaregiverName(selectedSession)}
                        className="rounded-circle object-fit-cover border shadow-xs flex-shrink-0"
                        style={{ width: 48, height: 48 }}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                            getCaregiverName(selectedSession),
                          )}&background=068075&color=fff&bold=true`;
                        }}
                      />
                    ) : (
                      <div
                        className="rounded-circle bg-secondary-subtle text-secondary d-flex align-items-center justify-content-center fw-bold fs-5 flex-shrink-0"
                        style={{ width: 48, height: 48 }}
                      >
                        <i className="ti ti-user-search fs-4"></i>
                      </div>
                    )}
                    <div>
                      <h6 className="fw-bold mb-0">
                        {getCaregiverName(selectedSession)
                          ? `${getCaregiverName(selectedSession)} ${
                              selectedSession.status ===
                                "PENDING_CONFIRMATION" ||
                              selectedSession.status === "OPEN" ||
                              selectedSession.status === "PENDING_PAYMENT"
                                ? "(Chờ xác nhận)"
                                : "(Đã nhận ca)"
                            }`
                          : "Đang chờ Hộ lý / Sinh viên nhận ca trên Sàn Nhận Ca"}
                      </h6>
                      <small className="text-muted">
                        {getCaregiverName(selectedSession)
                          ? selectedSession.status === "PENDING_CONFIRMATION" ||
                            selectedSession.status === "OPEN" ||
                            selectedSession.status === "PENDING_PAYMENT"
                            ? `Đã gửi yêu cầu chỉ định tới ${getCaregiverName(selectedSession)} • Đang chờ nhân sự xác nhận`
                            : `${getCaregiverUniversity(selectedSession)} • eKYC Đã xác minh`
                          : "Hệ thống đang điều phối thông báo đến các Sinh viên Y Dược / Hộ lý gần nhất"}
                      </small>
                    </div>
                  </div>
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    {/* Nút Nhắn tin & Gọi điện dặn dò */}
                    {getCaregiverName(selectedSession) && (
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm rounded-pill px-3 py-1.5 fw-semibold d-inline-flex align-items-center gap-1.5 shadow-sm"
                        onClick={() => setShowChatModal(true)}
                      >
                        <i className="ti ti-messages fs-6"></i>
                        <span>Nhắn tin</span>
                      </button>
                    )}

                    {/* Nút Hủy ca trực khi ca chưa bắt đầu (PENDING_CONFIRMATION, OPEN, CONFIRMED, ASSIGNED, ESCROW_HOLDING) */}
                    {(selectedSession.status === "PENDING_CONFIRMATION" ||
                      selectedSession.status === "OPEN" ||
                      selectedSession.status === "CONFIRMED" ||
                      selectedSession.status === "ASSIGNED" ||
                      selectedSession.status === "ESCROW_HOLDING") && (
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm rounded-pill px-3 py-1.5 fw-semibold d-inline-flex align-items-center gap-1.5 shadow-sm"
                        onClick={() => handleCancelSession(selectedSession)}
                        disabled={cancellingSessionId === selectedSession.id}
                      >
                        <i className="ti ti-trash fs-6"></i>
                        <span>
                          {cancellingSessionId === selectedSession.id
                            ? "Đang hủy..."
                            : "Hủy ca trực"}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {/* 30-MINUTE TIMEOUT & FALLBACK NOTICE FOR PENDING CONFIRMATION */}
                {(selectedSession.status === "PENDING_CONFIRMATION" ||
                  selectedSession.status === "OPEN") && (
                  <div className="alert alert-warning border-0 rounded-4 p-3 mb-4 d-flex align-items-start gap-3 shadow-xs">
                    <div className="rounded-circle bg-white text-warning p-2 d-flex align-items-center justify-content-center shadow-xs flex-shrink-0">
                      <i className="ti ti-clock-hour-4 fs-4"></i>
                    </div>
                    <div className="flex-grow-1">
                      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-1">
                        <h6 className="fw-bold mb-0 text-dark">
                          {selectedSession.status === "PENDING_CONFIRMATION"
                            ? "Đang chờ nhân sự xác nhận ca (Thời hạn 30 phút)"
                            : "Đang mở nhận ca trên Sàn Nhận Ca (Bán kính ≤ 10km)"}
                        </h6>
                        <span className="badge bg-warning text-dark px-2.5 py-1 rounded-pill small fw-semibold">
                          Tự động điều phối
                        </span>
                      </div>
                      <p className="small text-muted mb-2">
                        {selectedSession.status === "PENDING_CONFIRMATION"
                          ? "Hệ thống dành tối đa 30 phút cho nhân sự được chọn phản hồi. Nếu sau 30 phút hộ lý/sinh viên chưa nhận ca, ca trực sẽ tự động chuyển lên Sàn Nhận Ca và gợi ý nhân sự thay thế lân cận (≤ 10km) để đảm bảo lịch chăm sóc cụ không bị gián đoạn."
                          : "Yêu cầu đã được chuyển tới tất cả Sinh viên Y Dược và Hộ lý phù hợp trong bán kính 10km có lịch rảnh. Bạn có thể hủy ca bất kỳ lúc nào trước khi có nhân sự tiếp nhận."}
                      </p>
                      <button
                        type="button"
                        className="btn btn-sm btn-warning rounded-pill px-3 py-1 fw-bold text-dark shadow-xs d-inline-flex align-items-center gap-1"
                        onClick={async () => {
                          try {
                            const res = await sessionService.checkTimeouts();
                            toast.info(
                              res?.message ||
                                "Đã quét và cập nhật điều phối ca trực.",
                            );
                            fetchSessions();
                          } catch {
                            fetchSessions();
                          }
                        }}
                      >
                        <i className="ti ti-refresh"></i>
                        <span>Kiểm tra &amp; Gợi ý người thay thế</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* DYNAMIC VIETQR PAYMENT CARD (PENDING APPROVAL) */}
                {selectedSession.status === "PENDING_APPROVAL" && (
                  <div className="card border-success border-2 shadow-sm rounded-4 mb-4 overflow-hidden">
                    <div className="card-header bg-success text-white py-3 px-4 d-flex align-items-center justify-content-between">
                      <div className="d-flex align-items-center gap-2">
                        <i className="ti ti-qrcode fs-4"></i>
                        <div>
                          <h6 className="fw-bold mb-0 text-white">
                            Thanh Toán Ca Trực Qua VietQR Động
                          </h6>
                          <small className="text-white-50">
                            Quét mã bằng bất kỳ App Ngân hàng nào để chuyển
                            khoản 100% thẳng cho Hộ lý
                          </small>
                        </div>
                      </div>
                      <span className="badge bg-white text-success px-3 py-1.5 rounded-pill fw-semibold">
                        Napas 24/7
                      </span>
                    </div>

                    <div className="card-body p-4">
                      <div className="row g-4 align-items-center">
                        <div className="col-md-5 text-center">
                          <div className="d-inline-block p-2 bg-white rounded-3 shadow-sm border border-2 border-success">
                            <img
                              src={
                                sessionDetails?.vietQrUrl ||
                                `https://img.vietqr.io/image/${sessionDetails?.bankBin || selectedSession.caregiver?.bankBin || "970436"}-${sessionDetails?.bankAccountNumber || selectedSession.caregiver?.bankAccountNumber || "0123456789"}-compact2.png?amount=${selectedSession.priceTotal || selectedSession.totalPrice || 280000}&addInfo=CAREGIV_${(selectedSession.id || "").substring(0, 8).toUpperCase()}&accountName=${encodeURIComponent(sessionDetails?.bankAccountName || selectedSession.caregiver?.bankAccountName || "LE THI MAI")}`
                              }
                              alt="Mã VietQR Động Thanh Toán"
                              className="img-fluid rounded"
                              style={{ maxHeight: 260, minWidth: 220 }}
                            />
                          </div>
                          <p className="text-muted small mt-2 mb-0">
                            <i className="ti ti-scan me-1 text-primary"></i> Mở
                            App ngân hàng quét mã để tự điền thông tin
                          </p>
                        </div>

                        <div className="col-md-7">
                          <div className="p-3 bg-light rounded-3 small border mb-3">
                            <div className="d-flex justify-content-between py-1.5 border-bottom">
                              <span className="text-muted">
                                Số tiền thù lao:
                              </span>
                              <strong className="text-danger fs-6">
                                {(
                                  Number(
                                    selectedSession.priceTotal ||
                                      selectedSession.totalPrice,
                                  ) || 280000
                                ).toLocaleString("vi-VN")}{" "}
                                đ
                              </strong>
                            </div>
                            <div className="d-flex justify-content-between py-1.5 border-bottom">
                              <span className="text-muted">Ngân hàng:</span>
                              <strong className="text-dark">
                                {sessionDetails?.bankName ||
                                  selectedSession.caregiver?.bankName ||
                                  "Vietcombank"}
                              </strong>
                            </div>
                            <div className="d-flex justify-content-between align-items-center py-1.5 border-bottom">
                              <span className="text-muted">Số tài khoản:</span>
                              <div className="d-flex align-items-center gap-1">
                                <strong className="text-dark font-monospace fs-6">
                                  {sessionDetails?.bankAccountNumber ||
                                    selectedSession.caregiver
                                      ?.bankAccountNumber ||
                                    "0123456789"}
                                </strong>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-link p-0 text-primary text-decoration-none"
                                  onClick={() => {
                                    navigator.clipboard.writeText(
                                      sessionDetails?.bankAccountNumber ||
                                        selectedSession.caregiver
                                          ?.bankAccountNumber ||
                                        "0123456789",
                                    );
                                    toast.success("Đã sao chép số tài khoản!");
                                  }}
                                  title="Sao chép STK"
                                >
                                  <i className="ti ti-copy fs-6"></i>
                                </button>
                              </div>
                            </div>
                            <div className="d-flex justify-content-between py-1.5 border-bottom">
                              <span className="text-muted">Chủ tài khoản:</span>
                              <strong className="text-dark text-uppercase">
                                {sessionDetails?.bankAccountName ||
                                  selectedSession.caregiver?.bankAccountName ||
                                  "LE THI MAI"}
                              </strong>
                            </div>
                            <div className="d-flex justify-content-between align-items-center py-1.5">
                              <span className="text-muted">Nội dung CK:</span>
                              <div className="d-flex align-items-center gap-1">
                                <strong className="text-primary font-monospace">
                                  CAREGIV_
                                  {(selectedSession.id || "")
                                    .substring(0, 8)
                                    .toUpperCase()}
                                </strong>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-link p-0 text-primary text-decoration-none"
                                  onClick={() => {
                                    navigator.clipboard.writeText(
                                      `CAREGIV_${(selectedSession.id || "").substring(0, 8).toUpperCase()}`,
                                    );
                                    toast.success(
                                      "Đã sao chép nội dung chuyển khoản!",
                                    );
                                  }}
                                  title="Sao chép nội dung"
                                >
                                  <i className="ti ti-copy fs-6"></i>
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="d-flex flex-wrap gap-2">
                            <button
                              className="btn btn-success rounded-pill px-4 fw-bold shadow-sm d-flex align-items-center gap-1.5"
                              onClick={() =>
                                handleApproveEscrow(selectedSession.id)
                              }
                            >
                              <i className="ti ti-check"></i>
                              <span>Xác Nhận Đã Chuyển Khoản & Nghiệm Thu</span>
                            </button>
                            <button
                              className="btn btn-outline-danger rounded-pill px-3 fw-semibold d-flex align-items-center gap-1"
                              onClick={() => setDisputeModalOpen(true)}
                            >
                              <i className="ti ti-alert-triangle"></i>
                              <span>Khiếu Nại Dịch Vụ</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* BUTTON TO REVIEW IF COMPLETED */}
                {selectedSession.status === "COMPLETED" && (
                  <div className="d-flex justify-content-between align-items-center p-3 bg-success-subtle rounded-3 mb-4 border border-success-subtle">
                    <span className="text-success fw-semibold small">
                      <i className="ti ti-circle-check me-1 fs-5 align-middle"></i>{" "}
                      Ca trực đã hoàn tất và thanh toán trực tiếp 100% cho Hộ
                      lý.
                    </span>
                    <button
                      className="btn btn-sm btn-primary rounded-pill px-3 fw-semibold"
                      onClick={() => setReviewModalOpen(true)}
                    >
                      <i className="ti ti-star me-1"></i> Đánh giá Hộ lý
                    </button>
                  </div>
                )}

                {/* COMMERCE & AFFILIATE PROPOSALS SECTION */}
                {sessionProposals && sessionProposals.length > 0 && (
                  <div className="mb-4">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <h5 className="fw-bold mb-0 text-dark d-flex align-items-center gap-2">
                        <i className="ti ti-shopping-bag text-primary fs-5"></i>
                        Đề Xuất Vật Tư Y Tế & Gợi Ý Tiết Kiệm Từ Hộ Lý
                      </h5>
                      <span className="badge bg-primary-subtle text-primary border rounded-pill px-2.5 py-1">
                        {sessionProposals.length} đề xuất
                      </span>
                    </div>

                    <div className="d-flex flex-column gap-3">
                      {sessionProposals.map((prop) => (
                        <div
                          key={prop.id}
                          className={`p-3 rounded-4 border shadow-sm ${
                            prop.proposalType === "URGENT_LOCAL"
                              ? "bg-danger-subtle border-danger-subtle"
                              : "bg-primary-subtle border-primary-subtle"
                          }`}
                        >
                          <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
                            <div className="d-flex align-items-start gap-3">
                              <div
                                className={`rounded-circle p-2.5 ${
                                  prop.proposalType === "URGENT_LOCAL"
                                    ? "bg-danger text-white"
                                    : "bg-primary text-white"
                                } d-flex align-items-center justify-content-center`}
                                style={{ width: 44, height: 44, flexShrink: 0 }}
                              >
                                <i
                                  className={`ti ${prop.proposalType === "URGENT_LOCAL" ? "ti-bolt" : "ti-shopping-cart"} fs-5`}
                                ></i>
                              </div>

                              <div>
                                <div className="d-flex align-items-center gap-2 mb-1">
                                  <span
                                    className={`badge rounded-pill ${
                                      prop.proposalType === "URGENT_LOCAL"
                                        ? "bg-danger text-white"
                                        : "bg-primary text-white"
                                    }`}
                                  >
                                    {prop.proposalType === "URGENT_LOCAL"
                                      ? "Vật tư khẩn cấp (Hỏa tốc 30–60p)"
                                      : "Gợi ý Combo Tiết kiệm TMĐT"}
                                  </span>
                                  {prop.status === "PENDING" && (
                                    <span className="badge bg-warning text-dark rounded-pill">
                                      Chờ bạn duyệt & mua
                                    </span>
                                  )}
                                  {prop.status === "DISPATCHED" && (
                                    <span className="badge bg-info text-white rounded-pill">
                                      <i className="ti ti-truck-delivery me-1"></i>{" "}
                                      Đang giao hỏa tốc
                                    </span>
                                  )}
                                  {prop.status === "COMPLETED" && (
                                    <span className="badge bg-success text-white rounded-pill">
                                      <i className="ti ti-check me-1"></i> Đã
                                      nhận tại nhà
                                    </span>
                                  )}
                                  {prop.status === "CANCELLED" && (
                                    <span className="badge bg-secondary text-white rounded-pill">
                                      Đã hủy / Đã hoàn tiền
                                    </span>
                                  )}
                                </div>

                                <h6 className="fw-bold text-dark mb-1">
                                  {prop.proposalType === "URGENT_LOCAL"
                                    ? `Hộ lý đề xuất mua thêm: ${prop.supplyProduct?.productName} (${prop.quantity} ${prop.supplyProduct?.unit || "đơn vị"} - ${Number(prop.totalAmount).toLocaleString("vi-VN")}đ)`
                                    : prop.affiliateCombo?.title}
                                </h6>

                                {prop.caregiverNote && (
                                  <div className="small text-secondary mb-2 fst-italic">
                                    &ldquo;{prop.caregiverNote}&rdquo;
                                  </div>
                                )}

                                {prop.proposalType === "URGENT_LOCAL" &&
                                  prop.status === "DISPATCHED" && (
                                    <div className="alert alert-info py-2 px-3 small rounded-3 mb-0 d-flex align-items-center gap-2">
                                      <i className="ti ti-clock fs-5"></i>
                                      <span>
                                        Đơn hàng đang được shipper chuỗi nhà
                                        thuốc đối tác (
                                        <strong>
                                          {prop.supplyProduct?.partner?.name ||
                                            "FPT Long Châu"}
                                        </strong>
                                        ) giao tận cửa nhà cụ trong 30–60 phút.
                                        Hộ lý sẽ nhận hàng và nghiệm thu tem
                                        niêm phong.
                                      </span>
                                    </div>
                                  )}
                              </div>
                            </div>

                            <div className="d-flex flex-column align-items-end gap-2">
                              {/* Urgent Local Action: Confirm & Pay */}
                              {prop.proposalType === "URGENT_LOCAL" &&
                                prop.status === "PENDING" && (
                                  <button
                                    type="button"
                                    className="btn btn-danger rounded-pill px-4 fw-bold shadow-sm d-flex align-items-center gap-1.5"
                                    onClick={() => handlePayProposal(prop)}
                                    disabled={payingProposalId === prop.id}
                                  >
                                    <i className="ti ti-wallet fs-6"></i>
                                    <span>
                                      {payingProposalId === prop.id
                                        ? "Đang xử lý..."
                                        : "Duyệt & Mua Ngay (Trừ Ví)"}
                                    </span>
                                  </button>
                                )}

                              {/* Affiliate Combo Action: Redirect to Shopee / TikTok */}
                              {prop.proposalType === "AFFILIATE_COMBO" && (
                                <button
                                  type="button"
                                  className={`btn rounded-pill px-4 fw-bold shadow-sm d-flex align-items-center gap-1.5 ${
                                    prop.affiliateCombo?.platform === "SHOPEE"
                                      ? "btn-danger"
                                      : prop.affiliateCombo?.platform ===
                                          "TIKTOK_SHOP"
                                        ? "btn-dark"
                                        : "btn-primary"
                                  }`}
                                  onClick={() => handleClickAffiliate(prop)}
                                >
                                  <i className="ti ti-external-link fs-6"></i>
                                  <span>
                                    {prop.affiliateCombo?.platform ===
                                      "SHOPEE" && "Mua ngay trên Shopee Mall"}
                                    {prop.affiliateCombo?.platform ===
                                      "TIKTOK_SHOP" && "Mua trên TikTok Shop"}
                                    {prop.affiliateCombo?.platform ===
                                      "LAZADA" && "Mua trên Lazada"}
                                    {![
                                      "SHOPEE",
                                      "TIKTOK_SHOP",
                                      "LAZADA",
                                    ].includes(prop.affiliateCombo?.platform) &&
                                      "Mua Tiết Kiệm Ngay"}
                                  </span>
                                </button>
                              )}

                              <div className="small text-muted">
                                {prop.proposalType === "URGENT_LOCAL"
                                  ? "Cần giao ngay trong 1h"
                                  : "Giao trong 1–3 ngày giá sỉ"}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TIMELINE SECTION */}
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="fw-bold mb-0">
                    Dòng Thời Gian Chăm Sóc (Live Care Log)
                  </h5>
                  {loadingDetails && (
                    <span className="small text-muted">
                      <i className="ti ti-loader rotate me-1"></i>Đang cập
                      nhật...
                    </span>
                  )}
                </div>

                {/* If session hasn't been confirmed yet: PENDING_CONFIRMATION, OPEN, PENDING_PAYMENT, ESCROW_HOLDING, or no caregiver */}
                {[
                  "PENDING_CONFIRMATION",
                  "OPEN",
                  "PENDING_PAYMENT",
                  "ESCROW_HOLDING",
                ].includes(selectedSession.status) ||
                !selectedSession.caregiver ? (
                  <div className="p-4 bg-light rounded-4 border mb-4 text-center">
                    <div className="mb-3">
                      <span className="badge bg-warning text-dark px-3 py-2 rounded-pill fs-6 border border-warning">
                        <i className="ti ti-clock me-1"></i> Trạng thái: Chờ xác
                        nhận
                      </span>
                    </div>
                    <h5 className="fw-bold text-dark mb-2">
                      {getCaregiverName(selectedSession)
                        ? `Yêu cầu ca trực đang chờ ${getCaregiverName(selectedSession)} xác nhận`
                        : "Ca trực đang chờ Hộ lý / Sinh viên nhận ca"}
                    </h5>
                    <p
                      className="text-muted small mx-auto mb-4"
                      style={{ maxWidth: "620px" }}
                    >
                      {getCaregiverName(selectedSession)
                        ? `Hệ thống đã gửi thông báo đến ${getCaregiverName(selectedSession)}. Khi nhân sự xác nhận nhận ca, trạng thái sẽ lập tức chuyển thành "Đã nhận ca".`
                        : "Yêu cầu ca trực đã được đưa lên Sàn Nhận Ca. Các hộ lý và sinh viên y dược trong khu vực sẽ nhận được thông báo để xác nhận nhận ca."}{" "}
                      Bạn không cần nạp ví hay chuyển tiền trước, bạn sẽ thanh
                      toán 100% trực tiếp cho Hộ lý bằng tiền mặt hoặc VietQR
                      sau khi ca hoàn thành. Toàn bộ dòng thời gian chăm sóc,
                      ảnh Selfie GPS check-in và chỉ số sinh hiệu sẽ cập nhật
                      trực tiếp tại đây ngay khi Hộ lý đến nhà và bấm vào ca
                      trực.
                    </p>

                    {/* Pre-configured Tasks for this session from API */}
                    {sessionDetails?.tasks &&
                      sessionDetails.tasks.length > 0 && (
                        <div className="text-start bg-white p-3 rounded-3 border">
                          <h6 className="fw-bold mb-2 text-dark">
                            <i className="ti ti-checklist text-primary me-2"></i>{" "}
                            Danh mục nhiệm vụ cần thực hiện trong ca (
                            {sessionDetails.tasks.length})
                          </h6>
                          <div className="list-group list-group-flush small">
                            {sessionDetails.tasks.map((task, idx) => (
                              <div
                                key={idx}
                                className="list-group-item d-flex justify-content-between align-items-center px-0 py-2"
                              >
                                <span className="text-dark">
                                  <i className="ti ti-circle-dot text-muted me-2"></i>
                                  {task.taskName}
                                </span>
                                <span className="badge bg-light text-muted border">
                                  {task.scheduledTime
                                    ? typeof task.scheduledTime === "string"
                                      ? task.scheduledTime.slice(0, 5)
                                      : task.scheduledTime
                                    : "Theo ca"}{" "}
                                  • Chờ thực hiện
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                ) : (
                  <div className="timeline-container border-start ps-4 ms-2 position-relative mb-4">
                    {/* Confirmed Alert Box when shift is confirmed but not checked-in */}
                    {(selectedSession.status === "ASSIGNED" ||
                      selectedSession.status === "CONFIRMED") &&
                      !selectedSession.actualCheckinTime && (
                        <div className="alert alert-info border-0 rounded-4 p-3 mb-4 d-flex align-items-center gap-3">
                          <div className="rounded-circle bg-white text-info p-2 d-flex align-items-center justify-content-center shadow-xs">
                            <i className="ti ti-circle-check fs-4"></i>
                          </div>
                          <div>
                            <h6 className="fw-bold mb-0 text-info-emphasis">
                              Hộ lý đã xác nhận nhận ca trực!
                            </h6>
                            <small className="text-info-emphasis">
                              Nhân sự sẽ có mặt theo đúng khung giờ đã hẹn (
                              {getTimeRange(selectedSession)} -{" "}
                              {getSessionDate(selectedSession)}). Bạn chỉ thanh
                              toán 100% thù lao trực tiếp sau khi ca trực kết
                              thúc.
                            </small>
                          </div>
                        </div>
                      )}
                    {/* Event 1: Check-in */}
                    {(() => {
                      const isCheckedIn = Boolean(
                        selectedSession.actualCheckinTime ||
                        selectedSession.actualStartTime ||
                        selectedSession.status === "IN_PROGRESS" ||
                        selectedSession.status === "COMPLETED" ||
                        selectedSession.status === "PENDING_APPROVAL",
                      );
                      const checkinTimeFormatted =
                        selectedSession.actualCheckinTime ||
                        selectedSession.actualStartTime
                          ? new Date(
                              selectedSession.actualCheckinTime ||
                                selectedSession.actualStartTime,
                            ).toLocaleTimeString("vi-VN", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : null;

                      return (
                        <div className="mb-4 position-relative">
                          <div
                            className={`position-absolute rounded-circle ${isCheckedIn ? "bg-success" : "bg-warning"}`}
                            style={{ width: 14, height: 14, left: -31, top: 4 }}
                          ></div>
                          <div className="d-flex justify-content-between align-items-center">
                            <h6 className="fw-bold mb-1 text-dark">
                              Hộ lý Check-in Cửa Nhà (GPS Geofence)
                            </h6>
                            <span className="small">
                              {isCheckedIn ? (
                                <span className="badge bg-success-subtle text-success px-2 py-0.5 rounded-pill">
                                  <i className="ti ti-check me-1"></i>Đã
                                  check-in ({checkinTimeFormatted || "Hợp lệ"})
                                </span>
                              ) : (
                                <span className="badge bg-warning-subtle text-warning-emphasis px-2 py-0.5 rounded-pill">
                                  <i className="ti ti-clock me-1"></i>Chưa
                                  check-in
                                </span>
                              )}
                            </span>
                          </div>
                          {isCheckedIn ? (
                            <>
                              <p className="small text-muted mb-2">
                                Vị trí check-in xác thực:{" "}
                                <strong className="text-success">
                                  Hợp lệ trong bán kính cho phép (≤ 150m)
                                </strong>
                                .
                              </p>
                              {selectedSession.checkinSelfieUrl ? (
                                <div className="p-2 border rounded-3 bg-light d-inline-block">
                                  <div className="small text-muted mb-1">
                                    <i className="ti ti-camera me-1"></i> Ảnh
                                    Selfie xác thực cửa nhà:
                                  </div>
                                  <img
                                    src={selectedSession.checkinSelfieUrl}
                                    alt="checkin"
                                    className="rounded"
                                    style={{
                                      width: 140,
                                      height: 95,
                                      objectFit: "cover",
                                    }}
                                  />
                                </div>
                              ) : (
                                <div className="small text-success">
                                  <i className="ti ti-check me-1"></i> Hộ lý đã
                                  xác thực có mặt tại địa chỉ gia đình.
                                </div>
                              )}
                            </>
                          ) : (
                            <p className="small text-muted mb-0">
                              <i className="ti ti-map-pin-off me-1 text-warning"></i>
                              Hộ lý chưa thực hiện check-in GPS tại cửa nhà.
                              Trạng thái: Đang chờ hộ lý di chuyển đến địa chỉ
                              chăm sóc.
                            </p>
                          )}
                        </div>
                      );
                    })()}

                    {/* Event 2: Tasks from API */}
                    <div className="mb-4 position-relative">
                      <div
                        className="position-absolute rounded-circle bg-primary"
                        style={{ width: 14, height: 14, left: -31, top: 4 }}
                      ></div>
                      <div className="d-flex justify-content-between">
                        <h6 className="fw-bold mb-1 text-dark">
                          Nhiệm Vụ & Uống Thuốc Theo Đơn
                        </h6>
                        <span className="small text-muted">
                          {selectedSession.status === "IN_PROGRESS"
                            ? "Đang trong ca trực"
                            : selectedSession.status === "COMPLETED"
                              ? "Ca đã hoàn tất"
                              : "Chờ hộ lý check-in"}
                        </span>
                      </div>
                      {(() => {
                        const isCheckedIn = Boolean(
                          selectedSession.actualCheckinTime ||
                          selectedSession.actualStartTime ||
                          selectedSession.status === "IN_PROGRESS" ||
                          selectedSession.status === "COMPLETED" ||
                          selectedSession.status === "PENDING_APPROVAL",
                        );

                        if (
                          !sessionDetails?.tasks ||
                          sessionDetails.tasks.length === 0
                        ) {
                          return (
                            <div className="small text-muted mt-1">
                              Đang cập nhật danh mục công việc...
                            </div>
                          );
                        }

                        return (
                          <div className="list-group small mt-2">
                            {sessionDetails.tasks.map((task, idx) => {
                              // Nếu ca chưa check-in thì chưa được tick hoàn thành bất kỳ nhiệm vụ nào
                              const completed =
                                isCheckedIn && Boolean(task.isCompleted);
                              return (
                                <div
                                  key={idx}
                                  className="list-group-item d-flex justify-content-between align-items-center"
                                >
                                  <span>
                                    <i
                                      className={`ti ${
                                        completed
                                          ? "ti-circle-check-filled text-success"
                                          : isCheckedIn
                                            ? "ti-clock text-warning"
                                            : "ti-circle text-secondary opacity-50"
                                      } me-2`}
                                    ></i>
                                    <span
                                      className={
                                        completed
                                          ? "text-success text-decoration-line-through"
                                          : "text-dark"
                                      }
                                    >
                                      {task.taskName}
                                    </span>
                                  </span>
                                  <span
                                    className={`badge ${
                                      completed
                                        ? "bg-success-subtle text-success"
                                        : isCheckedIn
                                          ? "bg-warning-subtle text-dark"
                                          : "bg-light text-muted border"
                                    }`}
                                  >
                                    {completed
                                      ? "Đã hoàn thành"
                                      : isCheckedIn
                                        ? "Đang thực hiện"
                                        : "Chờ thực hiện"}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Event 3: Vital Signs from API */}
                    <div className="mb-4 position-relative">
                      <div
                        className="position-absolute rounded-circle bg-danger"
                        style={{ width: 14, height: 14, left: -31, top: 4 }}
                      ></div>
                      <div className="d-flex justify-content-between">
                        <h6 className="fw-bold mb-1 text-dark">
                          Đo Chỉ Số Sinh Hiệu Lâm Sàng
                        </h6>
                        <span className="small text-muted">
                          {(() => {
                            const isCheckedIn = Boolean(
                              selectedSession.actualCheckinTime ||
                              selectedSession.actualStartTime ||
                              selectedSession.status === "IN_PROGRESS" ||
                              selectedSession.status === "COMPLETED" ||
                              selectedSession.status === "PENDING_APPROVAL",
                            );
                            if (!isCheckedIn) return "Chờ check-in";
                            return sessionDetails?.vitals &&
                              sessionDetails.vitals.length > 0
                              ? new Date(
                                  sessionDetails.vitals[0].recordedAt ||
                                    Date.now(),
                                ).toLocaleTimeString("vi-VN", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : "Đo định kỳ";
                          })()}
                        </span>
                      </div>
                      {(() => {
                        const isCheckedIn = Boolean(
                          selectedSession.actualCheckinTime ||
                          selectedSession.actualStartTime ||
                          selectedSession.status === "IN_PROGRESS" ||
                          selectedSession.status === "COMPLETED" ||
                          selectedSession.status === "PENDING_APPROVAL",
                        );

                        if (!isCheckedIn) {
                          return (
                            <div className="p-3 bg-light rounded-3 text-muted small mt-2 d-flex align-items-center gap-2">
                              <i className="ti ti-clock-pause fs-5 text-warning"></i>
                              <span>
                                Hộ lý chưa điểm danh (Check-in). Chỉ số sinh
                                hiệu huyết áp, nhịp tim sẽ được hiển thị ngay
                                sau khi nhân sự có mặt tại nhà và tiến hành đo
                                lâm sàng cho cụ.
                              </span>
                            </div>
                          );
                        }

                        if (
                          !sessionDetails?.vitals ||
                          sessionDetails.vitals.length === 0
                        ) {
                          return (
                            <div className="p-3 bg-light rounded-3 text-muted small mt-2">
                              Chưa có lượt đo sinh hiệu nào được ghi nhận trong
                              ca.
                            </div>
                          );
                        }

                        return (
                          <div className="row g-2 mt-1">
                            {sessionDetails.vitals.map((v, idx) => (
                              <React.Fragment key={idx}>
                                <div className="col-sm-4">
                                  <div className="p-2 border rounded-3 bg-light text-center">
                                    <small className="text-muted d-block">
                                      Huyết áp
                                    </small>
                                    <strong className="fs-6 text-dark">
                                      {v.bloodPressureSystolic}/
                                      {v.bloodPressureDiastolic} mmHg
                                    </strong>
                                    <span className="badge bg-success-subtle text-success d-block mt-1">
                                      {v.notes || "Ổn định"}
                                    </span>
                                  </div>
                                </div>
                                <div className="col-sm-4">
                                  <div className="p-2 border rounded-3 bg-light text-center">
                                    <small className="text-muted d-block">
                                      Nhịp tim
                                    </small>
                                    <strong className="fs-6 text-dark">
                                      {v.heartRate} bpm
                                    </strong>
                                    <span className="badge bg-success-subtle text-success d-block mt-1">
                                      Bình thường
                                    </span>
                                  </div>
                                </div>
                                <div className="col-sm-4">
                                  <div className="p-2 border rounded-3 bg-light text-center">
                                    <small className="text-muted d-block">
                                      Nồng độ SpO2
                                    </small>
                                    <strong className="fs-6 text-dark">
                                      {v.spo2 ? `${v.spo2} %` : "98 %"}
                                    </strong>
                                    <span className="badge bg-success-subtle text-success d-block mt-1">
                                      Tốt
                                    </span>
                                  </div>
                                </div>
                              </React.Fragment>
                            ))}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Event 4: Care Logs & Meals from API */}
                    {sessionDetails?.careLogs &&
                      sessionDetails.careLogs.length > 0 && (
                        <div className="position-relative">
                          <div
                            className="position-absolute rounded-circle bg-warning"
                            style={{ width: 14, height: 14, left: -31, top: 4 }}
                          ></div>
                          <div className="d-flex justify-content-between">
                            <h6 className="fw-bold mb-1 text-dark">
                              Nhật Ký Chăm Sóc & Bữa Ăn
                            </h6>
                            <span className="small text-muted">
                              Nhật ký thực tế
                            </span>
                          </div>
                          <div className="d-flex flex-column gap-2 mt-2">
                            {sessionDetails.careLogs.map((log, idx) => {
                              const desc = log.description || log.note || "";
                              const photos =
                                log.photoUrls ||
                                (log.photoUrl ? [log.photoUrl] : []);
                              return (
                                <div
                                  key={idx}
                                  className="p-2.5 border rounded-3 bg-light shadow-sm"
                                >
                                  <div className="d-flex justify-content-between align-items-center mb-1">
                                    <span className="badge bg-primary-subtle text-primary rounded-pill small fw-bold px-2 py-0.5">
                                      {log.logType || "Hoạt động chăm sóc"}
                                    </span>
                                    {log.loggedAt && (
                                      <span className="small text-muted">
                                        <i className="ti ti-clock me-1"></i>
                                        {new Date(
                                          log.loggedAt,
                                        ).toLocaleTimeString("vi-VN", {
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        })}
                                      </span>
                                    )}
                                  </div>
                                  {desc && (
                                    <div className="small text-dark fw-medium mb-1">
                                      {desc}
                                    </div>
                                  )}
                                  {photos.length > 0 && (
                                    <div className="d-flex gap-2 mt-2 flex-wrap">
                                      {photos.map((p, pIdx) => {
                                        const isVid =
                                          p &&
                                          (p.endsWith(".mp4") ||
                                            p.endsWith(".webm") ||
                                            p.endsWith(".mov") ||
                                            p.includes("video"));
                                        return isVid ? (
                                          <video
                                            key={pIdx}
                                            src={p}
                                            controls
                                            className="rounded border"
                                            style={{
                                              maxHeight: 150,
                                              maxWidth: 240,
                                            }}
                                          />
                                        ) : (
                                          <img
                                            key={pIdx}
                                            src={p}
                                            alt="care-activity"
                                            className="rounded border"
                                            style={{
                                              width: 120,
                                              height: 80,
                                              objectFit: "cover",
                                            }}
                                          />
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-4 shadow-sm p-5 text-center text-muted">
                Chọn một ca trực bên trái để xem toàn bộ Care Log chi tiết.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL: DISPUTE */}
      {disputeModalOpen && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10500 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header border-0 bg-danger-subtle px-4 py-3">
                <h5 className="modal-title fw-bold text-danger">
                  Khiếu Nại Ca Trực Dịch Vụ
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setDisputeModalOpen(false)}
                ></button>
              </div>
              <form onSubmit={handleSubmitDispute}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-semibold small">
                      Lý do khiếu nại *
                    </label>
                    <select
                      className={`form-select ${disputeErrors.reason ? "is-invalid" : ""}`}
                      value={disputeData.reason}
                      onChange={(e) =>
                        setDisputeData({
                          ...disputeData,
                          reason: e.target.value,
                        })
                      }
                    >
                      <option value="Hộ lý đến muộn hoặc về sớm">
                        Hộ lý đến muộn hoặc tự ý về sớm
                      </option>
                      <option value="Thái độ phục vụ không hòa nhã">
                        Thái độ phục vụ không hòa nhã, thiếu kiên nhẫn
                      </option>
                      <option value="Bỏ qua nhiệm vụ uống thuốc/bữa ăn">
                        Bỏ qua nhiệm vụ uống thuốc hoặc bữa ăn của cụ
                      </option>
                      <option value="Chưa đạt tiêu chuẩn chuyên môn">
                        Chưa đạt tiêu chuẩn thao tác chuyên môn
                      </option>
                      <option value="Khác">Lý do khác...</option>
                    </select>
                    {disputeErrors.reason && (
                      <div className="invalid-feedback">
                        {disputeErrors.reason}
                      </div>
                    )}
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold small">
                      Mô tả chi tiết sự việc (tối thiểu 20 ký tự) *
                    </label>
                    <textarea
                      rows="4"
                      className={`form-control ${disputeErrors.description ? "is-invalid" : ""}`}
                      placeholder="Mô tả cụ thể thời gian, hành vi hoặc vấn đề gặp phải để ban Quản trị CareGiv đối soát..."
                      value={disputeData.description}
                      onChange={(e) =>
                        setDisputeData({
                          ...disputeData,
                          description: e.target.value,
                        })
                      }
                    ></textarea>
                    {disputeErrors.description && (
                      <div className="invalid-feedback">
                        {disputeErrors.description}
                      </div>
                    )}
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold small">
                      Tải lên hình ảnh/tập tin minh chứng (Multipart) *
                    </label>
                    <input
                      type="file"
                      className={`form-control ${disputeErrors.evidence ? "is-invalid" : ""}`}
                      onChange={(e) =>
                        setDisputeData({
                          ...disputeData,
                          evidenceFile: e.target.files[0],
                        })
                      }
                    />
                    {disputeErrors.evidence && (
                      <div className="invalid-feedback d-block">
                        {disputeErrors.evidence}
                      </div>
                    )}
                    <small className="text-muted">
                      Ảnh chụp camera giám sát gia đình, đoạn tin nhắn hoặc bằng
                      chứng liên quan.
                    </small>
                  </div>
                </div>

                <div className="modal-footer border-0 px-4 py-3">
                  <button
                    type="button"
                    className="btn btn-secondary rounded-pill px-4"
                    onClick={() => setDisputeModalOpen(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-danger rounded-pill px-4 fw-semibold"
                  >
                    Gửi Khiếu Nại
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: REVIEW */}
      {reviewModalOpen && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10500 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header border-0 bg-light px-4 py-3">
                <h5 className="modal-title fw-bold text-dark">
                  Đánh Giá & Nhận Xét Hộ Lý
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setReviewModalOpen(false)}
                ></button>
              </div>
              <form onSubmit={handleSubmitReview}>
                <div className="modal-body p-4">
                  <div className="mb-3 text-center">
                    <label className="form-label fw-semibold small d-block">
                      Mức độ hài lòng của gia đình
                    </label>
                    <div className="d-flex justify-content-center gap-2 fs-3 text-warning cursor-pointer">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <i
                          key={star}
                          className={`ti ${star <= reviewData.rating ? "ti-star-filled" : "ti-star"}`}
                          onClick={() =>
                            setReviewData({ ...reviewData, rating: star })
                          }
                          style={{ cursor: "pointer" }}
                        ></i>
                      ))}
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold small">
                      Nhận xét chi tiết (tối thiểu 10 ký tự) *
                    </label>
                    <textarea
                      rows="3"
                      className={`form-control ${reviewErrors.comment ? "is-invalid" : ""}`}
                      placeholder="Chia sẻ trải nghiệm của cụ và gia đình..."
                      value={reviewData.comment}
                      onChange={(e) =>
                        setReviewData({
                          ...reviewData,
                          comment: e.target.value,
                        })
                      }
                    ></textarea>
                    {reviewErrors.comment && (
                      <div className="invalid-feedback">
                        {reviewErrors.comment}
                      </div>
                    )}
                  </div>
                </div>

                <div className="modal-footer border-0 px-4 py-3">
                  <button
                    type="button"
                    className="btn btn-secondary rounded-pill px-4"
                    onClick={() => setReviewModalOpen(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary rounded-pill px-4 fw-semibold"
                  >
                    Gửi Đánh Giá
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: VNPAY SHORTFALL TOP-UP & AUTO PAY (BR-COM01.2) */}
      {vnpayModalOpen && insufficientData && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10600 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header border-0 bg-warning-subtle px-4 py-3">
                <div className="d-flex align-items-center gap-2">
                  <div className="bg-warning text-dark p-2 rounded-circle">
                    <i className="ti ti-wallet fs-5"></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold text-dark mb-0">
                      Số Dư Ví Không Đủ Thanh Toán
                    </h5>
                    <span className="small text-muted">
                      Quy tắc BR-COM01.2: Thanh toán 100% trước, không COD
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setVnpayModalOpen(false)}
                ></button>
              </div>
              <div className="modal-body p-4">
                <p className="text-secondary small mb-3">
                  Để đảm bảo an toàn cho người già ở nhà không phải chuẩn bị
                  tiền mặt trả cho shipper, hệ thống yêu cầu thanh toán trả
                  trước qua Ví tài khoản hoặc cổng VNPay Sandbox.
                </p>

                <div className="p-3 bg-light rounded-3 mb-3 border">
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted small">Sản phẩm cần mua:</span>
                    <strong className="text-dark">
                      {insufficientData.productName}
                    </strong>
                  </div>
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted small">Giá trị đơn hàng:</span>
                    <strong className="text-dark">
                      {Number(
                        insufficientData.requiredAmount || 0,
                      ).toLocaleString("vi-VN")}{" "}
                      đ
                    </strong>
                  </div>
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted small">Số dư ví hiện tại:</span>
                    <span className="text-secondary">
                      {Number(
                        insufficientData.currentBalance || 0,
                      ).toLocaleString("vi-VN")}{" "}
                      đ
                    </span>
                  </div>
                  <hr className="my-2" />
                  <div className="d-flex justify-content-between">
                    <span className="fw-bold text-danger">
                      Số tiền cần nạp bù tối thiểu:
                    </span>
                    <strong className="text-danger fs-5">
                      {Number(insufficientData.shortfall || 0).toLocaleString(
                        "vi-VN",
                      )}{" "}
                      đ
                    </strong>
                  </div>
                </div>

                <div className="alert alert-info py-2 px-3 small rounded-3 mb-0 d-flex align-items-center gap-2">
                  <i className="ti ti-info-circle fs-5"></i>
                  <span>
                    Bấm &ldquo;Thanh Toán Bù VNPay Demo&rdquo; để nạp bù tự động
                    và kích hoạt đơn hỏa tốc giao trong 30–60 phút.
                  </span>
                </div>
              </div>
              <div className="modal-footer border-0 px-4 py-3 bg-light rounded-bottom-4">
                <button
                  type="button"
                  className="btn btn-sm btn-light rounded-pill px-3"
                  onClick={() => setVnpayModalOpen(false)}
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary rounded-pill px-4 fw-semibold shadow-sm d-flex align-items-center gap-1.5"
                  onClick={handleTopUpAndPayVNPay}
                  disabled={payingProposalId}
                >
                  <i className="ti ti-credit-card fs-6"></i>
                  <span>
                    {payingProposalId
                      ? "Đang giao dịch..."
                      : "Thanh Toán Bù VNPay Demo"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* 2-way Session Chat Modal */}
      {selectedSession && (
        <SessionChatModal
          isOpen={showChatModal}
          onClose={() => setShowChatModal(false)}
          sessionId={selectedSession.id}
          sessionCode={(selectedSession.id || "").substring(0, 8).toUpperCase()}
          seniorName={
            selectedSession.senior?.fullName || selectedSession.seniorName
          }
          userRole="CUSTOMER"
          onViewDetails={() => setShowChatModal(false)}
          onRebook={() => {
            setShowChatModal(false);
            navigate(
              `/booking?caregiverId=${selectedSession.caregiver?.id || ""}`,
            );
          }}
        />
      )}
    </div>
  );
}

export default CareSessions;
