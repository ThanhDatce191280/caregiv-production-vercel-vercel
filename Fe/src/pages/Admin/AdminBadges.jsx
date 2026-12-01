import React, { useState, useEffect } from "react";
import toast from "../../utils/toast";
import { badgeService } from "../../services/badgeService";
import { AdminSearchFilterBar } from "../../components/shared/AdminSearchFilterBar";

export function AdminBadges() {
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState("");
  const [trackFilter, setTrackFilter] = useState(""); // '' | 'STUDENT' | 'PROFESSIONAL'

  // Modal Xem chi tiết huy hiệu (nút con mắt)
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewingBadge, setViewingBadge] = useState(null);

  // Modal Sửa / Thêm huy hiệu
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBadge, setEditingBadge] = useState(null);
  const [badgeForm, setBadgeForm] = useState({
    badgeCode: "",
    badgeName: "",
    badgeLevel: 1,
    trackType: "STUDENT",
    minCompletedShifts: 0,
    minRating: 0.0,
    maxComplaints: 0,
    platformFeePercent: 10.0,
    careLevelLimit: "LEVEL_1_ONLY",
    initialBonusAmount: 0,
    privileges: "",
    colorCode: "#0ea5e9",
    badgeIconUrl: "ti-school",
    isActive: true,
  });

  useEffect(() => {
    fetchBadges();
  }, []);

  const fetchBadges = async () => {
    try {
      setLoading(true);
      const res = await badgeService.getAllBadges();
      setBadges(Array.isArray(res) ? res : res?.data || []);
    } catch (err) {
      toast.error(err.message || "Lỗi tải danh mục huy hiệu.");
    } finally {
      setLoading(false);
    }
  };

  // Làm sạch tên tiếng Việt, loại bỏ triệt để các từ tiếng Anh (Bronze, Silver, Elite Student, Certified Pro...)
  const cleanBadgeName = (name) => {
    if (!name) return "";
    return name
      .replace(/\s*\(.*?\)\s*/g, "")
      .replace(/Bronze|Silver|Elite Student|Certified Pro|Master|Fellowship|Senior Advisor/gi, "")
      .trim();
  };

  // Làm sạch mô tả tiếng Việt
  const cleanDescription = (text) => {
    if (!text) return "";
    return text
      .replace(/Hard Cap/gi, "Trần tối đa")
      .replace(/Fast-track/gi, "Vượt cấp")
      .replace(/Rating/gi, "Đánh giá sao")
      .replace(/Level 1/gi, "Cấp 1")
      .replace(/Bronze|Silver|Elite Student|Certified Pro|Master/gi, "")
      .replace(/\s*\(\s*\)/g, "")
      .trim();
  };

  const handleOpenViewModal = (badge) => {
    setViewingBadge(badge);
    setViewModalOpen(true);
  };

  const handleOpenCreateModal = () => {
    setEditingBadge(null);
    setBadgeForm({
      badgeCode: `BADGE_L${badges.length + 1}`,
      badgeName: "",
      badgeLevel: badges.length + 1 <= 7 ? badges.length + 1 : 1,
      trackType: "STUDENT",
      minCompletedShifts: 0,
      minRating: 4.5,
      maxComplaints: 0,
      platformFeePercent: 10.0,
      careLevelLimit: "LEVEL_1_ONLY",
      initialBonusAmount: 0,
      privileges: "",
      colorCode: "#0ea5e9",
      badgeIconUrl: "ti-school",
      isActive: true,
    });
    setModalOpen(true);
  };

  const handleOpenEditModal = (badge) => {
    setEditingBadge(badge);
    setBadgeForm({
      badgeCode: badge.badgeCode || "",
      badgeName: cleanBadgeName(badge.badgeName),
      badgeLevel: badge.badgeLevel || 1,
      trackType: badge.trackType || "STUDENT",
      minCompletedShifts: badge.minCompletedShifts || 0,
      minRating: badge.minRating || 0.0,
      maxComplaints: badge.maxComplaints || 0,
      platformFeePercent: badge.platformFeePercent || 10.0,
      careLevelLimit: badge.careLevelLimit || "LEVEL_1_ONLY",
      initialBonusAmount: badge.initialBonusAmount || 0,
      privileges: badge.privileges || "",
      colorCode: badge.colorCode || "#0ea5e9",
      badgeIconUrl: badge.badgeIconUrl || "ti-medal",
      isActive: badge.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleSaveBadge = async (e) => {
    e.preventDefault();
    try {
      if (editingBadge) {
        await badgeService.updateBadge(editingBadge.id, badgeForm);
        toast.success(`Cập nhật huy hiệu ${badgeForm.badgeName} thành công!`);
      } else {
        await badgeService.createBadge(badgeForm);
        toast.success(`Tạo mới huy hiệu ${badgeForm.badgeName} thành công!`);
      }
      setModalOpen(false);
      fetchBadges();
    } catch (err) {
      toast.error(err.message || "Lỗi lưu huy hiệu.");
    }
  };

  const handleDeleteBadge = async (id, name) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa/vô hiệu hóa huy hiệu "${cleanBadgeName(name)}"?`)) return;
    try {
      await badgeService.deleteBadge(id);
      toast.success(`Đã xóa huy hiệu "${cleanBadgeName(name)}".`);
      fetchBadges();
    } catch (err) {
      toast.error(err.message || "Không thể xóa huy hiệu.");
    }
  };

  // Filtered Badges
  const filteredBadges = badges.filter((b) => {
    const matchTrack = !trackFilter || b.trackType === trackFilter;
    const nameClean = cleanBadgeName(b.badgeName).toLowerCase();
    const matchKeyword =
      !keyword ||
      nameClean.includes(keyword.toLowerCase()) ||
      b.badgeCode?.toLowerCase().includes(keyword.toLowerCase()) ||
      b.privileges?.toLowerCase().includes(keyword.toLowerCase());
    return matchTrack && matchKeyword;
  });

  return (
    <div className="container-fluid py-3 px-4">
      {/* Header - Standard Admin Layout */}
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-4 pb-2 border-bottom">
        <div>
          <h4 className="fw-bold mb-1 text-dark">
            <i className="ti ti-medal me-2 text-primary"></i>
            Quản Lý Bộ Huy Hiệu & Phân Cấp Chuyên Môn
          </h4>
          <p className="text-muted small mb-0">
            Quy chuẩn 7 cấp bậc phân nhánh kép cho Sinh viên Y Dược và Hộ lý chuyên nghiệp. Điều phối chính sách phí sàn, vốn mồi và trần thăng hạng.
          </p>
        </div>
        <div className="d-flex gap-2 mt-2 mt-md-0">
          <button
            className="btn btn-primary btn-sm rounded-pill px-3 shadow-sm d-flex align-items-center gap-1"
            onClick={handleOpenCreateModal}
          >
            <i className="ti ti-plus"></i> Thêm Huy Hiệu Mới
          </button>
        </div>
      </div>

      {/* 3 Cards Hiển Thị Thống Kê Tổng Quan */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <div className="bg-white p-3 rounded-4 shadow-sm border border-light-subtle d-flex align-items-center justify-content-between">
            <div>
              <div
                className="text-secondary small fw-bold text-uppercase letter-spacing-1 mb-1"
                style={{ fontSize: "11px" }}
              >
                TỔNG SỐ HUY HIỆU
              </div>
              <div className="fs-3 fw-bold text-dark">{badges.length}</div>
            </div>
            <div
              className="rounded-3 d-flex align-items-center justify-content-center"
              style={{
                width: "44px",
                height: "44px",
                backgroundColor: "#e0f2fe",
                color: "#0284c7",
              }}
            >
              <i className="ti ti-medal fs-4"></i>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-4">
          <div className="bg-white p-3 rounded-4 shadow-sm border border-light-subtle d-flex align-items-center justify-content-between">
            <div>
              <div
                className="text-secondary small fw-bold text-uppercase letter-spacing-1 mb-1"
                style={{ fontSize: "11px" }}
              >
                NHÁNH SINH VIÊN (C1 - C4)
              </div>
              <div className="fs-3 fw-bold text-info">
                {badges.filter((b) => b.trackType === "STUDENT").length}
              </div>
            </div>
            <div
              className="rounded-3 d-flex align-items-center justify-content-center"
              style={{
                width: "44px",
                height: "44px",
                backgroundColor: "#e0f7fa",
                color: "#00acc1",
              }}
            >
              <i className="ti ti-school fs-4"></i>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-4">
          <div className="bg-white p-3 rounded-4 shadow-sm border border-light-subtle d-flex align-items-center justify-content-between">
            <div>
              <div
                className="text-secondary small fw-bold text-uppercase letter-spacing-1 mb-1"
                style={{ fontSize: "11px" }}
              >
                NHÁNH HỘ LÝ (C5 - C7)
              </div>
              <div className="fs-3 fw-bold text-success">
                {badges.filter((b) => b.trackType === "PROFESSIONAL").length}
              </div>
            </div>
            <div
              className="rounded-3 d-flex align-items-center justify-content-center"
              style={{
                width: "44px",
                height: "44px",
                backgroundColor: "#dcfce7",
                color: "#16a34a",
              }}
            >
              <i className="ti ti-certificate fs-4"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Unified Seamless Search & Filter Bar */}
      <AdminSearchFilterBar
        placeholder="Tìm kiếm huy hiệu theo tên hoặc quyền lợi..."
        searchValue={keyword}
        onSearchChange={(val) => setKeyword(val)}
        filters={[
          {
            value: trackFilter,
            onChange: (val) => setTrackFilter(val),
            minWidth: "220px",
            options: [
              { value: "", label: `Tất cả phân nhánh (${badges.length})` },
              { value: "STUDENT", label: "Sinh Viên Y Dược (Cấp 1 - 4)" },
              { value: "PROFESSIONAL", label: "Hộ Lý Y Tế (Cấp 5 - 7)" },
            ],
          },
        ]}
        extraRight={
          <div className="d-flex align-items-center gap-2">
            {(keyword || trackFilter) && (
              <button
                type="button"
                className="btn btn-sm btn-light rounded-pill px-3 text-muted py-1"
                onClick={() => {
                  setKeyword("");
                  setTrackFilter("");
                }}
              >
                <i className="ti ti-x me-1"></i> Xóa lọc
              </button>
            )}
            <span className="small text-muted d-none d-sm-inline">
              Tổng cộng: <strong>{filteredBadges.length}</strong> huy hiệu
            </span>
          </div>
        }
      />

      {/* Bảng Danh Mục Huy Hiệu — Tách cột rõ ràng, thoáng đãng, không dính chùm */}
      <div className="card border-0 shadow-sm rounded-4 overflow-hidden mb-4">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: "65px" }} className="text-center py-3">Cấp</th>
                <th style={{ width: "22%", minWidth: "170px" }} className="py-3">Tên Huy Hiệu</th>
                <th style={{ width: "15%", minWidth: "140px" }} className="py-3">Phân Nhánh</th>
                <th style={{ width: "21%", minWidth: "170px" }} className="py-3">Tiêu Chuẩn Thăng Hạng</th>
                <th style={{ width: "17%", minWidth: "150px" }} className="py-3">Phạm Vi Nhận Ca</th>
                <th style={{ width: "10%", minWidth: "90px" }} className="text-center py-3">Phí Sàn</th>
                <th className="text-end text-nowrap pe-4 ps-3 py-3" style={{ width: "15%", minWidth: "140px" }}>Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-5 text-muted">
                    <div className="spinner-border spinner-border-sm text-primary me-2"></div>
                    Đang tải danh mục huy hiệu...
                  </td>
                </tr>
              ) : filteredBadges.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-5 text-muted">
                    <i className="ti ti-medal fs-1 d-block mb-2 text-secondary"></i>
                    Không tìm thấy huy hiệu nào phù hợp.
                  </td>
                </tr>
              ) : (
                filteredBadges.map((b) => {
                  const isStudent = b.trackType === "STUDENT";
                  const isHardCap = b.badgeLevel === 4;
                  const isMaxPro = b.badgeLevel === 7;
                  const displayName = cleanBadgeName(b.badgeName);

                  return (
                    <tr key={b.id || b.badgeCode} className={!b.isActive ? "opacity-50" : ""} style={{ height: "62px" }}>
                      {/* Cột 1: Cấp bậc (Đứng riêng, căn giữa, thoáng đãng) */}
                      <td className="text-center">
                        <div
                          className="d-inline-flex justify-content-center align-items-center rounded-circle fw-bold text-white shadow-xs"
                          style={{
                            width: "36px",
                            height: "36px",
                            backgroundColor: b.colorCode || (isStudent ? "#0ea5e9" : "#10b981"),
                            fontSize: "14px",
                          }}
                        >
                          {b.badgeLevel}
                        </div>
                      </td>

                      {/* Cột 2: Tên Huy Hiệu thuần Việt */}
                      <td>
                        <div className="fw-bold text-dark d-flex align-items-center gap-2 fs-6">
                          <i className={`ti ${b.badgeIconUrl || "ti-medal"} fs-5`} style={{ color: b.colorCode }}></i>
                          <span>{displayName}</span>
                        </div>
                      </td>

                      {/* Cột 3: Phân Nhánh & Giới Hạn Trần */}
                      <td>
                        <div>
                          <span
                            className={`badge rounded-pill px-2.5 py-1 ${
                              isStudent
                                ? "bg-info-subtle text-info border border-info-subtle"
                                : "bg-success-subtle text-success border border-success-subtle"
                            }`}
                          >
                            {isStudent ? "Sinh Viên Y Dược" : "Hộ Lý Chuyên Nghiệp"}
                          </span>
                        </div>
                        {isHardCap && (
                          <div className="mt-1">
                            <span className="badge bg-warning-subtle text-dark border border-warning-subtle px-2 py-0.5" style={{ fontSize: "10.5px" }}>
                              <i className="ti ti-lock me-1"></i>Trần SV Tối Đa
                            </span>
                          </div>
                        )}
                        {isMaxPro && (
                          <div className="mt-1">
                            <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-2 py-0.5" style={{ fontSize: "10.5px" }}>
                              <i className="ti ti-diamond me-1"></i>Trần Hộ Lý Tối Đa
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Cột 4: Tiêu Chuẩn Thăng Hạng */}
                      <td>
                        {b.minCompletedShifts === 0 ? (
                          <span className="badge bg-light text-dark border px-2.5 py-1.5 fw-medium">
                            {isStudent ? "Duyệt Thẻ Sinh Viên" : "Duyệt Bằng TN / CCHN"}
                          </span>
                        ) : (
                          <div className="d-flex align-items-center gap-2 flex-wrap">
                            <span className="badge bg-light text-dark border px-2.5 py-1.5 fw-medium">
                              ≥ {b.minCompletedShifts} ca
                            </span>
                            {b.minRating > 0 && (
                              <span className="badge bg-warning-subtle text-dark border border-warning-subtle px-2.5 py-1.5 fw-medium">
                                ★ {Number(b.minRating).toFixed(2)}
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Cột 5: Phạm Vi Nhận Ca */}
                      <td>
                        {b.careLevelLimit === "LEVEL_1_ONLY" ? (
                          <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle px-2.5 py-1 rounded-pill small">
                            Chỉ nhận ca Cấp 1
                          </span>
                        ) : (
                          <span className="badge bg-success-subtle text-success border border-success-subtle px-2.5 py-1 rounded-pill small">
                            Toàn quyền nhận ca
                          </span>
                        )}
                      </td>

                      {/* Cột 6: Phí Sàn */}
                      <td className="text-center">
                        <span className="badge bg-primary px-2.5 py-1.5 rounded-pill fw-bold fs-6">
                          {Number(b.platformFeePercent || 10).toFixed(1)}%
                        </span>
                      </td>

                      {/* Cột 7: Thao Tác (3 nút con mắt, sửa, xóa gọn gàng, tách biệt rõ ràng) */}
                      <td className="text-end text-nowrap pe-4 ps-3" style={{ width: "15%", minWidth: "140px" }}>
                        <div className="d-inline-flex align-items-center justify-content-end flex-nowrap" style={{ gap: "5px" }}>
                          <button
                            className="btn btn-sm btn-outline-info rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0"
                            style={{ width: "31px", height: "31px", padding: 0 }}
                            onClick={() => handleOpenViewModal(b)}
                            title="Xem chi tiết toàn bộ thông tin huy hiệu"
                          >
                            <i className="ti ti-eye"></i>
                          </button>
                          <button
                            className="btn btn-sm btn-outline-primary rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0"
                            style={{ width: "31px", height: "31px", padding: 0 }}
                            onClick={() => handleOpenEditModal(b)}
                            title="Chỉnh sửa thông số huy hiệu"
                          >
                            <i className="ti ti-edit"></i>
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0"
                            style={{ width: "31px", height: "31px", padding: 0 }}
                            onClick={() => handleDeleteBadge(b.id, b.badgeName)}
                            title="Xóa / Vô hiệu hóa huy hiệu"
                          >
                            <i className="ti ti-trash"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal XEM CHI TIẾT HUY HIỆU (Bấm vào nút con mắt) */}
      {viewModalOpen && viewingBadge && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
              <div className="modal-header border-bottom py-3 px-4 bg-light">
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="d-flex align-items-center justify-content-center rounded-circle text-white shadow-xs"
                    style={{
                      width: "48px",
                      height: "48px",
                      backgroundColor: viewingBadge.colorCode || (viewingBadge.trackType === "STUDENT" ? "#0ea5e9" : "#10b981"),
                      fontSize: "18px",
                    }}
                  >
                    <i className={`ti ${viewingBadge.badgeIconUrl || "ti-medal"}`}></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold mb-0 text-dark">
                      Cấp {viewingBadge.badgeLevel}: {cleanBadgeName(viewingBadge.badgeName)}
                    </h5>
                    <div className="d-flex align-items-center gap-2 mt-1">
                      <span className="font-monospace text-muted small">{viewingBadge.badgeCode}</span>
                      <span
                        className={`badge rounded-pill px-2.5 py-0.5 ${
                          viewingBadge.trackType === "STUDENT"
                            ? "bg-info-subtle text-info border border-info-subtle"
                            : "bg-success-subtle text-success border border-success-subtle"
                        }`}
                      >
                        {viewingBadge.trackType === "STUDENT" ? "Nhánh Sinh Viên Y Dược" : "Nhánh Hộ Lý Chuyên Nghiệp"}
                      </span>
                    </div>
                  </div>
                </div>
                <button type="button" className="btn-close" onClick={() => setViewModalOpen(false)}></button>
              </div>

              <div className="modal-body p-4">
                {/* 3 Khối thông số then chốt (Cân xứng tỉ lệ 4:4:4) */}
                <div className="row g-3 mb-4">
                  <div className="col-12 col-md-4">
                    <div className="p-3 rounded-3 bg-light border text-center">
                      <small className="text-secondary fw-semibold d-block text-uppercase" style={{ fontSize: "11px" }}>
                        CẤP BẬC
                      </small>
                      <div className="fs-4 fw-bold text-dark mt-1">Cấp {viewingBadge.badgeLevel}</div>
                    </div>
                  </div>
                  <div className="col-12 col-md-4">
                    <div className="p-3 rounded-3 bg-light border text-center">
                      <small className="text-secondary fw-semibold d-block text-uppercase" style={{ fontSize: "11px" }}>
                        PHÍ SÀN KHẤU TRỪ
                      </small>
                      <div className="fs-4 fw-bold text-primary mt-1">
                        {Number(viewingBadge.platformFeePercent || 10).toFixed(1)}%
                      </div>
                    </div>
                  </div>
                  <div className="col-12 col-md-4">
                    <div className="p-3 rounded-3 bg-light border text-center">
                      <small className="text-secondary fw-semibold d-block text-uppercase" style={{ fontSize: "11px" }}>
                        PHẠM VI NHẬN CA
                      </small>
                      <div className="fs-6 fw-bold text-dark mt-2">
                        {viewingBadge.careLevelLimit === "LEVEL_1_ONLY" ? "Chỉ ca Cấp 1" : "Toàn quyền nhận ca"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tiêu chuẩn thăng hạng chi tiết */}
                <div className="card border rounded-3 p-3 mb-3 bg-light-subtle">
                  <div className="fw-bold text-dark mb-2 d-flex align-items-center gap-1.5">
                    <i className="ti ti-target-arrow text-primary"></i>
                    <span>Tiêu Chuẩn & Điều Kiện Thăng Hạng</span>
                  </div>
                  <ul className="mb-0 small text-secondary ps-3">
                    <li className="mb-1">
                      <strong>Số ca hoàn thành tối thiểu:</strong>{" "}
                      {viewingBadge.minCompletedShifts === 0
                        ? "0 ca (Áp dụng khởi điểm khi duyệt Thẻ SV hoặc Bằng chuyên môn)"
                        : `≥ ${viewingBadge.minCompletedShifts} ca tác nghiệp`}
                    </li>
                    <li className="mb-1">
                      <strong>Đánh giá sao trung bình:</strong>{" "}
                      {viewingBadge.minRating > 0 ? `★ ${Number(viewingBadge.minRating).toFixed(2)} trở lên` : "Không yêu cầu"}
                    </li>
                    <li className="mb-1">
                      <strong>Giới hạn khiếu nại vi phạm:</strong> Tối đa {viewingBadge.maxComplaints || 0} khiếu nại hợp lệ
                    </li>
                    <li>
                      <strong>Cơ quan phê duyệt:</strong>{" "}
                      {viewingBadge.badgeLevel === 7
                        ? "Ban Cố Vấn Chuyên Môn phê duyệt trực tiếp"
                        : viewingBadge.trackType === "STUDENT"
                        ? "Ban Quản Trị & Ban Cố Vấn Y Khoa"
                        : "Ban Cố Vấn Y Tế"}
                    </li>
                  </ul>
                </div>

                {/* Đặc quyền và mô tả đầy đủ */}
                <div className="card border rounded-3 p-3 mb-3">
                  <div className="fw-bold text-dark mb-2 d-flex align-items-center gap-1.5">
                    <i className="ti ti-gift text-success"></i>
                    <span>Mô Tả Toàn Bộ Quyền Lợi & Đặc Quyền</span>
                  </div>
                  <p className="text-muted small mb-0" style={{ whiteSpace: "pre-line", lineHeight: "1.6" }}>
                    {cleanDescription(viewingBadge.privileges) || "Chưa có mô tả chi tiết quyền lợi cho cấp bậc này."}
                  </p>
                </div>

                {/* Lưu ý quy tắc đặc thù */}
                {viewingBadge.badgeLevel === 1 && (
                  <div className="alert alert-warning py-2 px-3 small mb-0 rounded-3">
                    <i className="ti ti-info-circle me-1"></i>
                    <strong>Lưu ý:</strong> Sinh viên mới tạo tài khoản sau khi được Ban Cố Vấn phê duyệt Thẻ SV sẽ tự động được hệ thống kích hoạt Cấp 1 và nhận ngay 50.000 VNĐ vốn mồi vào ví tác nghiệp.
                  </div>
                )}
                {viewingBadge.badgeLevel === 4 && (
                  <div className="alert alert-danger py-2 px-3 small mb-0 rounded-3">
                    <i className="ti ti-lock me-1"></i>
                    <strong>Khóa Trần Sinh Viên Tối Đa:</strong> Sinh viên dừng lại tối đa ở Cấp 4. Để bước tiếp lên Cấp 5, ứng viên bắt buộc phải tốt nghiệp và nộp Bằng TN/CCHN để Ban Cố Vấn thẩm định chuyển đổi sang Hộ lý.
                  </div>
                )}
                {viewingBadge.badgeLevel === 5 && (
                  <div className="alert alert-success py-2 px-3 small mb-0 rounded-3">
                    <i className="ti ti-certificate me-1"></i>
                    <strong>Khởi Điểm Hộ Lý:</strong> Cấp bậc bắt đầu của Cán bộ Y tế / Hộ lý chuyên nghiệp khi nộp Bằng tốt nghiệp Y Dược hoặc CCHN và được Ban Cố Vấn phê duyệt.
                  </div>
                )}
                {viewingBadge.badgeLevel === 7 && (
                  <div className="alert alert-info py-2 px-3 small mb-0 rounded-3">
                    <i className="ti ti-diamond me-1"></i>
                    <strong>Trần Tối Đa Hộ Lý (Cố Vấn Cấp Cao):</strong> Cấp bậc vinh dự cao nhất, hưởng mức phí sàn ưu đãi trọn đời 7.0%, nhận huy hiệu Kim Cương và tham gia giảng dạy, hướng dẫn thực hành cho SV mới.
                  </div>
                )}
              </div>

              <div className="modal-footer border-top py-2.5 px-4 bg-light">
                <button type="button" className="btn btn-secondary btn-sm rounded-pill px-3" onClick={() => setViewModalOpen(false)}>
                  Đóng
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm rounded-pill px-3 d-flex align-items-center gap-1 shadow-sm"
                  onClick={() => {
                    setViewModalOpen(false);
                    handleOpenEditModal(viewingBadge);
                  }}
                >
                  <i className="ti ti-edit"></i> Chỉnh Sửa Huy Hiệu Này
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Sửa / Thêm Huy Hiệu */}
      {modalOpen && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow rounded-4">
              <form onSubmit={handleSaveBadge}>
                <div className="modal-header border-bottom py-3">
                  <h5 className="modal-title fw-bold">
                    {editingBadge ? `Chỉnh Sửa Huy Hiệu: ${badgeForm.badgeName}` : "Thêm Huy Hiệu Mới"}
                  </h5>
                  <button type="button" className="btn-close" onClick={() => setModalOpen(false)}></button>
                </div>

                <div className="modal-body py-3">
                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold text-secondary">Mã Định Danh Huy Hiệu *</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        value={badgeForm.badgeCode}
                        onChange={(e) => setBadgeForm({ ...badgeForm, badgeCode: e.target.value })}
                        disabled={!!editingBadge}
                      />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold text-secondary">Tên Huy Hiệu (Thuần Việt) *</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        value={badgeForm.badgeName}
                        onChange={(e) => setBadgeForm({ ...badgeForm, badgeName: e.target.value })}
                      />
                    </div>

                    <div className="col-6 col-md-3">
                      <label className="form-label small fw-semibold text-secondary">Cấp Bậc (1 - 7) *</label>
                      <input
                        type="number"
                        min="1"
                        max="7"
                        className="form-control"
                        required
                        value={badgeForm.badgeLevel}
                        onChange={(e) => setBadgeForm({ ...badgeForm, badgeLevel: parseInt(e.target.value, 10) })}
                      />
                    </div>

                    <div className="col-6 col-md-3">
                      <label className="form-label small fw-semibold text-secondary">Nhánh Áp Dụng *</label>
                      <select
                        className="form-select"
                        value={badgeForm.trackType}
                        onChange={(e) => setBadgeForm({ ...badgeForm, trackType: e.target.value })}
                      >
                        <option value="STUDENT">Sinh Viên Y Dược</option>
                        <option value="PROFESSIONAL">Hộ Lý Y Tế</option>
                      </select>
                    </div>

                    <div className="col-6 col-md-3">
                      <label className="form-label small fw-semibold text-secondary">Phí Sàn (% Khấu Trừ) *</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="30"
                        className="form-control"
                        required
                        value={badgeForm.platformFeePercent}
                        onChange={(e) => setBadgeForm({ ...badgeForm, platformFeePercent: parseFloat(e.target.value) })}
                      />
                    </div>

                    <div className="col-6 col-md-3">
                      <label className="form-label small fw-semibold text-secondary">Số Ca Tối Thiểu *</label>
                      <input
                        type="number"
                        min="0"
                        className="form-control"
                        required
                        value={badgeForm.minCompletedShifts}
                        onChange={(e) => setBadgeForm({ ...badgeForm, minCompletedShifts: parseInt(e.target.value, 10) })}
                      />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold text-secondary">Đánh Giá Tối Thiểu (1.0 - 5.0 ★)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="5"
                        className="form-control"
                        value={badgeForm.minRating}
                        onChange={(e) => setBadgeForm({ ...badgeForm, minRating: parseFloat(e.target.value) })}
                      />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold text-secondary">Phạm Vi Nhận Ca *</label>
                      <select
                        className="form-select"
                        value={badgeForm.careLevelLimit}
                        onChange={(e) => setBadgeForm({ ...badgeForm, careLevelLimit: e.target.value })}
                      >
                        <option value="LEVEL_1_ONLY">Chỉ nhận ca Cấp 1 (Cơ bản)</option>
                        <option value="FULL_ACCESS">Toàn quyền nhận ca (Chuyên sâu)</option>
                      </select>
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-semibold text-secondary">Quyền Lợi & Mô Tả Chi Tiết</label>
                      <textarea
                        className="form-control"
                        rows="3"
                        placeholder="Mô tả các đặc quyền, giới hạn ca và ưu đãi phí sàn..."
                        value={badgeForm.privileges}
                        onChange={(e) => setBadgeForm({ ...badgeForm, privileges: e.target.value })}
                      ></textarea>
                    </div>

                    <div className="col-6">
                      <label className="form-label small fw-semibold text-secondary">Mã Màu Nhận Diện</label>
                      <input
                        type="color"
                        className="form-control form-control-color w-100"
                        value={badgeForm.colorCode}
                        onChange={(e) => setBadgeForm({ ...badgeForm, colorCode: e.target.value })}
                      />
                    </div>

                    <div className="col-6">
                      <label className="form-label small fw-semibold text-secondary">Biểu Tượng Tabler Icon</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="ti-school, ti-award, ti-medal..."
                        value={badgeForm.badgeIconUrl}
                        onChange={(e) => setBadgeForm({ ...badgeForm, badgeIconUrl: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div className="modal-footer border-top py-2.5">
                  <button type="button" className="btn btn-light" onClick={() => setModalOpen(false)}>
                    Hủy
                  </button>
                  <button type="submit" className="btn btn-primary px-4 fw-semibold">
                    Lưu Thay Đổi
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

export default AdminBadges;
