import React, { useState, useEffect } from 'react';
import PortalNav from '../../components/shared/PortalNav';
import { api } from '../../utils/api';
import toast from '../../utils/toast';
import { adminService } from '../../services/adminService';
import { Pagination } from '../../components/shared/Pagination';

export function AdminDisputes() {
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDispute, setSelectedDispute] = useState(null);
  const [adminNotes, setAdminNotes] = useState('Đã đối chiếu dữ liệu camera và nhật ký kiểm tra.');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    fetchDisputes();
  }, []);

  const fetchDisputes = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/admin/disputes').catch(() => null);
      const list = res?.content || (Array.isArray(res) ? res : []);
      const mapped = list.map((d) => ({
        id: d.id,
        sessionId: d.session?.id || d.sessionId || 'N/A',
        customerName: d.session?.plan?.customer?.fullName || d.customerName || 'Khách hàng',
        customerPhone: d.session?.plan?.customer?.phoneNumber || d.customerPhone || 'Chưa cập nhật',
        seniorName: d.session?.senior?.fullName || d.seniorName || 'Người cao tuổi',
        caregiverName: d.session?.caregiver?.user?.fullName || d.caregiverName || 'Hộ lý Y Dược',
        caregiverPhone: d.session?.caregiver?.user?.phoneNumber || d.caregiverPhone || 'Chưa cập nhật',
        sessionDate: d.session?.scheduledStartTime ? new Date(d.session.scheduledStartTime).toLocaleDateString('vi-VN') : 'Hôm nay',
        shiftHours: d.session?.scheduledStartTime && d.session?.scheduledEndTime ? `${new Date(d.session.scheduledStartTime).toLocaleTimeString('vi-VN', {hour:'2-digit', minute:'2-digit'})} - ${new Date(d.session.scheduledEndTime).toLocaleTimeString('vi-VN', {hour:'2-digit', minute:'2-digit'})}` : 'Ca trực',
        escrowAmount: d.session?.priceTotal || d.escrowAmount || 0,
        reason: d.reason || 'Khiếu nại ca trực',
        description: d.description || d.reason || 'Chưa có mô tả chi tiết',
        evidenceUrl: (d.evidenceImageUrls && d.evidenceImageUrls[0]) || d.evidenceUrl || null,
        status: d.status || 'OPEN',
        verdict: d.resolution || d.verdict || null,
        createdAt: d.createdAt ? new Date(d.createdAt).toLocaleString('vi-VN') : 'Vừa xong',
      }));
      setDisputes(mapped);
      if (mapped.length > 0) {
        setSelectedDispute(mapped[0]);
      } else {
        setSelectedDispute(null);
      }
    } catch (e) {
      console.error('Lỗi tải danh sách khiếu nại:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleResolveVerdict = async (verdict, splitPercent = 50) => {
    if (!selectedDispute) return;
    let confirmMsg = '';
    if (verdict === 'REFUND_100_CUSTOMER') {
      confirmMsg = `Xác nhận HOÀN TIỀN 100% (${Number(selectedDispute.escrowAmount).toLocaleString('vi-VN')} đ) lại cho Ví Khách hàng?`;
    } else if (verdict === 'RELEASE_CAREGIVER') {
      confirmMsg = `Bác bỏ khiếu nại và GIẢI NGÂN cho Hộ lý (${Number(selectedDispute.escrowAmount * 0.8).toLocaleString('vi-VN')} đ)?`;
    } else {
      confirmMsg = `PHÂN CHIA 50/50: Hoàn 50% cho Khách hàng (${Number(selectedDispute.escrowAmount * 0.5).toLocaleString('vi-VN')} đ) và giải ngân 50% cho Hộ lý?`;
    }

    if (!window.confirm(confirmMsg)) return;

    try {
      await adminService.resolveDispute(selectedDispute.id, {
        verdict,
        adminNotes,
        splitCustomerPercent: splitPercent,
      });

      setDisputes((prev) =>
        prev.map((d) => (d.id === selectedDispute.id ? { ...d, status: 'RESOLVED', verdict } : d))
      );
      setSelectedDispute((prev) => ({ ...prev, status: 'RESOLVED', verdict }));
      toast.success('Phán quyết tranh chấp đã được thực thi! Số dư ví hai bên tự động cập nhật.', { duration: 1500 });
      await fetchDisputes();
    } catch (err) {
      toast.error(err.message || 'Lỗi thực thi phán quyết.', { duration: 1500 });
    }
  };

  const openCount = disputes.filter((d) => d.status === 'OPEN').length;

  return (
    <div className="bg-light min-vh-100 pb-5">
      <div className="container mw-1685 pt-3">
        <div className="d-flex justify-content-between align-items-center mb-4 bg-white p-4 rounded-4 shadow-sm border border-light-subtle">
          <div>
            <span className="text-warning fw-semibold small text-uppercase letter-spacing-1">
              Hội đồng trọng tài & Giải quyết tranh chấp
            </span>
            <h3 className="fw-bold mb-1">Xử Lý Khiếu Nại & Phán Quyết Ký Quỹ Escrow</h3>
            <p className="text-muted small mb-0">
              Đối soát minh chứng nhị phân, nhật ký GPS check-in và đưa ra quyết định hoàn tiền hoặc giải ngân.
            </p>
          </div>
          <span className="badge bg-danger px-3 py-2 fs-6 rounded-pill">
            {openCount} khiếu nại đang mở
          </span>
        </div>

        <div className="row g-4">
          {/* Dispute list */}
          <div className="col-lg-5">
            <div className="bg-white rounded-4 shadow-sm p-3 border border-light-subtle">
              <div className="d-flex justify-content-between align-items-center mb-3 px-2">
                <h5 className="fw-bold mb-0">Danh sách vụ việc</h5>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary rounded-pill px-2.5"
                  onClick={fetchDisputes}
                  disabled={loading}
                >
                  <i className="ti ti-refresh me-1"></i>Làm mới
                </button>
              </div>

              {loading ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-primary spinner-border-sm" role="status"></div>
                  <p className="mt-2 text-muted small">Đang tải danh sách khiếu nại...</p>
                </div>
              ) : disputes.length === 0 ? (
                <div className="text-center py-5 text-muted">
                  <i className="ti ti-shield-check fs-1 text-success opacity-50 d-block mb-2"></i>
                  <span>Hiện không có khiếu nại hoặc tranh chấp nào đang mở.</span>
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {disputes.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((d) => {
                    const isSelected = selectedDispute?.id === d.id;
                    return (
                      <div
                        key={d.id}
                        onClick={() => setSelectedDispute(d)}
                        className={`p-3 border rounded-3 cursor-pointer transition-all ${
                          isSelected ? 'border-primary bg-primary-subtle' : 'bg-white'
                        }`}
                        style={{ cursor: 'pointer' }}
                      >
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="fw-bold text-dark">#{String(d.id).substring(0, 8).toUpperCase()}</span>
                          <span
                            className={`badge rounded-pill ${
                              d.status === 'RESOLVED' ? 'bg-success' : 'bg-danger'
                            }`}
                          >
                            {d.status === 'RESOLVED' ? 'Đã phán quyết' : 'Đang thụ lý'}
                          </span>
                        </div>
                        <h6 className="fw-bold mb-1 text-danger small text-truncate">{d.reason}</h6>
                        <small className="text-muted d-block">
                          Khách: {d.customerName} &bull; Hộ lý: {d.caregiverName}
                        </small>
                        <small className="text-primary fw-semibold">
                          Ký quỹ giữ lại: {Number(d.escrowAmount).toLocaleString('vi-VN')} đ
                        </small>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Phân trang danh sách khiếu nại */}
              <div className="mt-3">
                <Pagination
                  currentPage={currentPage}
                  totalItems={disputes.length}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                />
              </div>
            </div>
          </div>

          {/* Details & Verdict Console */}
          <div className="col-lg-7">
            {selectedDispute ? (
              <div className="bg-white rounded-4 shadow-sm p-4 border border-light-subtle">
                <div className="d-flex justify-content-between align-items-start border-bottom pb-3 mb-3">
                  <div>
                    <span className="badge bg-danger-subtle text-danger px-3 py-1 mb-1">
                      Khiếu nại: #{String(selectedDispute.id).substring(0, 8).toUpperCase()} (Ca trực #{String(selectedDispute.sessionId).substring(0, 8).toUpperCase()})
                    </span>
                    <h4 className="fw-bold text-dark mb-0">{selectedDispute.reason}</h4>
                    <small className="text-muted">Thời điểm khiếu nại: {selectedDispute.createdAt}</small>
                  </div>
                  <div className="text-end">
                    <span className="text-muted small d-block">Số tiền ký quỹ Escrow:</span>
                    <h4 className="fw-bold text-primary mb-0">
                      {Number(selectedDispute.escrowAmount).toLocaleString('vi-VN')} đ
                    </h4>
                  </div>
                </div>

                {/* Parties info */}
                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <div className="p-3 bg-light rounded-3 small">
                      <span className="fw-bold text-dark d-block mb-1">Bên Khiếu Nại (Gia Đình):</span>
                      <div>Họ tên: <strong>{selectedDispute.customerName}</strong></div>
                      <div>SĐT: {selectedDispute.customerPhone}</div>
                      <div>Người thân: {selectedDispute.seniorName}</div>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="p-3 bg-light rounded-3 small">
                      <span className="fw-bold text-dark d-block mb-1">Bên Bị Khiếu Nại (Hộ Lý):</span>
                      <div>Họ tên: <strong>{selectedDispute.caregiverName}</strong></div>
                      <div>SĐT: {selectedDispute.caregiverPhone}</div>
                      <div>Ca trực: {selectedDispute.sessionDate} ({selectedDispute.shiftHours})</div>
                    </div>
                  </div>
                </div>

                {/* Description & Evidence */}
                <div className="mb-3">
                  <label className="fw-bold small text-dark">Nội dung khiếu nại của gia đình:</label>
                  <div className="p-3 bg-light rounded-3 small text-secondary">
                    {selectedDispute.description}
                  </div>
                </div>

                {selectedDispute.evidenceUrl && (
                  <div className="mb-4">
                    <label className="fw-bold small text-dark d-block mb-2">
                      Minh chứng tệp nhị phân tải lên (Ảnh camera / Bằng chứng):
                    </label>
                    <img
                      src={selectedDispute.evidenceUrl}
                      alt="evidence"
                      className="rounded border img-fluid"
                      style={{ maxHeight: '180px', objectFit: 'cover' }}
                    />
                  </div>
                )}

                {/* Admin notes */}
                <div className="mb-4">
                  <label className="form-label fw-bold small text-dark">Ghi chú & Căn cứ phán quyết</label>
                  <textarea
                    rows="2"
                    className="form-control small"
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                  ></textarea>
                </div>

                {/* Verdict Actions */}
                {selectedDispute.status === 'OPEN' ? (
                  <div>
                    <h6 className="fw-bold mb-2">Lựa Chọn Phán Quyết & Giải Ngân Ký Quỹ:</h6>
                    <div className="d-flex flex-wrap gap-2">
                      <button
                        className="btn btn-danger rounded-pill px-4 fw-semibold"
                        onClick={() => handleResolveVerdict('REFUND_100_CUSTOMER')}
                      >
                        <i className="ti ti-rotate-2 me-1"></i> Hoàn 100% Cho Gia Đình
                      </button>
                      <button
                        className="btn btn-warning text-dark rounded-pill px-4 fw-semibold"
                        onClick={() => handleResolveVerdict('PARTIAL_SPLIT', 50)}
                      >
                        <i className="ti ti-arrows-split me-1"></i> Phân Chia 50 / 50
                      </button>
                      <button
                        className="btn btn-success rounded-pill px-4 fw-semibold"
                        onClick={() => handleResolveVerdict('RELEASE_CAREGIVER')}
                      >
                        <i className="ti ti-check me-1"></i> Bác Khiếu Nại & Trả Hộ Lý
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="alert alert-success py-2 px-3 small rounded-3">
                    <i className="ti ti-check me-1"></i> Vụ việc đã được phán quyết với kết quả:{' '}
                    <strong>{selectedDispute.verdict}</strong>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-4 shadow-sm p-5 text-center text-muted border border-light-subtle">
                <i className="ti ti-click fs-1 text-secondary opacity-50 d-block mb-2"></i>
                <span>Chọn một vụ việc khiếu nại bên danh sách để xem chi tiết và đưa ra phán quyết.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminDisputes;
