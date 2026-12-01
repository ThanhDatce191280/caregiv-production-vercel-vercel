import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import PortalNav from "../../components/shared/PortalNav";
import { ROUTES } from "../../constants/routes";
import { getStoredUser } from "../../utils/auth";
import { api } from "../../utils/api";
import toast from "../../utils/toast";
import { walletService } from "../../services/walletService";
import { seniorService } from "../../services/seniorService";
import { sessionService } from "../../services/sessionService";

export function CustomerDashboard() {
  const user = getStoredUser();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [wallet, setWallet] = useState({ balance: 0 });
  const [seniors, setSeniors] = useState([]);
  const [todaySession, setTodaySession] = useState(null);
  const [todayDetails, setTodayDetails] = useState(null);
  const [recentSessions, setRecentSessions] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      // Fetch wallet
      const walletRes = await walletService
        .getCustomerWallet()
        .catch(() => ({ balance: 0 }));
      setWallet(walletRes || { balance: 0 });

      // Fetch seniors
      const seniorsRes = await seniorService.getAllSeniors().catch(() => []);
      setSeniors(Array.isArray(seniorsRes) ? seniorsRes : []);

      // Fetch sessions
      const sessionsRes = await sessionService.getMySessions().catch(() => []);
      const rawList = Array.isArray(sessionsRes) ? sessionsRes : [];

      const formatTimeVi = (isoStr) => {
        if (!isoStr) return "";
        try {
          const d = new Date(isoStr);
          if (isNaN(d.getTime())) return "";
          return d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
        } catch {
          return "";
        }
      };

      const formatDateVi = (isoStr) => {
        if (!isoStr) return "";
        try {
          const d = new Date(isoStr);
          if (isNaN(d.getTime())) return "";
          return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
        } catch {
          return "";
        }
      };

      const sessionList = rawList.map((s) => {
        const seniorName = s.senior?.fullName || s.seniorName || "Người thân";
        const startIso = s.scheduledStartTime || s.actualStartTime || s.startTime;
        const endIso = s.scheduledEndTime || s.actualEndTime || s.endTime;
        const startTime = formatTimeVi(startIso) || s.startTime || "08:00";
        const endTime = formatTimeVi(endIso) || s.endTime || "12:00";
        const sessionDate = startIso
          ? new Date(startIso).toISOString().split("T")[0]
          : s.sessionDate || new Date().toISOString().split("T")[0];
        const sessionDateFormatted = formatDateVi(startIso) || s.bookingDate || "";
        const serviceCategoryName = s.serviceCategory?.name || s.serviceCategoryName || "Chăm sóc Người cao tuổi";
        const caregiverName = s.caregiver?.fullName || s.caregiver?.user?.fullName || s.caregiverName || "";

        return {
          ...s,
          seniorName,
          startTime,
          endTime,
          sessionDate,
          sessionDateFormatted,
          serviceCategoryName,
          caregiverName,
        };
      });

      setRecentSessions(sessionList);

      // Find today session: priority to active/in-progress/assigned today, then any session
      const todayStr = new Date().toISOString().split("T")[0];
      const today =
        sessionList.find((s) => s.sessionDate === todayStr && (s.status === "IN_PROGRESS" || s.status === "ASSIGNED")) ||
        sessionList.find((s) => s.sessionDate === todayStr) ||
        sessionList.find((s) => s.status === "IN_PROGRESS" || s.status === "ASSIGNED") ||
        sessionList[0] ||
        null;
      setTodaySession(today);
      if (today?.id) {
        try {
          const details = await sessionService.getSessionDetails(today.id).catch(() => null);
          setTodayDetails(details);
        } catch {
          setTodayDetails(null);
        }
      } else {
        setTodayDetails(null);
      }
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "IN_PROGRESS":
        return (
          <span className="badge bg-success px-3 py-2 fs-6">Đang diễn ra</span>
        );
      case "PENDING_APPROVAL":
        return (
          <span className="badge bg-warning text-dark px-3 py-2 fs-6">
            Chờ gia đình duyệt
          </span>
        );
      case "ASSIGNED":
      case "CONFIRMED":
        return (
          <span className="badge bg-info text-white px-3 py-2 fs-6">Đã nhận ca</span>
        );
      case "COMPLETED":
        return (
          <span className="badge bg-primary px-3 py-2 fs-6">Đã hoàn thành</span>
        );
      case "DISPUTED":
        return (
          <span className="badge bg-danger px-3 py-2 fs-6">Đang khiếu nại</span>
        );
      case "PENDING_CONFIRMATION":
      case "OPEN":
      case "PENDING_PAYMENT":
      default:
        return (
          <span className="badge bg-warning text-dark px-3 py-2 fs-6">
            Chờ xác nhận
          </span>
        );
    }
  };

  return (
    <div className="bg-light min-vh-100 pb-5">
      <PortalNav role="CUSTOMER" />

      <div className="container mw-1685">
        {/* Header Greeting */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3 bg-white p-4 rounded-4 shadow-sm">
          <div>
            <span className="text-primary fw-semibold small text-uppercase letter-spacing-1">
              Trung tâm điều hành gia đình
            </span>
            <h2 className="fw-bold mb-1">
              Xin chào, {user?.fullName || "Gia đình CareGiv"}!
            </h2>
            <p className="text-muted mb-0 small">
              Theo dõi trực tiếp quá trình chăm sóc sinh hoạt & sức khỏe người
              thân yêu hôm nay.
            </p>
          </div>
          <div className="d-flex gap-2">
            <Link
              to={ROUTES.CUSTOMER_BOOKING}
              className="btn btn-primary rounded-pill px-4 fw-semibold shadow-sm"
            >
              <i className="ti ti-calendar-plus me-2"></i> Đặt Ca Mới
            </Link>
            <Link
              to={ROUTES.CUSTOMER_WALLET}
              className="btn btn-outline-primary rounded-pill px-3 fw-semibold"
            >
              <i className="ti ti-wallet me-2"></i> Nạp Ví VNPay
            </Link>
          </div>
        </div>

        {/* 4 Summary Cards */}
        <div className="row g-4 mb-4">
          {/* Card 1: Today Shift */}
          <div className="col-lg-3 col-md-6">
            <div className="card border-0 shadow-sm rounded-4 h-100 p-3 bg-white">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <span className="badge bg-primary-subtle text-primary fw-semibold rounded-pill px-3 py-1">
                  Ca trực hôm nay
                </span>
                <i className="ti ti-clock-play fs-4 text-primary"></i>
              </div>
              {todaySession ? (
                <div>
                  <div className="mb-2">
                    {getStatusBadge(todaySession.status)}
                  </div>
                  <h5 className="fw-bold mb-1">
                    {todaySession.seniorName || "Người thân"}
                  </h5>
                  <p className="small text-muted mb-2">
                    <i className="ti ti-clock me-1 text-primary"></i>
                    Khung giờ: {todaySession.startTime} - {todaySession.endTime}
                    {todaySession.sessionDateFormatted && (
                      <span className="d-block text-secondary tiny mt-1">
                        <i className="ti ti-calendar me-1"></i>Ngày: {todaySession.sessionDateFormatted}
                      </span>
                    )}
                  </p>
                  <Link
                    to={ROUTES.CUSTOMER_SESSIONS}
                    className="btn btn-sm btn-outline-primary rounded-pill w-100"
                  >
                    Xem Care Log Trực tiếp &rarr;
                  </Link>
                </div>
              ) : (
                <div className="text-center py-3">
                  <p className="text-muted small mb-2">
                    Hôm nay chưa có ca trực nào.
                  </p>
                  <Link
                    to={ROUTES.CUSTOMER_BOOKING}
                    className="btn btn-sm btn-primary rounded-pill"
                  >
                    Đặt ca ngay
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Latest Vitals */}
          <div className="col-lg-3 col-md-6">
            <div className="card border-0 shadow-sm rounded-4 h-100 p-3 bg-white">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <span className="badge bg-danger-subtle text-danger fw-semibold rounded-pill px-3 py-1">
                  Sinh hiệu gần nhất
                </span>
                <i className="ti ti-heart-rate-monitor fs-4 text-danger"></i>
              </div>
              {(() => {
                const vitalsList = todayDetails?.vitals || [];
                const latestVital = vitalsList.length > 0 ? vitalsList[vitalsList.length - 1] : null;
                const isCheckedIn = Boolean(
                  todaySession?.actualCheckinTime ||
                  todaySession?.actualStartTime ||
                  todaySession?.status === "IN_PROGRESS" ||
                  todaySession?.status === "COMPLETED" ||
                  todaySession?.status === "PENDING_APPROVAL"
                );

                if (!todaySession) {
                  return (
                    <div className="text-center py-3 text-muted small">
                      Chưa có ca trực hôm nay để ghi nhận sinh hiệu.
                    </div>
                  );
                }

                if (!isCheckedIn) {
                  return (
                    <div className="text-center py-2">
                      <i className="ti ti-clock-pause fs-2 text-warning d-block mb-1"></i>
                      <span className="badge bg-warning-subtle text-warning-emphasis rounded-pill px-2.5 py-1 mb-2">
                        Chưa vào ca (Chưa Check-in)
                      </span>
                      <p className="text-muted small mb-0" style={{ fontSize: "0.8rem" }}>
                        Chỉ số sinh hiệu sẽ hiển thị trực tiếp ngay sau khi Hộ lý điểm danh tại nhà cụ và thực hiện đo lâm sàng.
                      </p>
                    </div>
                  );
                }

                if (!latestVital) {
                  return (
                    <div className="text-center py-2">
                      <span className="badge bg-info-subtle text-info rounded-pill px-2.5 py-1 mb-2">
                        Đang trong ca trực
                      </span>
                      <p className="text-muted small mb-0" style={{ fontSize: "0.8rem" }}>
                        Hộ lý đã check-in. Chưa có lượt đo sinh hiệu nào được ghi nhận.
                      </p>
                    </div>
                  );
                }

                return (
                  <div>
                    <div className="d-flex justify-content-between border-bottom pb-1 mb-2">
                      <span className="small text-muted">Huyết áp:</span>
                      <span className="fw-bold text-dark">
                        {latestVital.bloodPressureSystolic}/{latestVital.bloodPressureDiastolic} mmHg
                      </span>
                    </div>
                    <div className="d-flex justify-content-between border-bottom pb-1 mb-2">
                      <span className="small text-muted">Nhịp tim:</span>
                      <span className="fw-bold text-dark">
                        {latestVital.heartRate} bpm
                      </span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="small text-muted">Thân nhiệt:</span>
                      <span className="fw-bold text-success">
                        {latestVital.temperature ? `${latestVital.temperature} °C` : "36.8 °C"}
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Card 3: Daily Tasks */}
          <div className="col-lg-3 col-md-6">
            <div className="card border-0 shadow-sm rounded-4 h-100 p-3 bg-white">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <span className="badge bg-success-subtle text-success fw-semibold rounded-pill px-3 py-1">
                  Nhiệm vụ trong ngày
                </span>
                <i className="ti ti-checklist fs-4 text-success"></i>
              </div>
              {(() => {
                const tasksList = todayDetails?.tasks || [];
                const isCheckedIn = Boolean(
                  todaySession?.actualCheckinTime ||
                  todaySession?.actualStartTime ||
                  todaySession?.status === "IN_PROGRESS" ||
                  todaySession?.status === "COMPLETED" ||
                  todaySession?.status === "PENDING_APPROVAL"
                );

                if (!todaySession) {
                  return (
                    <div className="text-center py-3 text-muted small">
                      Chưa có nhiệm vụ nào được lên lịch cho hôm nay.
                    </div>
                  );
                }

                if (!isCheckedIn) {
                  return (
                    <div>
                      <div className="text-center mb-2">
                        <span className="badge bg-secondary-subtle text-secondary rounded-pill px-2.5 py-0.5" style={{ fontSize: "11px" }}>
                          <i className="ti ti-clock me-1"></i>Chưa check-in ({tasksList.length} việc chờ)
                        </span>
                      </div>
                      <ul className="list-unstyled mb-0 small">
                        {tasksList.slice(0, 3).map((task) => (
                          <li key={task.id} className="d-flex align-items-center gap-2 mb-2 text-muted">
                            <i className="ti ti-circle fs-5 text-secondary opacity-50 flex-shrink-0"></i>
                            <span className="text-truncate text-secondary">
                              {task.taskName}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="text-center mt-2">
                        <small className="text-muted tiny">
                          (Nhiệm vụ sẽ được tick khi hộ lý thực hiện trong ca)
                        </small>
                      </div>
                    </div>
                  );
                }

                if (tasksList.length === 0) {
                  return (
                    <div className="text-center py-3 text-muted small">
                      Đang cập nhật danh mục công việc...
                    </div>
                  );
                }

                return (
                  <ul className="list-unstyled mb-0 small">
                    {tasksList.slice(0, 3).map((task) => (
                      <li
                        key={task.id}
                        className={`d-flex align-items-center gap-2 mb-2 ${
                          task.isCompleted ? "text-success" : "text-dark"
                        }`}
                      >
                        <i
                          className={`ti ${
                            task.isCompleted
                              ? "ti-circle-check-filled fs-5 text-success"
                              : "ti-circle fs-5 text-muted opacity-60"
                          } flex-shrink-0`}
                        ></i>
                        <span
                          className={`text-truncate ${
                            task.isCompleted
                              ? "text-success text-decoration-line-through fw-medium"
                              : "text-dark"
                          }`}
                        >
                          {task.taskName}
                        </span>
                      </li>
                    ))}
                    {tasksList.length > 3 && (
                      <li className="text-muted tiny text-end">
                        +{tasksList.length - 3} nhiệm vụ khác...
                      </li>
                    )}
                  </ul>
                );
              })()}
            </div>
          </div>

          {/* Card 4: Wallet & Emergency */}
          <div className="col-lg-3 col-md-6">
            <div className="card border-0 shadow-sm rounded-4 h-100 p-3 bg-white">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <span className="badge bg-warning-subtle text-dark fw-semibold rounded-pill px-3 py-1">
                  Ví Gia đình
                </span>
                <i className="ti ti-wallet fs-4 text-warning"></i>
              </div>
              <h3 className="fw-bold text-dark mb-1">
                {Number(wallet.balance || 0).toLocaleString("vi-VN")} đ
              </h3>
              <p className="text-muted small mb-3">
                Ví thanh toán dịch vụ &amp; vật tư
              </p>
              <div className="d-grid gap-2">
                <Link
                  to={ROUTES.CUSTOMER_WALLET}
                  className="btn btn-sm btn-outline-dark rounded-pill"
                >
                  Nạp tiền qua VNPay
                </Link>
                <a
                  href="tel:19006868"
                  className="btn btn-sm btn-outline-danger rounded-pill"
                >
                  <i className="ti ti-phone-call me-1"></i> Khẩn cấp: 090 796
                  6022
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Section: Seniors in Family */}
        <div className="bg-white rounded-4 shadow-sm p-4 mb-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h4 className="fw-bold mb-1">
                Danh sách Người thân ({seniors.length})
              </h4>
              <p className="text-muted small mb-0">
                Hồ sơ y tế, dị ứng, mức độ vận động và toa thuốc số hóa
              </p>
            </div>
            <Link
              to={ROUTES.CUSTOMER_SENIORS}
              className="btn btn-sm btn-primary rounded-pill px-3"
            >
              <i className="ti ti-plus me-1"></i> Thêm Hồ sơ Người thân
            </Link>
          </div>

          {seniors.length === 0 ? (
            <div className="text-center py-4 bg-light rounded-3">
              <i className="ti ti-user-plus fs-1 text-muted mb-2 d-block"></i>
              <p className="text-muted small mb-2">
                Chưa có hồ sơ người thân nào được tạo.
              </p>
              <Link
                to={ROUTES.CUSTOMER_SENIORS}
                className="btn btn-primary btn-sm rounded-pill"
              >
                Tạo hồ sơ đầu tiên
              </Link>
            </div>
          ) : (
            <div className="row g-3">
              {seniors.map((s) => (
                <div key={s.id} className="col-md-6 col-lg-4">
                  <div className="border rounded-3 p-3 h-100 d-flex flex-column justify-content-between">
                    <div>
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <h5 className="fw-bold mb-0 text-dark">{s.fullName}</h5>
                        <span className="badge bg-secondary-subtle text-secondary rounded-pill">
                          {new Date().getFullYear() - (s.birthYear || 1950)}{" "}
                          tuổi
                        </span>
                      </div>
                      <p className="small text-muted mb-1">
                        <i className="ti ti-map-pin me-1"></i> {s.address}
                      </p>
                      {s.medicalConditions && (
                        <div className="mb-2">
                          <span className="badge bg-light text-dark border me-1 small">
                            {s.medicalConditions}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="d-flex gap-2 mt-3 pt-2 border-top">
                      <Link
                        to={`${ROUTES.CUSTOMER_SENIORS}?id=${s.id}`}
                        className="btn btn-sm btn-outline-secondary flex-fill rounded-pill"
                      >
                        Toa thuốc & Sức khỏe
                      </Link>
                      <Link
                        to={`${ROUTES.CUSTOMER_BOOKING}?seniorId=${s.id}`}
                        className="btn btn-sm btn-primary flex-fill rounded-pill"
                      >
                        Đặt ca trực
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section: Recent Sessions */}
        <div className="bg-white rounded-4 shadow-sm p-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h4 className="fw-bold mb-0">Ca trực gần đây</h4>
            <Link
              to={ROUTES.CUSTOMER_SESSIONS}
              className="small text-primary text-decoration-none fw-semibold"
            >
              Xem toàn bộ &rarr;
            </Link>
          </div>

          {recentSessions.length === 0 ? (
            <p className="text-muted small mb-0">
              Chưa có lịch sử ca trực nào.
            </p>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle">
                <thead className="table-light">
                  <tr className="small text-muted">
                    <th>MÃ CA</th>
                    <th>NGƯỜI THÂN</th>
                    <th>GÓI DỊCH VỤ</th>
                    <th>NGÀY & GIỜ</th>
                    <th>HỘ LÝ PHỤ TRÁCH</th>
                    <th>TRẠNG THÁI</th>
                    <th>HÀNH ĐỘNG</th>
                  </tr>
                </thead>
                <tbody className="small">
                  {recentSessions.slice(0, 5).map((session) => (
                    <tr key={session.id}>
                      <td className="fw-bold text-muted">
                        #{session.id.substring(0, 8)}
                      </td>
                      <td className="fw-semibold text-dark">
                        {session.seniorName || "Người thân"}
                      </td>
                      <td>
                        {session.serviceCategoryName || "Chăm sóc Bầu bạn"}
                      </td>
                      <td>
                        {session.sessionDateFormatted || session.sessionDate}{" "}
                        <span className="text-muted">
                          ({session.startTime} - {session.endTime})
                        </span>
                      </td>
                      <td>
                        {session.caregiverName ? (
                          <span className="fw-semibold text-primary">
                            {session.caregiverName}
                          </span>
                        ) : (
                          <span className="text-muted italic">
                            Đang điều phối
                          </span>
                        )}
                      </td>
                      <td>{getStatusBadge(session.status)}</td>
                      <td>
                        <Link
                          to={ROUTES.CUSTOMER_SESSIONS}
                          className="btn btn-sm btn-outline-primary rounded-pill px-3 py-1"
                        >
                          Chi tiết
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CustomerDashboard;
