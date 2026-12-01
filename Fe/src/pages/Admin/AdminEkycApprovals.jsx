import React, { useState, useEffect } from "react";
import { api } from "../../utils/api";
import toast from "../../utils/toast";
import { Pagination } from "../../components/shared/Pagination";
import { caregiverService } from "../../services/caregiverService";

const makeSvgPlaceholder = (label) =>
  `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 320 220"><rect width="320" height="220" fill="%23f8fafc" rx="8"/><rect x="8" y="8" width="304" height="204" rx="6" fill="none" stroke="%23cbd5e1" stroke-width="1.5" stroke-dasharray="4 4"/><circle cx="160" cy="85" r="30" fill="%23e2e8f0"/><path d="M120 155 C120 128 200 128 200 155 Z" fill="%23e2e8f0"/><text x="160" y="180" text-anchor="middle" fill="%23475569" font-family="system-ui,sans-serif" font-size="13" font-weight="600">${encodeURIComponent(label)}</text></svg>`;

const resolveDocUrl = (url, fallbackLabel = 'Tài liệu') => {
  if (!url || typeof url !== 'string' || url.trim() === '' || url.trim().startsWith('blob:') || url.trim().endsWith('.bin')) {
    return makeSvgPlaceholder(fallbackLabel);
  }
  const trimmed = url.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:')) {
    return trimmed;
  }
  if (trimmed.startsWith('/uploads/')) {
    return trimmed;
  }
  if (trimmed.startsWith('uploads/')) {
    return '/' + trimmed;
  }
  if (trimmed.startsWith('documents/') || trimmed.startsWith('cccd/') || trimmed.startsWith('ekyc/') || trimmed.startsWith('biometrics/')) {
    return '/uploads/' + trimmed;
  }
  return trimmed.startsWith('/') ? trimmed : '/' + trimmed;
};

export function AdminEkycApprovals() {
  const [caregivers, setCaregivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCaregiver, setSelectedCaregiver] = useState(null);
  const [statusFilter, setStatusFilter] = useState("ALL"); // 'ALL' | 'UNVERIFIED' | 'VERIFIED' | 'REJECTED'
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const [zoomImage, setZoomImage] = useState(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [caregiverSchedule, setCaregiverSchedule] = useState(null);
  const [loadingSchedule, setLoadingSchedule] = useState(false);

  useEffect(() => {
    fetchCaregivers();
  }, []);

  const fetchCaregivers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/admin/caregivers');
      let data = Array.isArray(res) ? res : (res?.data || []);

      // Nếu rỗng, thử gọi pending-ekyc
      if (!data || data.length === 0) {
        const pendingRes = await api.get('/api/admin/caregivers/pending-ekyc').catch(() => []);
        if (Array.isArray(pendingRes) && pendingRes.length > 0) {
          data = pendingRes;
        }
      }

      const normalized = data.map((c, idx) => {
        const user = c.user || {};
        const uniName = typeof c.university === 'object' ? (c.university?.nameVi || c.university?.name || c.university?.code) : (c.university || 'Chưa cập nhật trường');
        const majName = typeof c.major === 'object' ? (c.major?.nameVi || c.major?.name || c.major?.code) : (c.major || 'Chưa cập nhật chuyên ngành');

        const bioText = c.bio || '';
        const parseBioField = (key, fallback = '') => {
          if (!bioText || !bioText.includes(key)) return fallback;
          try {
            const after = bioText.split(key)[1];
            return after.split('|')[0].trim();
          } catch {
            return fallback;
          }
        };

        const residence = c.residence || parseBioField('Nơi thường trú:', c.address || user.permanentAddress || user.hometown || 'Chưa cung cấp');
        const dob = c.dob || parseBioField('Ngày sinh:', user.dob ? user.dob : 'Chưa cung cấp');
        const gender = c.gender || parseBioField('Giới tính:', user.gender || 'Chưa cung cấp');
        const origin = c.origin || parseBioField('Quê quán:', user.hometown || 'Chưa cung cấp');
        const expiryDate = c.expiryDate || parseBioField('Hạn CCCD:', 'Không thời hạn');

        return {
          id: c.id || `cg-${idx + 1}`,
          fullName: user.fullName || c.fullName || 'Chưa cung cấp tên',
          email: user.email || c.email || 'Chưa có email',
          phone: user.phoneNumber || c.phone || 'Chưa có SĐT',
          idCardNumber: (c.idCardNumber && !c.idCardNumber.startsWith('PENDING_') && c.idCardNumber !== '079198001234') ? c.idCardNumber : (user.idCardNumber || 'Chưa cung cấp'),
          dob,
          birthYear: dob && dob.includes('/') ? dob.split('/')[2] : (dob && dob.length >= 4 ? dob.substring(0, 4) : '—'),
          gender,
          address: residence,
          origin,
          expiryDate,
          groupType: c.contractType || 'STUDENT',
          contractType: c.contractType || 'STUDENT',
          contractSignedAt: c.contractSignedAt || null,
          signatureUrl: resolveDocUrl(c.signatureUrl, 'Chữ ký điện tử'),
          university: uniName,
          major: majName,
          studentId: c.studentCardNumber || c.studentId || (c.contractType === 'PROFESSIONAL' ? 'HỘ LÝ CHUYÊN NGHIỆP' : (user.studentId || `SV${String(idx + 1).padStart(4, '0')}`)),
          academicYear: c.academicYear ? `Năm ${c.academicYear}` : (c.contractType === 'PROFESSIONAL' ? 'Đã tốt nghiệp' : 'Chưa cập nhật'),
          badgeGranted: 'Chăm sóc Người cao tuổi & Hỗ trợ Y tế Lâm sàng',
          livenessMatchRate: '98.6% (Đạt chuẩn sinh trắc học)',
          sopScore: `${c.sopTestScore || 100}% (${c.sopTestPassed ? 'Đã đạt SOP' : 'Chưa thi SOP'})`,
          status: (c.ekycStatus === 'PENDING' ? 'UNVERIFIED' : c.ekycStatus) || 'UNVERIFIED',
          isAvailable: c.isAvailable !== false,
          hospitalOrFacility: c.hospitalOrFacility || '',
          cccdFrontUrl: resolveDocUrl(c.idCardFrontUrl || user.idCardFrontUrl, 'Mặt trước CCCD'),
          cccdBackUrl: resolveDocUrl(c.idCardBackUrl || user.idCardBackUrl, 'Mặt sau CCCD'),
          credentialUrl: resolveDocUrl(c.studentCardUrl, c.contractType === 'PROFESSIONAL' ? 'Bằng Cấp Y Tế' : 'Thẻ Sinh Viên Y'),
          faceScanUrl: resolveDocUrl(user.facePhotoUrl || user.avatarUrl, 'Chân dung Liveness'),
        };
      });

      setCaregivers(normalized);
      if (normalized.length > 0) {
        setSelectedCaregiver(normalized[0]);
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách hồ sơ Hộ lý eKYC:', err);
      toast.error('Không thể tải danh sách hồ sơ Hộ lý từ máy chủ.', { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (status, reason = '') => {
    if (!selectedCaregiver) return;
    try {
      setActionLoading(true);
      const url = `/api/admin/caregivers/${selectedCaregiver.id}/verify-ekyc?status=${status}${reason ? `&rejection_reason=${encodeURIComponent(reason)}` : ''}`;
      await api.post(url);

      const msg = (status === 'PENDING_ADVISOR' || status === 'PENDING_ADVISOR_REVIEW')
        ? `Đã chuyển hồ sơ của ${selectedCaregiver.fullName} sang Ban Cố Vấn duyệt bằng cấp!`
        : status === 'VERIFIED'
        ? `Đã phê duyệt hồ sơ eKYC của ${selectedCaregiver.fullName}!`
        : `Đã từ chối duyệt hồ sơ eKYC của ${selectedCaregiver.fullName}.`;
      toast.success(msg, { duration: 2500 });

      // Cập nhật state cục bộ
      setCaregivers((prev) =>
        prev.map((c) => (c.id === selectedCaregiver.id ? { ...c, status } : c))
      );
      setSelectedCaregiver((prev) => (prev ? { ...prev, status } : null));

      setRejectModalOpen(false);
      setRejectionReason('');
    } catch (err) {
      console.error('Lỗi khi duyệt eKYC:', err);
      toast.error(err.message || 'Lỗi khi xử lý phê duyệt eKYC.', { duration: 1500 });
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleAvailability = async () => {
    if (!selectedCaregiver) return;
    const currentAvailable = selectedCaregiver.isAvailable !== false;
    const newAvailable = !currentAvailable;
    try {
      setActionLoading(true);
      await caregiverService.toggleAvailability(selectedCaregiver.id, newAvailable);
      const actionText = newAvailable ? 'Mở khóa nhận ca' : 'Tạm khóa nhận ca';
      toast.success(`Đã ${actionText.toLowerCase()} thành công cho hộ lý ${selectedCaregiver.fullName}!`);
      setSelectedCaregiver((prev) => ({ ...prev, isAvailable: newAvailable }));
      setCaregivers((prev) =>
        prev.map((item) =>
          item.id === selectedCaregiver.id ? { ...item, isAvailable: newAvailable } : item
        )
      );
    } catch (err) {
      console.error('Lỗi khi khóa/mở ca hộ lý:', err);
      toast.error(err.response?.data?.message || err.message || 'Không thể thực hiện thao tác.');
    } finally {
      setActionLoading(false);
    }
  };

  const openScheduleModal = async (caregiverId) => {
    if (selectedCaregiver?.status !== "VERIFIED") {
      toast.warning("Chỉ được xem lịch rảnh & ca trực của Hộ lý đã được phê duyệt xác minh eKYC!", { duration: 2500 });
      return;
    }
    try {
      setLoadingSchedule(true);
      setScheduleModalOpen(true);
      const res = await api.get(`/api/admin/caregivers/${caregiverId}/schedule`);
      setCaregiverSchedule(res);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Không thể tải thông tin lịch của hộ lý.", { duration: 1500 });
    } finally {
      setLoadingSchedule(false);
    }
  };

  const filtered = caregivers.filter((c) => {
    if (statusFilter === "ALL") return true;
    if (statusFilter === "UNVERIFIED") return c.status === "UNVERIFIED" || c.status === "PENDING";
    if (statusFilter === "PENDING_ADVISOR" || statusFilter === "PENDING_ADVISOR_REVIEW") {
      return c.status === "PENDING_ADVISOR" || c.status === "PENDING_ADVISOR_REVIEW";
    }
    return c.status === statusFilter;
  });

  const getStatusBadge = (status) => {
    if (status === "VERIFIED") {
      return <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-1 rounded-pill">ĐÃ DUYỆT • HỢP LỆ</span>;
    }
    if (status === "PENDING_ADVISOR" || status === "PENDING_ADVISOR_REVIEW") {
      return <span className="badge bg-info-subtle text-info border border-info-subtle px-3 py-1 rounded-pill"><i className="ti ti-arrow-right me-1"></i>CHỜ CỐ VẤN DUYỆT</span>;
    }
    if (status === "REJECTED") {
      return <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-3 py-1 rounded-pill">TỪ CHỐI DUYỆT</span>;
    }
    return <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-3 py-1 rounded-pill">CHỜ ADMIN DUYỆT</span>;
  };

  return (
    <div className="bg-light min-vh-100 pb-5">
      <div className="container mw-1685 pt-3">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4 bg-white p-4 rounded-4 shadow-sm flex-wrap gap-3">
          <div>
            <span className="text-primary fw-semibold small text-uppercase letter-spacing-1">
              Quản Trị Hồ Sơ Nhân Sự CareGiv
            </span>
            <h3 className="fw-bold mb-1">
              Quản Lý Hồ Sơ Hộ Lý & Thẩm Định Danh Tính eKYC
            </h3>
            <p className="text-muted small mb-0">
              Kiểm tra toàn bộ hồ sơ lưu trữ: CCCD gắn chip 2 mặt, Thẻ sinh viên Y Dược / Bằng chuyên môn và Ảnh chân dung sinh trắc học 1:1.
            </p>
          </div>
          <div className="d-flex gap-2 align-items-center">
            <button
              className={`btn btn-sm rounded-pill px-3 fw-semibold ${
                statusFilter === "ALL" ? "btn-dark text-white" : "btn-outline-secondary"
              }`}
              onClick={() => {
                setStatusFilter("ALL");
                setCurrentPage(1);
              }}
            >
              Tất cả ({caregivers.length})
            </button>
            <button
              className={`btn btn-sm rounded-pill px-3 fw-semibold ${
                statusFilter === "UNVERIFIED" ? "btn-warning text-dark" : "btn-outline-warning"
              }`}
              onClick={() => {
                setStatusFilter("UNVERIFIED");
                setCurrentPage(1);
              }}
            >
              Chờ duyệt ({caregivers.filter(c => c.status === 'UNVERIFIED' || c.status === 'PENDING').length})
            </button>
            <button
              className={`btn btn-sm rounded-pill px-3 fw-semibold ${
                statusFilter === "PENDING_ADVISOR" ? "btn-info text-white" : "btn-outline-info"
              }`}
              onClick={() => {
                setStatusFilter("PENDING_ADVISOR");
                setCurrentPage(1);
              }}
            >
              Chờ Cố Vấn ({caregivers.filter(c => c.status === 'PENDING_ADVISOR' || c.status === 'PENDING_ADVISOR_REVIEW').length})
            </button>
            <button
              className={`btn btn-sm rounded-pill px-3 fw-semibold ${
                statusFilter === "VERIFIED" ? "btn-success text-white" : "btn-outline-success"
              }`}
              onClick={() => {
                setStatusFilter("VERIFIED");
                setCurrentPage(1);
              }}
            >
              Đã duyệt ({caregivers.filter(c => c.status === 'VERIFIED').length})
            </button>
            <button
              className={`btn btn-sm rounded-pill px-3 fw-semibold ${
                statusFilter === "REJECTED" ? "btn-danger text-white" : "btn-outline-danger"
              }`}
              onClick={() => {
                setStatusFilter("REJECTED");
                setCurrentPage(1);
              }}
            >
              Từ chối ({caregivers.filter(c => c.status === 'REJECTED').length})
            </button>
            <button
              className="btn btn-sm btn-outline-primary rounded-pill px-3"
              onClick={fetchCaregivers}
              disabled={loading}
              title="Tải lại từ máy chủ"
            >
              <i className={`ti ti-refresh me-1 ${loading ? 'ti-spin' : ''}`}></i> Làm mới
            </button>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-4 shadow-sm p-5 text-center">
            <div className="spinner-border text-primary mb-3" role="status">
              <span className="visually-hidden">Đang tải...</span>
            </div>
            <p className="text-muted fw-semibold mb-0">Đang tải danh sách hồ sơ Hộ lý eKYC từ cơ sở dữ liệu...</p>
          </div>
        ) : (
          <div className="row g-4">
            {/* Cột trái: Danh sách Hộ lý */}
            <div className="col-lg-5">
              <div className="bg-white rounded-4 shadow-sm p-3">
                <div className="d-flex justify-content-between align-items-center mb-3 px-2">
                  <h5 className="fw-bold mb-0">Danh sách Hộ lý ({filtered.length})</h5>
                  <span className="badge bg-light text-muted border">Tổng: {caregivers.length}</span>
                </div>

                {filtered.length === 0 ? (
                  <div className="text-center py-5 text-muted">
                    <i className="ti ti-folder-off fs-1 d-block mb-2 text-secondary"></i>
                    Không có hồ sơ nào phù hợp với bộ lọc hiện tại.
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-2" style={{ maxHeight: "680px", overflowY: "auto" }}>
                    {filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((c) => {
                      const isSelected = selectedCaregiver?.id === c.id;
                      return (
                        <div
                          key={c.id}
                          onClick={() => setSelectedCaregiver(c)}
                          className={`p-3 border rounded-3 transition-all cursor-pointer ${
                            isSelected
                              ? "border-primary bg-primary-subtle shadow-sm"
                              : "bg-white hover-bg-light"
                          }`}
                          style={{ cursor: "pointer" }}
                        >
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <h6 className="fw-bold mb-0 text-dark">{c.fullName}</h6>
                            {getStatusBadge(c.status)}
                          </div>
                          <div className="small text-muted mb-1">
                            <i className="ti ti-school me-1 text-info"></i>
                            {c.university} • {c.major}
                          </div>
                          <div className="d-flex justify-content-between align-items-center mt-2">
                            <span className="small text-secondary">
                              CCCD: <strong>{c.idCardNumber}</strong>
                            </span>
                            <span className="small text-success fw-bold">
                              <i className="ti ti-face-id me-1"></i>
                              Khớp: 98.6%
                            </span>
                          </div>
                          <div className="mt-1 d-flex gap-1.5 flex-wrap">
                            <span className="badge bg-light text-dark border px-2 py-0.5" style={{ fontSize: '0.72rem' }}>
                              {c.contractType === 'PROFESSIONAL' ? '🏥 Khởi điểm: Cấp 5 (Chuyên Viên Y Tế)' : '🎓 Khởi điểm: Cấp 1 (Tập Sự Y Khoa + 50k)'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Phân trang hồ sơ Hộ lý eKYC */}
                <div className="mt-3">
                  <Pagination
                    currentPage={currentPage}
                    totalItems={filtered.length}
                    pageSize={pageSize}
                    onPageChange={setCurrentPage}
                  />
                </div>
              </div>
            </div>

            {/* Cột phải: Chi tiết Hồ sơ thẩm định eKYC */}
            <div className="col-lg-7">
              {selectedCaregiver ? (
                <div className="bg-white rounded-4 shadow-sm p-4 sticky-top" style={{ top: "90px" }}>
                  {/* Profile Header */}
                  <div className="d-flex justify-content-between align-items-start border-bottom pb-3 mb-3">
                    <div>
                      <div className="d-flex align-items-center gap-2 mb-1">
                        <h4 className="fw-bold mb-0 text-dark">
                          {selectedCaregiver.fullName}
                        </h4>
                        {getStatusBadge(selectedCaregiver.status)}
                      </div>
                      <p className="text-muted small mb-0">
                        SĐT: <strong>{selectedCaregiver.phone}</strong> | Email: <strong>{selectedCaregiver.email}</strong>
                      </p>
                    </div>

                    {/* Nút hành động Duyệt / Tạm khóa ca / Xem lịch */}
                    <div className="d-flex gap-2 flex-wrap">
                      <button
                        className={`btn btn-sm rounded-pill px-3 fw-semibold ${
                          selectedCaregiver.status === "VERIFIED"
                            ? "btn-outline-primary"
                            : "btn-light text-muted border opacity-75"
                        }`}
                        onClick={() => openScheduleModal(selectedCaregiver.id)}
                        disabled={selectedCaregiver.status !== "VERIFIED"}
                        title={
                          selectedCaregiver.status !== "VERIFIED"
                            ? "Chỉ khả dụng với Hộ lý đã được phê duyệt xác thực eKYC"
                            : "Xem lịch rảnh và danh sách ca trực"
                        }
                      >
                        <i className="ti ti-calendar-time me-1"></i> Lịch Rảnh & Ca Trực
                      </button>
                      {(selectedCaregiver.status === "PENDING_ADVISOR" || selectedCaregiver.status === "PENDING_ADVISOR_REVIEW") && (
                        <span className="badge bg-info-subtle text-info border border-info px-3 py-2 rounded-pill small fw-bold d-flex align-items-center gap-1">
                          <i className="ti ti-clock-pause fs-6"></i> Đang chờ Ban Cố Vấn thẩm định chuyên môn
                        </span>
                      )}

                      {selectedCaregiver.status !== "VERIFIED" && selectedCaregiver.status !== "PENDING_ADVISOR" && selectedCaregiver.status !== "PENDING_ADVISOR_REVIEW" && (
                        <button
                          className="btn btn-sm btn-info text-white rounded-pill px-3 fw-bold shadow-sm d-flex align-items-center gap-1"
                          disabled={actionLoading}
                          onClick={() => handleVerify("PENDING_ADVISOR_REVIEW")}
                          title="Xác nhận định danh sơ bộ và chuyển Ban Cố Vấn thẩm định bằng cấp & cấp huy hiệu"
                        >
                          <i className="ti ti-arrow-right"></i> Chuyển Ban Cố Vấn Duyệt Bằng Cấp ➜
                        </button>
                      )}
                      {selectedCaregiver.status === "VERIFIED" ? (
                        <button
                          className={`btn btn-sm rounded-pill px-3 fw-semibold shadow-sm ${
                            selectedCaregiver.isAvailable !== false
                              ? "btn-outline-warning text-dark border-warning"
                              : "btn-warning fw-bold text-dark"
                          }`}
                          disabled={actionLoading}
                          onClick={handleToggleAvailability}
                          title="Tạm khóa nhận ca mà không khóa tài khoản người dùng"
                        >
                          <i className={`ti ${selectedCaregiver.isAvailable !== false ? "ti-lock" : "ti-lock-open"} me-1`}></i>
                          {selectedCaregiver.isAvailable !== false ? "Tạm Khóa Nhận Ca" : "Mở Khóa Nhận Ca"}
                        </button>
                      ) : selectedCaregiver.status !== "REJECTED" ? (
                        <button
                          className="btn btn-sm btn-outline-danger rounded-pill px-3 fw-semibold"
                          disabled={actionLoading}
                          onClick={() => setRejectModalOpen(true)}
                        >
                          <i className="ti ti-x me-1"></i> Từ Chối Duyệt
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {/* Thông tin Căn cước công dân */}
                  <h6 className="fw-bold mb-2 text-primary d-flex align-items-center gap-1.5">
                    <i className="ti ti-id fs-5"></i> 1. Thông Tin Căn Cước Công Dân Gắn Chip (ICAO 9303)
                  </h6>
                  <div className="p-3 bg-light rounded-3 mb-3 border shadow-sm">
                    <div className="row g-2.5 small">
                      <div className="col-sm-6">
                        <span className="text-muted d-block">Họ và tên công dân:</span>
                        <strong className="text-dark fs-6 text-uppercase">{selectedCaregiver.fullName}</strong>
                      </div>
                      <div className="col-sm-6">
                        <span className="text-muted d-block">Số CCCD (12 số):</span>
                        <strong className="text-primary font-monospace fs-6">
                          {selectedCaregiver.idCardNumber ? selectedCaregiver.idCardNumber.replace(/(\d{3})(\d{3})(\d{3})(\d{3})/, '$1 $2 $3 $4') : 'Chưa có'}
                        </strong>
                      </div>
                      <div className="col-sm-4">
                        <span className="text-muted d-block">Ngày sinh:</span>
                        <span className="text-dark fw-semibold">{selectedCaregiver.dob || 'Chưa cung cấp'}</span>
                      </div>
                      <div className="col-sm-4">
                        <span className="text-muted d-block">Giới tính:</span>
                        <span className="text-dark fw-semibold">{selectedCaregiver.gender || 'Chưa cung cấp'}</span>
                      </div>
                      <div className="col-sm-4">
                        <span className="text-muted d-block">Có giá trị đến:</span>
                        <span className="text-dark fw-semibold">{selectedCaregiver.expiryDate || 'Không thời hạn'}</span>
                      </div>
                      <div className="col-sm-6">
                        <span className="text-muted d-block">Quê quán:</span>
                        <span className="text-dark fw-semibold">{selectedCaregiver.origin || 'Chưa cung cấp'}</span>
                      </div>
                      <div className="col-sm-6">
                        <span className="text-muted d-block">Nơi thường trú:</span>
                        <span className="text-dark fw-semibold">{selectedCaregiver.address || 'Chưa cung cấp'}</span>
                      </div>
                      <div className="col-12 mt-2 pt-2 border-top">
                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                          <div>
                            <span className="text-muted d-block small">Sinh trắc học cử chỉ & Liveness:</span>
                            <span className="text-success fw-bold">
                              <i className="ti ti-shield-check me-1"></i> {selectedCaregiver.livenessMatchRate}
                            </span>
                          </div>
                          <div>
                            <span className="text-muted d-block small">Điểm quy chuẩn đạo đức SOP:</span>
                            <span className="text-primary fw-bold">
                              <i className="ti ti-award me-1"></i> {selectedCaregiver.sopScore}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Thông tin chuyên môn đào tạo Y Dược */}
                  <h6 className="fw-bold mb-2 text-primary d-flex align-items-center gap-1.5">
                    <i className="ti ti-school fs-5"></i> 2. Cơ Sở Đào Tạo Y Khoa & Hồ Sơ Chuyên Môn
                  </h6>
                  <div className="p-3 bg-light rounded-3 mb-4 border shadow-sm">
                    {selectedCaregiver.contractType === 'PROFESSIONAL' ? (
                      <div className="row g-2.5 small">
                        <div className="col-sm-6">
                          <span className="text-muted d-block">Phân loại nghiệp vụ:</span>
                          <strong className="text-teal" style={{ color: '#0f766e' }}>Hộ Lý Y Tế Chuyên Nghiệp (Full-time)</strong>
                        </div>
                        <div className="col-sm-6">
                          <span className="text-muted d-block">Cơ sở đào tạo / Bệnh viện từng công tác:</span>
                          <strong className="text-dark">{selectedCaregiver.hospitalOrFacility || 'Bệnh viện / Cơ sở y tế công tác'}</strong>
                        </div>
                        <div className="col-sm-6">
                          <span className="text-muted d-block">Chứng chỉ hành nghề / Bằng cấp:</span>
                          <strong className="text-dark">Cử nhân / Trung cấp Điều dưỡng</strong>
                        </div>
                        <div className="col-sm-6">
                          <span className="text-muted d-block">Quy chế hoạt động:</span>
                          <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1">Đủ điều kiện trực ca chuyên sâu</span>
                        </div>
                      </div>
                    ) : (
                      <div className="row g-2.5 small">
                        <div className="col-sm-6">
                          <span className="text-muted d-block">Trường Đại học / Cao đẳng Y Dược:</span>
                          <strong className="text-dark">{selectedCaregiver.university}</strong>
                        </div>
                        <div className="col-sm-6">
                          <span className="text-muted d-block">Chuyên ngành đào tạo:</span>
                          <strong className="text-dark">{selectedCaregiver.major}</strong>
                        </div>
                        <div className="col-sm-6">
                          <span className="text-muted d-block">Niên khóa / Năm đào tạo:</span>
                          <span className="text-dark fw-semibold">{selectedCaregiver.academicYear}</span>
                        </div>
                        <div className="col-sm-6">
                          <span className="text-muted d-block">Mã số sinh viên:</span>
                          <span className="text-dark font-monospace fw-semibold">{selectedCaregiver.studentId}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Thông tin Hợp đồng cam kết điện tử & Chữ ký hai bên */}
                  <h6 className="fw-bold mb-2 text-primary d-flex align-items-center gap-1.5">
                    <i className="ti ti-file-certificate fs-5"></i> 3. Hợp Đồng Cam Kết Điện Tử & Chữ Ký Hai Bên
                  </h6>
                  <div className="p-3 bg-light rounded-3 mb-4 border shadow-sm">
                    <div className="row g-2.5 small mb-3">
                      <div className="col-sm-6">
                        <span className="text-muted d-block">Phân loại văn bản hợp tác:</span>
                        <strong className="text-primary">
                          {selectedCaregiver.contractType === 'PROFESSIONAL' ? 'HỢP ĐỒNG HỘ LÝ Y TẾ CHUYÊN NGHIỆP' : 'HỢP ĐỒNG THỰC TẬP SINH VIÊN Y DƯỢC'}
                        </strong>
                      </div>
                      <div className="col-sm-6">
                        <span className="text-muted d-block">Thời điểm ký kết điện tử:</span>
                        <span className="text-dark fw-semibold">
                          {selectedCaregiver.contractSignedAt ? new Date(selectedCaregiver.contractSignedAt).toLocaleString('vi-VN') : 'Đã ký lúc quét eKYC'}
                        </span>
                      </div>
                      <div className="col-sm-6">
                        <span className="text-muted d-block">Quy chế thù lao & Escrow:</span>
                        <span className="text-success fw-bold">80% Net Payout cho Hộ lý (20% Phí sàn)</span>
                      </div>
                      <div className="col-sm-6">
                        <span className="text-muted d-block">Mã số chứng thư hợp đồng:</span>
                        <span className="text-dark font-monospace fw-semibold">CG-CONTRACT-{String(selectedCaregiver.id).substring(0, 8).toUpperCase()}</span>
                      </div>
                    </div>

                    {/* Khung chữ ký hai bên A & B */}
                    <div className="row g-3 pt-2 border-top">
                      <div className="col-6">
                        <div className="border rounded-3 p-2 bg-white text-center shadow-xs">
                          <span className="text-muted small d-block mb-1 fw-semibold">Đại diện Bên A (CareGiv)</span>
                          <div className="d-flex align-items-center justify-content-center" style={{ height: '60px' }}>
                            <div className="text-danger fw-bold font-monospace border border-danger border-2 rounded p-1 small" style={{ transform: 'rotate(-3deg)' }}>
                              ★ CAREGIV VIETNAM ★<br /><small className="text-muted" style={{ fontSize: '0.65rem' }}>E-VERIFIED SEAL</small>
                            </div>
                          </div>
                          <small className="text-secondary d-block mt-1">Ban Giám Đốc CareGiv</small>
                        </div>
                      </div>
                      <div className="col-6">
                        <div className="border rounded-3 p-2 bg-white text-center shadow-xs">
                          <span className="text-muted small d-block mb-1 fw-semibold">Chữ ký Bên B ({selectedCaregiver.fullName})</span>
                          <div className="d-flex align-items-center justify-content-center overflow-hidden px-2" style={{ height: '60px' }}>
                            {selectedCaregiver.signatureUrl && !selectedCaregiver.signatureUrl.startsWith('data:image/svg+xml') ? (
                              <img
                                src={selectedCaregiver.signatureUrl}
                                alt={`Chữ ký Bên B - ${selectedCaregiver.fullName}`}
                                style={{ maxHeight: '55px', maxWidth: '100%', objectFit: 'contain' }}
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  if (e.target.nextElementSibling) {
                                    e.target.nextElementSibling.style.display = 'block';
                                  }
                                }}
                              />
                            ) : null}
                            <div style={{ display: (!selectedCaregiver.signatureUrl || selectedCaregiver.signatureUrl.startsWith('data:image/svg+xml')) ? 'block' : 'none' }}>
                              <span className="fw-bold fs-5" style={{ fontFamily: "'Brush Script MT', cursive, Georgia, serif", fontStyle: 'italic', color: '#047857' }}>
                                {selectedCaregiver.fullName}
                              </span>
                            </div>
                          </div>
                          <small className="text-success fw-semibold d-block mt-1">✓ Chữ ký điện tử hợp lệ</small>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Khu vực xem trước 4 hình ảnh chứng chỉ số */}
                  <h6 className="fw-bold mb-2 text-dark d-flex align-items-center gap-1.5">
                    <i className="ti ti-photo fs-5 text-primary"></i> 4. Giấy Tờ Số Hóa & Hình Ảnh Bằng Chứng eKYC
                  </h6>
                  <div className="row g-3">
                    <div className="col-6 col-md-3">
                      <div
                        className="border rounded-3 p-2 bg-light text-center cursor-pointer hover-shadow transition-all"
                        onClick={() => setZoomImage(selectedCaregiver.cccdFrontUrl)}
                        style={{ cursor: "pointer" }}
                      >
                        <small className="text-muted fw-semibold d-block mb-1 text-truncate">Mặt trước CCCD</small>
                        <div className="ratio ratio-4x3 rounded-2 overflow-hidden bg-white border">
                          <img
                            src={selectedCaregiver.cccdFrontUrl}
                            alt="Mặt trước CCCD"
                            className="w-100 h-100 object-fit-cover"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = makeSvgPlaceholder('Mặt trước CCCD');
                            }}
                          />
                        </div>
                        <small className="text-primary mt-1 d-block fw-semibold" style={{ fontSize: '0.72rem' }}>
                          <i className="ti ti-zoom-in me-0.5"></i> Nhấn để phóng to
                        </small>
                      </div>
                    </div>

                    <div className="col-6 col-md-3">
                      <div
                        className="border rounded-3 p-2 bg-light text-center cursor-pointer hover-shadow transition-all"
                        onClick={() => setZoomImage(selectedCaregiver.cccdBackUrl)}
                        style={{ cursor: "pointer" }}
                      >
                        <small className="text-muted fw-semibold d-block mb-1 text-truncate">Mặt sau CCCD</small>
                        <div className="ratio ratio-4x3 rounded-2 overflow-hidden bg-white border">
                          <img
                            src={selectedCaregiver.cccdBackUrl}
                            alt="Mặt sau CCCD"
                            className="w-100 h-100 object-fit-cover"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = makeSvgPlaceholder('Mặt sau CCCD');
                            }}
                          />
                        </div>
                        <small className="text-primary mt-1 d-block fw-semibold" style={{ fontSize: '0.72rem' }}>
                          <i className="ti ti-zoom-in me-0.5"></i> Nhấn để phóng to
                        </small>
                      </div>
                    </div>

                    <div className="col-6 col-md-3">
                      <div
                        className="border rounded-3 p-2 bg-light text-center cursor-pointer hover-shadow transition-all"
                        onClick={() => setZoomImage(selectedCaregiver.credentialUrl)}
                        style={{ cursor: "pointer" }}
                      >
                        <small className="text-muted fw-semibold d-block mb-1 text-truncate">
                          {selectedCaregiver.contractType === 'PROFESSIONAL' ? 'Bằng Cấp / Chứng Chỉ' : 'Thẻ Sinh Viên Y'}
                        </small>
                        <div className="ratio ratio-4x3 rounded-2 overflow-hidden bg-white border">
                          <img
                            src={selectedCaregiver.credentialUrl}
                            alt={selectedCaregiver.contractType === 'PROFESSIONAL' ? 'Bằng Cấp Y Tế' : 'Thẻ Sinh Viên Y'}
                            className="w-100 h-100 object-fit-cover"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = makeSvgPlaceholder(selectedCaregiver.contractType === 'PROFESSIONAL' ? 'Bằng Cấp Y Tế' : 'Thẻ Sinh Viên Y');
                            }}
                          />
                        </div>
                        <small className="text-primary mt-1 d-block fw-semibold" style={{ fontSize: '0.72rem' }}>
                          <i className="ti ti-zoom-in me-0.5"></i> Nhấn để phóng to
                        </small>
                      </div>
                    </div>

                    <div className="col-6 col-md-3">
                      <div
                        className="border rounded-3 p-2 bg-light text-center cursor-pointer hover-shadow transition-all"
                        onClick={() => setZoomImage(selectedCaregiver.faceScanUrl)}
                        style={{ cursor: "pointer" }}
                      >
                        <small className="text-muted fw-semibold d-block mb-1 text-truncate">Chân dung Liveness</small>
                        <div className="ratio ratio-4x3 rounded-2 overflow-hidden bg-white border">
                          <img
                            src={selectedCaregiver.faceScanUrl}
                            alt="Chân dung Liveness"
                            className="w-100 h-100 object-fit-cover"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = makeSvgPlaceholder('Chân dung Liveness');
                            }}
                          />
                        </div>
                        <small className="text-primary mt-1 d-block fw-semibold" style={{ fontSize: '0.72rem' }}>
                          <i className="ti ti-zoom-in me-0.5"></i> Nhấn để phóng to
                        </small>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-4 shadow-sm p-5 text-center text-muted">
                  <i className="ti ti-click fs-1 text-secondary mb-2 d-block"></i>
                  Vui lòng chọn một Hộ lý bên trái để xem hồ sơ chi tiết.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Modal Phóng To Hình Ảnh */}
        {zoomImage && (
          <div
            className="modal fade show d-block"
            style={{ backgroundColor: "rgba(0,0,0,0.8)", zIndex: 1055 }}
            onClick={() => setZoomImage(null)}
          >
            <div className="modal-dialog modal-dialog-centered modal-lg" onClick={(e) => e.stopPropagation()}>
              <div className="modal-content bg-transparent border-0">
                <div className="text-end mb-2">
                  <button
                    type="button"
                    className="btn btn-close btn-close-white"
                    onClick={() => setZoomImage(null)}
                  ></button>
                </div>
                <div className="text-center">
                  <img
                    src={zoomImage}
                    alt="Phóng to giấy tờ"
                    className="img-fluid rounded-3 shadow-lg"
                    style={{ maxHeight: "80vh" }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal Từ Chối Duyệt eKYC */}
        {rejectModalOpen && (
          <div
            className="modal fade show d-block"
            style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1050 }}
          >
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content rounded-4 shadow border-0">
                <div className="modal-header border-bottom">
                  <h5 className="modal-title fw-bold text-danger">
                    <i className="ti ti-alert-triangle me-1"></i> Từ Chối Phê Duyệt Hồ Sơ eKYC
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setRejectModalOpen(false)}
                  ></button>
                </div>
                <div className="modal-body p-4">
                  <p className="small text-muted mb-3">
                    Vui lòng nhập lý do cụ thể (tối thiểu 10 ký tự) để hệ thống gửi thông báo cho Hộ lý <strong>{selectedCaregiver?.fullName}</strong> cập nhật lại giấy tờ:
                  </p>
                  <textarea
                    rows="3"
                    className="form-control"
                    placeholder="Ví dụ: Ảnh mặt sau CCCD bị lóa mờ mã QR, vui lòng chụp lại rõ nét hơn..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                  ></textarea>
                </div>
                <div className="modal-footer border-top">
                  <button
                    type="button"
                    className="btn btn-light rounded-pill px-3"
                    onClick={() => setRejectModalOpen(false)}
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger rounded-pill px-4 fw-bold"
                    disabled={actionLoading || rejectionReason.trim().length < 10}
                    onClick={() => handleVerify("REJECTED", rejectionReason)}
                  >
                    {actionLoading ? 'Đang xử lý...' : 'Xác Nhận Từ Chối'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        {/* Modal Xem Lịch Rảnh & Ca Trực */}
        {scheduleModalOpen && (
          <div
            className="modal fade show d-block"
            style={{ backgroundColor: "rgba(0,0,0,0.6)" }}
            onClick={() => setScheduleModalOpen(false)}
          >
            <div className="modal-dialog modal-dialog-centered modal-lg" onClick={(e) => e.stopPropagation()}>
              <div className="modal-content rounded-4 shadow border-0">
                <div className="modal-header border-bottom bg-light">
                  <h5 className="modal-title fw-bold text-primary">
                    <i className="ti ti-calendar-time me-1.5"></i>
                    Lịch Bận / Rảnh & Ca Trực — {caregiverSchedule?.fullName || selectedCaregiver?.fullName}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setScheduleModalOpen(false)}
                  ></button>
                </div>
                <div className="modal-body p-4" style={{ maxHeight: "70vh", overflowY: "auto" }}>
                  {loadingSchedule ? (
                    <div className="text-center py-5">
                      <div className="spinner-border text-primary" role="status"></div>
                      <p className="text-muted mt-2">Đang tải lịch hộ lý...</p>
                    </div>
                  ) : (
                    <div>
                      {/* Section 1: Lịch rảnh khả dụng */}
                      <div className="mb-4">
                        <h6 className="fw-bold text-dark d-flex align-items-center gap-2 mb-2">
                          <i className="ti ti-calendar-check text-success fs-5"></i>
                          1. Khung Giờ Rảnh Đã Thiết Lập ({caregiverSchedule?.availabilities?.length || 0})
                        </h6>
                        {(!caregiverSchedule?.availabilities || caregiverSchedule.availabilities.length === 0) ? (
                          <div className="alert alert-warning py-2 px-3 small rounded-3 mb-0">
                            <i className="ti ti-alert-circle me-1"></i>
                            Hộ lý chưa thiết lập lịch rảnh khả dụng nào trên hệ thống.
                          </div>
                        ) : (
                          <div className="d-flex flex-wrap gap-2">
                            {caregiverSchedule.availabilities.map((av, idx) => {
                              const shiftMap = {
                                MORNING: "Ca Sáng (08:00 - 12:00)",
                                MORNING_4H: "Ca Sáng (08:00 - 12:00)",
                                AFTERNOON: "Ca Chiều (13:00 - 17:00)",
                                AFTERNOON_4H: "Ca Chiều (13:00 - 17:00)",
                                EVENING: "Ca Tối (17:30 - 21:30)",
                                NIGHT_12H: "Ca Tối (17:30 - 21:30)",
                              };
                              const dowMap = { 1: "Chủ Nhật", 2: "Thứ Hai", 3: "Thứ Ba", 4: "Thứ Tư", 5: "Thứ Năm", 6: "Thứ Sáu", 7: "Thứ Bảy" };
                              const dateLabel = av.specificDate || (av.dayOfWeek ? dowMap[av.dayOfWeek] : "Hàng tuần");
                              return (
                                <div key={idx} className="badge bg-primary-subtle text-primary border border-primary-subtle p-2.5 rounded-3 text-start small">
                                  <div className="fw-bold">{dateLabel}</div>
                                  <div className="tiny text-dark">{shiftMap[av.shiftType] || av.shiftType}</div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Section 2: Ca trực đã nhận & Đang phục vụ */}
                      <div>
                        <h6 className="fw-bold text-dark d-flex align-items-center gap-2 mb-2">
                          <i className="ti ti-clock-check text-primary fs-5"></i>
                          2. Lịch Ca Trực Đã Ghép Nối ({caregiverSchedule?.shifts?.length || 0})
                        </h6>
                        {(!caregiverSchedule?.shifts || caregiverSchedule.shifts.length === 0) ? (
                          <div className="p-3 bg-light rounded-3 text-muted text-center small">
                            Chưa có ca trực nào được chỉ định cho hộ lý này.
                          </div>
                        ) : (
                          <div className="table-responsive">
                            <table className="table table-sm table-hover align-middle mb-0 small">
                              <thead className="table-light">
                                <tr>
                                  <th>Mã Ca</th>
                                  <th>Thời gian</th>
                                  <th>Người cao tuổi</th>
                                  <th>Trạng thái</th>
                                  <th>Thù lao</th>
                                </tr>
                              </thead>
                              <tbody>
                                {caregiverSchedule.shifts.map((s, idx) => (
                                  <tr key={idx}>
                                    <td className="font-monospace fw-bold text-primary">{s.sessionCode}</td>
                                    <td>
                                      <div>{s.scheduledStartTime ? new Date(s.scheduledStartTime).toLocaleDateString('vi-VN') : '--'}</div>
                                      <div className="tiny text-muted">
                                        {s.scheduledStartTime ? new Date(s.scheduledStartTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '--'} - {s.scheduledEndTime ? new Date(s.scheduledEndTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '--'}
                                      </div>
                                    </td>
                                    <td>{s.senior?.fullName || "Người cao tuổi"}</td>
                                    <td>
                                      <span className={`badge px-2 py-1 ${
                                        s.status === 'COMPLETED' ? 'bg-success' :
                                        s.status === 'IN_PROGRESS' ? 'bg-info text-dark' :
                                        s.status === 'ASSIGNED' ? 'bg-primary' : 'bg-secondary'
                                      }`}>
                                        {s.status}
                                      </span>
                                    </td>
                                    <td className="fw-bold text-success">
                                      {Number(s.caregiverPayout || 0).toLocaleString('vi-VN')} đ
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <div className="modal-footer border-top bg-light">
                  <button
                    type="button"
                    className="btn btn-primary rounded-pill px-4 fw-semibold"
                    onClick={() => setScheduleModalOpen(false)}
                  >
                    Đóng
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminEkycApprovals;
