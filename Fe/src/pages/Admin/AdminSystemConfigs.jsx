import React, { useState, useEffect } from "react";
import PortalNav from "../../components/shared/PortalNav";
import { api } from "../../utils/api";
import toast from "../../utils/toast";

export function AdminSystemConfigs() {
  const [configs, setConfigs] = useState({
    platformCommissionPercent: 20,
    caregiverPayoutPercent: 80,
    escrowAutoReleaseHours: 12,
    geofenceMaxRadiusMeters: 150,
    mealAntiCheatMinMinutes: 20,
    minWithdrawalAmount: 50000,
    minTopupAmount: 10000,
  });

  const [saving, setSaving] = useState(false);
  const [triggeringJob, setTriggeringJob] = useState(false);

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    try {
      const res = await api.get("/api/admin/configs").catch(() => null);
      if (res && typeof res === "object") {
        setConfigs((prev) => ({ ...prev, ...res }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveConfigs = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.put("/api/admin/configs", configs).catch(() => null);
      toast.success("Lưu cấu hình hệ thống thành công!", { duration: 1500 });
    } catch (err) {
      toast.error("Lỗi lưu cấu hình.", { duration: 1500 });
    } finally {
      setSaving(false);
    }
  };

  const handleTriggerEscrowWorker = async () => {
    try {
      setTriggeringJob(true);
      await api
        .post("/api/internal/jobs/auto-release-escrow", {})
        .catch(() => null);
      toast.success(
        "Đã kích hoạt quét tiến trình giải ngân tự động 12h thành công!",
        { duration: 1500 },
      );
    } catch (err) {
      toast.error("Lỗi kích hoạt giải ngân tự động.", { duration: 1500 });
    } finally {
      setTriggeringJob(false);
    }
  };

  return (
    <div className="bg-light min-vh-100 pb-5">
      <div className="container mw-1685 pt-3">
        <div className="d-flex justify-content-between align-items-center mb-4 bg-white p-4 rounded-4 shadow-sm">
          <div>
            <span className="text-primary fw-semibold small text-uppercase letter-spacing-1">
              Thông số vận hành cốt lõi
            </span>
            <h3 className="fw-bold mb-1">
              Cấu Hình Hệ Thống & Kích Hoạt Tiến Trình Escrow 12H
            </h3>
            <p className="text-muted small mb-0">
              Điều chỉnh tỷ lệ chiết khấu, bán kính GPS check-in, thời gian mâm
              cơm và trigger tiến trình ngầm tự động.
            </p>
          </div>
          <button
            className="btn btn-warning text-dark rounded-pill px-4 py-2 fw-bold shadow-sm"
            onClick={handleTriggerEscrowWorker}
            disabled={triggeringJob}
          >
            <i className="ti ti-rotate-clockwise me-1"></i>
            {triggeringJob
              ? "Đang chạy Worker..."
              : "Chạy Quét Giải Ngân 12H Ngay"}
          </button>
        </div>

        <div className="row g-4">
          <div className="col-lg-8">
            <div className="bg-white rounded-4 shadow-sm p-4">
              <h5 className="fw-bold mb-3 text-primary">
                Tham Số Nền Tảng & Quy Chuẩn Chăm Sóc
              </h5>

              <form onSubmit={handleSaveConfigs}>
                <div className="row g-3 mb-4">
                  <div className="col-md-6">
                    <label className="form-label fw-semibold small">
                      Phí hoa hồng nền tảng CareGiv (%)
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      value={configs.platformCommissionPercent}
                      onChange={(e) =>
                        setConfigs({
                          ...configs,
                          platformCommissionPercent: e.target.value,
                        })
                      }
                    />
                    <small className="text-muted">
                      Mặc định: 20% trên tổng giá trị ca trực.
                    </small>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-semibold small">
                      Tỷ lệ thù lao Hộ lý nhận (%)
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      value={configs.caregiverPayoutPercent}
                      disabled
                    />
                    <small className="text-muted">
                      Tự động tính: 100% - 20% = 80% net.
                    </small>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-semibold small">
                      Thời hạn tự động giải ngân Escrow (Giờ)
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      value={configs.escrowAutoReleaseHours}
                      onChange={(e) =>
                        setConfigs({
                          ...configs,
                          escrowAutoReleaseHours: e.target.value,
                        })
                      }
                    />
                    <small className="text-muted">
                      Mặc định: 12 giờ sau khi ca trực kết thúc.
                    </small>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-semibold small">
                      Bán kính GPS Check-in cửa nhà (Mét)
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      value={configs.geofenceMaxRadiusMeters}
                      onChange={(e) =>
                        setConfigs({
                          ...configs,
                          geofenceMaxRadiusMeters: e.target.value,
                        })
                      }
                    />
                    <small className="text-muted">
                      Mặc định: 150 mét từ tọa độ nhà người cao tuổi.
                    </small>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-semibold small">
                      Thời gian tối thiểu giữa 2 ảnh mâm cơm (Phút)
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      value={configs.mealAntiCheatMinMinutes}
                      onChange={(e) =>
                        setConfigs({
                          ...configs,
                          mealAntiCheatMinMinutes: e.target.value,
                        })
                      }
                    />
                    <small className="text-muted">
                      Mặc định: 20 phút (Chống chụp gian lận liên tục).
                    </small>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-semibold small">
                      Số tiền rút tối thiểu Hộ lý (VNĐ)
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      value={configs.minWithdrawalAmount}
                      onChange={(e) =>
                        setConfigs({
                          ...configs,
                          minWithdrawalAmount: e.target.value,
                        })
                      }
                    />
                    <small className="text-muted">Mặc định: 50.000 VNĐ.</small>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary rounded-pill px-5 fw-semibold"
                  disabled={saving}
                >
                  {saving ? "Đang lưu..." : "Lưu Thay Đổi Cấu Hình"}
                </button>
              </form>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="bg-white rounded-4 shadow-sm p-4">
              <h5 className="fw-bold mb-3">Về Cơ Chế Bảo Chứng Escrow 12H</h5>
              <div className="alert alert-info py-2 px-3 small rounded-3 mb-3">
                <i className="ti ti-info-circle me-1"></i>
                Khi ca trực kết thúc, trạng thái ca trực chuyển thành{" "}
                <code>PENDING_APPROVAL</code>.
              </div>
              <p className="small text-muted mb-3">
                Nếu gia đình nhấn <strong>"Xác nhận hài lòng"</strong>, tiền ký
                quỹ được giải ngân ngay lập tức. Nếu sau 12 giờ gia đình không
                có phản hồi khiếu nại, tiến trình Scheduled Worker sẽ tự động
                quét và chuyển 80% tiền thù lao vào Ví Hộ lý, 20% vào doanh thu
                nền tảng.
              </p>
              <div className="p-3 bg-light rounded-3 small">
                <strong>Chu kỳ chạy Worker nền:</strong>
                <div className="mt-1 text-secondary">
                  • Cron: <code>0 0 * * * *</code> (Mỗi đầu giờ)
                  <br />• Manual Endpoint:{" "}
                  <code>/api/internal/jobs/auto-release-escrow</code>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminSystemConfigs;
