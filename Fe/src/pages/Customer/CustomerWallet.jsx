import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import PortalNav from '../../components/shared/PortalNav';
import { api } from '../../utils/api';
import toast from '../../utils/toast';
import { validateWalletTopUp } from '../../utils/validation';
import { walletService } from '../../services/walletService';
import { Pagination } from '../../components/shared/Pagination';

export function CustomerWallet() {
  const [searchParams] = useSearchParams();
  const [wallet, setWallet] = useState({ balance: 0, escrowBalance: 0 });
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const paymentHandledRef = useRef(false);

  // Top-up modal
  const [topupModalOpen, setTopupModalOpen] = useState(false);
  const [topupAmount, setTopupAmount] = useState('200000');
  const [topupError, setTopupError] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);

  useEffect(() => {
    fetchWalletData();

    // Check VNPay return parameters in query URL
    const paymentStatus = searchParams.get('paymentStatus');
    const txnRef = searchParams.get('txnRef');
    const code = searchParams.get('code');
    const message = searchParams.get('message');

    if (paymentStatus && !paymentHandledRef.current) {
      paymentHandledRef.current = true;
      if (paymentStatus === 'success') {
        toast.success(
          `Nạp tiền qua cổng VNPay Demo thành công! Mã giao dịch: ${txnRef || 'CareGiv-VNPay'}`,
          { duration: 2500 }
        );
        fetchWalletData();
        setTimeout(fetchWalletData, 500);
        window.history.replaceState({}, '', '/customer/wallet');
      } else if (paymentStatus === 'failed') {
        toast.error(
          `Giao dịch nạp tiền VNPay không thành công hoặc đã bị huỷ (Mã: ${code || message || 'Canceled'}).`,
          { duration: 2500 }
        );
        window.history.replaceState({}, '', '/customer/wallet');
      }
    }
  }, [searchParams]);

  const fetchWalletData = async () => {
    try {
      setLoading(true);
      const res = await walletService.getCustomerWallet().catch(() => null);
      if (res) {
        setWallet({
          balance: res.balance || 0,
          escrowBalance: res.escrowBalance || 0,
        });
        setTransactions(Array.isArray(res.transactions) ? res.transactions : []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleTopupSubmit = async (e) => {
    e.preventDefault();
    setTopupError('');

    const validation = validateWalletTopUp({ amount: topupAmount });
    if (!validation.isValid) {
      setTopupError(validation.message);
      return;
    }

    try {
      setProcessingPayment(true);
      const res = await walletService.topUpCustomerWallet(Number(topupAmount));
      const payUrl = res?.paymentUrl || res?.vnpayUrl;

      if (payUrl) {
        toast.info('Đang chuyển hướng sang Cổng thanh toán VNPay Sandbox...', { duration: 1500 });
        window.location.href = payUrl;
      } else {
        toast.success(`Nạp thành công ${Number(topupAmount).toLocaleString('vi-VN')} đ vào ví!`, { duration: 1500 });
        setTopupModalOpen(false);
        await fetchWalletData();
      }
    } catch (err) {
      toast.error(err.message || 'Lỗi khởi tạo cổng thanh toán VNPay.', { duration: 1500 });
    } finally {
      setProcessingPayment(false);
    }
  };

  const getTxTypeBadge = (type) => {
    switch (type) {
      case 'TOP_UP':
      case 'TOPUP':
      case 'DEPOSIT':
        return <span className="badge bg-success-subtle text-success">Nạp tiền VNPay</span>;
      case 'PAY_SESSION':
        return <span className="badge bg-danger-subtle text-danger">Ký quỹ ca trực</span>;
      case 'ESCROW_LOCK':
      case 'ESCROW_HOLD':
        return <span className="badge bg-warning-subtle text-warning">Đang xử lý</span>;
      case 'ESCROW_RELEASE':
        return <span className="badge bg-primary-subtle text-primary">Giải ngân ca trực</span>;
      case 'REFUND':
      case 'REFUND_DISPUTE':
      case 'REFUND_CANCEL':
        return <span className="badge bg-info-subtle text-info">Hoàn tiền ví</span>;
      default:
        return <span className="badge bg-secondary-subtle text-secondary">{type || 'Giao dịch'}</span>;
    }
  };

  return (
    <div className="bg-light min-vh-100 pb-5">
      <PortalNav role="CUSTOMER" />

      <div className="container mw-1685">
        <div className="d-flex justify-content-between align-items-center mb-4 bg-white p-4 rounded-4 shadow-sm">
          <div>
            <span className="text-primary fw-semibold small text-uppercase letter-spacing-1">
              Ví Gia Đình & Bảo Chứng Ký Quỹ
            </span>
            <h3 className="fw-bold mb-1">Quản Lý Số Dư & Giao Dịch VNPay Sandbox</h3>
            <p className="text-muted small mb-0">
              Nạp tiền trực tuyến qua cổng VNPay Demo, quản lý nguồn tiền ký quỹ Escrow bảo vệ quyền lợi gia đình.
            </p>
          </div>
          <button
            className="btn btn-primary rounded-pill px-4 py-2 fw-semibold shadow-sm"
            onClick={() => setTopupModalOpen(true)}
          >
            <i className="ti ti-plus me-1"></i> Nạp Tiền Qua VNPay
          </button>
        </div>

        {/* Balance Cards */}
        <div className="row g-4 mb-4">
          <div className="col-md-6">
            <div className="bg-white rounded-4 shadow-sm p-4 border-start border-primary border-5">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fw-semibold small">SỐ DƯ KHẢ DỤNG</span>
                <i className="ti ti-wallet text-primary fs-3"></i>
              </div>
              <h2 className="fw-bold text-dark mb-1">
                {Number(wallet.balance).toLocaleString('vi-VN')} đ
              </h2>
              <p className="text-muted small mb-0">
                Sẵn sàng sử dụng để đặt lịch ca trực và ký quỹ Escrow ngay lập tức.
              </p>
            </div>
          </div>

          <div className="col-md-6">
            <div className="bg-white rounded-4 shadow-sm p-4 border-start border-warning border-5">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fw-semibold small">ƯU ĐÃI & VOUCHER TÍCH LŨY</span>
                <i className="ti ti-ticket text-warning fs-3"></i>
              </div>
              <h2 className="fw-bold text-dark mb-1">
                {Number(wallet.escrowBalance || 0).toLocaleString('vi-VN')} đ
              </h2>
              <p className="text-muted small mb-0">
                Áp dụng giảm trừ trực tiếp vào giá dịch vụ khi đặt ca trực trên CareGiv.
              </p>
            </div>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="bg-white rounded-4 shadow-sm p-4">
          <h5 className="fw-bold mb-3">Lịch Sử Biến Động Số Dư & Ký Quỹ</h5>

          {transactions.length === 0 ? (
            <div className="text-center py-4 text-muted small">
              Chưa có giao dịch phát sinh nào.
            </div>
          ) : (
            <>
              <div className="table-responsive">
                <table className="table align-middle">
                  <thead className="table-light small">
                    <tr>
                      <th>MÃ GIAO DỊCH</th>
                      <th>THỜI GIAN</th>
                      <th>LOẠI GIAO DỊCH</th>
                      <th>SỐ TIỀN</th>
                      <th>SỐ DƯ SAU GD</th>
                      <th>GHI CHÚ NỘI DUNG</th>
                    </tr>
                  </thead>
                  <tbody className="small">
                    {transactions.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((tx) => (
                      <tr key={tx.id}>
                        <td className="fw-semibold text-muted">#{tx.id ? String(tx.id).substring(0, 8) : 'TX'}</td>
                        <td>{tx.createdAt ? new Date(tx.createdAt).toLocaleString('vi-VN') : 'Vừa xong'}</td>
                        <td>{getTxTypeBadge(tx.transactionType || tx.type)}</td>
                        <td className={Number(tx.amount) > 0 ? 'text-success fw-bold' : 'text-danger fw-bold'}>
                          {Number(tx.amount) > 0 ? `+${Number(tx.amount).toLocaleString('vi-VN')}` : Number(tx.amount).toLocaleString('vi-VN')} đ
                        </td>
                        <td className="fw-semibold">
                          {tx.balanceAfter !== undefined ? `${Number(tx.balanceAfter).toLocaleString('vi-VN')} đ` : '-'}
                        </td>
                        <td className="text-secondary">{tx.description || tx.notes || 'Nạp ví VNPay'}</td>
                      </tr>
                    ))}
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
            </>
          )}
        </div>
      </div>

      {/* TOP-UP MODAL */}
      {topupModalOpen && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 10500 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header border-0 bg-light px-4 py-3">
                <h5 className="modal-title fw-bold text-dark">Nạp Tiền Ví Gia Đình (VNPay Sandbox)</h5>
                <button type="button" className="btn-close" onClick={() => setTopupModalOpen(false)}></button>
              </div>
              <form onSubmit={handleTopupSubmit}>
                <div className="modal-body p-4">
                  <label className="form-label fw-semibold small">Chọn mệnh giá nạp nhanh</label>
                  <div className="d-flex flex-wrap gap-2 mb-3">
                    {['100000', '200000', '500000', '1000000', '2000000'].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        className={`btn btn-sm rounded-pill px-3 ${topupAmount === amt ? 'btn-primary' : 'btn-outline-secondary'}`}
                        onClick={() => {
                          setTopupAmount(amt);
                          setTopupError('');
                        }}
                      >
                        {Number(amt).toLocaleString('vi-VN')} đ
                      </button>
                    ))}
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold small">Hoặc nhập số tiền tùy chọn (VNĐ) *</label>
                    <input
                      type="number"
                      className={`form-control fs-5 fw-bold ${topupError ? 'is-invalid' : ''}`}
                      placeholder="100000"
                      value={topupAmount}
                      onChange={(e) => {
                        setTopupAmount(e.target.value);
                        setTopupError('');
                      }}
                    />
                    {topupError && <div className="invalid-feedback">{topupError}</div>}
                    <small className="text-muted">Tối thiểu: 10.000 VNĐ | Tối đa: 50.000.000 VNĐ.</small>
                  </div>

                  <div className="p-3 bg-light rounded-3 small">
                    <div className="d-flex align-items-center gap-2 mb-1 text-primary fw-bold">
                      <i className="ti ti-credit-card fs-5"></i>
                      <span>Cổng Thanh toán VNPay Sandbox Demo</span>
                    </div>
                    <p className="mb-0 text-muted">
                      Sau khi nhấn Xác nhận, bạn sẽ được chuyển đến trang VNPay Demo để chọn phương thức:
                      Quét mã VNPAY-QR, Thẻ ATM/Tài khoản ngân hàng nội địa demo.
                    </p>
                  </div>
                </div>

                <div className="modal-footer border-0 px-4 py-3">
                  <button type="button" className="btn btn-secondary rounded-pill px-4" onClick={() => setTopupModalOpen(false)}>
                    Hủy
                  </button>
                  <button type="submit" className="btn btn-primary rounded-pill px-4 fw-semibold" disabled={processingPayment}>
                    {processingPayment ? 'Đang chuyển VNPay...' : 'Tiến Hành Thanh Toán'}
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

export default CustomerWallet;
