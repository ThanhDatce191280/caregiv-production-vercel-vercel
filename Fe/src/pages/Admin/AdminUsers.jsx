import React, { useState, useEffect } from "react";
import { api } from "../../utils/api";
import toast from "../../utils/toast";
import { AdminSearchFilterBar } from "../../components/shared/AdminSearchFilterBar";
import { Pagination } from "../../components/shared/Pagination";

export function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortFilter, setSortFilter] = useState("NEWEST");
  const [viewingUser, setViewingUser] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [activeMenuId, setActiveMenuId] = useState(null);

  // New user creation modal state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    role: "CUSTOMER",
  });
  const [createErrors, setCreateErrors] = useState({});
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/admin/users?size=100");
      const list = res?.content || (Array.isArray(res) ? res : []);
      const mapped = list.map((u) => ({
        ...u,
        phone: u.phoneNumber || u.phone || "Chưa cập nhật",
        avatarUrl: u.avatarUrl || null,
      }));
      setUsers(mapped);
    } catch (e) {
      console.error("Lỗi tải danh sách người dùng:", e);
      toast.error("Không thể tải danh sách tài khoản.");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (user) => {
    try {
      await api.patch(`/api/admin/users/${user.id}/toggle-status`);
      toast.success(`Đã cập nhật trạng thái tài khoản ${user.fullName}.`, {
        duration: 1500,
      });
      await fetchUsers();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.message ||
          "Lỗi thay đổi trạng thái tài khoản.",
        { duration: 1500 },
      );
    }
  };

  const handleSaveEditUser = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      await api.put(`/api/admin/users/${editingUser.id}`, {
        fullName: editingUser.fullName,
        phone: editingUser.phone,
        role: editingUser.role,
        status: editingUser.status,
      });
      toast.success(
        `Cập nhật thông tin tài khoản ${editingUser.fullName} thành công!`,
        { duration: 1500 },
      );
      setEditingUser(null);
      await fetchUsers();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.message ||
          "Lỗi cập nhật người dùng.",
      );
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreateErrors({});

    const errors = {};
    if (!createForm.fullName.trim()) {
      errors.fullName = "Họ và tên không được để trống.";
    }
    if (!createForm.email.trim()) {
      errors.email = "Email không được để trống.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createForm.email.trim())) {
      errors.email = "Định dạng email không hợp lệ.";
    }
    if (!createForm.phone.trim()) {
      errors.phone = "Số điện thoại không được để trống.";
    } else if (
      !/^(0[3|5|7|8|9])[0-9]{8}$/.test(
        createForm.phone.trim().replaceAll(" ", ""),
      )
    ) {
      errors.phone =
        "Số điện thoại phải gồm 10 chữ số hợp lệ (bắt đầu bằng 03, 05, 07, 08, 09).";
    }
    if (createForm.role !== "CUSTOMER" && createForm.role !== "SUB_ADMIN") {
      errors.role =
        "Chỉ được phép tạo tài khoản Người dùng (CUSTOMER) hoặc Quản trị viên phụ (SUB_ADMIN).";
    }

    if (Object.keys(errors).length > 0) {
      setCreateErrors(errors);
      const firstErr = Object.values(errors)[0];
      toast.error(firstErr);
      return;
    }

    try {
      setCreating(true);
      await api.post("/api/admin/users", {
        fullName: createForm.fullName.trim(),
        email: createForm.email.trim().toLowerCase(),
        phone: createForm.phone.trim().replaceAll(" ", ""),
        role: createForm.role,
        status: "ACTIVE",
      });
      toast.success(
        `Đã tạo tài khoản cho ${createForm.fullName} thành công! Mật khẩu tự động sinh và gửi qua email.`,
        { duration: 2500 },
      );
      setCreateModalOpen(false);
      setCreateForm({
        fullName: "",
        email: "",
        phone: "",
        role: "CUSTOMER",
      });
      await fetchUsers();
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || "Lỗi tạo tài khoản mới.",
      );
    } finally {
      setCreating(false);
    }
  };

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Instant filter & sort
  const filtered = users
    .filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (statusFilter === "ACTIVE" && u.status !== "ACTIVE") return false;
      if (
        statusFilter === "INACTIVE" &&
        u.status !== "INACTIVE" &&
        u.status !== "PENDING"
      )
        return false;
      if (
        statusFilter === "BLOCKED" &&
        u.status !== "LOCKED" &&
        u.status !== "BLOCKED" &&
        u.status !== "DISABLED"
      )
        return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchName = u.fullName && u.fullName.toLowerCase().includes(q);
        const matchEmail = u.email && u.email.toLowerCase().includes(q);
        const matchPhone = u.phone && u.phone.includes(q);
        if (!matchName && !matchEmail && !matchPhone) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortFilter === "NAME")
        return (a.fullName || "").localeCompare(b.fullName || "");
      if (sortFilter === "OLDEST")
        return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.status === "ACTIVE").length;
  const inactiveUsers = users.filter(
    (u) => u.status === "INACTIVE" || u.status === "PENDING",
  ).length;
  const blockedUsers = users.filter(
    (u) =>
      u.status === "LOCKED" ||
      u.status === "BLOCKED" ||
      u.status === "DISABLED",
  ).length;

  const paginatedUsers = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  return (
    <div
      className="bg-light min-vh-100 pb-5"
      onClick={() => setActiveMenuId(null)}
    >
      <div className="container mw-1685 pt-3">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4 bg-white p-4 rounded-4 shadow-sm">
          <div>
            <span className="text-primary fw-semibold small text-uppercase letter-spacing-1">
              Quản trị người dùng & Phân quyền
            </span>
            <h3 className="fw-bold mb-1">
              Danh Sách Tài Khoản Khách Hàng, Hộ Lý & Quản Trị
            </h3>
            <p className="text-muted small mb-0">
              Kiểm soát thông tin, phân quyền và khóa/mở khóa tài khoản thành
              viên hệ thống CareGiv.
            </p>
          </div>
          <div className="d-flex align-items-center gap-2">
            <button
              className="btn btn-primary btn-sm rounded-pill px-3 py-2 fw-semibold shadow-sm d-flex align-items-center gap-1"
              onClick={() => setCreateModalOpen(true)}
            >
              <i className="ti ti-user-plus"></i> Tạo Tài Khoản Mới
            </button>
          </div>
        </div>

        {/* 4 Stat Cards hiển thị tổng quan tài khoản (Chỉ hiển thị, không lọc) */}
        <div className="row g-3 mb-4">
          <div className="col-6 col-md-3">
            <div className="bg-white p-3 rounded-4 shadow-sm border border-light-subtle">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div
                    className="text-secondary small fw-bold text-uppercase letter-spacing-1 mb-1"
                    style={{ fontSize: "11px" }}
                  >
                    TỔNG TÀI KHOẢN
                  </div>
                  <div className="fs-3 fw-bold text-dark">{totalUsers}</div>
                </div>
                <div
                  className="rounded-3 d-flex align-items-center justify-content-center"
                  style={{
                    width: "44px",
                    height: "44px",
                    backgroundColor: "#fee2e2",
                    color: "#ef4444",
                  }}
                >
                  <i className="ti ti-users fs-4"></i>
                </div>
              </div>
            </div>
          </div>

          <div className="col-6 col-md-3">
            <div className="bg-white p-3 rounded-4 shadow-sm border border-light-subtle">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div
                    className="text-secondary small fw-bold text-uppercase letter-spacing-1 mb-1"
                    style={{ fontSize: "11px" }}
                  >
                    ĐANG HOẠT ĐỘNG
                  </div>
                  <div className="fs-3 fw-bold text-success">{activeUsers}</div>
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
                  <i className="ti ti-circle-check fs-4"></i>
                </div>
              </div>
            </div>
          </div>

          <div className="col-6 col-md-3">
            <div className="bg-white p-3 rounded-4 shadow-sm border border-light-subtle">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div
                    className="text-secondary small fw-bold text-uppercase letter-spacing-1 mb-1"
                    style={{ fontSize: "11px" }}
                  >
                    TẠM DỪNG / CHỜ DUYỆT
                  </div>
                  <div className="fs-3 fw-bold text-warning">{inactiveUsers}</div>
                </div>
                <div
                  className="rounded-3 d-flex align-items-center justify-content-center"
                  style={{
                    width: "44px",
                    height: "44px",
                    backgroundColor: "#fef3c7",
                    color: "#d97706",
                  }}
                >
                  <i className="ti ti-player-pause fs-4"></i>
                </div>
              </div>
            </div>
          </div>

          <div className="col-6 col-md-3">
            <div className="bg-white p-3 rounded-4 shadow-sm border border-light-subtle">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div
                    className="text-secondary small fw-bold text-uppercase letter-spacing-1 mb-1"
                    style={{ fontSize: "11px" }}
                  >
                    BỊ KHÓA
                  </div>
                  <div className="fs-3 fw-bold text-danger">{blockedUsers}</div>
                </div>
                <div
                  className="rounded-3 d-flex align-items-center justify-content-center"
                  style={{
                    width: "44px",
                    height: "44px",
                    backgroundColor: "#fee2e2",
                    color: "#dc2626",
                  }}
                >
                  <i className="ti ti-ban fs-4"></i>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Thanh tìm kiếm & Bộ lọc (100% Tiếng Việt) */}
        <AdminSearchFilterBar
          placeholder="Tìm kiếm theo họ tên, email hoặc số điện thoại..."
          searchValue={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            setCurrentPage(1);
          }}
          filters={[
            {
              value: statusFilter,
              onChange: (val) => {
                setStatusFilter(val);
                setCurrentPage(1);
              },
              minWidth: "165px",
              options: [
                { value: "ALL", label: "Tất cả trạng thái" },
                { value: "ACTIVE", label: "Đang hoạt động" },
                { value: "INACTIVE", label: "Tạm dừng" },
                { value: "BLOCKED", label: "Bị khóa" },
              ],
            },
            {
              value: roleFilter,
              onChange: (val) => {
                setRoleFilter(val);
                setCurrentPage(1);
              },
              minWidth: "165px",
              options: [
                { value: "ALL", label: "Tất cả vai trò" },
                { value: "CUSTOMER", label: "Khách hàng" },
                { value: "CAREGIVER", label: "Hộ lý Y Dược" },
                { value: "ADMIN", label: "Quản trị viên" },
                { value: "SUB_ADMIN", label: "Quản trị viên phụ" },
              ],
            },
            {
              value: sortFilter,
              onChange: (val) => {
                setSortFilter(val);
                setCurrentPage(1);
              },
              minWidth: "160px",
              options: [
                { value: "NEWEST", label: "Mới nhất trước" },
                { value: "OLDEST", label: "Cũ nhất trước" },
                { value: "NAME", label: "Tên A-Z" },
              ],
            },
          ]}
          extraRight={
            <div className="d-flex align-items-center gap-2">
              {(searchQuery ||
                roleFilter !== "ALL" ||
                statusFilter !== "ALL" ||
                sortFilter !== "NEWEST") && (
                <button
                  type="button"
                  className="btn btn-sm btn-light rounded-pill px-3 text-muted py-1"
                  onClick={() => {
                    setSearchQuery("");
                    setRoleFilter("ALL");
                    setStatusFilter("ALL");
                    setSortFilter("NEWEST");
                    setCurrentPage(1);
                  }}
                >
                  <i className="ti ti-x me-1"></i> Xóa lọc
                </button>
              )}
              <span className="small text-muted d-none d-sm-inline">
                Tổng số: <strong>{filtered.length}</strong> kết quả
              </span>
            </div>
          }
        />

        {/* Users Table */}
        <div className="bg-white rounded-4 shadow-sm p-4">
          <div className="table-responsive">
            <table className="table align-middle table-hover">
              <thead className="table-light small">
                <tr>
                  <th>THÀNH VIÊN</th>
                  <th>LIÊN HỆ</th>
                  <th>VAI TRÒ</th>
                  <th>TRẠNG THÁI</th>
                  <th>NGÀY THAM GIA</th>
                  <th className="text-end">THAO TÁC</th>
                </tr>
              </thead>
              <tbody className="small">
                {paginatedUsers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-5 text-muted">
                      <i className="ti ti-users-minus fs-1 d-block mb-2 text-secondary"></i>
                      Không tìm thấy người dùng nào phù hợp với điều kiện tìm
                      kiếm.
                    </td>
                  </tr>
                ) : (
                  paginatedUsers.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div className="d-flex align-items-center gap-3">
                          <div
                            className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold overflow-hidden shadow-sm flex-shrink-0 position-relative"
                            style={{
                              width: 38,
                              height: 38,
                              background:
                                u.role === "ADMIN" || u.role === "SUB_ADMIN"
                                  ? "linear-gradient(135deg, #dc2626 0%, #ef4444 100%)"
                                  : u.role === "CAREGIVER"
                                    ? "linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)"
                                    : "linear-gradient(135deg, #068075 0%, #10b981 100%)",
                            }}
                          >
                            <span
                              style={{ fontSize: "14px", userSelect: "none" }}
                            >
                              {u.fullName
                                ? u.fullName.charAt(0).toUpperCase()
                                : "U"}
                            </span>
                            {u.avatarUrl && (
                              <img
                                src={u.avatarUrl}
                                alt={u.fullName}
                                className="position-absolute top-0 start-0 w-100 h-100 object-fit-cover"
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                }}
                              />
                            )}
                          </div>
                          <div>
                            <div className="fw-semibold text-dark">
                              {u.fullName}
                            </div>
                            <div className="text-muted small">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="text-dark font-monospace">
                          {u.phone || "Chưa có SĐT"}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge rounded-pill px-3 py-1 ${
                            u.role === "ADMIN"
                              ? "bg-danger-subtle text-danger"
                              : u.role === "SUB_ADMIN"
                                ? "bg-warning-subtle text-warning"
                                : u.role === "CAREGIVER"
                                  ? "bg-info-subtle text-info"
                                  : "bg-primary-subtle text-primary"
                          }`}
                        >
                          {u.role === "ADMIN" && "Quản trị viên"}
                          {u.role === "SUB_ADMIN" && "Quản trị viên phụ"}
                          {u.role === "CAREGIVER" && "Hộ lý Y Dược"}
                          {u.role === "CUSTOMER" && "Khách hàng"}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge rounded-pill px-3 py-1 ${
                            u.status === "ACTIVE"
                              ? "bg-success-subtle text-success"
                              : u.status === "INACTIVE" || u.status === "PENDING"
                                ? "bg-warning-subtle text-warning"
                                : "bg-danger-subtle text-danger"
                          }`}
                        >
                          {u.status === "ACTIVE"
                            ? "Hoạt động"
                            : u.status === "INACTIVE" || u.status === "PENDING"
                              ? "Tạm dừng"
                              : "Bị khóa"}
                        </span>
                      </td>
                      <td className="text-muted">{u.createdAt}</td>
                      <td className="text-end">
                        <div className="d-flex align-items-center justify-content-end gap-1">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-info rounded-circle"
                            style={{
                              width: "32px",
                              height: "32px",
                              padding: 0,
                            }}
                            onClick={() => setViewingUser(u)}
                            title="Xem chi tiết"
                          >
                            <i className="ti ti-eye"></i>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary rounded-circle"
                            style={{
                              width: "32px",
                              height: "32px",
                              padding: 0,
                            }}
                            onClick={() => setEditingUser({ ...u })}
                            title="Chỉnh sửa"
                          >
                            <i className="ti ti-edit"></i>
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm rounded-circle ${
                              u.status === "ACTIVE"
                                ? "btn-outline-danger"
                                : "btn-outline-success"
                            }`}
                            style={{
                              width: "32px",
                              height: "32px",
                              padding: 0,
                            }}
                            onClick={() => handleToggleStatus(u)}
                            title={
                              u.status === "ACTIVE"
                                ? "Khóa tài khoản"
                                : "Mở khóa tài khoản"
                            }
                          >
                            <i
                              className={
                                u.status === "ACTIVE"
                                  ? "ti ti-lock"
                                  : "ti ti-lock-open"
                              }
                            ></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Phân trang khi có từ 10 bản ghi trở lên */}
          <Pagination
            currentPage={currentPage}
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>

      {/* COMPACT MODAL: VIEW USER */}
      {viewingUser && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10600 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-md">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header py-2.5 px-3 border-0 border-bottom bg-light">
                <h6 className="modal-title fw-bold text-dark mb-0">
                  <i className="ti ti-user-check me-2 text-primary"></i>
                  Chi Tiết Hồ Sơ Tài Khoản
                </h6>
                <button
                  type="button"
                  className="btn-close btn-sm"
                  onClick={() => setViewingUser(null)}
                ></button>
              </div>
              <div
                className="modal-body p-3"
                style={{ maxHeight: "75vh", overflowY: "auto" }}
              >
                <div className="d-flex align-items-center gap-3 mb-3 p-2.5 bg-light rounded-3">
                  <div
                    className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold fs-5 overflow-hidden shadow-sm position-relative flex-shrink-0"
                    style={{
                      width: 48,
                      height: 48,
                      background:
                        viewingUser.role === "ADMIN"
                          ? "linear-gradient(135deg, #dc2626 0%, #ef4444 100%)"
                          : viewingUser.role === "CAREGIVER"
                            ? "linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)"
                            : "linear-gradient(135deg, #068075 0%, #10b981 100%)",
                    }}
                  >
                    <span style={{ userSelect: "none" }}>
                      {viewingUser.fullName
                        ? viewingUser.fullName.charAt(0).toUpperCase()
                        : "U"}
                    </span>
                    {viewingUser.avatarUrl && (
                      <img
                        src={viewingUser.avatarUrl}
                        alt={viewingUser.fullName}
                        className="position-absolute top-0 start-0 w-100 h-100 object-fit-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    )}
                  </div>
                  <div>
                    <h6 className="fw-bold mb-0 text-dark">
                      {viewingUser.fullName}
                    </h6>
                    <span className="small text-muted">
                      {viewingUser.email}
                    </span>
                  </div>
                </div>

                <div className="row g-2 small">
                  <div className="col-6 p-2 bg-light rounded-3">
                    <span className="text-secondary d-block">
                      Số điện thoại:
                    </span>
                    <strong className="text-dark">
                      {viewingUser.phone || "Chưa cập nhật"}
                    </strong>
                  </div>
                  <div className="col-6 p-2 bg-light rounded-3">
                    <span className="text-secondary d-block">
                      Vai trò hệ thống:
                    </span>
                    <span className="badge bg-primary rounded-pill px-2.5 py-1">
                      {viewingUser.role}
                    </span>
                  </div>
                  <div className="col-6 p-2 bg-light rounded-3">
                    <span className="text-secondary d-block">
                      Trạng thái tài khoản:
                    </span>
                    <span
                      className={`badge rounded-pill px-2.5 py-1 ${
                        viewingUser.status === "ACTIVE"
                          ? "bg-success"
                          : "bg-danger"
                      }`}
                    >
                      {viewingUser.status === "ACTIVE"
                        ? "Hoạt động"
                        : "Bị khóa"}
                    </span>
                  </div>
                  <div className="col-6 p-2 bg-light rounded-3">
                    <span className="text-secondary d-block">
                      Ngày đăng ký:
                    </span>
                    <strong className="text-dark">
                      {viewingUser.createdAt}
                    </strong>
                  </div>
                </div>
              </div>
              <div className="modal-footer py-2 px-3 border-0 border-top bg-light rounded-bottom-4">
                <button
                  type="button"
                  className="btn btn-sm btn-secondary rounded-pill px-4"
                  onClick={() => setViewingUser(null)}
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COMPACT MODAL: EDIT USER */}
      {editingUser && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10600 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-md">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header py-2.5 px-3 border-0 border-bottom bg-light">
                <h6 className="modal-title fw-bold text-dark mb-0">
                  <i className="ti ti-edit me-2 text-primary"></i>
                  Cập Nhật Thông Tin Tài Khoản
                </h6>
                <button
                  type="button"
                  className="btn-close btn-sm"
                  onClick={() => setEditingUser(null)}
                ></button>
              </div>
              <form onSubmit={handleSaveEditUser}>
                <div
                  className="modal-body p-3"
                  style={{ maxHeight: "75vh", overflowY: "auto" }}
                >
                  <div className="row g-2 mb-2.5">
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-bold small mb-1">
                        Họ và tên *
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3"
                        value={editingUser.fullName}
                        onChange={(e) =>
                          setEditingUser({
                            ...editingUser,
                            fullName: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-bold small mb-1">
                        Số điện thoại
                      </label>
                      <input
                        type="tel"
                        className="form-control form-control-sm rounded-3"
                        value={editingUser.phone}
                        onChange={(e) =>
                          setEditingUser({
                            ...editingUser,
                            phone: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="row g-2 mb-2.5">
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-bold small mb-1">
                        Địa chỉ Email
                      </label>
                      <input
                        type="email"
                        className="form-control form-control-sm rounded-3 bg-light"
                        value={editingUser.email}
                        disabled
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-bold small mb-1">
                        Phân quyền vai trò
                      </label>
                      <select
                        className="form-select form-select-sm rounded-3"
                        style={{ height: "60px" }}
                        value={editingUser.role}
                        onChange={(e) =>
                          setEditingUser({
                            ...editingUser,
                            role: e.target.value,
                          })
                        }
                      >
                        <option value="CUSTOMER">Khách hàng</option>
                        <option value="CAREGIVER">Hộ lý</option>
                        <option value="ADMIN">Quản trị viên</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="modal-footer py-2 px-3 border-0 border-top bg-light rounded-bottom-4">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setEditingUser(null)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary rounded-pill px-4"
                  >
                    Lưu Thay Đổi
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: TẠO TÀI KHOẢN MỚI (CHỈ CUSTOMER HOẶC SUB_ADMIN) */}
      {createModalOpen && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10500 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-md">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header py-2.5 px-3 border-0 border-bottom bg-light">
                <h6 className="modal-title fw-bold text-dark mb-0">
                  <i className="ti ti-user-plus me-1.5 text-primary"></i>
                  Tạo Tài Khoản Người Dùng Mới
                </h6>
                <button
                  type="button"
                  className="btn-close btn-sm"
                  onClick={() => setCreateModalOpen(false)}
                ></button>
              </div>
              <form onSubmit={handleCreateUser}>
                <div
                  className="modal-body p-3"
                  style={{ maxHeight: "75vh", overflowY: "auto" }}
                >
                  <div className="alert alert-info py-2 px-3 small rounded-3 mb-3 border-0 bg-info-subtle text-info-emphasis d-flex align-items-start gap-2">
                    <i className="ti ti-info-circle fs-5 mt-0.5 text-info"></i>
                    <div>
                      Hệ thống sẽ{" "}
                      <strong>tự động tạo mật khẩu mạnh ngẫu nhiên</strong> (gồm
                      12 ký tự: chữ hoa, chữ thường, số và ký tự đặc biệt) và
                      gửi thông tin đăng nhập (Email / SĐT + Mật khẩu) trực tiếp
                      về Email người dùng.
                    </div>
                  </div>

                  <div className="row g-2 mb-2.5">
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-bold small mb-1">
                        Họ và tên *
                      </label>
                      <input
                        type="text"
                        className={`form-control form-control-sm rounded-3 ${createErrors.fullName ? "is-invalid" : ""}`}
                        placeholder="VD: Nguyễn Văn An"
                        value={createForm.fullName}
                        onChange={(e) =>
                          setCreateForm({
                            ...createForm,
                            fullName: e.target.value,
                          })
                        }
                      />
                      {createErrors.fullName && (
                        <div className="invalid-feedback">
                          {createErrors.fullName}
                        </div>
                      )}
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label fw-bold small mb-1">
                        Số điện thoại *
                      </label>
                      <input
                        type="tel"
                        className={`form-control form-control-sm rounded-3 ${createErrors.phone ? "is-invalid" : ""}`}
                        placeholder="VD: 0912345678"
                        value={createForm.phone}
                        onChange={(e) =>
                          setCreateForm({
                            ...createForm,
                            phone: e.target.value,
                          })
                        }
                      />
                      {createErrors.phone && (
                        <div className="invalid-feedback">
                          {createErrors.phone}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="row g-2 mb-2.5">
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-bold small mb-1">
                        Địa chỉ Email *
                      </label>
                      <input
                        type="email"
                        className={`form-control form-control-sm rounded-3 ${createErrors.email ? "is-invalid" : ""}`}
                        placeholder="VD: user@example.com"
                        value={createForm.email}
                        onChange={(e) =>
                          setCreateForm({
                            ...createForm,
                            email: e.target.value,
                          })
                        }
                      />
                      {createErrors.email && (
                        <div className="invalid-feedback">
                          {createErrors.email}
                        </div>
                      )}
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label fw-bold small mb-1">
                        Vai trò tài khoản *
                      </label>
                      <select
                        className={`form-select form-select-sm rounded-3 ${createErrors.role ? "is-invalid" : ""}`}
                        style={{ height: "60px" }}
                        value={createForm.role}
                        onChange={(e) =>
                          setCreateForm({ ...createForm, role: e.target.value })
                        }
                      >
                        <option value="CUSTOMER">Khách hàng (CUSTOMER)</option>
                        <option value="SUB_ADMIN">
                          Quản trị viên phụ (SUB_ADMIN)
                        </option>
                      </select>
                      {createErrors.role && (
                        <div className="invalid-feedback">
                          {createErrors.role}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="modal-footer py-2 px-3 border-0 border-top bg-light rounded-bottom-4">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setCreateModalOpen(false)}
                    disabled={creating}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary rounded-pill px-4 d-flex align-items-center gap-1"
                    disabled={creating}
                  >
                    {creating && (
                      <span className="spinner-border spinner-border-sm"></span>
                    )}
                    Tạo Tài Khoản & Gửi Email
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

export default AdminUsers;
