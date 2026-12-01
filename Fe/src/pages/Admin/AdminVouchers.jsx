import React, { useState, useEffect } from "react";
import toast from "../../utils/toast";
import { validateVoucherForm } from "../../utils/validation";
import { adminService } from "../../services/adminService";
import { AdminSearchFilterBar } from "../../components/shared/AdminSearchFilterBar";
import { Pagination } from "../../components/shared/Pagination";

export function AdminVouchers() {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(false);

  // Search & Filter State
  const [searchCode, setSearchCode] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    code: "",
    discountType: "FIXED_AMOUNT",
    discountValue: "50000",
    minOrderValue: "200000",
    maxDiscountValue: "100000",
    validFrom: new Date().toISOString().split("T")[0],
    validTo: "2026-12-31",
    usageLimit: "100",
    description: "",
  });
  const [errors, setErrors] = useState({});

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState(null);

  useEffect(() => {
    fetchVouchers();
  }, []);

  const fetchVouchers = async () => {
    try {
      setLoading(true);
      const res = await adminService.getVouchers();
      const list = res?.content || (Array.isArray(res) ? res : []);
      const normalized = list.map((v) => ({
        ...v,
        active: v.isActive ?? v.active ?? true,
        validFrom: v.startDate
          ? typeof v.startDate === "string"
            ? v.startDate.split("T")[0]
            : v.startDate
          : v.validFrom,
        validTo: v.endDate
          ? typeof v.endDate === "string"
            ? v.endDate.split("T")[0]
            : v.endDate
          : v.validTo,
        usageLimit: v.totalUsageLimit ?? v.usageLimit,
        usageCount: v.usedCount ?? v.usageCount ?? 0,
        minOrderValue: v.minOrderAmount ?? v.minOrderValue ?? 0,
        maxDiscountValue: v.maxDiscountAmount ?? v.maxDiscountValue ?? null,
      }));
      setVouchers(normalized);
    } catch (e) {
      console.error("Lỗi tải danh sách voucher:", e);
      toast.error("Không thể tải danh sách voucher từ máy chủ.");
    } finally {
      setLoading(false);
    }
  };

  const getVoucherStatus = (v) => {
    const isActive = v.isActive ?? v.active;
    if (!isActive) {
      return { key: "PAUSED", label: "Tạm dừng", badgeClass: "bg-secondary text-white" };
    }
    const todayStr = new Date().toISOString().split("T")[0];
    const startDateStr = v.validFrom;
    const endDateStr = v.validTo;

    if (startDateStr && todayStr < startDateStr) {
      return { key: "UPCOMING", label: "Sắp diễn ra", badgeClass: "bg-info text-dark fw-semibold" };
    }
    if (endDateStr && todayStr > endDateStr) {
      return { key: "EXPIRED", label: "Đã hết hạn", badgeClass: "bg-danger text-white fw-semibold" };
    }
    return { key: "ACTIVE", label: "Đang diễn ra", badgeClass: "bg-success text-white fw-semibold" };
  };

  const handleCreateVoucher = async (e) => {
    e.preventDefault();
    setErrors({});

    const validation = validateVoucherForm(formData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      const firstError = Object.values(validation.errors)[0];
      toast.error(firstError || "Vui lòng kiểm tra lại thông tin voucher.");
      return;
    }

    try {
      const payload = {
        code: formData.code.trim().toUpperCase(),
        description: formData.description?.trim() || `Mã giảm giá ${formData.code.trim().toUpperCase()}`,
        discountType: formData.discountType,
        discountValue: Number(formData.discountValue),
        minOrderAmount: Number(formData.minOrderValue || 0),
        maxDiscountAmount:
          formData.discountType === "PERCENTAGE"
            ? Number(formData.maxDiscountValue || 0)
            : null,
        totalUsageLimit: Number(formData.usageLimit || 100),
        startDate: formData.validFrom,
        endDate: formData.validTo,
      };

      await adminService.createVoucher(payload);
      toast.success(`Tạo mã ưu đãi ${payload.code} thành công!`);
      setModalOpen(false);
      setFormData({
        code: "",
        discountType: "FIXED_AMOUNT",
        discountValue: "50000",
        minOrderValue: "200000",
        maxDiscountValue: "100000",
        validFrom: new Date().toISOString().split("T")[0],
        validTo: "2026-12-31",
        usageLimit: "100",
        description: "",
      });
      await fetchVouchers();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Lỗi tạo voucher.";
      toast.error(msg);
    }
  };

  const handleToggleActive = async (id) => {
    try {
      await adminService.toggleVoucherStatus(id);
      toast.success("Thay đổi trạng thái voucher thành công!");
      await fetchVouchers();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Lỗi cập nhật trạng thái voucher.");
    }
  };

  const handleDeleteVoucher = async (v) => {
    if ((v.usageCount || 0) > 0) {
      toast.error("Voucher đã có lượt sử dụng, không được phép xóa (chỉ có thể tạm dừng).");
      return;
    }
    if (!window.confirm(`Bạn có chắc chắn muốn xóa mã voucher ${v.code}?`)) {
      return;
    }
    try {
      await adminService.deleteVoucher(v.id);
      toast.success(`Đã xóa voucher ${v.code} thành công!`);
      await fetchVouchers();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Lỗi xóa voucher.");
    }
  };

  const handleOpenEdit = (voucher) => {
    setEditingVoucher({ ...voucher });
    setEditModalOpen(true);
  };

  const handleUpdateVoucher = async (e) => {
    e.preventDefault();
    if (!editingVoucher) return;

    try {
      const payload = {
        code: editingVoucher.code,
        description: editingVoucher.description || `Mã voucher ${editingVoucher.code}`,
        discountType: editingVoucher.discountType,
        discountValue: Number(editingVoucher.discountValue),
        minOrderAmount: Number(editingVoucher.minOrderValue || 0),
        maxDiscountAmount:
          editingVoucher.discountType === "PERCENTAGE"
            ? Number(editingVoucher.maxDiscountValue || 0)
            : null,
        totalUsageLimit: Number(editingVoucher.usageLimit || 100),
        startDate: editingVoucher.validFrom,
        endDate: editingVoucher.validTo,
      };

      await adminService.updateVoucher(editingVoucher.id, payload);
      toast.success(`Cập nhật voucher ${editingVoucher.code} thành công!`);
      setEditModalOpen(false);
      setEditingVoucher(null);
      await fetchVouchers();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Lỗi cập nhật voucher.");
    }
  };

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Overview stats counts
  const totalVouchers = vouchers.length;
  const activeVouchers = vouchers.filter(
    (v) => getVoucherStatus(v).key === "ACTIVE",
  ).length;
  const upcomingVouchers = vouchers.filter(
    (v) => getVoucherStatus(v).key === "UPCOMING",
  ).length;
  const expiredOrPausedVouchers = vouchers.filter((v) => {
    const k = getVoucherStatus(v).key;
    return k === "EXPIRED" || k === "PAUSED";
  }).length;

  // Filter vouchers based on search, type, and specific status
  const filteredVouchers = vouchers.filter((v) => {
    if (typeFilter !== "ALL" && v.discountType !== typeFilter) return false;

    if (statusFilter !== "ALL") {
      const stat = getVoucherStatus(v);
      if (statusFilter === "EXPIRED_OR_PAUSED") {
        if (stat.key !== "EXPIRED" && stat.key !== "PAUSED") return false;
      } else if (stat.key !== statusFilter) {
        return false;
      }
    }

    if (searchCode.trim()) {
      const q = searchCode.trim().toLowerCase();
      if (!v.code || !v.code.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const paginatedVouchers = filteredVouchers.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  return (
    <div className="bg-light min-vh-100 pb-5">
      <div className="container mw-1685 pt-3">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4 bg-white p-4 rounded-4 shadow-sm">
          <div>
            <span className="text-primary fw-semibold small text-uppercase letter-spacing-1">
              Chiến dịch khuyến mại & Voucher
            </span>
            <h3 className="fw-bold mb-1">
              Quản Lý Mã Giảm Giá & Ưu Đãi Dịch Vụ
            </h3>
            <p className="text-muted small mb-0">
              Thiết lập mã giảm giá theo phần trăm hoặc số tiền cố định, giới hạn đơn hàng và thời hạn sử dụng.
            </p>
          </div>
          <button
            className="btn btn-primary btn-sm rounded-pill px-3 py-2 fw-semibold shadow-sm d-flex align-items-center gap-1"
            onClick={() => setModalOpen(true)}
          >
            <i className="ti ti-plus"></i> Tạo Mã Voucher Mới
          </button>
        </div>

        {/* 4 Cards Hiển Thị Tổng Quan (Overview Stats - Chỉ hiển thị, không lọc) */}
        <div className="row g-3 mb-4">
          <div className="col-6 col-md-3">
            <div className="bg-white p-3 rounded-4 shadow-sm border border-light-subtle">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div
                    className="text-secondary small fw-bold text-uppercase letter-spacing-1 mb-1"
                    style={{ fontSize: "11px" }}
                  >
                    TỔNG SỐ VOUCHER
                  </div>
                  <div className="fs-3 fw-bold text-dark">{totalVouchers}</div>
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
                  <i className="ti ti-ticket fs-4"></i>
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
                    ĐANG HIỆU LỰC
                  </div>
                  <div className="fs-3 fw-bold text-success">{activeVouchers}</div>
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
                    SẮP DIỄN RA
                  </div>
                  <div className="fs-3 fw-bold text-info">{upcomingVouchers}</div>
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
                  <i className="ti ti-calendar-time fs-4"></i>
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
                    HẾT HẠN / TẠM DỪNG
                  </div>
                  <div className="fs-3 fw-bold text-warning">{expiredOrPausedVouchers}</div>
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
                  <i className="ti ti-clock-x fs-4"></i>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Unified Seamless Search & Filter Bar */}
        <AdminSearchFilterBar
          placeholder="Tìm theo mã voucher (VD: CAREGIV50)..."
          searchValue={searchCode}
          onSearchChange={(val) => {
            setSearchCode(val);
            setCurrentPage(1);
          }}
          filters={[
            {
              value: typeFilter,
              onChange: (val) => {
                setTypeFilter(val);
                setCurrentPage(1);
              },
              minWidth: '180px',
              options: [
                { value: 'ALL', label: 'Tất cả hình thức giảm' },
                { value: 'FIXED_AMOUNT', label: 'Số tiền cố định (đ)' },
                { value: 'PERCENTAGE', label: 'Phần trăm (%)' },
              ],
            },
            {
              value: statusFilter,
              onChange: (val) => {
                setStatusFilter(val);
                setCurrentPage(1);
              },
              minWidth: '160px',
              options: [
                { value: 'ALL', label: 'Tất cả trạng thái' },
                { value: 'ACTIVE', label: 'Đang diễn ra' },
                { value: 'UPCOMING', label: 'Sắp diễn ra' },
                { value: 'EXPIRED', label: 'Đã hết hạn' },
                { value: 'PAUSED', label: 'Đã tạm dừng' },
              ],
            },
          ]}
          extraRight={
            <div className="d-flex align-items-center gap-2">
              {(searchCode || typeFilter !== "ALL" || statusFilter !== "ALL") && (
                <button
                  type="button"
                  className="btn btn-sm btn-light rounded-pill px-3 text-muted py-1"
                  onClick={() => {
                    setSearchCode("");
                    setTypeFilter("ALL");
                    setStatusFilter("ALL");
                    setCurrentPage(1);
                  }}
                >
                  <i className="ti ti-x me-1"></i> Xóa lọc
                </button>
              )}
              <span className="small text-muted d-none d-sm-inline">
                Tổng số: <strong>{filteredVouchers.length}</strong> voucher
              </span>
            </div>
          }
        />

        {/* Table of vouchers */}
        <div className="bg-white rounded-4 shadow-sm p-4">
          <div className="table-responsive">
            <table className="table align-middle table-hover">
              <thead className="table-light small">
                <tr>
                  <th>MÃ VOUCHER</th>
                  <th>LOẠI GIẢM</th>
                  <th>GIÁ TRỊ GIẢM</th>
                  <th>ĐƠN TỐI THIỂU</th>
                  <th>LƯỢT DÙNG</th>
                  <th>HẠN DÙNG</th>
                  <th>TRẠNG THÁI</th>
                  <th className="text-end">THAO TÁC</th>
                </tr>
              </thead>
              <tbody className="small">
                {paginatedVouchers.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center py-5 text-muted">
                      <i className="ti ti-ticket-off fs-1 d-block mb-2 text-secondary"></i>
                      Không tìm thấy mã giảm giá nào phù hợp.
                    </td>
                  </tr>
                ) : (
                  paginatedVouchers.map((v) => {
                    const stat = getVoucherStatus(v);
                    return (
                      <tr key={v.id}>
                        <td>
                          <span className="badge bg-primary fs-6 px-3 py-1 font-monospace">
                            {v.code}
                          </span>
                        </td>
                        <td>
                          {v.discountType === "PERCENTAGE"
                            ? "Phần trăm (%)"
                            : "Số tiền cố định (đ)"}
                        </td>
                        <td className="fw-bold text-success font-monospace">
                          {v.discountType === "PERCENTAGE"
                            ? `${v.discountValue}%${v.maxDiscountValue ? ` (tối đa ${Number(v.maxDiscountValue).toLocaleString("vi-VN")} đ)` : ""}`
                            : `${Number(v.discountValue).toLocaleString("vi-VN")} đ`}
                        </td>
                        <td>
                          {Number(v.minOrderValue || 0).toLocaleString("vi-VN")} đ
                        </td>
                        <td>
                          {v.usageCount} / {v.usageLimit || "∞"}
                        </td>
                        <td>
                          {v.validFrom} &rarr; {v.validTo}
                        </td>
                        <td>
                          <span className={`badge rounded-pill ${stat.badgeClass}`}>
                            {stat.label}
                          </span>
                        </td>
                        <td className="text-end">
                          <div className="d-flex align-items-center justify-content-end gap-1">
                            <button
                              className="btn btn-sm btn-outline-primary rounded-circle"
                              style={{ width: "32px", height: "32px", padding: 0 }}
                              onClick={() => handleOpenEdit(v)}
                              title="Chỉnh sửa voucher"
                            >
                              <i className="ti ti-edit"></i>
                            </button>
                            <button
                              className={`btn btn-sm rounded-circle ${
                                v.active
                                  ? "btn-outline-warning"
                                  : "btn-outline-success"
                              }`}
                              style={{ width: "32px", height: "32px", padding: 0 }}
                              onClick={() => handleToggleActive(v.id)}
                              title={v.active ? "Tạm dừng áp dụng" : "Kích hoạt lại"}
                            >
                              <i className={v.active ? "ti ti-player-pause" : "ti ti-player-play"}></i>
                            </button>
                            {v.usageCount === 0 && (
                              <button
                                className="btn btn-sm btn-outline-danger rounded-circle"
                                style={{ width: "32px", height: "32px", padding: 0 }}
                                onClick={() => handleDeleteVoucher(v)}
                                title="Xóa voucher (chưa có lượt sử dụng)"
                              >
                                <i className="ti ti-trash"></i>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Phân trang khi có từ 10 bản ghi trở lên */}
          <Pagination
            currentPage={currentPage}
            totalItems={filteredVouchers.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>

      {/* COMPACT MODAL: CREATE VOUCHER */}
      {modalOpen && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10500 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-md">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header py-2.5 px-3 border-0 border-bottom bg-light">
                <h6 className="modal-title fw-bold text-dark mb-0">
                  <i className="ti ti-ticket me-1.5 text-primary"></i>
                  Tạo Mã Ưu Đãi Voucher Mới
                </h6>
                <button
                  type="button"
                  className="btn-close btn-sm"
                  onClick={() => setModalOpen(false)}
                ></button>
              </div>
              <form onSubmit={handleCreateVoucher}>
                <div className="modal-body p-3" style={{ maxHeight: "75vh", overflowY: "auto" }}>
                  {/* Row 1: Code & Discount Type */}
                  <div className="row g-2 mb-2.5">
                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Mã Code *
                      </label>
                      <input
                        type="text"
                        className={`form-control form-control-sm text-uppercase font-monospace ${
                          errors.code ? "is-invalid" : ""
                        }`}
                        placeholder="VD: CAREGIV50"
                        value={formData.code}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            code: e.target.value.toUpperCase(),
                          })
                        }
                      />
                      {errors.code && (
                        <div className="invalid-feedback">{errors.code}</div>
                      )}
                    </div>

                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Loại giảm giá *
                      </label>
                      <select
                        className="form-select form-select-sm"
                        value={formData.discountType}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            discountType: e.target.value,
                          })
                        }
                      >
                        <option value="FIXED_AMOUNT">Số tiền cố định (đ)</option>
                        <option value="PERCENTAGE">Phần trăm (%)</option>
                      </select>
                    </div>
                  </div>

                  {/* Row 2: Discount Value & Max Discount Value */}
                  <div className="row g-2 mb-2.5">
                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Giá trị giảm *
                      </label>
                      <input
                        type="number"
                        className={`form-control form-control-sm ${
                          errors.discountValue ? "is-invalid" : ""
                        }`}
                        placeholder={formData.discountType === "PERCENTAGE" ? "20" : "50000"}
                        value={formData.discountValue}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            discountValue: e.target.value,
                          })
                        }
                      />
                      {errors.discountValue && (
                        <div className="invalid-feedback">
                          {errors.discountValue}
                        </div>
                      )}
                    </div>

                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Mức giảm tối đa (đ)
                      </label>
                      <input
                        type="number"
                        className={`form-control form-control-sm ${
                          errors.maxDiscountValue ? "is-invalid" : ""
                        }`}
                        placeholder={formData.discountType === "PERCENTAGE" ? "VD: 100000" : "Không áp dụng"}
                        value={formData.discountType === "PERCENTAGE" ? formData.maxDiscountValue : ""}
                        disabled={formData.discountType !== "PERCENTAGE"}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            maxDiscountValue: e.target.value,
                          })
                        }
                      />
                      {errors.maxDiscountValue && (
                        <div className="invalid-feedback">
                          {errors.maxDiscountValue}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Row 3: Min Order & Usage Limit */}
                  <div className="row g-2 mb-2.5">
                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Đơn tối thiểu (đ)
                      </label>
                      <input
                        type="number"
                        className="form-control form-control-sm"
                        placeholder="200000"
                        value={formData.minOrderValue}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            minOrderValue: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Giới hạn lượt dùng tối đa *
                      </label>
                      <input
                        type="number"
                        className={`form-control form-control-sm ${
                          errors.usageLimit ? "is-invalid" : ""
                        }`}
                        placeholder="100"
                        value={formData.usageLimit}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            usageLimit: e.target.value,
                          })
                        }
                      />
                      {errors.usageLimit && (
                        <div className="invalid-feedback">{errors.usageLimit}</div>
                      )}
                    </div>
                  </div>

                  {/* Row 4: Start Date & End Date */}
                  <div className="row g-2 mb-2.5">
                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Từ ngày *
                      </label>
                      <input
                        type="date"
                        className={`form-control form-control-sm ${
                          errors.validFrom ? "is-invalid" : ""
                        }`}
                        value={formData.validFrom}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            validFrom: e.target.value,
                          })
                        }
                      />
                      {errors.validFrom && (
                        <div className="invalid-feedback">{errors.validFrom}</div>
                      )}
                    </div>

                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Đến ngày *
                      </label>
                      <input
                        type="date"
                        className={`form-control form-control-sm ${
                          errors.validTo ? "is-invalid" : ""
                        }`}
                        value={formData.validTo}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            validTo: e.target.value,
                          })
                        }
                      />
                      {errors.validTo && (
                        <div className="invalid-feedback">{errors.validTo}</div>
                      )}
                    </div>
                  </div>

                  {/* Row 5: Description */}
                  <div className="mb-2">
                    <label className="form-label fw-bold small mb-1">
                      Mô tả ưu đãi (tùy chọn)
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="VD: Ưu đãi tri ân khách hàng thân thiết"
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          description: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="modal-footer py-2 px-3 border-0 border-top bg-light rounded-bottom-4">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setModalOpen(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary rounded-pill px-4"
                  >
                    Tạo Voucher
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* COMPACT MODAL: EDIT VOUCHER */}
      {editModalOpen && editingVoucher && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10500 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-md">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header py-2.5 px-3 border-0 border-bottom bg-light">
                <h6 className="modal-title fw-bold text-dark mb-0">
                  <i className="ti ti-edit me-1.5 text-primary"></i>
                  Chỉnh Sửa Mã Ưu Đãi ({editingVoucher.code})
                </h6>
                <button
                  type="button"
                  className="btn-close btn-sm"
                  onClick={() => setEditModalOpen(false)}
                ></button>
              </div>
              <form onSubmit={handleUpdateVoucher}>
                <div className="modal-body p-3" style={{ maxHeight: "75vh", overflowY: "auto" }}>
                  {/* Row 1: Code & Discount Type */}
                  <div className="row g-2 mb-2.5">
                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Mã Code
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm text-uppercase font-monospace bg-light"
                        value={editingVoucher.code}
                        disabled
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Loại giảm giá *
                      </label>
                      <select
                        className="form-select form-select-sm"
                        value={editingVoucher.discountType}
                        onChange={(e) =>
                          setEditingVoucher({
                            ...editingVoucher,
                            discountType: e.target.value,
                          })
                        }
                      >
                        <option value="FIXED_AMOUNT">Số tiền cố định (đ)</option>
                        <option value="PERCENTAGE">Phần trăm (%)</option>
                      </select>
                    </div>
                  </div>

                  {/* Row 2: Discount Value & Max Discount Value */}
                  <div className="row g-2 mb-2.5">
                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Giá trị giảm *
                      </label>
                      <input
                        type="number"
                        className="form-control form-control-sm font-monospace"
                        value={editingVoucher.discountValue}
                        onChange={(e) =>
                          setEditingVoucher({
                            ...editingVoucher,
                            discountValue: Number(e.target.value),
                          })
                        }
                        required
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Mức giảm tối đa (đ)
                      </label>
                      <input
                        type="number"
                        className="form-control form-control-sm font-monospace"
                        placeholder={editingVoucher.discountType === "PERCENTAGE" ? "VD: 100000" : "Không áp dụng"}
                        value={editingVoucher.discountType === "PERCENTAGE" ? (editingVoucher.maxDiscountValue || "") : ""}
                        disabled={editingVoucher.discountType !== "PERCENTAGE"}
                        onChange={(e) =>
                          setEditingVoucher({
                            ...editingVoucher,
                            maxDiscountValue: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                  </div>

                  {/* Row 3: Min Order & Usage Limit */}
                  <div className="row g-2 mb-2.5">
                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Đơn tối thiểu (đ)
                      </label>
                      <input
                        type="number"
                        className="form-control form-control-sm font-monospace"
                        value={editingVoucher.minOrderValue}
                        onChange={(e) =>
                          setEditingVoucher({
                            ...editingVoucher,
                            minOrderValue: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Giới hạn lượt dùng tối đa
                      </label>
                      <input
                        type="number"
                        className="form-control form-control-sm font-monospace"
                        value={editingVoucher.usageLimit}
                        onChange={(e) =>
                          setEditingVoucher({
                            ...editingVoucher,
                            usageLimit: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                  </div>

                  {/* Row 4: Start Date & End Date */}
                  <div className="row g-2 mb-2.5">
                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Từ ngày
                      </label>
                      <input
                        type="date"
                        className="form-control form-control-sm"
                        value={editingVoucher.validFrom}
                        onChange={(e) =>
                          setEditingVoucher({
                            ...editingVoucher,
                            validFrom: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold small mb-1">
                        Đến ngày
                      </label>
                      <input
                        type="date"
                        className="form-control form-control-sm"
                        value={editingVoucher.validTo}
                        onChange={(e) =>
                          setEditingVoucher({
                            ...editingVoucher,
                            validTo: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  {/* Row 5: Description */}
                  <div className="mb-2">
                    <label className="form-label fw-bold small mb-1">
                      Mô tả ưu đãi
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={editingVoucher.description || ""}
                      onChange={(e) =>
                        setEditingVoucher({
                          ...editingVoucher,
                          description: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="modal-footer py-2 px-3 border-0 border-top bg-light rounded-bottom-4">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setEditModalOpen(false)}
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
    </div>
  );
}

export default AdminVouchers;
