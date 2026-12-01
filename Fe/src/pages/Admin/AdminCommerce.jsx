import React, { useState, useEffect } from "react";
import toast from "../../utils/toast";
import { commerceService } from "../../services/commerceService";
import { getFullImageUrl } from "../../utils/imageUrl";
import { AdminSearchFilterBar } from "../../components/shared/AdminSearchFilterBar";
import { Pagination } from "../../components/shared/Pagination";

export function AdminCommerce() {
  const [activeTab, setActiveTab] = useState("PARTNERS"); // 'PARTNERS' | 'URGENT_PRODUCTS' | 'AFFILIATE_COMBOS' | 'PROPOSALS' | 'RECONCILIATION'
  const [loading, setLoading] = useState(false);

  // Pagination states
  const [partnerPage, setPartnerPage] = useState(1);
  const [productPage, setProductPage] = useState(1);
  const [comboPage, setComboPage] = useState(1);
  const [proposalPage, setProposalPage] = useState(1);
  const pageSize = 10;

  // Stats
  const [analytics, setAnalytics] = useState({
    totalUrgentOrders: 0,
    completedUrgentOrders: 0,
    totalUrgentRevenue: 0,
    estimatedB2BCommission: 0,
    totalAffiliateClicks: 0,
    totalAffiliateCaregiverRewards: 0,
    activePartnersCount: 0,
    activeCombosCount: 0,
  });

  // Data lists
  const [partners, setPartners] = useState([]);
  const [urgentProducts, setUrgentProducts] = useState([]);
  const [affiliateCombos, setAffiliateCombos] = useState([]);
  const [proposals, setProposals] = useState([]);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Modals state
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState(null);
  const [partnerForm, setPartnerForm] = useState({
    name: "",
    partnerCode: "",
    apiEndpoint: "",
    apiKeyHash: "",
    commissionRate: 12.0,
    isActive: true,
  });

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState({
    partnerId: "",
    productName: "",
    category: "DIAPERS",
    unit: "Bịch",
    price: 100000,
    imageUrl: "",
    isAvailable: true,
  });

  const [comboModalOpen, setComboModalOpen] = useState(false);
  const [editingCombo, setEditingCombo] = useState(null);
  const [comboForm, setComboForm] = useState({
    title: "",
    platform: "SHOPEE",
    targetConditionId: "",
    referencePrice: 400000,
    affiliateDeepLink: "",
    caregiverRewardPercent: 1.5,
    isActive: true,
  });

  const [proposalDetailModalOpen, setProposalDetailModalOpen] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [analyticsRes, partnersRes, productsRes, combosRes, proposalsRes] =
        await Promise.allSettled([
          commerceService.adminGetAnalytics(),
          commerceService.adminGetPartners(),
          commerceService.adminGetUrgentProducts(),
          commerceService.adminGetAffiliateCombos(),
          commerceService.adminGetProposals("ALL", "ALL"),
        ]);

      if (analyticsRes.status === "fulfilled" && analyticsRes.value) {
        setAnalytics(analyticsRes.value);
      }
      if (
        partnersRes.status === "fulfilled" &&
        Array.isArray(partnersRes.value)
      ) {
        setPartners(partnersRes.value);
      }
      if (
        productsRes.status === "fulfilled" &&
        Array.isArray(productsRes.value)
      ) {
        setUrgentProducts(productsRes.value);
      }
      if (combosRes.status === "fulfilled" && Array.isArray(combosRes.value)) {
        setAffiliateCombos(combosRes.value);
      }
      if (
        proposalsRes.status === "fulfilled" &&
        Array.isArray(proposalsRes.value)
      ) {
        setProposals(proposalsRes.value);
      }
    } catch (err) {
      console.error("Error fetching commerce data:", err);
    } finally {
      setLoading(false);
    }
  };

  // === PARTNER ACTIONS ===
  const handleOpenAddPartner = () => {
    setEditingPartner(null);
    setPartnerForm({
      name: "",
      partnerCode: "",
      apiEndpoint: "",
      apiKeyHash: "",
      commissionRate: 12.0,
      isActive: true,
    });
    setPartnerModalOpen(true);
  };

  const handleOpenEditPartner = (p) => {
    setEditingPartner(p);
    setPartnerForm({
      name: p.name,
      partnerCode: p.partnerCode,
      apiEndpoint: p.apiEndpoint || "",
      apiKeyHash: "",
      commissionRate: p.commissionRate || 12.0,
      isActive: p.isActive !== false,
    });
    setPartnerModalOpen(true);
  };

  const handleSavePartner = async (e) => {
    e.preventDefault();
    try {
      if (editingPartner) {
        await commerceService.adminUpdatePartner(
          editingPartner.id,
          partnerForm,
        );
        toast.success("Đã cập nhật đối tác thành công!", { duration: 1500 });
      } else {
        await commerceService.adminCreatePartner(partnerForm);
        toast.success("Đã thêm đối tác nhà thuốc mới thành công!", {
          duration: 1500,
        });
      }
      setPartnerModalOpen(false);
      const res = await commerceService.adminGetPartners();
      setPartners(Array.isArray(res) ? res : []);
    } catch (err) {
      toast.error(err.message || "Lỗi khi lưu đối tác.", { duration: 2000 });
    }
  };

  // === URGENT PRODUCT ACTIONS ===
  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setProductForm({
      partnerId: partners[0]?.id || 1,
      productName: "",
      category: "DIAPERS",
      unit: "Bịch",
      price: 100000,
      imageUrl: "",
      isAvailable: true,
    });
    setProductModalOpen(true);
  };

  const handleOpenEditProduct = (p) => {
    setEditingProduct(p);
    setProductForm({
      partnerId: p.partner?.id || partners[0]?.id || 1,
      productName: p.productName,
      category: p.category,
      unit: p.unit,
      price: p.price,
      imageUrl: p.imageUrl || "",
      isAvailable: p.isAvailable !== false,
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      if (editingProduct) {
        await commerceService.adminUpdateUrgentProduct(
          editingProduct.id,
          productForm,
        );
        toast.success("Cập nhật sản phẩm thành công!", { duration: 1500 });
      } else {
        await commerceService.adminCreateUrgentProduct(productForm);
        toast.success("Thêm sản phẩm mới vào kho thành công!", {
          duration: 1500,
        });
      }
      setProductModalOpen(false);
      const res = await commerceService.adminGetUrgentProducts();
      setUrgentProducts(Array.isArray(res) ? res : []);
    } catch (err) {
      toast.error(err.message || "Lỗi khi lưu sản phẩm.", { duration: 2000 });
    }
  };

  // === COMBO ACTIONS ===
  const handleOpenAddCombo = () => {
    setEditingCombo(null);
    setComboForm({
      title: "",
      platform: "SHOPEE",
      targetConditionId: "",
      referencePrice: 420000,
      affiliateDeepLink: "",
      caregiverRewardPercent: 2.0,
      isActive: true,
    });
    setComboModalOpen(true);
  };

  const handleOpenEditCombo = (c) => {
    setEditingCombo(c);
    setComboForm({
      title: c.title,
      platform: c.platform,
      targetConditionId: c.targetCondition?.id || "",
      referencePrice: c.referencePrice,
      affiliateDeepLink: c.affiliateDeepLink,
      caregiverRewardPercent: c.caregiverRewardPercent || 1.5,
      isActive: c.isActive !== false,
    });
    setComboModalOpen(true);
  };

  const handleSaveCombo = async (e) => {
    e.preventDefault();
    try {
      if (editingCombo) {
        await commerceService.adminUpdateAffiliateCombo(
          editingCombo.id,
          comboForm,
        );
        toast.success("Đã cập nhật combo TMĐT thành công!", { duration: 1500 });
      } else {
        await commerceService.adminCreateAffiliateCombo(comboForm);
        toast.success("Đã tạo mới combo tiếp thị thành công!", {
          duration: 1500,
        });
      }
      setComboModalOpen(false);
      const res = await commerceService.adminGetAffiliateCombos();
      setAffiliateCombos(Array.isArray(res) ? res : []);
    } catch (err) {
      toast.error(err.message || "Lỗi khi lưu combo.", { duration: 2000 });
    }
  };

  const handleToggleCombo = async (id) => {
    try {
      await commerceService.adminToggleAffiliateCombo(id);
      toast.success("Đã thay đổi trạng thái kích hoạt combo!", {
        duration: 1500,
      });
      const res = await commerceService.adminGetAffiliateCombos();
      setAffiliateCombos(Array.isArray(res) ? res : []);
    } catch (err) {
      toast.error(err.message || "Lỗi cập nhật trạng thái combo.", {
        duration: 1500,
      });
    }
  };

  // === SIMULATE DELIVERY STATUS WEBHOOK ===
  const handleSimulateWebhook = async (proposalId, status) => {
    try {
      await fetch("/api/commerce/webhooks/partner-delivery-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proposalId,
          status,
          partnerCode: "LONG_CHAU",
          cancelReason:
            status === "CANCELLED"
              ? "Hết hàng cục bộ tại chi nhánh"
              : undefined,
        }),
      });
      toast.success(`Đã mô phỏng webhook cập nhật trạng thái: ${status}`, {
        duration: 1500,
      });
      setProposalDetailModalOpen(false);
      fetchInitialData();
    } catch (err) {
      toast.error("Lỗi khi kích hoạt webhook.", { duration: 1500 });
    }
  };

  // Export CSV
  const handleExportCsv = () => {
    const url = commerceService.adminExportReconciliationUrl();
    window.open(url, "_blank");
  };

  // Filters
  const filteredPartners = partners.filter((p) => {
    const matchSearch =
      !searchQuery ||
      (p.name && p.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.partnerCode &&
        p.partnerCode.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ACTIVE" && p.isActive !== false) ||
      (statusFilter === "INACTIVE" && p.isActive === false);
    return matchSearch && matchStatus;
  });

  const filteredProducts = urgentProducts.filter((p) => {
    const matchSearch =
      !searchQuery ||
      p.productName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCat = categoryFilter === "ALL" || p.category === categoryFilter;
    return matchSearch && matchCat;
  });

  const filteredCombos = affiliateCombos.filter((c) => {
    const matchSearch =
      !searchQuery || c.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchPlat = platformFilter === "ALL" || c.platform === platformFilter;
    return matchSearch && matchPlat;
  });

  const filteredProposals = proposals.filter((p) => {
    const matchSearch =
      !searchQuery ||
      (p.senior?.fullName &&
        p.senior.fullName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.supplyProduct?.productName &&
        p.supplyProduct.productName
          .toLowerCase()
          .includes(searchQuery.toLowerCase())) ||
      (p.affiliateCombo?.title &&
        p.affiliateCombo.title
          .toLowerCase()
          .includes(searchQuery.toLowerCase()));
    const matchStatus = statusFilter === "ALL" || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="admin-commerce-page pb-5">
      {/* Page Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2.5 py-1 rounded-pill fw-semibold">
              B2B Affiliate & Local Dispatch
            </span>
            <span className="badge bg-success-subtle text-success border border-success-subtle px-2.5 py-1 rounded-pill fw-semibold">
              Hoa hồng 10% - 15%
            </span>
          </div>
          <h4 className="fw-bold text-dark mb-1">
            Quản Trị Tiếp Thị & Vật Tư Y Tế B2B
          </h4>
          <p className="text-muted small mb-0">
            Hợp tác chuỗi nhà thuốc FPT Long Châu, Pharmacity giao hỏa tốc
            30–60p và mạng lưới tiếp thị định kỳ TMĐT (Shopee, TikTok Shop).
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary rounded-pill px-3 shadow-xs d-flex align-items-center gap-1.5"
            onClick={handleExportCsv}
          >
            <i className="ti ti-download fs-6"></i>
            <span>Xuất Đối Soát Excel</span>
          </button>

          {activeTab === "PARTNERS" && (
            <button
              type="button"
              className="btn btn-primary rounded-pill px-3 shadow-sm d-flex align-items-center gap-1.5"
              onClick={handleOpenAddPartner}
            >
              <i className="ti ti-plus fs-6"></i>
              <span>Thêm Đối Tác</span>
            </button>
          )}

          {activeTab === "URGENT_PRODUCTS" && (
            <button
              type="button"
              className="btn btn-primary rounded-pill px-3 shadow-sm d-flex align-items-center gap-1.5"
              onClick={handleOpenAddProduct}
            >
              <i className="ti ti-plus fs-6"></i>
              <span>Thêm Vật Tư Khẩn Cấp</span>
            </button>
          )}

          {activeTab === "AFFILIATE_COMBOS" && (
            <button
              type="button"
              className="btn btn-primary rounded-pill px-3 shadow-sm d-flex align-items-center gap-1.5"
              onClick={handleOpenAddCombo}
            >
              <i className="ti ti-plus fs-6"></i>
              <span>Tạo Mới Combo TMĐT</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="text-muted small fw-semibold">
                Đơn Hỏa Tốc B2B
              </span>
              <div className="bg-primary-subtle text-primary p-2 rounded-3">
                <i className="ti ti-truck-delivery fs-5"></i>
              </div>
            </div>
            <h3 className="fw-bold text-dark mb-1">
              {analytics.totalUrgentOrders || 0}
            </h3>
            <div className="small text-success d-flex align-items-center gap-1">
              <i className="ti ti-circle-check"></i>
              <span>
                {analytics.completedUrgentOrders || 0} đơn đã giao nhận
              </span>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="text-muted small fw-semibold">
                Doanh Số Vật Tư Khẩn
              </span>
              <div className="bg-success-subtle text-success p-2 rounded-3">
                <i className="ti ti-cash fs-5"></i>
              </div>
            </div>
            <h3 className="fw-bold text-dark mb-1">
              {Number(analytics.totalUrgentRevenue || 0).toLocaleString(
                "vi-VN",
              )}{" "}
              đ
            </h3>
            <div className="small text-muted">
              Trừ trực tiếp qua Ví Customer
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="text-muted small fw-semibold">
                Hoa Hồng Sàn CareGiv (12%)
              </span>
              <div className="bg-warning-subtle text-warning p-2 rounded-3">
                <i className="ti ti-percentage fs-5"></i>
              </div>
            </div>
            <h3 className="fw-bold text-warning mb-1">
              {Number(analytics.estimatedB2BCommission || 0).toLocaleString(
                "vi-VN",
              )}{" "}
              đ
            </h3>
            <div className="small text-muted">Chiết khấu đối tác nhà thuốc</div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="text-muted small fw-semibold">
                Click TMĐT & Thưởng Hộ Lý
              </span>
              <div className="bg-info-subtle text-info p-2 rounded-3">
                <i className="ti ti-mouse fs-5"></i>
              </div>
            </div>
            <h3 className="fw-bold text-dark mb-1">
              {analytics.totalAffiliateClicks || 0}{" "}
              <span className="fs-6 fw-normal text-muted">lượt click</span>
            </h3>
            <div className="small text-primary">
              Thưởng Hộ lý:{" "}
              {Number(
                analytics.totalAffiliateCaregiverRewards || 0,
              ).toLocaleString("vi-VN")}{" "}
              đ
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="card border-0 shadow-sm rounded-4 overflow-hidden mb-4">
        <div className="card-header bg-white border-bottom p-2 px-3">
          <ul className="nav nav-pills gap-1">
            <li className="nav-item">
              <button
                type="button"
                className={`nav-link rounded-pill px-3.5 py-2 fw-semibold d-flex align-items-center gap-1.5 ${
                  activeTab === "PARTNERS" ? "active" : ""
                }`}
                onClick={() => setActiveTab("PARTNERS")}
              >
                <i className="ti ti-building-hospital fs-6"></i>
                <span>Đối Tác Nhà Thuốc ({partners.length})</span>
              </button>
            </li>
            <li className="nav-item">
              <button
                type="button"
                className={`nav-link rounded-pill px-3.5 py-2 fw-semibold d-flex align-items-center gap-1.5 ${
                  activeTab === "URGENT_PRODUCTS" ? "active" : ""
                }`}
                onClick={() => setActiveTab("URGENT_PRODUCTS")}
              >
                <i className="ti ti-first-aid-kit fs-6"></i>
                <span>Vật Tư Khẩn Cấp B2B ({urgentProducts.length})</span>
              </button>
            </li>
            <li className="nav-item">
              <button
                type="button"
                className={`nav-link rounded-pill px-3.5 py-2 fw-semibold d-flex align-items-center gap-1.5 ${
                  activeTab === "AFFILIATE_COMBOS" ? "active" : ""
                }`}
                onClick={() => setActiveTab("AFFILIATE_COMBOS")}
              >
                <i className="ti ti-shopping-cart fs-6"></i>
                <span>Combo Định Kỳ TMĐT ({affiliateCombos.length})</span>
              </button>
            </li>
            <li className="nav-item">
              <button
                type="button"
                className={`nav-link rounded-pill px-3.5 py-2 fw-semibold d-flex align-items-center gap-1.5 ${
                  activeTab === "PROPOSALS" ? "active" : ""
                }`}
                onClick={() => setActiveTab("PROPOSALS")}
              >
                <i className="ti ti-list-check fs-6"></i>
                <span>Đề Xuất & Đơn Hàng Sàn ({proposals.length})</span>
              </button>
            </li>
          </ul>
        </div>

        {/* Tab 1: PARTNERS */}
        {activeTab === "PARTNERS" && (
          <div className="card-body p-3">
            <AdminSearchFilterBar
              placeholder="Tìm theo tên nhà thuốc đối tác, mã hệ thống (VD: LONG_CHAU)..."
              searchValue={searchQuery}
              onSearchChange={setSearchQuery}
              filters={[
                {
                  value: statusFilter,
                  onChange: setStatusFilter,
                  minWidth: "160px",
                  options: [
                    { value: "ALL", label: "Tất cả trạng thái" },
                    { value: "ACTIVE", label: "Đang kết nối" },
                    { value: "INACTIVE", label: "Tạm ngắt kết nối" },
                  ],
                },
              ]}
              className="mb-3"
            />
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="bg-light text-muted small text-uppercase">
                  <tr>
                    <th className="ps-4">Nhà Thuốc Đối Tác</th>
                    <th>Mã Đối Tác</th>
                    <th>Hoa Hồng Sàn (%)</th>
                    <th>Trạng Thái</th>
                    <th className="text-end pe-4">Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPartners
                    .slice((partnerPage - 1) * pageSize, partnerPage * pageSize)
                    .map((p) => (
                      <tr key={p.id}>
                        <td className="ps-4">
                          <div className="d-flex align-items-center gap-2.5">
                            <div className="bg-light-subtle rounded-circle p-2 border">
                              <i className="ti ti-building-hospital text-primary fs-5"></i>
                            </div>
                            <div>
                              <div className="fw-bold text-dark">{p.name}</div>
                              <span className="small text-muted">
                                Chuỗi cung ứng y tế
                              </span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="badge bg-secondary-subtle text-secondary font-monospace px-2 py-1">
                            {p.partnerCode}
                          </span>
                        </td>
                        <td>
                          <span className="fw-bold text-success fs-6">
                            {p.commissionRate}%
                          </span>
                        </td>
                        <td>
                          {p.isActive ? (
                            <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2.5 py-1">
                              Đang kết nối
                            </span>
                          ) : (
                            <span className="badge bg-danger-subtle text-danger border border-danger-subtle rounded-pill px-2.5 py-1">
                              Tạm ngắt kết nối
                            </span>
                          )}
                        </td>
                        <td className="text-end pe-4">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary rounded-pill px-3"
                            onClick={() => handleOpenEditPartner(p)}
                          >
                            <i className="ti ti-edit me-1"></i> Sửa cấu hình
                          </button>
                        </td>
                      </tr>
                    ))}
                  {filteredPartners.length === 0 && (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted">
                        Không tìm thấy đối tác nhà thuốc nào phù hợp.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Phân trang đối tác nhà thuốc */}
            <div className="mt-3">
              <Pagination
                currentPage={partnerPage}
                totalItems={filteredPartners.length}
                pageSize={pageSize}
                onPageChange={setPartnerPage}
              />
            </div>
          </div>
        )}

        {/* Tab 2: URGENT PRODUCTS */}
        {activeTab === "URGENT_PRODUCTS" && (
          <div className="card-body p-3">
            <AdminSearchFilterBar
              placeholder="Tìm tên vật tư khẩn cấp, tã dán, sữa chuyên biệt, que thử..."
              searchValue={searchQuery}
              onSearchChange={(val) => {
                setSearchQuery(val);
                setProductPage(1);
              }}
              filters={[
                {
                  value: categoryFilter,
                  onChange: (val) => {
                    setCategoryFilter(val);
                    setProductPage(1);
                  },
                  minWidth: "180px",
                  options: [
                    { value: "ALL", label: "Tất cả phân loại" },
                    { value: "DIAPERS", label: "Tã Dán & Đệm Lót" },
                    { value: "MILK", label: "Sữa Chuyên Biệt" },
                    { value: "FIRST_AID", label: "Băng Gạc & Sơ Cứu" },
                    { value: "DEVICE", label: "Thiết Bị Y Tế & Que Thử" },
                  ],
                },
              ]}
              className="mb-3"
            />

            {/* Table */}
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="bg-light text-muted small text-uppercase">
                  <tr>
                    <th className="ps-3">Sản Phẩm</th>
                    <th>Danh Mục</th>
                    <th>Nhà Thuốc Cung Cấp</th>
                    <th>Đơn Vị</th>
                    <th>Giá Niêm Yết (VNĐ)</th>
                    <th>Tình Trạng</th>
                    <th className="text-end pe-3">Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts
                    .slice((productPage - 1) * pageSize, productPage * pageSize)
                    .map((p) => (
                      <tr key={p.id}>
                        <td className="ps-3">
                          <div className="d-flex align-items-center gap-2.5">
                            <img
                              src={getFullImageUrl(p.imageUrl)}
                              alt={p.productName}
                              className="rounded-3 border"
                              style={{
                                width: 44,
                                height: 44,
                                objectFit: "cover",
                              }}
                              onError={(e) => {
                                e.target.src =
                                  "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=100&q=80";
                              }}
                            />
                            <div>
                              <div className="fw-bold text-dark">
                                {p.productName}
                              </div>
                              <span className="small text-muted">
                                ID #{p.id}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="badge bg-light text-dark border">
                            {p.category === "DIAPERS" && "Tã Dán"}
                            {p.category === "MILK" && "Sữa Dinh Dưỡng"}
                            {p.category === "FIRST_AID" && "Băng Gạc"}
                            {p.category === "DEVICE" && "Thiết Bị Y Tế"}
                            {![
                              "DIAPERS",
                              "MILK",
                              "FIRST_AID",
                              "DEVICE",
                            ].includes(p.category) && p.category}
                          </span>
                        </td>
                        <td>
                          <span className="fw-semibold text-primary">
                            {p.partner?.name || "FPT Long Châu"}
                          </span>
                        </td>
                        <td>{p.unit}</td>
                        <td>
                          <span className="fw-bold text-dark">
                            {Number(p.price).toLocaleString("vi-VN")} đ
                          </span>
                        </td>
                        <td>
                          {p.isAvailable ? (
                            <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill">
                              Sẵn sàng giao hỏa tốc
                            </span>
                          ) : (
                            <span className="badge bg-danger-subtle text-danger border border-danger-subtle rounded-pill">
                              Tạm hết hàng
                            </span>
                          )}
                        </td>
                        <td className="text-end pe-3">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary rounded-pill px-3"
                            onClick={() => handleOpenEditProduct(p)}
                          >
                            <i className="ti ti-edit me-1"></i> Sửa giá & tồn
                          </button>
                        </td>
                      </tr>
                    ))}
                  {filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan="7" className="text-center py-4 text-muted">
                        Không tìm thấy sản phẩm y tế phù hợp.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Phân trang vật tư khẩn cấp */}
            <div className="mt-3">
              <Pagination
                currentPage={productPage}
                totalItems={filteredProducts.length}
                pageSize={pageSize}
                onPageChange={setProductPage}
              />
            </div>
          </div>
        )}

        {/* Tab 3: AFFILIATE COMBOS */}
        {activeTab === "AFFILIATE_COMBOS" && (
          <div className="card-body p-3">
            <AdminSearchFilterBar
              placeholder="Tìm tên combo định kỳ, bệnh lý mục tiêu..."
              searchValue={searchQuery}
              onSearchChange={(val) => {
                setSearchQuery(val);
                setComboPage(1);
              }}
              filters={[
                {
                  value: platformFilter,
                  onChange: (val) => {
                    setPlatformFilter(val);
                    setComboPage(1);
                  },
                  minWidth: "160px",
                  options: [
                    { value: "ALL", label: "Tất cả sàn TMĐT" },
                    { value: "SHOPEE", label: "Shopee Mall" },
                    { value: "TIKTOK_SHOP", label: "TikTok Shop" },
                    { value: "LAZADA", label: "Lazada Mall" },
                  ],
                },
              ]}
              className="mb-3"
            />

            {/* Table */}
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="bg-light text-muted small text-uppercase">
                  <tr>
                    <th className="ps-3">Tiêu Đề Combo Định Kỳ</th>
                    <th>Sàn TMĐT</th>
                    <th>Bệnh Nền Liên Quan</th>
                    <th>Giá Dự Kiến (VNĐ)</th>
                    <th>Thưởng Hộ Lý (%)</th>
                    <th>Trạng Thái</th>
                    <th className="text-end pe-3">Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCombos
                    .slice((comboPage - 1) * pageSize, comboPage * pageSize)
                    .map((c) => (
                      <tr key={c.id}>
                        <td className="ps-3">
                          <div className="fw-bold text-dark">{c.title}</div>
                          <a
                            href={c.affiliateDeepLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="small text-muted text-decoration-none text-truncate d-inline-block"
                            style={{ maxWidth: 280 }}
                          >
                            <i className="ti ti-link me-1"></i>
                            {c.affiliateDeepLink}
                          </a>
                        </td>
                        <td>
                          {c.platform === "SHOPEE" && (
                            <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-2.5 py-1">
                              <i className="ti ti-shopping-bag me-1"></i> Shopee
                              Mall
                            </span>
                          )}
                          {c.platform === "TIKTOK_SHOP" && (
                            <span className="badge bg-dark text-white px-2.5 py-1">
                              <i className="ti ti-brand-tiktok me-1"></i> TikTok
                              Shop
                            </span>
                          )}
                          {c.platform === "LAZADA" && (
                            <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2.5 py-1">
                              <i className="ti ti-brand-shopee me-1"></i> Lazada
                            </span>
                          )}
                        </td>
                        <td>
                          <span className="badge bg-info-subtle text-info border border-info-subtle">
                            {c.targetCondition?.nameVi ||
                              "Chung cho người cao tuổi"}
                          </span>
                        </td>
                        <td>
                          <span className="fw-bold text-dark">
                            {Number(c.referencePrice).toLocaleString("vi-VN")} đ
                          </span>
                        </td>
                        <td>
                          <span className="fw-bold text-success fs-6">
                            +{c.caregiverRewardPercent}%
                          </span>
                        </td>
                        <td>
                          {c.isActive ? (
                            <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill">
                              Đang gợi ý
                            </span>
                          ) : (
                            <span className="badge bg-secondary-subtle text-secondary border rounded-pill">
                              Tạm ẩn
                            </span>
                          )}
                        </td>
                        <td className="text-end pe-3">
                          <div className="d-flex align-items-center justify-content-end gap-1.5">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary rounded-pill px-2.5 py-1"
                              onClick={() => handleOpenEditCombo(c)}
                              title="Sửa cấu hình combo"
                            >
                              <i className="ti ti-edit"></i>
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${c.isActive ? "btn-outline-danger" : "btn-outline-success"} rounded-pill px-2.5 py-1`}
                              onClick={() => handleToggleCombo(c.id)}
                              title={c.isActive ? "Tắt gợi ý" : "Bật gợi ý"}
                            >
                              <i
                                className={`ti ${c.isActive ? "ti-eye-off" : "ti-eye"}`}
                              ></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  {filteredCombos.length === 0 && (
                    <tr>
                      <td colSpan="7" className="text-center py-4 text-muted">
                        Không có combo định kỳ nào.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Phân trang combo định kỳ */}
            <div className="mt-3">
              <Pagination
                currentPage={comboPage}
                totalItems={filteredCombos.length}
                pageSize={pageSize}
                onPageChange={setComboPage}
              />
            </div>
          </div>
        )}

        {/* Tab 4: PROPOSALS */}
        {activeTab === "PROPOSALS" && (
          <div className="card-body p-3">
            <AdminSearchFilterBar
              placeholder="Tìm theo tên người cao tuổi, tên vật tư y tế, Hộ lý đề xuất..."
              searchValue={searchQuery}
              onSearchChange={(val) => {
                setSearchQuery(val);
                setProposalPage(1);
              }}
              filters={[
                {
                  value: statusFilter,
                  onChange: (val) => {
                    setStatusFilter(val);
                    setProposalPage(1);
                  },
                  minWidth: "200px",
                  options: [
                    { value: "ALL", label: "Tất cả trạng thái đề xuất" },
                    { value: "PENDING", label: "Chờ khách duyệt (PENDING)" },
                    {
                      value: "DISPATCHED",
                      label: "Đang giao hỏa tốc (DISPATCHED)",
                    },
                    { value: "COMPLETED", label: "Đã giao nhận (COMPLETED)" },
                    {
                      value: "CANCELLED",
                      label: "Đã hủy & Hoàn tiền (CANCELLED)",
                    },
                  ],
                },
              ]}
              className="mb-3"
            />

            {/* Table */}
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="bg-light text-muted small text-uppercase">
                  <tr>
                    <th className="ps-3">Người Cao Tuổi</th>
                    <th>Loại Đề Xuất</th>
                    <th>Hộ Lý Phụ Trách</th>
                    <th>Sản Phẩm / Combo</th>
                    <th>Số Lượng</th>
                    <th>Tổng Tiền</th>
                    <th>Trạng Thái</th>
                    <th className="text-end pe-3">Chi Tiết</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProposals
                    .slice(
                      (proposalPage - 1) * pageSize,
                      proposalPage * pageSize,
                    )
                    .map((p) => (
                      <tr key={p.id}>
                        <td className="ps-3">
                          <div className="fw-bold text-dark">
                            {p.senior?.fullName || "Người cao tuổi"}
                          </div>
                          <span className="small text-muted">
                            Mã #{p.id.substring(0, 8)}
                          </span>
                        </td>
                        <td>
                          {p.proposalType === "URGENT_LOCAL" ? (
                            <span className="badge bg-danger-subtle text-danger border border-danger-subtle rounded-pill px-2.5 py-1">
                              <i className="ti ti-bolt me-1"></i> Hỏa tốc B2B
                            </span>
                          ) : (
                            <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-2.5 py-1">
                              <i className="ti ti-shopping-cart me-1"></i> Combo
                              TMĐT
                            </span>
                          )}
                        </td>
                        <td>
                          <span className="fw-semibold text-secondary">
                            {p.caregiver?.user?.fullName || "Hộ lý ca trực"}
                          </span>
                        </td>
                        <td>
                          <div
                            className="text-dark fw-semibold"
                            style={{ maxWidth: 220 }}
                          >
                            {p.supplyProduct?.productName ||
                              p.affiliateCombo?.title ||
                              "Vật tư y tế"}
                          </div>
                          {p.caregiverNote && (
                            <div
                              className="small text-muted text-truncate"
                              style={{ maxWidth: 220 }}
                            >
                              &ldquo;{p.caregiverNote}&rdquo;
                            </div>
                          )}
                        </td>
                        <td>{p.quantity || 1}</td>
                        <td>
                          <span className="fw-bold text-dark">
                            {Number(p.totalAmount || 0).toLocaleString("vi-VN")}{" "}
                            đ
                          </span>
                        </td>
                        <td>
                          {p.status === "PENDING" && (
                            <span className="badge bg-warning-subtle text-warning border border-warning-subtle rounded-pill">
                              Chờ khách duyệt
                            </span>
                          )}
                          {p.status === "DISPATCHED" && (
                            <span className="badge bg-info-subtle text-info border border-info-subtle rounded-pill">
                              Đang điều phối giao
                            </span>
                          )}
                          {p.status === "COMPLETED" && (
                            <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill">
                              Đã giao nhận
                            </span>
                          )}
                          {p.status === "CANCELLED" && (
                            <span className="badge bg-danger-subtle text-danger border border-danger-subtle rounded-pill">
                              Đã hủy & hoàn ví
                            </span>
                          )}
                        </td>
                        <td className="text-end pe-3">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                            onClick={() => {
                              setSelectedProposal(p);
                              setProposalDetailModalOpen(true);
                            }}
                          >
                            <i className="ti ti-eye me-1"></i> Xem & Xử lý
                          </button>
                        </td>
                      </tr>
                    ))}
                  {filteredProposals.length === 0 && (
                    <tr>
                      <td colSpan="8" className="text-center py-4 text-muted">
                        Không có đề xuất nào phù hợp.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Phân trang đề xuất đơn hàng */}
            <div className="mt-3">
              <Pagination
                currentPage={proposalPage}
                totalItems={filteredProposals.length}
                pageSize={pageSize}
                onPageChange={setProposalPage}
              />
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: ADD/EDIT PHARMACY PARTNER */}
      {partnerModalOpen && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10600 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow">
              <form onSubmit={handleSavePartner}>
                <div className="modal-header py-3 px-4 border-bottom">
                  <h5 className="modal-title fw-bold">
                    {editingPartner
                      ? "Cập Nhật Đối Tác Nhà Thuốc"
                      : "Thêm Mới Đối Tác Nhà Thuốc B2B"}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setPartnerModalOpen(false)}
                  ></button>
                </div>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      Tên đối tác nhà thuốc *
                    </label>
                    <input
                      type="text"
                      className="form-control rounded-3"
                      required
                      placeholder="Ví dụ: FPT Long Châu, Pharmacity..."
                      value={partnerForm.name}
                      onChange={(e) =>
                        setPartnerForm({ ...partnerForm, name: e.target.value })
                      }
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      Mã đối tác (Partner Code) *
                    </label>
                    <input
                      type="text"
                      className="form-control rounded-3 font-monospace text-uppercase"
                      required
                      placeholder="Ví dụ: LONG_CHAU, PHARMACITY"
                      value={partnerForm.partnerCode}
                      onChange={(e) =>
                        setPartnerForm({
                          ...partnerForm,
                          partnerCode: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      API Endpoint Dispatch
                    </label>
                    <input
                      type="url"
                      className="form-control rounded-3 font-monospace small"
                      placeholder="https://api.partner.vn/dispatch/orders"
                      value={partnerForm.apiEndpoint}
                      onChange={(e) =>
                        setPartnerForm({
                          ...partnerForm,
                          apiEndpoint: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      Tỷ lệ hoa hồng chiết khấu cho Sàn (%) *
                    </label>
                    <div className="input-group">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="50"
                        className="form-control rounded-start-3"
                        required
                        value={partnerForm.commissionRate}
                        onChange={(e) =>
                          setPartnerForm({
                            ...partnerForm,
                            commissionRate: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <span className="small text-muted">
                      Mô hình CareGiv B2B tiêu chuẩn: 10% - 15%
                    </span>
                  </div>

                  <div className="form-check form-switch mt-3">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="partnerActiveSwitch"
                      checked={partnerForm.isActive}
                      onChange={(e) =>
                        setPartnerForm({
                          ...partnerForm,
                          isActive: e.target.checked,
                        })
                      }
                    />
                    <label
                      className="form-check-label fw-semibold"
                      htmlFor="partnerActiveSwitch"
                    >
                      Kích hoạt tích hợp điều phối đơn tự động
                    </label>
                  </div>
                </div>
                <div className="modal-footer py-2.5 px-4 bg-light rounded-bottom-4 border-top">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setPartnerModalOpen(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary rounded-pill px-4 fw-semibold"
                  >
                    {editingPartner ? "Lưu thay đổi" : "Tạo đối tác"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD/EDIT URGENT PRODUCT */}
      {productModalOpen && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10600 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow">
              <form onSubmit={handleSaveProduct}>
                <div className="modal-header py-3 px-4 border-bottom">
                  <h5 className="modal-title fw-bold">
                    {editingProduct
                      ? "Cập Nhật Sản Phẩm Khẩn Cấp"
                      : "Thêm Mới Vật Tư Y Tế Hỏa Tốc"}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setProductModalOpen(false)}
                  ></button>
                </div>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      Đối tác nhà thuốc cung cấp *
                    </label>
                    <select
                      className="form-select rounded-3"
                      required
                      value={productForm.partnerId}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          partnerId: e.target.value,
                        })
                      }
                    >
                      {partners.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.partnerCode})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      Tên sản phẩm y tế *
                    </label>
                    <input
                      type="text"
                      className="form-control rounded-3"
                      required
                      placeholder="Ví dụ: Tã dán Caryn size L (10 miếng)"
                      value={productForm.productName}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          productName: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label className="form-label fw-bold small">
                        Phân loại *
                      </label>
                      <select
                        className="form-select rounded-3"
                        value={productForm.category}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            category: e.target.value,
                          })
                        }
                      >
                        <option value="DIAPERS">DIAPERS (Tã & Đệm lót)</option>
                        <option value="MILK">MILK (Sữa dinh dưỡng)</option>
                        <option value="FIRST_AID">
                          FIRST_AID (Băng gạc, sơ cứu)
                        </option>
                        <option value="DEVICE">
                          DEVICE (Thiết bị, que thử)
                        </option>
                      </select>
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold small">
                        Đơn vị tính *
                      </label>
                      <input
                        type="text"
                        className="form-control rounded-3"
                        style={{ height: "45px" }}
                        required
                        placeholder="Bịch, Hộp, Chai, Gói..."
                        value={productForm.unit}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            unit: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      Giá niêm yết (VNĐ) *
                    </label>
                    <div className="input-group">
                      <input
                        type="number"
                        min="1000"
                        step="1000"
                        className="form-control rounded-start-3"
                        required
                        value={productForm.price}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            price: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      Ảnh sản phẩm URL
                    </label>
                    <input
                      type="url"
                      className="form-control rounded-3"
                      placeholder="https://..."
                      value={productForm.imageUrl}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          imageUrl: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-check form-switch mt-2">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="productAvailSwitch"
                      checked={productForm.isAvailable}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          isAvailable: e.target.checked,
                        })
                      }
                    />
                    <label
                      className="form-check-label fw-semibold"
                      htmlFor="productAvailSwitch"
                    >
                      Còn hàng trong kho giao hỏa tốc 30–60p
                    </label>
                  </div>
                </div>
                <div className="modal-footer py-2.5 px-4 bg-light rounded-bottom-4 border-top">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setProductModalOpen(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary rounded-pill px-4 fw-semibold"
                  >
                    {editingProduct ? "Cập nhật" : "Thêm sản phẩm"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: ADD/EDIT AFFILIATE COMBO */}
      {comboModalOpen && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10600 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow">
              <form onSubmit={handleSaveCombo}>
                <div className="modal-header py-3 px-4 border-bottom">
                  <h5 className="modal-title fw-bold">
                    {editingCombo
                      ? "Cập Nhật Combo Định Kỳ TMĐT"
                      : "Tạo Mới Combo Tiết Kiệm Định Kỳ (GP 3)"}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setComboModalOpen(false)}
                  ></button>
                </div>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      Tiêu đề combo định kỳ *
                    </label>
                    <input
                      type="text"
                      className="form-control rounded-3"
                      required
                      placeholder="Ví dụ: Thùng 4 Bịch Tã Dán Caryn L (Tiết kiệm 15%)"
                      value={comboForm.title}
                      onChange={(e) =>
                        setComboForm({ ...comboForm, title: e.target.value })
                      }
                    />
                  </div>

                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label className="form-label fw-bold small">
                        Sàn TMĐT *
                      </label>
                      <select
                        className="form-select rounded-3"
                        value={comboForm.platform}
                        onChange={(e) =>
                          setComboForm({
                            ...comboForm,
                            platform: e.target.value,
                          })
                        }
                      >
                        <option value="SHOPEE">Shopee Mall</option>
                        <option value="TIKTOK_SHOP">TikTok Shop</option>
                        <option value="LAZADA">Lazada Mall</option>
                      </select>
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold small">
                        Thưởng Hộ Lý (%) *
                      </label>
                      <div className="input-group">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="10"
                          className="form-control rounded-start-3"
                          style={{ height: "45px" }}
                          required
                          value={comboForm.caregiverRewardPercent}
                          onChange={(e) =>
                            setComboForm({
                              ...comboForm,
                              caregiverRewardPercent:
                                parseFloat(e.target.value) || 0,
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      Giá tham khảo combo (VNĐ) *
                    </label>
                    <div className="input-group">
                      <input
                        type="number"
                        min="10000"
                        step="5000"
                        className="form-control rounded-start-3"
                        required
                        value={comboForm.referencePrice}
                        onChange={(e) =>
                          setComboForm({
                            ...comboForm,
                            referencePrice: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small">
                      Link Tiếp Thị Affiliate (Deep Link) *
                    </label>
                    <textarea
                      className="form-control rounded-3 font-monospace small"
                      rows="2"
                      required
                      placeholder="https://shopee.vn/universal-link/... hoặc https://www.tiktok.com/view/product/..."
                      value={comboForm.affiliateDeepLink}
                      onChange={(e) =>
                        setComboForm({
                          ...comboForm,
                          affiliateDeepLink: e.target.value,
                        })
                      }
                    ></textarea>
                    <span className="small text-muted">
                      Hệ thống sẽ tự động gán mã đối tác caregiv_ref_id khi
                      khách bấm.
                    </span>
                  </div>

                  <div className="form-check form-switch mt-2">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="comboActiveSwitch"
                      checked={comboForm.isActive}
                      onChange={(e) =>
                        setComboForm({
                          ...comboForm,
                          isActive: e.target.checked,
                        })
                      }
                    />
                    <label
                      className="form-check-label fw-semibold"
                      htmlFor="comboActiveSwitch"
                    >
                      Hiển thị trong danh mục gợi ý cho Hộ lý
                    </label>
                  </div>
                </div>
                <div className="modal-footer py-2.5 px-4 bg-light rounded-bottom-4 border-top">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setComboModalOpen(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary rounded-pill px-4 fw-semibold"
                  >
                    {editingCombo ? "Lưu thay đổi" : "Tạo combo"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: PROPOSAL DETAIL & WEBHOOK SIMULATION */}
      {proposalDetailModalOpen && selectedProposal && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10600 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header py-3 px-4 border-bottom">
                <h5 className="modal-title fw-bold">
                  Chi Tiết Đề Xuất & Điều Phối Đơn
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setProposalDetailModalOpen(false)}
                ></button>
              </div>
              <div className="modal-body p-4">
                <div className="mb-3 p-3 bg-light rounded-3 border">
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted small">Người cao tuổi:</span>
                    <strong className="text-dark">
                      {selectedProposal.senior?.fullName}
                    </strong>
                  </div>
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted small">Hộ lý đề xuất:</span>
                    <strong className="text-dark">
                      {selectedProposal.caregiver?.user?.fullName}
                    </strong>
                  </div>
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted small">Loại hình:</span>
                    <strong
                      className={
                        selectedProposal.proposalType === "URGENT_LOCAL"
                          ? "text-danger"
                          : "text-primary"
                      }
                    >
                      {selectedProposal.proposalType === "URGENT_LOCAL"
                        ? "Hỏa Tốc B2B (Nhà Thuốc)"
                        : "Combo Định Kỳ TMĐT"}
                    </strong>
                  </div>
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted small">Sản phẩm/Combo:</span>
                    <strong className="text-dark">
                      {selectedProposal.supplyProduct?.productName ||
                        selectedProposal.affiliateCombo?.title}
                    </strong>
                  </div>
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted small">Số lượng:</span>
                    <strong className="text-dark">
                      {selectedProposal.quantity || 1}
                    </strong>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span className="text-muted small">Tổng thanh toán:</span>
                    <strong className="text-success fs-6">
                      {Number(selectedProposal.totalAmount || 0).toLocaleString(
                        "vi-VN",
                      )}{" "}
                      đ
                    </strong>
                  </div>
                </div>

                {selectedProposal.caregiverNote && (
                  <div className="mb-3">
                    <label className="text-muted small fw-semibold">
                      Ghi chú từ Hộ lý:
                    </label>
                    <div className="p-2.5 bg-light rounded-3 small text-secondary">
                      &ldquo;{selectedProposal.caregiverNote}&rdquo;
                    </div>
                  </div>
                )}

                <div className="mb-3">
                  <label className="text-muted small fw-semibold">
                    Trạng thái hiện tại:
                  </label>
                  <div>
                    <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-1.5 fs-6 rounded-pill">
                      {selectedProposal.status}
                    </span>
                  </div>
                </div>

                {/* Simulate Partner Webhook */}
                <div className="p-3 bg-warning-subtle rounded-3 border border-warning-subtle">
                  <h6 className="fw-bold text-dark mb-1">
                    <i className="ti ti-satellite me-1"></i> Mô Phỏng Webhook
                    Đối Tác Nhà Thuốc
                  </h6>
                  <p className="small text-muted mb-2">
                    Kiểm thử luồng cập nhật trạng thái từ đối tác chuỗi nhà
                    thuốc (FPT Long Châu / Pharmacity).
                  </p>
                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-success rounded-pill px-3 fw-semibold"
                      onClick={() =>
                        handleSimulateWebhook(selectedProposal.id, "COMPLETED")
                      }
                    >
                      <i className="ti ti-check me-1"></i> Đã Giao Thành Công
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger rounded-pill px-3 fw-semibold"
                      onClick={() =>
                        handleSimulateWebhook(selectedProposal.id, "CANCELLED")
                      }
                    >
                      <i className="ti ti-x me-1"></i> Hết Hàng (Hoàn Ví 100%)
                    </button>
                  </div>
                </div>
              </div>
              <div className="modal-footer py-2 px-4 bg-light rounded-bottom-4 border-top">
                <button
                  type="button"
                  className="btn btn-sm btn-secondary rounded-pill px-4"
                  onClick={() => setProposalDetailModalOpen(false)}
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminCommerce;
