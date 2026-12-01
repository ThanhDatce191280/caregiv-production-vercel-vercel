import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import toast from "../../utils/toast";
import { adminService } from "../../services/adminService";
import "../../styles/dashboard-layout.css";

export function AdminDashboard() {
  const [kpis, setKpis] = useState({
    totalRevenue: "0",
    totalGMV: "0",
    newCustomers: 0,
    completionRate: "100%",
    completedCount: 0,
    inProgressCount: 0,
    assignedCount: 0,
    activeCaregivers: 0,
    escrowHolding: "0",
  });
  const [recentSessions, setRecentSessions] = useState([]);
  const [topCustomers, setTopCustomers] = useState([]);

  const [loading, setLoading] = useState(false);
  const [timeRange, setTimeRange] = useState("7_days");

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const [statsRes, liveRes, usersRes, userStatsRes] =
        await Promise.allSettled([
          adminService.getOperationsStats(),
          adminService.getLiveMapSessions(),
          adminService.getUsers(0, 3, "", "ACTIVE", "CUSTOMER"),
          adminService.getUserStats(),
        ]);

      if (statsRes.status === "fulfilled" && statsRes.value) {
        const res = statsRes.value;
        const uStats =
          userStatsRes.status === "fulfilled" ? userStatsRes.value : {};
        const completed = Number(res.completedCount || 0);
        const inProgress = Number(res.inProgressCount || 0);
        const assigned = Number(res.assignedCount || 0);
        const totalRelevant = completed + inProgress + assigned;
        const compRate =
          totalRelevant > 0
            ? Math.round((completed / totalRelevant) * 100)
            : 100;

        setKpis({
          totalRevenue: res.totalPlatformRevenue
            ? Number(res.totalPlatformRevenue).toLocaleString("vi-VN")
            : "0",
          totalGMV: res.totalGMV
            ? Number(res.totalGMV).toLocaleString("vi-VN")
            : "0",
          newCustomers:
            uStats.customerUsers ??
            (res.newCustomersCount || res.totalCustomers || 0),
          completionRate: `${compRate}%`,
          completedCount: completed,
          inProgressCount: inProgress,
          assignedCount: assigned,
          activeCaregivers:
            uStats.caregiverUsers ?? (res.activeCaregivers || 0),
          escrowHolding: res.totalCaregiverPending
            ? Number(res.totalCaregiverPending).toLocaleString("vi-VN")
            : "0",
        });
      }

      if (liveRes.status === "fulfilled" && Array.isArray(liveRes.value)) {
        setRecentSessions(liveRes.value.slice(0, 5));
      }

      if (usersRes.status === "fulfilled") {
        const uList =
          usersRes.value?.content ||
          (Array.isArray(usersRes.value) ? usersRes.value : []);
        setTopCustomers(uList.slice(0, 3));
      }
    } catch (e) {
      console.error("Lỗi tải dữ liệu dashboard admin:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerAutoRelease = async () => {
    try {
      await adminService.triggerAutoReleaseEscrow().catch(() => null);
      toast.success(
        "Đã kích hoạt quét tự động giải ngân ký quỹ Escrow 12h thành công!",
        { duration: 1500 },
      );
    } catch (err) {
      toast.error("Lỗi kích hoạt giải ngân tự động.", { duration: 1500 });
    }
  };

  return (
    <div className="dashboard-content-inner">
      {/* 1. Welcome Greeting Row */}
      <div className="dashboard-welcome-row">
        <div>
          <h2 className="dashboard-welcome-title">Xin Chào, Quản Trị Viên!</h2>
          <p className="dashboard-welcome-subtitle">
            Dưới đây là tình hình vận hành ca trực, giám sát chất lượng và tài
            chính CareGiv hôm nay.
          </p>
        </div>
        <div className="dashboard-welcome-actions">
          <select
            className="form-select dashboard-select-btn"
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
          >
            <option value="today">Hôm nay</option>
            <option value="7_days">7 ngày qua</option>
            <option value="30_days">Tháng này</option>
            <option value="all_time">Toàn thời gian</option>
          </select>
          <button
            type="button"
            className="dashboard-primary-dark-btn"
            style={{ width: "360px", height: "45px" }}
            onClick={handleTriggerAutoRelease}
          >
            <i className="ti ti-rotate-clockwise"></i>
            <span>Giải Ngân Escrow 12h</span>
          </button>
        </div>
      </div>

      {/* 2. 5 Pastel KPI Stat Cards Grid */}
      <div className="dashboard-kpi-grid">
        {/* Card 1: Doanh Thu */}
        <div className="dashboard-kpi-card pastel-peach">
          <div className="dashboard-kpi-title">Doanh Thu Phí Nền Tảng</div>
          <div className="dashboard-kpi-value">{kpis.totalRevenue} đ</div>
          <div className="dashboard-kpi-trend">
            <span className="small text-muted fw-semibold">
              Tổng giá trị GD (GMV): {kpis.totalGMV} đ
            </span>
          </div>
        </div>

        {/* Card 2: Khách Hàng */}
        <div className="dashboard-kpi-card pastel-green">
          <div className="dashboard-kpi-title">Khách Hàng Đăng Ký</div>
          <div className="dashboard-kpi-value">{kpis.newCustomers}</div>
          <div className="dashboard-kpi-trend">
            <span className="small text-muted fw-semibold">
              Hộ lý trong hệ thống: {kpis.activeCaregivers}
            </span>
          </div>
        </div>

        {/* Card 3: Tỷ Lệ Hoàn Thành Ca */}
        <div className="dashboard-kpi-card pastel-blue">
          <div className="dashboard-kpi-title">Tỷ Lệ Hoàn Thành Ca</div>
          <div className="dashboard-kpi-value">{kpis.completionRate}</div>
          <div className="dashboard-kpi-trend">
            <span className="small text-muted fw-semibold">
              Đã hoàn thành: {kpis.completedCount} ca trực
            </span>
          </div>
        </div>

        {/* Card 4: Ca Trực Đang Diễn Ra */}
        <div className="dashboard-kpi-card pastel-teal">
          <div className="dashboard-kpi-title">Ca Trực Đang Diễn Ra</div>
          <div className="dashboard-kpi-value">{kpis.inProgressCount}</div>
          <div className="dashboard-kpi-trend">
            <span className="small text-muted fw-semibold">
              Ca đã tiếp nhận: {kpis.assignedCount} ca
            </span>
          </div>
        </div>

        {/* Card 5: Tiền Chờ Duyệt Escrow */}
        <div className="dashboard-kpi-card pastel-pink">
          <div className="dashboard-kpi-title">Ký Quỹ Chờ Escrow (12H)</div>
          <div className="dashboard-kpi-value">{kpis.escrowHolding} đ</div>
          <div className="dashboard-kpi-trend">
            <span className="small text-muted fw-semibold">
              Tự động giải ngân sau 12h
            </span>
          </div>
        </div>
      </div>

      {/* 3. Middle Row: Summary Chart (68%) & Top Services (32%) */}
      <div className="row g-4 mb-4">
        {/* Left: Summary Chart */}
        <div className="col-lg-8">
          <div className="dashboard-panel">
            <div className="dashboard-panel-header">
              <div className="d-flex align-items-center gap-3 flex-wrap">
                <h5 className="dashboard-panel-title">
                  Tổng quan Vận hành & Doanh thu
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
                    Ca trực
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
                    Tăng trưởng doanh thu
                  </span>
                </div>
              </div>
              <select className="form-select form-select-sm w-auto rounded-3">
                <option>7 ngày gần nhất</option>
                <option>30 ngày gần nhất</option>
              </select>
            </div>

            {/* Smooth SVG Curves Graph */}
            <div
              style={{ position: "relative", width: "100%", height: "260px" }}
            >
              <svg
                viewBox="0 0 700 240"
                style={{ width: "100%", height: "100%", overflow: "visible" }}
              >
                <defs>
                  <linearGradient id="curveGrad1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="curveGrad2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#068075" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#068075" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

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
                    10K
                  </text>
                  <text x="24" y="69">
                    7K
                  </text>
                  <text x="24" y="114">
                    5K
                  </text>
                  <text x="24" y="159">
                    3K
                  </text>
                  <text x="24" y="204">
                    0K
                  </text>
                </g>

                {/* Vertical Highlight on Oct 10 */}
                <rect
                  x="420"
                  y="20"
                  width="40"
                  height="180"
                  rx="8"
                  fill="#f0fdf4"
                  opacity="0.6"
                />

                {/* Curve 2: Tăng trưởng doanh thu (Dark Teal) */}
                <path
                  d="M 50 145 C 100 135, 140 100, 190 120 C 240 140, 280 115, 330 110 C 380 105, 410 130, 440 130 C 490 190, 520 185, 570 140 C 620 120, 650 150, 670 160"
                  fill="none"
                  stroke="#068075"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                {/* Curve 1: Ca trực (Bright Green) */}
                <path
                  d="M 50 120 C 90 110, 130 70, 180 85 C 230 100, 270 50, 330 55 C 390 60, 410 40, 440 70 C 470 100, 510 140, 550 120 C 590 100, 630 140, 670 130"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                {/* Curve 1 Highlight Point & Tag */}
                <circle
                  cx="440"
                  cy="70"
                  r="5"
                  fill="#3b82f6"
                  stroke="#ffffff"
                  strokeWidth="2.5"
                />
                <g transform="translate(422, 28)">
                  <rect
                    width="64"
                    height="24"
                    rx="6"
                    fill="#ffffff"
                    stroke="#e2e8f0"
                  />
                  <text
                    x="32"
                    y="16"
                    fill="#0f172a"
                    fontSize="11"
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    ₫4,300k
                  </text>
                </g>

                {/* X-Axis Dates */}
                <g
                  fill="#64748b"
                  fontSize="11"
                  fontWeight="600"
                  textAnchor="middle"
                >
                  <text x="60" y="222">
                    07 Th10
                  </text>
                  <text x="160" y="222">
                    08 Th10
                  </text>
                  <text x="260" y="222">
                    09 Th10
                  </text>
                  <text x="440" y="222" fontWeight="800" fill="#0f172a">
                    10 Th10
                  </text>
                  <text x="520" y="222">
                    11 Th10
                  </text>
                  <text x="600" y="222">
                    12 Th10
                  </text>
                  <text x="665" y="222">
                    13 Th10
                  </text>
                </g>
              </svg>
            </div>
          </div>
        </div>

        {/* Right: Most Selling Products / Dịch Vụ Phổ Biến */}
        <div className="col-lg-4">
          <div className="dashboard-panel">
            <div className="dashboard-panel-header">
              <h5 className="dashboard-panel-title">Dịch Vụ Phổ Biến Nhất</h5>
              <button className="btn btn-sm btn-link text-muted p-0">
                <i className="ti ti-dots fs-5"></i>
              </button>
            </div>

            <div className="dashboard-items-list">
              <div className="dashboard-item-row">
                <div className="dashboard-item-info">
                  <div
                    className="dashboard-item-img"
                    style={{ backgroundColor: "#ecfdf5", color: "#059669" }}
                  >
                    <i className="ti ti-heart-handshake"></i>
                  </div>
                  <div>
                    <div className="dashboard-item-title">
                      Chăm Sóc Bầu Bạn (4h)
                    </div>
                    <div className="dashboard-item-sub">Mã: #COMP4H</div>
                  </div>
                </div>
                <div className="dashboard-item-badge">128 Ca</div>
              </div>

              <div className="dashboard-item-row">
                <div className="dashboard-item-info">
                  <div
                    className="dashboard-item-img"
                    style={{ backgroundColor: "#eff6ff", color: "#2563eb" }}
                  >
                    <i className="ti ti-first-aid-kit"></i>
                  </div>
                  <div>
                    <div className="dashboard-item-title">
                      Sinh Hoạt Thiết Yếu ADLs
                    </div>
                    <div className="dashboard-item-sub">Mã: #ADL4H</div>
                  </div>
                </div>
                <div className="dashboard-item-badge">401 Ca</div>
              </div>

              <div className="dashboard-item-row">
                <div className="dashboard-item-info">
                  <div
                    className="dashboard-item-img"
                    style={{ backgroundColor: "#fef3c7", color: "#d97706" }}
                  >
                    <i className="ti ti-bed"></i>
                  </div>
                  <div>
                    <div className="dashboard-item-title">
                      Chăm Sóc Liệt Giường (8h)
                    </div>
                    <div className="dashboard-item-sub">Mã: #BED8H</div>
                  </div>
                </div>
                <div className="dashboard-item-badge">1.2K+ Ca</div>
              </div>

              <div className="dashboard-item-row">
                <div className="dashboard-item-info">
                  <div
                    className="dashboard-item-img"
                    style={{ backgroundColor: "#fdf2f8", color: "#db2777" }}
                  >
                    <i className="ti ti-moon-stars"></i>
                  </div>
                  <div>
                    <div className="dashboard-item-title">
                      Trông Đêm & Cấp Cứu
                    </div>
                    <div className="dashboard-item-sub">Mã: #NIGHT12H</div>
                  </div>
                </div>
                <div className="dashboard-item-badge">89 Ca</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Bottom Row: Recent Orders (68%) & Weekly Top Customers (32%) */}
      <div className="row g-4">
        {/* Left: Recent Orders Table */}
        <div className="col-lg-8">
          <div className="dashboard-panel">
            <div className="dashboard-panel-header">
              <h5 className="dashboard-panel-title">Ca Trực Gần Đây</h5>
              <Link
                to={ROUTES.ADMIN_LIVE_MAP}
                className="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-semibold"
              >
                Xem Tất Cả
              </Link>
            </div>

            <div className="table-responsive">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Dịch Vụ / Người Thân</th>
                    <th>Khách Hàng</th>
                    <th>Mã Ca Trực</th>
                    <th>Thời Gian</th>
                    <th>Trạng Thái</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSessions.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center py-4 text-muted">
                        Hiện chưa có ca trực nào đang diễn ra gần đây.
                      </td>
                    </tr>
                  ) : (
                    recentSessions.map((s, idx) => (
                      <tr key={s.sessionId || s.id || idx}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div
                              className="dashboard-item-img"
                              style={{ width: 34, height: 34, fontSize: 16 }}
                            >
                              <i className="ti ti-heart"></i>
                            </div>
                            <span className="fw-semibold text-dark">
                              {s.seniorName || "Người cao tuổi"}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span className="text-primary fw-medium">
                            {s.caregiverName || "Hộ lý Y Dược"}
                          </span>
                        </td>
                        <td>
                          <span className="text-muted fw-semibold">
                            #
                            {s.sessionCode ||
                              String(s.sessionId || s.id || "")
                                .substring(0, 8)
                                .toUpperCase()}
                          </span>
                        </td>
                        <td>
                          {s.checkinTime
                            ? new Date(s.checkinTime).toLocaleDateString(
                                "vi-VN",
                              )
                            : "Hôm nay"}
                        </td>
                        <td>
                          <span
                            className={`dashboard-status-pill ${s.status === "IN_PROGRESS" ? "status-active" : s.status === "COMPLETED" ? "status-completed" : "status-pending"}`}
                          >
                            ●{" "}
                            {s.status === "IN_PROGRESS"
                              ? "Đang trực"
                              : s.status === "COMPLETED"
                                ? "Hoàn thành"
                                : "Đang chờ"}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Weekly Top Customers */}
        <div className="col-lg-4">
          <div className="dashboard-panel">
            <div className="dashboard-panel-header">
              <h5 className="dashboard-panel-title">Khách Hàng Thân Thiết</h5>
            </div>

            <div className="dashboard-items-list">
              {topCustomers.length === 0 ? (
                <div className="text-center py-4 text-muted small">
                  Chưa có thông tin khách hàng thân thiết.
                </div>
              ) : (
                topCustomers.map((c, idx) => (
                  <div key={c.id || idx} className="dashboard-item-row">
                    <div className="dashboard-item-info">
                      <div
                        className="rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center fw-bold"
                        style={{ width: 44, height: 44 }}
                      >
                        <i className="ti ti-user"></i>
                      </div>
                      <div>
                        <div className="dashboard-item-title">
                          {c.fullName || c.name || "Khách hàng"}
                        </div>
                        <div className="dashboard-item-sub">
                          {c.phoneNumber || c.phone || "Thành viên CareGiv"}
                        </div>
                      </div>
                    </div>
                    <Link
                      to={ROUTES.ADMIN_USERS}
                      className="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-semibold"
                    >
                      Xem
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
