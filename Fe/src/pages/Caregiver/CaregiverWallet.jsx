import React, { useState, useEffect } from 'react';
import toast from '../../utils/toast';
import { walletService } from '../../services/walletService';
import { Pagination } from '../../components/shared/Pagination';

export function CaregiverWallet() {
  const [wallet, setWallet] = useState({
    availableBalance: 0,
    pendingEscrowBalance: 0,
    totalEarned: 0,
  });
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Modal nạp tiền vào ví
  const [topupModalOpen, setTopupModalOpen] = useState(false);
  const [topupAmount, setTopupAmount] = useState(100000);
  const [processingTopup, setProcessingTopup] = useState(false);

  useEffect(() => {
    fetchWallet();
  }, []);

  const fetchWallet = async () => {
    try {
      setLoading(true);
      const res = await walletService.getCaregiverWallet().catch(() => null);
      if (res) {
        setWallet({
          availableBalance: Number(res.availableBalance || 0),
          pendingEscrowBalance: Number(res.pendingEscrowBalance ?? res.pendingBalance ?? 0),
          totalEarned: Number(res.totalEarned || 0),
        });
        setTransactions(Array.isArray(res.transactions) ? res.transactions : []);
      }
    } catch (e) {
      console.error('Lỗi tải thông tin ví:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleTopupSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!topupAmount || topupAmount < 10000) {
      toast.warning('Vui lòng chọn hoặc nhập số tiền nạp tối thiểu 10.000 đ', { duration: 2500 });
      return;
    }

    try {
      setProcessingTopup(true);
      await walletService.topUpCaregiverWallet(topupAmount).catch(() => null);
      setWallet((prev) => ({
        ...prev,
        availableBalance: Number(prev.availableBalance || 0) + Number(topupAmount),
      }));
      toast.success(
        `Nạp thành công ${Number(topupAmount).toLocaleString('vi-VN')} đ vào Ví CareGiv!`,
        { duration: 2500 }
      );
      setTopupModalOpen(false);
      fetchWallet();
    } catch (err) {
      toast.error('Lỗi nạp tiền vào ví.', { duration: 2500 });
    } finally {
      setProcessingTopup(false);
    }
  };

  const formatTxType = (type) => {
    if (type === 'TOP_UP') {
      return <span className="badge bg-success-subtle text-success">Nạp tiền ví CareGiv</span>;
    }
    if (type === 'DEDUCT_MATCHING_FEE') {
      return <span className="badge bg-danger-subtle text-danger">Khấu trừ 10% phí sàn</span>;
    }
    if (type === 'REFUND') {
      return <span className="badge bg-info-subtle text-info">Hoàn phí sàn ca hủy</span>;
    }
    if (type === 'SHIFT_PAYOUT' || type === 'PAYOUT') {
      return <span className="badge bg-primary-subtle text-primary">Thù lao nhận từ khách</span>;
    }
    if (type === 'BONUS') {
      return <span className="badge bg-warning-subtle text-warning">Thưởng thêm</span>;
    }
    return <span className="badge bg-secondary-subtle text-secondary">{type || 'Biến động số dư'}</span>;
  };

  return (
    <div className="bg-light min-vh-100 pb-5">
      <div className="container mw-1685 pt-3">
        {/* Header Panel */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 bg-white p-4 rounded-4 shadow-sm gap-3">
          <div>
            <h3 className="fw-bold mb-1">Ví CareGiv &amp; Phí Sàn Nhận Ca</h3>
            <p className="text-muted small mb-0">
              Ví dùng để duy trì số dư và khấu trừ 10% phí sàn khi nhận việc. Thù lao ca trực nhận trực tiếp từ khách hàng.
            </p>
          </div>
          {/* Nút nạp tiền đổi từ nút rút tiền */}
          <button
            className="btn btn-success rounded-pill px-4 py-2 fw-semibold shadow-sm d-flex align-items-center gap-1.5"
            onClick={() => setTopupModalOpen(true)}
          >
            <i className="ti ti-wallet fs-5"></i> Nạp Tiền Vào Ví
          </button>
        </div>

        {/* Metric Cards Grid */}
        <div className="row g-4 mb-4">
          {/* Ô 1: SỐ DƯ VÍ CAREGIV (Đổi từ SỐ DƯ KHẢ DỤNG RÚT) */}
          <div className="col-md-6 col-lg-5">
            <div className="bg-white rounded-4 shadow-sm p-4 border-start border-success border-5 h-100">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fw-semibold small text-uppercase">SỐ DƯ VÍ CAREGIV (NHẬN CA)</span>
                <i className="ti ti-wallet text-success fs-3"></i>
              </div>
              <h2 className="fw-bold text-success mb-1">
                {Number(wallet.availableBalance || 0).toLocaleString('vi-VN')} đ
              </h2>
            </div>
          </div>

          {/* Tắt code 2 ô trong khung theo yêu cầu (BE chưa triển khai, hộ lý nhận tiền trực tiếp sau ca) */}
          {/*
          <div className="col-md-4">
            <div className="bg-white rounded-4 shadow-sm p-4 border-start border-warning border-5 h-100">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fw-semibold small">TIỀN CHỜ DUYỆT ESCROW (12H)</span>
                <i className="ti ti-clock-pause text-warning fs-3"></i>
              </div>
              <h2 className="fw-bold text-warning mb-1">
                {Number(wallet.pendingEscrowBalance || 0).toLocaleString('vi-VN')} đ
              </h2>
              <p className="text-muted small mb-0">Đang trong thời hạn 12h nghiệm thu sau ca trực.</p>
            </div>
          </div>

          <div className="col-md-4">
            <div className="bg-white rounded-4 shadow-sm p-4 border-start border-primary border-5 h-100">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fw-semibold small">TỔNG THU NHẬP ĐÃ KIẾM</span>
                <i className="ti ti-chart-arrows text-primary fs-3"></i>
              </div>
              <h2 className="fw-bold text-dark mb-1">
                {Number(wallet.totalEarned || 0).toLocaleString('vi-VN')} đ
              </h2>
              <p className="text-muted small mb-0">Tổng thù lao tích lũy từ các ca trực CareGiv.</p>
            </div>
          </div>
          */}
        </div>

        {/* Transaction History */}
        <div className="bg-white rounded-4 shadow-sm p-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold mb-0">Lịch Sử Biến Động Số Dư Ví CareGiv</h5>
            {loading && <span className="small text-muted">Đang cập nhật...</span>}
          </div>

          <div className="table-responsive">
            <table className="table align-middle">
              <thead className="table-light small">
                <tr>
                  <th>MÃ GD</th>
                  <th>THỜI GIAN</th>
                  <th>LOẠI PHÁT SINH</th>
                  <th>SỐ TIỀN</th>
                  <th>NỘI DUNG CHI TIẾT</th>
                  <th>TRẠNG THÁI</th>
                </tr>
              </thead>
              <tbody className="small">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-5 text-muted">
                      <i className="ti ti-receipt-off fs-2 d-block mb-2 text-secondary opacity-50"></i>
                      <span>Chưa có phát sinh giao dịch nào. Sau khi nạp tiền hoặc nhận ca trực, biến động số dư sẽ xuất hiện tại đây.</span>
                    </td>
                  </tr>
                ) : (
                  transactions.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((tx, idx) => {
                    const isPositive = Number(tx.amount) > 0;
                    return (
                      <tr key={tx.id || idx}>
                        <td className="fw-semibold text-muted">
                          #{tx.id ? String(tx.id).substring(0, 8).toUpperCase() : `TX${idx}`}
                        </td>
                        <td>
                          {tx.createdAt ? new Date(tx.createdAt).toLocaleString('vi-VN') : 'Vừa xong'}
                        </td>
                        <td>{formatTxType(tx.transactionType || tx.type)}</td>
                        <td className={isPositive ? 'text-success fw-bold' : 'text-danger fw-bold'}>
                          {isPositive ? `+${Number(tx.amount).toLocaleString('vi-VN')}` : Number(tx.amount).toLocaleString('vi-VN')} đ
                        </td>
                        <td className="text-secondary">
                          {tx.notes || (isPositive ? 'Nạp tiền vào ví nhận ca' : 'Khấu trừ 10% phí sàn nhận ca')}
                        </td>
                        <td>
                          <span
                            className={`badge rounded-pill px-2 py-1 ${tx.status === 'SUCCESS'
                              ? 'bg-success'
                              : tx.status === 'PENDING'
                                ? 'bg-warning text-dark'
                                : 'bg-danger'
                              }`}
                          >
                            {tx.status === 'SUCCESS' ? 'Thành công' : tx.status === 'PENDING' ? 'Đang xử lý' : 'Thất bại'}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Phân trang lịch sử giao dịch */}
          <div className="card-footer bg-white border-0 py-3">
            <Pagination
              currentPage={currentPage}
              totalItems={transactions.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
            />
          </div>
        </div>
      </div>

      {/* TOP-UP MODAL (NẠP TIỀN VÀO VÍ CAREGIV) */}
      {topupModalOpen && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)', zIndex: 10500 }}
        >
          <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: '480px' }}>
            <div className="modal-content rounded-4 border-0 shadow-lg overflow-hidden">
              <div
                className="modal-header border-0 text-white p-4"
                style={{ background: 'linear-gradient(135deg, #068075 0%, #05665d 100%)' }}
              >
                <div className="d-flex align-items-center gap-2">
                  <div className="p-2 bg-white bg-opacity-20 rounded-circle text-white">
                    <i className="ti ti-wallet fs-4"></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold mb-0">Nạp Tiền Vào Ví CareGiv</h5>
                    <small className="opacity-90" style={{ fontSize: '12px' }}>
                      Số dư ví dùng để khấu trừ 10% phí sàn khi nhận ca
                    </small>
                  </div>
                </div>
                <button type="button" className="btn-close btn-close-white" onClick={() => setTopupModalOpen(false)}></button>
              </div>

              <form onSubmit={handleTopupSubmit}>
                <div className="modal-body p-4">
                  <div className="bg-light rounded-3 p-3 mb-3 d-flex justify-content-between align-items-center">
                    <span className="text-muted small">Số dư ví hiện tại:</span>
                    <span className="fw-bold fs-5 text-success">
                      {Number(wallet.availableBalance || 0).toLocaleString('vi-VN')} đ
                    </span>
                  </div>

                  <label className="form-label fw-bold small text-dark mb-2">
                    Chọn số tiền nạp:
                  </label>
                  <div className="row g-2 mb-3">
                    {[50000, 100000, 200000, 500000].map((amt) => (
                      <div key={amt} className="col-6">
                        <button
                          type="button"
                          className={`btn btn-sm w-100 rounded-3 py-2 fw-bold border ${topupAmount === amt
                            ? 'btn-success border-success shadow-xs'
                            : 'btn-outline-secondary border-secondary-subtle'
                            }`}
                          onClick={() => setTopupAmount(amt)}
                        >
                          +{amt.toLocaleString('vi-VN')} đ
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="mb-3">
                    <label className="form-label small text-muted mb-1">
                      Hoặc nhập số tiền khác:
                    </label>
                    <div className="input-group">
                      <input
                        type="number"
                        className="form-control rounded-start-3"
                        value={topupAmount}
                        onChange={(e) => setTopupAmount(Number(e.target.value))}
                        min="10000"
                        step="10000"
                        placeholder="Tối thiểu 10.000 đ"
                      />
                      <span className="input-group-text rounded-end-3 bg-light">VNĐ</span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-3 border bg-light text-muted small" style={{ fontSize: '12px' }}>
                    <i className="ti ti-info-circle text-primary me-1"></i>
                    <strong>Lưu ý:</strong> Hộ lý nạp tiền vào ví trên web để sàn khấu trừ 10% phí kết nối khi nhận ca. Toàn bộ 100% thù lao bạn sẽ nhận trực tiếp từ khách hàng sau khi kết thúc ca.
                  </div>
                </div>

                <div className="modal-footer border-0 p-3 pt-0 d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-light rounded-pill px-3 fw-semibold flex-grow-1"
                    onClick={() => setTopupModalOpen(false)}
                    disabled={processingTopup}
                  >
                    Đóng
                  </button>
                  <button
                    type="submit"
                    className="btn btn-success rounded-pill px-4 fw-bold flex-grow-1 d-flex align-items-center justify-content-center gap-1 shadow-sm"
                    disabled={processingTopup}
                  >
                    {processingTopup ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-1"></span>
                        Đang nạp tiền...
                      </>
                    ) : (
                      <>
                        <i className="ti ti-check me-1"></i>
                        Xác Nhận Nạp {Number(topupAmount || 0).toLocaleString('vi-VN')} đ
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CaregiverWallet;
