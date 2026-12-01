import React, { useState, useEffect } from "react";
import { api } from "../../utils/api";
import toast from "../../utils/toast";
import { sessionService } from "../../services/sessionService";
import { Pagination } from "../../components/shared/Pagination";

export function AdminQaAlerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterSeverity, setFilterSeverity] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/admin/operations/qa-alerts');
      let data = Array.isArray(res) ? res : (res?.data || []);

      const normalized = data.map((item, idx) => {
        const timeStr = item.time
          ? new Date(item.time).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })
          : 'Hôm nay';

        let alertTitle = 'Cảnh báo vi phạm vận hành';
        if (item.type === 'ABNORMAL_VITALS') {
          alertTitle = 'Cảnh báo sinh hiệu bất thường (Huyết áp / Nhịp tim)';
        } else if (item.type === 'ACTIVE_DISPUTE') {
          alertTitle = 'Khiếu nại ca trực từ Khách hàng';
        } else if (item.type === 'RISK_LATE_CHECKIN') {
          alertTitle = 'CẢNH BÁO ĐỎ: Ca trực cận giờ chưa điểm danh (T0)';
        } else if (item.type === 'PAYMENT_DISPUTE') {
          alertTitle = 'Sự cố nợ công: Khách chưa thanh toán thù lao';
        } else if (item.type === 'EMERGENCY_DISPATCH') {
          alertTitle = 'Điều phối khẩn cấp: Hộ lý bùng ca (+50.000đ)';
        } else if (item.type === 'SESSION_TIMEOUT_REASSIGN') {
          alertTitle = 'Quá hạn 30 phút: Ca bung lên sàn tìm người thay thế';
        }

        return {
          id: item.id || `alt-${idx + 1}`,
          type: item.type || 'VITAL_ABNORMAL',
          severity: item.severity || 'HIGH',
          title: alertTitle,
          seniorName: item.seniorName || 'Người cao tuổi CareGiv',
          caregiverName: item.caregiverName || 'Hộ lý phụ trách ca trực',
          sessionCode: item.sessionCode || `CG-2026-${String(idx + 1).padStart(3, '0')}`,
          time: timeStr,
          details: item.message || 'Phát hiện sự cố cần can thiệp kiểm tra từ đội ngũ quản trị viên CareGiv.',
          status: 'NEW',
        };
      });

      setAlerts(normalized);
    } catch (err) {
      console.error('Lỗi khi tải danh sách cảnh báo QA:', err);
      toast.error('Không thể tải dữ liệu cảnh báo từ máy chủ QA.', { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = (alertId) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, status: "RESOLVED" } : a))
    );
    toast.success("Đã xác nhận và đóng cảnh báo QA!", { duration: 1500 });
  };

  const handleEmergencyDispatch = async (sessionId) => {
    if (!window.confirm("Kích hoạt quy trình điều phối khẩn cấp: Hệ thống sẽ trừ 5 điểm uy tín và phạt hộ lý bùng ca, đồng thời phát thông báo tìm người thay thế với trợ cấp +50.000đ. Bạn có chắc chắn muốn tiếp tục?")) {
      return;
    }
    try {
      await sessionService.triggerEmergencyDispatch(sessionId);
      toast.success("Đã kích hoạt điều phối khẩn cấp thành công!", { duration: 3000 });
      fetchAlerts();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Lỗi kích hoạt điều phối khẩn cấp.");
    }
  };

  const filteredAlerts = alerts.filter((a) => {
    if (filterSeverity === "ALL") return true;
    return a.severity === filterSeverity;
  });

  return (
    <div className="bg-light min-vh-100 pb-5">
      <div className="container mw-1685 pt-3">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4 bg-white p-4 rounded-4 shadow-sm flex-wrap gap-3">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <span className="badge bg-danger-subtle text-danger fw-semibold px-3 py-1 rounded-pill small">
                <i className="ti ti-shield-alert me-1"></i> QA & FRAUD DETECTION CENTER
              </span>
              <span className="badge bg-primary-subtle text-primary px-2 py-1 rounded-pill small">
                Dữ liệu thời gian thực
              </span>
            </div>
            <h3 className="fw-bold mb-1">
              Cảnh Báo Lâm Sàng & Bất Thường Vận Hành
            </h3>
            <p className="text-muted small mb-0">
              Tự động bắt các bất thường sinh hiệu, sai lệch định vị GPS Geofence và các khiếu nại ca trực thời gian thực.
            </p>
          </div>

          <div className="d-flex gap-2 align-items-center">
            <button
              className={`btn btn-sm rounded-pill px-3 ${filterSeverity === "ALL" ? "btn-dark text-white" : "btn-outline-secondary"}`}
              onClick={() => {
                setFilterSeverity("ALL");
                setCurrentPage(1);
              }}
            >
              Tất cả ({alerts.length})
            </button>
            <button
              className={`btn btn-sm rounded-pill px-3 ${filterSeverity === "HIGH" ? "btn-danger text-white" : "btn-outline-danger"}`}
              onClick={() => {
                setFilterSeverity("HIGH");
                setCurrentPage(1);
              }}
            >
              Mức độ cao ({alerts.filter(a => a.severity === "HIGH").length})
            </button>
            <button
              className="btn btn-sm btn-outline-primary rounded-pill px-3"
              onClick={fetchAlerts}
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
            <p className="text-muted fw-semibold mb-0">Đang quét các cảnh báo an toàn từ máy chủ...</p>
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="bg-white rounded-4 shadow-sm p-5 text-center text-muted">
            <i className="ti ti-circle-check fs-1 text-success mb-2 d-block"></i>
            <h5 className="fw-bold text-dark">Hệ Thống An Toàn 100%</h5>
            <p className="small mb-0">Hiện không có cảnh báo sinh hiệu bất thường hoặc sự cố vận hành nào chưa xử lý.</p>
          </div>
        ) : (
          <div className="d-flex flex-column gap-3">
            {filteredAlerts.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((alert) => (
              <div
                key={alert.id}
                className={`bg-white rounded-4 shadow-sm p-4 border-start border-5 ${
                  alert.severity === "HIGH"
                    ? "border-danger"
                    : alert.severity === "MEDIUM"
                      ? "border-warning"
                      : "border-info"
                }`}
              >
                <div className="d-flex flex-wrap justify-content-between align-items-start mb-2 gap-2">
                  <div>
                    <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                      <span
                        className={`badge rounded-pill px-3 py-1 ${
                          alert.severity === "HIGH"
                            ? "bg-danger text-white"
                            : alert.severity === "MEDIUM"
                              ? "bg-warning text-dark"
                              : "bg-info text-white"
                        }`}
                      >
                        {alert.severity === "HIGH"
                          ? "MỨC ĐỘ CAO"
                          : alert.severity === "MEDIUM"
                            ? "TRUNG BÌNH"
                            : "NHẮC NHỞ"}
                      </span>
                      <span className="badge bg-light text-secondary border small">
                        Mã ca: {alert.sessionCode}
                      </span>
                      <h5 className="fw-bold mb-0 text-dark">{alert.title}</h5>
                    </div>
                    <small className="text-muted">
                      Thời điểm phát hiện: <strong>{alert.time}</strong> | Đối tượng:{" "}
                      <strong>{alert.seniorName}</strong> | Phụ trách:{" "}
                      <strong>{alert.caregiverName}</strong>
                    </small>
                  </div>

                  <div>
                    {alert.status === "RESOLVED" ? (
                      <span className="badge bg-success-subtle text-success border px-3 py-2 rounded-pill">
                        <i className="ti ti-check me-1"></i> Đã xử lý
                      </span>
                    ) : (
                      <button
                        className="btn btn-sm btn-outline-success rounded-pill px-3 fw-semibold"
                        onClick={() => handleResolve(alert.id)}
                      >
                        <i className="ti ti-check me-1"></i> Đánh dấu đã xử lý
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-secondary small mb-3 p-3 bg-light rounded-3 border">
                  {alert.details}
                </p>

                <div className="d-flex gap-2 flex-wrap">
                  {(alert.type === 'RISK_LATE_CHECKIN' || alert.type === 'LATE_CHECKIN' || alert.type === 'EMERGENCY_DISPATCH') && (
                    <button
                      className="btn btn-sm btn-danger rounded-pill px-3 fw-bold d-flex align-items-center gap-1 shadow-sm"
                      onClick={() => handleEmergencyDispatch(alert.id)}
                    >
                      <i className="ti ti-bolt"></i> Tìm Người Thay Thế (Khẩn Cấp +50k)
                    </button>
                  )}
                  <button
                    className="btn btn-sm btn-outline-primary rounded-pill px-3"
                    onClick={() =>
                      toast.info(
                        `Đang kết nối liên hệ Hộ lý ${alert.caregiverName}...`,
                        { duration: 1500 },
                      )
                    }
                  >
                    <i className="ti ti-phone me-1"></i> Gọi Hộ Lý Phụ Trách
                  </button>
                  <button
                    className="btn btn-sm btn-outline-danger rounded-pill px-3"
                    onClick={() =>
                      toast.info(
                        `Đã gửi tin nhắn cảnh báo đến Gia đình của ${alert.seniorName}.`,
                        { duration: 1500 },
                      )
                    }
                  >
                    <i className="ti ti-bell me-1"></i> Cảnh Báo Gia Đình
                  </button>
                </div>
              </div>
            ))}

            {/* Phân trang cảnh báo QA */}
            <div className="mt-2">
              <Pagination
                currentPage={currentPage}
                totalItems={filteredAlerts.length}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminQaAlerts;
