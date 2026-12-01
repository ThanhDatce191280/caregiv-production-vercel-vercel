import React, { useState, useEffect } from "react";
import toast from "../../utils/toast";
import { masterDataService } from "../../services/masterDataService";
import {
  BadgeSvgIcon,
  BADGE_OPTIONS,
} from "../../components/shared/BadgeSvgIcon";
import { AdminSearchFilterBar } from "../../components/shared/AdminSearchFilterBar";
import { Pagination } from "../../components/shared/Pagination";

export function AdminMasterData() {
  const [activeTab, setActiveTab] = useState("universities"); // 'universities' | 'majors' | 'skills' | 'services' | 'blogCategories'
  const [loading, setLoading] = useState(false);

  // Pagination states for all tabs
  const [uniPage, setUniPage] = useState(1);
  const [majorPage, setMajorPage] = useState(1);
  const [skillPage, setSkillPage] = useState(1);
  const [servicePage, setServicePage] = useState(1);
  const [blogCatPage, setBlogCatPage] = useState(1);
  const pageSize = 10;

  // Universities State
  const [universities, setUniversities] = useState([]);
  const [uniModalOpen, setUniModalOpen] = useState(false);
  const [editingUni, setEditingUni] = useState(null);
  const [uniForm, setUniForm] = useState({
    name: "",
    code: "",
    city: "Hà Nội",
    type: "MEDICAL_UNIVERSITY",
    isActive: true,
  });

  // Majors State
  const [majors, setMajors] = useState([]);
  const [majorModalOpen, setMajorModalOpen] = useState(false);
  const [editingMajor, setEditingMajor] = useState(null);
  const [majorForm, setMajorForm] = useState({
    name: "",
    code: "",
    degreeLevel: "BACHELOR",
    isClinical: true,
    isActive: true,
  });

  // Skills State
  const [skills, setSkills] = useState([]);
  const [skillModalOpen, setSkillModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [skillForm, setSkillForm] = useState({
    skillName: "",
    skillCode: "COMPANIONSHIP",
    badgeIconUrl: "COMPANIONSHIP",
    isActive: true,
  });

  // Service Categories State
  const [services, setServices] = useState([]);
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [serviceForm, setServiceForm] = useState({
    name: "",
    code: "",
    description: "",
    basePriceHourly: 120000,
    minHours: 2,
    isActive: true,
  });

  // Blog Categories State
  const [blogCategories, setBlogCategories] = useState([]);
  const [blogCatModalOpen, setBlogCatModalOpen] = useState(false);
  const [editingBlogCat, setEditingBlogCat] = useState(null);
  const [blogCatForm, setBlogCatForm] = useState({
    name: "",
    slug: "",
    description: "",
    orderIndex: 1,
    isActive: true,
  });

  // Search & Filter states for each tab
  const [uniSearch, setUniSearch] = useState("");
  const [uniTypeFilter, setUniTypeFilter] = useState("ALL");
  const [uniStatusFilter, setUniStatusFilter] = useState("ALL");

  const [majorSearch, setMajorSearch] = useState("");
  const [majorLevelFilter, setMajorLevelFilter] = useState("ALL");
  const [majorClinicalFilter, setMajorClinicalFilter] = useState("ALL");
  const [majorStatusFilter, setMajorStatusFilter] = useState("ALL");

  const [skillSearch, setSkillSearch] = useState("");
  const [skillStatusFilter, setSkillStatusFilter] = useState("ALL");

  const [serviceSearch, setServiceSearch] = useState("");
  const [serviceStatusFilter, setServiceStatusFilter] = useState("ALL");

  const [blogCatSearch, setBlogCatSearch] = useState("");
  const [blogCatStatusFilter, setBlogCatStatusFilter] = useState("ALL");

  // Filtered lists
  const filteredUniversities = universities.filter((u) => {
    const term = uniSearch.toLowerCase().trim();
    const matchSearch =
      !term ||
      (u.name && u.name.toLowerCase().includes(term)) ||
      (u.code && u.code.toLowerCase().includes(term)) ||
      (u.city && u.city.toLowerCase().includes(term));
    const matchType = uniTypeFilter === "ALL" || u.type === uniTypeFilter;
    const matchStatus =
      uniStatusFilter === "ALL" ||
      (uniStatusFilter === "ACTIVE"
        ? u.isActive !== false
        : u.isActive === false);
    return matchSearch && matchType && matchStatus;
  });

  const filteredMajors = majors.filter((m) => {
    const term = majorSearch.toLowerCase().trim();
    const matchSearch =
      !term ||
      (m.name && m.name.toLowerCase().includes(term)) ||
      (m.code && m.code.toLowerCase().includes(term));
    const matchLevel =
      majorLevelFilter === "ALL" || m.degreeLevel === majorLevelFilter;
    const matchClinical =
      majorClinicalFilter === "ALL" ||
      (majorClinicalFilter === "CLINICAL"
        ? m.isClinical === true
        : m.isClinical === false);
    const matchStatus =
      majorStatusFilter === "ALL" ||
      (majorStatusFilter === "ACTIVE"
        ? m.isActive !== false
        : m.isActive === false);
    return matchSearch && matchLevel && matchClinical && matchStatus;
  });

  const filteredSkills = skills.filter((s) => {
    const term = skillSearch.toLowerCase().trim();
    const matchSearch =
      !term ||
      (s.skillName && s.skillName.toLowerCase().includes(term)) ||
      (s.skillCode && s.skillCode.toLowerCase().includes(term));
    const matchStatus =
      skillStatusFilter === "ALL" ||
      (skillStatusFilter === "ACTIVE"
        ? s.isActive !== false
        : s.isActive === false);
    return matchSearch && matchStatus;
  });

  const filteredServices = services.filter((svc) => {
    const term = serviceSearch.toLowerCase().trim();
    const matchSearch =
      !term ||
      (svc.name && svc.name.toLowerCase().includes(term)) ||
      (svc.code && svc.code.toLowerCase().includes(term)) ||
      (svc.description && svc.description.toLowerCase().includes(term));
    const matchStatus =
      serviceStatusFilter === "ALL" ||
      (serviceStatusFilter === "ACTIVE"
        ? svc.isActive !== false
        : svc.isActive === false);
    return matchSearch && matchStatus;
  });

  const filteredBlogCategories = blogCategories.filter((c) => {
    const term = blogCatSearch.toLowerCase().trim();
    const matchSearch =
      !term ||
      (c.name && c.name.toLowerCase().includes(term)) ||
      (c.slug && c.slug.toLowerCase().includes(term)) ||
      (c.description && c.description.toLowerCase().includes(term));
    const matchStatus =
      blogCatStatusFilter === "ALL" ||
      (blogCatStatusFilter === "ACTIVE"
        ? c.isActive !== false
        : c.isActive === false);
    return matchSearch && matchStatus;
  });

  // Overview stats counts
  const totalUniversities = universities.length;
  const totalMajors = majors.length;
  const totalSkills = skills.length;
  const totalServices = services.length;

  // Paginated slices for each tab
  const paginatedUniversities = filteredUniversities.slice(
    (uniPage - 1) * pageSize,
    uniPage * pageSize
  );
  const paginatedMajors = filteredMajors.slice(
    (majorPage - 1) * pageSize,
    majorPage * pageSize
  );
  const paginatedSkills = filteredSkills.slice(
    (skillPage - 1) * pageSize,
    skillPage * pageSize
  );
  const paginatedServices = filteredServices.slice(
    (servicePage - 1) * pageSize,
    servicePage * pageSize
  );
  const paginatedBlogCategories = filteredBlogCategories.slice(
    (blogCatPage - 1) * pageSize,
    blogCatPage * pageSize
  );

  // Load ALL master data categories on mount so tab counts are immediately accurate!
  useEffect(() => {
    loadAllMasterData();
  }, []);

  const loadAllMasterData = async () => {
    setLoading(true);
    try {
      const [uRes, mRes, sRes, scRes, bcRes] = await Promise.all([
        masterDataService.getUniversities().catch(() => []),
        masterDataService.getMajors().catch(() => []),
        masterDataService.getSkills().catch(() => []),
        masterDataService.getServiceCategories().catch(() => []),
        masterDataService.getBlogCategories().catch(() => []),
      ]);
      setUniversities(Array.isArray(uRes) ? uRes : []);
      setMajors(Array.isArray(mRes) ? mRes : []);
      setSkills(Array.isArray(sRes) ? sRes : []);
      setServices(Array.isArray(scRes) ? scRes : []);
      setBlogCategories(Array.isArray(bcRes) ? bcRes : []);
    } catch (e) {
      console.error(e);
      toast.error("Lỗi khi tải dữ liệu danh mục hệ thống.");
    } finally {
      setLoading(false);
    }
  };

  // --- UNIVERSITIES ---
  const loadUniversities = async () => {
    try {
      const data = await masterDataService.getUniversities();
      setUniversities(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      toast.error("Không thể tải danh sách trường đại học.");
    }
  };

  const handleSaveUni = async (e) => {
    e.preventDefault();
    if (!uniForm.name.trim() || !uniForm.code.trim()) {
      toast.error("Vui lòng nhập đầy đủ tên và mã trường.");
      return;
    }
    try {
      if (editingUni) {
        await masterDataService.updateUniversity(editingUni.id, uniForm);
        toast.success("Cập nhật cơ sở đào tạo thành công!", { duration: 1500 });
      } else {
        await masterDataService.createUniversity(uniForm);
        toast.success("Thêm cơ sở đào tạo mới thành công!", { duration: 1500 });
      }
      setUniModalOpen(false);
      loadUniversities();
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi lưu cơ sở đào tạo.");
    }
  };

  const handleDeleteUni = async (id, name) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa trường "${name}"?`)) return;
    try {
      await masterDataService.deleteUniversity(id);
      toast.success("Đã xóa cơ sở đào tạo.", { duration: 1500 });
      loadUniversities();
    } catch (err) {
      console.error(err);
      toast.error("Không thể xóa cơ sở đào tạo.");
    }
  };

  // --- MAJORS ---
  const loadMajors = async () => {
    try {
      const data = await masterDataService.getMajors();
      setMajors(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      toast.error("Không thể tải danh sách chuyên ngành.");
    }
  };

  const handleSaveMajor = async (e) => {
    e.preventDefault();
    if (!majorForm.name.trim() || !majorForm.code.trim()) {
      toast.error("Vui lòng nhập đầy đủ tên và mã ngành.");
      return;
    }
    try {
      if (editingMajor) {
        await masterDataService.updateMajor(editingMajor.id, majorForm);
        toast.success("Cập nhật chuyên ngành thành công!", { duration: 1500 });
      } else {
        await masterDataService.createMajor(majorForm);
        toast.success("Thêm chuyên ngành mới thành công!", { duration: 1500 });
      }
      setMajorModalOpen(false);
      loadMajors();
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi lưu chuyên ngành.");
    }
  };

  const handleDeleteMajor = async (id, name) => {
    if (!window.confirm(`Bạn có chắc muốn xóa chuyên ngành "${name}"?`)) return;
    try {
      await masterDataService.deleteMajor(id);
      toast.success("Đã xóa chuyên ngành.", { duration: 1500 });
      loadMajors();
    } catch (err) {
      console.error(err);
      toast.error("Không thể xóa chuyên ngành.");
    }
  };

  // --- SKILLS ---
  const loadSkills = async () => {
    try {
      const data = await masterDataService.getSkills();
      setSkills(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      toast.error("Không thể tải danh sách kỹ năng.");
    }
  };

  const handleSaveSkill = async (e) => {
    e.preventDefault();
    if (!skillForm.skillName.trim() || !skillForm.skillCode.trim()) {
      toast.error("Vui lòng nhập tên và mã kỹ năng.");
      return;
    }
    try {
      if (editingSkill) {
        await masterDataService.updateSkill(editingSkill.id, skillForm);
        toast.success("Cập nhật kỹ năng thành công!", { duration: 1500 });
      } else {
        await masterDataService.createSkill(skillForm);
        toast.success("Thêm kỹ năng mới thành công!", { duration: 1500 });
      }
      setSkillModalOpen(false);
      loadSkills();
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi lưu kỹ năng.");
    }
  };

  const handleDeleteSkill = async (id, name) => {
    if (!window.confirm(`Bạn có chắc muốn xóa kỹ năng "${name}"?`)) return;
    try {
      await masterDataService.deleteSkill(id);
      toast.success("Đã xóa kỹ năng.", { duration: 1500 });
      loadSkills();
    } catch (err) {
      console.error(err);
      toast.error("Không thể xóa kỹ năng.");
    }
  };

  // --- SERVICES ---
  const loadServices = async () => {
    try {
      const data = await masterDataService.getServiceCategories();
      setServices(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      toast.error("Không thể tải danh mục gói dịch vụ.");
    }
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    if (!serviceForm.name.trim() || !serviceForm.code.trim()) {
      toast.error("Vui lòng nhập tên và mã gói dịch vụ.");
      return;
    }
    try {
      if (editingService) {
        await masterDataService.updateServiceCategory(
          editingService.id,
          serviceForm,
        );
        toast.success("Cập nhật gói dịch vụ thành công!", { duration: 1500 });
      } else {
        await masterDataService.createServiceCategory(serviceForm);
        toast.success("Thêm gói dịch vụ mới thành công!", { duration: 1500 });
      }
      setServiceModalOpen(false);
      loadServices();
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi lưu gói dịch vụ.");
    }
  };

  const handleDeleteService = async (id, name) => {
    if (!window.confirm(`Bạn có chắc muốn xóa gói dịch vụ "${name}"?`)) return;
    try {
      await masterDataService.deleteServiceCategory(id);
      toast.success("Đã xóa gói dịch vụ.", { duration: 1500 });
      loadServices();
    } catch (err) {
      console.error(err);
      toast.error("Không thể xóa gói dịch vụ.");
    }
  };

  // --- BLOG CATEGORIES ---
  const loadBlogCategories = async () => {
    try {
      const data = await masterDataService.getBlogCategories();
      setBlogCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      toast.error("Không thể tải danh mục bài viết.");
    }
  };

  const handleSaveBlogCat = async (e) => {
    e.preventDefault();
    if (!blogCatForm.name.trim()) {
      toast.error("Vui lòng nhập tên chuyên mục.");
      return;
    }
    try {
      if (editingBlogCat) {
        await masterDataService.updateBlogCategory(
          editingBlogCat.id,
          blogCatForm,
        );
        toast.success("Cập nhật chuyên mục thành công!", { duration: 1500 });
      } else {
        await masterDataService.createBlogCategory(blogCatForm);
        toast.success("Thêm chuyên mục mới thành công!", { duration: 1500 });
      }
      setBlogCatModalOpen(false);
      loadBlogCategories();
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi lưu chuyên mục.");
    }
  };

  const handleDeleteBlogCat = async (id, name) => {
    if (!window.confirm(`Bạn có chắc muốn xóa chuyên mục "${name}"?`)) return;
    try {
      await masterDataService.deleteBlogCategory(id);
      toast.success("Đã xóa chuyên mục.", { duration: 1500 });
      loadBlogCategories();
    } catch (err) {
      console.error(err);
      toast.error("Không thể xóa chuyên mục.");
    }
  };

  return (
    <div className="container-fluid py-3 px-4">
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-4 pb-2 border-bottom">
        <div>
          <h4 className="fw-bold mb-1 text-dark">
            <i className="ti ti-database me-2 text-primary"></i>
            Quản Lý Danh Mục Dữ Liệu Hệ Thống (Master Data)
          </h4>
          <p className="text-muted small mb-0">
            Quản trị độc lập các danh mục Cơ sở đào tạo (Universities), Chuyên
            ngành Y Dược (Majors), Kỹ năng (Skills), Gói dịch vụ chăm sóc, và
            Chuyên mục tin tức.
          </p>
        </div>
        <div className="d-flex gap-2 mt-2 mt-md-0">
          {activeTab === "universities" && (
            <button
              className="btn btn-primary btn-sm rounded-pill px-3 shadow-sm d-flex align-items-center gap-1"
              onClick={() => {
                setEditingUni(null);
                setUniForm({
                  name: "",
                  code: "",
                  city: "Hà Nội",
                  type: "MEDICAL_UNIVERSITY",
                  isActive: true,
                });
                setUniModalOpen(true);
              }}
            >
              <i className="ti ti-plus"></i> Thêm Trường
            </button>
          )}
          {activeTab === "majors" && (
            <button
              className="btn btn-primary btn-sm rounded-pill px-3 shadow-sm d-flex align-items-center gap-1"
              onClick={() => {
                setEditingMajor(null);
                setMajorForm({
                  name: "",
                  code: "",
                  degreeLevel: "BACHELOR",
                  isClinical: true,
                  isActive: true,
                });
                setMajorModalOpen(true);
              }}
            >
              <i className="ti ti-plus"></i> Thêm Chuyên Ngành
            </button>
          )}
          {activeTab === "skills" && (
            <button
              className="btn btn-primary btn-sm rounded-pill px-3 shadow-sm d-flex align-items-center gap-1"
              onClick={() => {
                setEditingSkill(null);
                setSkillForm({
                  skillName: "",
                  skillCode: "COMPANIONSHIP",
                  badgeIconUrl: "COMPANIONSHIP",
                  isActive: true,
                });
                setSkillModalOpen(true);
              }}
            >
              <i className="ti ti-plus"></i> Thêm Kỹ Năng
            </button>
          )}
          {activeTab === "services" && (
            <button
              className="btn btn-primary btn-sm rounded-pill px-3 shadow-sm d-flex align-items-center gap-1"
              onClick={() => {
                setEditingService(null);
                setServiceForm({
                  name: "",
                  code: "",
                  description: "",
                  basePriceHourly: 120000,
                  minHours: 2,
                  isActive: true,
                });
                setServiceModalOpen(true);
              }}
            >
              <i className="ti ti-plus"></i> Thêm Gói Dịch Vụ
            </button>
          )}
          {activeTab === "blogCategories" && (
            <button
              className="btn btn-primary btn-sm rounded-pill px-3 shadow-sm d-flex align-items-center gap-1"
              onClick={() => {
                setEditingBlogCat(null);
                setBlogCatForm({
                  name: "",
                  slug: "",
                  description: "",
                  orderIndex: blogCategories.length + 1,
                  isActive: true,
                });
                setBlogCatModalOpen(true);
              }}
            >
              <i className="ti ti-plus"></i> Thêm Chuyên Mục
            </button>
          )}
        </div>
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
                  CƠ SỞ ĐÀO TẠO
                </div>
                <div className="fs-3 fw-bold text-dark">{totalUniversities}</div>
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
                <i className="ti ti-building fs-4"></i>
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
                  CHUYÊN NGÀNH Y DƯỢC
                </div>
                <div className="fs-3 fw-bold text-info">{totalMajors}</div>
              </div>
              <div
                className="rounded-3 d-flex align-items-center justify-content-center"
                style={{
                  width: "44px",
                  height: "44px",
                  backgroundColor: "#f0fdf4",
                  color: "#16a34a",
                }}
              >
                <i className="ti ti-certificate fs-4"></i>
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
                  KỸ NĂNG & HUY HIỆU
                </div>
                <div className="fs-3 fw-bold text-warning">{totalSkills}</div>
              </div>
              <div
                className="rounded-3 d-flex align-items-center justify-content-center"
                style={{
                  width: "44px",
                  height: "44px",
                  backgroundColor: "#fffbeb",
                  color: "#d97706",
                }}
              >
                <i className="ti ti-star fs-4"></i>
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
                  GÓI DỊCH VỤ CHĂM SÓC
                </div>
                <div className="fs-3 fw-bold text-success">{totalServices}</div>
              </div>
              <div
                className="rounded-3 d-flex align-items-center justify-content-center"
                style={{
                  width: "44px",
                  height: "44px",
                  backgroundColor: "#ecfdf5",
                  color: "#059669",
                }}
              >
                <i className="ti ti-heart-handshake fs-4"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <ul className="nav nav-pills mb-4 gap-2 flex-wrap">
        <li className="nav-item">
          <button
            className={`nav-link rounded-pill px-3 py-2 ${activeTab === "universities" ? "active" : "bg-light text-dark"}`}
            onClick={() => setActiveTab("universities")}
          >
            <i className="ti ti-building me-1.5"></i> Trường Y Dược (
            {universities.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link rounded-pill px-3 py-2 ${activeTab === "majors" ? "active" : "bg-light text-dark"}`}
            onClick={() => setActiveTab("majors")}
          >
            <i className="ti ti-certificate me-1.5"></i> Chuyên Ngành Y (
            {majors.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link rounded-pill px-3 py-2 ${activeTab === "skills" ? "active" : "bg-light text-dark"}`}
            onClick={() => setActiveTab("skills")}
          >
            <i className="ti ti-star me-1.5"></i> Kỹ Năng & Huy Hiệu (
            {skills.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link rounded-pill px-3 py-2 ${activeTab === "services" ? "active" : "bg-light text-dark"}`}
            onClick={() => setActiveTab("services")}
          >
            <i className="ti ti-heart-handshake me-1.5"></i> Gói Dịch Vụ (
            {services.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link rounded-pill px-3 py-2 ${activeTab === "blogCategories" ? "active" : "bg-light text-dark"}`}
            onClick={() => setActiveTab("blogCategories")}
          >
            <i className="ti ti-news me-1.5"></i> Chuyên Mục Blog (
            {blogCategories.length})
          </button>
        </li>
      </ul>

      {/* TAB 1: UNIVERSITIES */}
      {activeTab === "universities" && (
        <>
          <AdminSearchFilterBar
            searchValue={uniSearch}
            onSearchChange={(val) => {
              setUniSearch(val);
              setUniPage(1);
            }}
            placeholder="Tìm tên, mã trường hoặc khu vực..."
            filters={[
              {
                value: uniTypeFilter,
                onChange: (val) => {
                  setUniTypeFilter(val);
                  setUniPage(1);
                },
                minWidth: "155px",
                options: [
                  { value: "ALL", label: "Tất cả phân loại" },
                  { value: "MEDICAL_UNIVERSITY", label: "Đại học Y Dược" },
                  { value: "MEDICAL_COLLEGE", label: "Cao đẳng Y tế" },
                  { value: "TRAINING_CENTER", label: "Trung tâm đào tạo" },
                ],
              },
              {
                value: uniStatusFilter,
                onChange: (val) => {
                  setUniStatusFilter(val);
                  setUniPage(1);
                },
                minWidth: "135px",
                options: [
                  { value: "ALL", label: "Tất cả trạng thái" },
                  { value: "ACTIVE", label: "Đang hoạt động" },
                  { value: "INACTIVE", label: "Tạm ẩn" },
                ],
              },
            ]}
          />

          <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: "100px" }}>Mã Trường</th>
                    <th>Tên Cơ Sở Đào Tạo</th>
                    <th>Khu Vực</th>
                    <th>Phân Loại</th>
                    <th>Trạng Thái</th>
                    <th className="text-end pe-4">Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted">
                        Đang tải danh sách trường...
                      </td>
                    </tr>
                  ) : filteredUniversities.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted">
                        Không tìm thấy cơ sở đào tạo nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    paginatedUniversities.map((u) => (
                      <tr key={u.id}>
                        <td className="fw-bold text-primary font-monospace">
                          {u.code}
                        </td>
                        <td className="fw-semibold text-dark">{u.name}</td>
                        <td>
                          <span className="badge bg-light text-secondary border">
                            {u.city || "Toàn quốc"}
                          </span>
                        </td>
                        <td>
                          <span className="badge bg-info-subtle text-info border border-info-subtle">
                            {u.type === "MEDICAL_UNIVERSITY"
                              ? "Đại học Y Dược"
                              : u.type === "MEDICAL_COLLEGE"
                                ? "Cao đẳng Y tế"
                                : "Đào tạo nghề"}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`badge ${u.isActive !== false ? "bg-success-subtle text-success" : "bg-secondary text-white"} rounded-pill`}
                          >
                            {u.isActive !== false ? "Hoạt động" : "Tạm ẩn"}
                          </span>
                        </td>
                        <td className="text-end pe-4">
                          <button
                            className="btn btn-sm btn-outline-primary rounded-circle me-1"
                            style={{
                              width: "32px",
                              height: "32px",
                              padding: 0,
                            }}
                            onClick={() => {
                              setEditingUni(u);
                              setUniForm({
                                name: u.name,
                                code: u.code,
                                city: u.city || "Hà Nội",
                                type: u.type || "MEDICAL_UNIVERSITY",
                                isActive: u.isActive !== false,
                              });
                              setUniModalOpen(true);
                            }}
                          >
                            <i className="ti ti-edit"></i>
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger rounded-circle"
                            style={{
                              width: "32px",
                              height: "32px",
                              padding: 0,
                            }}
                            onClick={() => handleDeleteUni(u.id, u.name)}
                          >
                            <i className="ti ti-trash"></i>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Phân trang cơ sở đào tạo */}
            <div className="card-footer bg-white border-0 py-3">
              <Pagination
                currentPage={uniPage}
                totalItems={filteredUniversities.length}
                pageSize={pageSize}
                onPageChange={setUniPage}
              />
            </div>
          </div>
        </>
      )}

      {/* TAB 2: MAJORS */}
      {activeTab === "majors" && (
        <>
          <AdminSearchFilterBar
            searchValue={majorSearch}
            onSearchChange={(val) => {
              setMajorSearch(val);
              setMajorPage(1);
            }}
            placeholder="Tìm tên chuyên ngành hoặc mã ngành..."
            filters={[
              {
                value: majorLevelFilter,
                onChange: (val) => {
                  setMajorLevelFilter(val);
                  setMajorPage(1);
                },
                minWidth: "150px",
                options: [
                  { value: "ALL", label: "Tất cả hệ đào tạo" },
                  { value: "BACHELOR", label: "Cử nhân (4 năm)" },
                  { value: "COLLEGE", label: "Cao đẳng (3 năm)" },
                  { value: "DOCTOR", label: "Bác sĩ / Chuyên khoa" },
                ],
              },
              {
                value: majorClinicalFilter,
                onChange: (val) => {
                  setMajorClinicalFilter(val);
                  setMajorPage(1);
                },
                minWidth: "150px",
                options: [
                  { value: "ALL", label: "Tất cả đào tạo" },
                  { value: "CLINICAL", label: "Có thực tập lâm sàng" },
                  { value: "THEORETICAL", label: "Lý thuyết" },
                ],
              },
              {
                value: majorStatusFilter,
                onChange: (val) => {
                  setMajorStatusFilter(val);
                  setMajorPage(1);
                },
                minWidth: "135px",
                options: [
                  { value: "ALL", label: "Tất cả trạng thái" },
                  { value: "ACTIVE", label: "Đang hoạt động" },
                  { value: "INACTIVE", label: "Tạm ẩn" },
                ],
              },
            ]}
          />

          <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: "100px" }}>Mã Ngành</th>
                    <th>Tên Chuyên Ngành</th>
                    <th>Hệ Đào Tạo</th>
                    <th>Yêu Cầu Lâm Sàng</th>
                    <th>Trạng Thái</th>
                    <th className="text-end pe-4">Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted">
                        Đang tải danh sách ngành...
                      </td>
                    </tr>
                  ) : filteredMajors.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted">
                        Không tìm thấy chuyên ngành nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    paginatedMajors.map((m) => (
                      <tr key={m.id}>
                        <td className="fw-bold text-primary font-monospace">
                          {m.code}
                        </td>
                        <td className="fw-semibold text-dark">{m.name}</td>
                        <td>
                          <span className="badge bg-light text-dark border">
                            {m.degreeLevel === "BACHELOR"
                              ? "Cử nhân (4 năm)"
                              : m.degreeLevel === "COLLEGE"
                                ? "Cao đẳng (3 năm)"
                                : "Bác sĩ / Chuyên khoa"}
                          </span>
                        </td>
                        <td>
                          {m.isClinical ? (
                            <span className="badge bg-danger-subtle text-danger border border-danger-subtle">
                              <i className="ti ti-check me-1"></i> Có thực tập
                              lâm sàng
                            </span>
                          ) : (
                            <span className="badge bg-secondary-subtle text-secondary">
                              Lý thuyết
                            </span>
                          )}
                        </td>
                        <td>
                          <span
                            className={`badge ${m.isActive !== false ? "bg-success-subtle text-success" : "bg-secondary text-white"} rounded-pill`}
                          >
                            {m.isActive !== false ? "Hoạt động" : "Tạm ẩn"}
                          </span>
                        </td>
                        <td className="text-end pe-4">
                          <button
                            className="btn btn-sm btn-outline-primary rounded-circle me-1"
                            style={{
                              width: "32px",
                              height: "32px",
                              padding: 0,
                            }}
                            onClick={() => {
                              setEditingMajor(m);
                              setMajorForm({
                                name: m.name,
                                code: m.code,
                                degreeLevel: m.degreeLevel || "BACHELOR",
                                isClinical: m.isClinical !== false,
                                isActive: m.isActive !== false,
                              });
                              setMajorModalOpen(true);
                            }}
                          >
                            <i className="ti ti-edit"></i>
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger rounded-circle"
                            style={{
                              width: "32px",
                              height: "32px",
                              padding: 0,
                            }}
                            onClick={() => handleDeleteMajor(m.id, m.name)}
                          >
                            <i className="ti ti-trash"></i>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Phân trang chuyên ngành */}
            <div className="card-footer bg-white border-0 py-3">
              <Pagination
                currentPage={majorPage}
                totalItems={filteredMajors.length}
                pageSize={pageSize}
                onPageChange={setMajorPage}
              />
            </div>
          </div>
        </>
      )}

      {/* TAB 3: SKILLS & TRUE SVG BADGES */}
      {activeTab === "skills" && (
        <>
          <AdminSearchFilterBar
            searchValue={skillSearch}
            onSearchChange={(val) => {
              setSkillSearch(val);
              setSkillPage(1);
            }}
            placeholder="Tìm tên kỹ năng hoặc mã định danh..."
            filters={[
              {
                value: skillStatusFilter,
                onChange: (val) => {
                  setSkillStatusFilter(val);
                  setSkillPage(1);
                },
                minWidth: "135px",
                options: [
                  { value: "ALL", label: "Tất cả trạng thái" },
                  { value: "ACTIVE", label: "Đang hoạt động" },
                  { value: "INACTIVE", label: "Tạm ẩn" },
                ],
              },
            ]}
          />

          <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: "80px" }} className="text-center">
                      Huy Hiệu (SVG)
                    </th>
                    <th style={{ width: "120px" }}>Mã Kỹ Năng</th>
                    <th>Tên Kỹ Năng / Huy Hiệu</th>
                    <th>Phân Nhóm Định Danh</th>
                    <th>Trạng Thái</th>
                    <th className="text-end pe-4">Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted">
                        Đang tải danh sách kỹ năng...
                      </td>
                    </tr>
                  ) : filteredSkills.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted">
                        Không tìm thấy kỹ năng nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    paginatedSkills.map((s) => (
                      <tr key={s.id}>
                        <td className="text-center">
                          <div
                            className="d-inline-flex align-items-center justify-content-center p-2 rounded-circle bg-light border shadow-xs"
                            style={{ width: "42px", height: "42px" }}
                          >
                            <BadgeSvgIcon
                              code={s.badgeIconUrl || s.skillCode}
                              size={24}
                            />
                          </div>
                        </td>
                        <td className="fw-bold text-primary font-monospace">
                          {s.skillCode}
                        </td>
                        <td className="fw-semibold text-dark">{s.skillName}</td>
                        <td>
                          <span className="badge bg-primary-subtle text-primary border border-primary-subtle font-monospace small">
                            {s.badgeIconUrl || s.skillCode}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`badge ${s.isActive !== false ? "bg-success-subtle text-success" : "bg-secondary text-white"} rounded-pill`}
                          >
                            {s.isActive !== false ? "Hoạt động" : "Tạm ẩn"}
                          </span>
                        </td>
                        <td className="text-end pe-4">
                          <button
                            className="btn btn-sm btn-outline-primary rounded-circle me-1"
                            style={{
                              width: "32px",
                              height: "32px",
                              padding: 0,
                            }}
                            onClick={() => {
                              setEditingSkill(s);
                              setSkillForm({
                                skillName: s.skillName,
                                skillCode: s.skillCode,
                                badgeIconUrl: s.badgeIconUrl || s.skillCode,
                                isActive: s.isActive !== false,
                              });
                              setSkillModalOpen(true);
                            }}
                          >
                            <i className="ti ti-edit"></i>
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger rounded-circle"
                            style={{
                              width: "32px",
                              height: "32px",
                              padding: 0,
                            }}
                            onClick={() => handleDeleteSkill(s.id, s.skillName)}
                          >
                            <i className="ti ti-trash"></i>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Phân trang kỹ năng */}
            <div className="card-footer bg-white border-0 py-3">
              <Pagination
                currentPage={skillPage}
                totalItems={filteredSkills.length}
                pageSize={pageSize}
                onPageChange={setSkillPage}
              />
            </div>
          </div>
        </>
      )}

      {/* TAB 4: SERVICES */}
      {activeTab === "services" && (
        <>
          <AdminSearchFilterBar
            searchValue={serviceSearch}
            onSearchChange={(val) => {
              setServiceSearch(val);
              setServicePage(1);
            }}
            placeholder="Tìm tên gói, mã dịch vụ hoặc mô tả..."
            filters={[
              {
                value: serviceStatusFilter,
                onChange: (val) => {
                  setServiceStatusFilter(val);
                  setServicePage(1);
                },
                minWidth: "135px",
                options: [
                  { value: "ALL", label: "Tất cả trạng thái" },
                  { value: "ACTIVE", label: "Đang hoạt động" },
                  { value: "INACTIVE", label: "Tạm ẩn" },
                ],
              },
            ]}
          />

          <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: "100px" }}>Mã Gói</th>
                    <th>Tên Gói Dịch Vụ</th>
                    <th>Đơn Giá Cơ Bản</th>
                    <th>Thời Lượng Tối Thiểu</th>
                    <th>Trạng Thái</th>
                    <th className="text-end pe-4">Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted">
                        Đang tải danh sách dịch vụ...
                      </td>
                    </tr>
                  ) : filteredServices.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted">
                        Không tìm thấy gói dịch vụ nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    paginatedServices.map((svc) => (
                      <tr key={svc.id}>
                        <td className="fw-bold text-primary font-monospace">
                          {svc.code}
                        </td>
                        <td>
                          <div className="fw-semibold text-dark">
                            {svc.name}
                          </div>
                          {svc.description && (
                            <div
                              className="text-muted small text-truncate"
                              style={{ maxWidth: "300px" }}
                            >
                              {svc.description}
                            </div>
                          )}
                        </td>
                        <td className="fw-bold text-success font-monospace">
                          {Number(
                            svc.basePrice || svc.basePriceHourly || 120000,
                          ).toLocaleString("vi-VN")}{" "}
                          đ/h
                        </td>
                        <td>{svc.minHours || 2} giờ</td>
                        <td>
                          <span
                            className={`badge ${svc.isActive !== false ? "bg-success-subtle text-success" : "bg-secondary text-white"} rounded-pill`}
                          >
                            {svc.isActive !== false ? "Hoạt động" : "Tạm ẩn"}
                          </span>
                        </td>
                        <td className="text-end pe-4">
                          <button
                            className="btn btn-sm btn-outline-primary rounded-circle me-1"
                            style={{
                              width: "32px",
                              height: "32px",
                              padding: 0,
                            }}
                            onClick={() => {
                              setEditingService(svc);
                              setServiceForm({
                                name: svc.name,
                                code: svc.code,
                                description: svc.description || "",
                                basePriceHourly:
                                  svc.basePrice ||
                                  svc.basePriceHourly ||
                                  120000,
                                minHours: svc.minHours || 2,
                                isActive: svc.isActive !== false,
                              });
                              setServiceModalOpen(true);
                            }}
                          >
                            <i className="ti ti-edit"></i>
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger rounded-circle"
                            style={{
                              width: "32px",
                              height: "32px",
                              padding: 0,
                            }}
                            onClick={() =>
                              handleDeleteService(svc.id, svc.name)
                            }
                          >
                            <i className="ti ti-trash"></i>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Phân trang gói dịch vụ */}
            <div className="card-footer bg-white border-0 py-3">
              <Pagination
                currentPage={servicePage}
                totalItems={filteredServices.length}
                pageSize={pageSize}
                onPageChange={setServicePage}
              />
            </div>
          </div>
        </>
      )}

      {/* TAB 5: BLOG CATEGORIES */}
      {activeTab === "blogCategories" && (
        <>
          <AdminSearchFilterBar
            searchValue={blogCatSearch}
            onSearchChange={(val) => {
              setBlogCatSearch(val);
              setBlogCatPage(1);
            }}
            placeholder="Tìm tên chuyên mục, slug hoặc mô tả..."
            filters={[
              {
                value: blogCatStatusFilter,
                onChange: (val) => {
                  setBlogCatStatusFilter(val);
                  setBlogCatPage(1);
                },
                minWidth: "135px",
                options: [
                  { value: "ALL", label: "Tất cả trạng thái" },
                  { value: "ACTIVE", label: "Đang hoạt động" },
                  { value: "INACTIVE", label: "Tạm ẩn" },
                ],
              },
            ]}
          />

          <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: "70px" }} className="text-center">
                      Thứ Tự
                    </th>
                    <th>Tên Chuyên Mục</th>
                    <th>Đường Dẫn Slug</th>
                    <th>Mô Tả Chuyên Mục</th>
                    <th>Trạng Thái</th>
                    <th className="text-end pe-4">Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted">
                        Đang tải chuyên mục...
                      </td>
                    </tr>
                  ) : filteredBlogCategories.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted">
                        Không tìm thấy chuyên mục nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    paginatedBlogCategories.map((c) => (
                      <tr key={c.id}>
                        <td className="text-center fw-bold text-muted font-monospace">
                          {c.orderIndex || 1}
                        </td>
                        <td className="fw-semibold text-dark">{c.name}</td>
                        <td>
                          <code className="text-primary">{c.slug}</code>
                        </td>
                        <td
                          className="text-muted small text-truncate"
                          style={{ maxWidth: "350px" }}
                        >
                          {c.description ||
                            "Chuyên mục bài viết y tế & sức khỏe người cao tuổi"}
                        </td>
                        <td>
                          <span
                            className={`badge ${c.isActive !== false ? "bg-success-subtle text-success" : "bg-secondary text-white"} rounded-pill`}
                          >
                            {c.isActive !== false ? "Hoạt động" : "Tạm ẩn"}
                          </span>
                        </td>
                        <td className="text-end pe-4">
                          <button
                            className="btn btn-sm btn-outline-primary rounded-circle me-1"
                            style={{
                              width: "32px",
                              height: "32px",
                              padding: 0,
                            }}
                            onClick={() => {
                              setEditingBlogCat(c);
                              setBlogCatForm({
                                name: c.name,
                                slug: c.slug,
                                description: c.description || "",
                                orderIndex: c.orderIndex || 1,
                                isActive: c.isActive !== false,
                              });
                              setBlogCatModalOpen(true);
                            }}
                          >
                            <i className="ti ti-edit"></i>
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger rounded-circle"
                            style={{
                              width: "32px",
                              height: "32px",
                              padding: 0,
                            }}
                            onClick={() => handleDeleteBlogCat(c.id, c.name)}
                          >
                            <i className="ti ti-trash"></i>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Phân trang chuyên mục */}
            <div className="card-footer bg-white border-0 py-3">
              <Pagination
                currentPage={blogCatPage}
                totalItems={filteredBlogCategories.length}
                pageSize={pageSize}
                onPageChange={setBlogCatPage}
              />
            </div>
          </div>
        </>
      )}

      {/* COMPACT MODAL: UNIVERSITY */}
      {uniModalOpen && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered modal-md">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header py-2.5 px-3 border-0 border-bottom">
                <h6 className="modal-title fw-bold text-dark">
                  {editingUni ? "Cập Nhật Cơ Sở Đào Tạo" : "Thêm Cơ Sở Đào Tạo"}
                </h6>
                <button
                  type="button"
                  className="btn-close btn-sm"
                  onClick={() => setUniModalOpen(false)}
                ></button>
              </div>
              <form onSubmit={handleSaveUni}>
                <div
                  className="modal-body p-3"
                  style={{ maxHeight: "75vh", overflowY: "auto" }}
                >
                  <div className="row g-2 mb-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Tên trường đại học / cao đẳng *
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3"
                        placeholder="VD: Đại học Y Dược TP.HCM"
                        value={uniForm.name}
                        onChange={(e) =>
                          setUniForm({ ...uniForm, name: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Mã trường *
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3 font-monospace text-uppercase"
                        placeholder="UMP"
                        value={uniForm.code}
                        onChange={(e) =>
                          setUniForm({
                            ...uniForm,
                            code: e.target.value.toUpperCase(),
                          })
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="row g-2 mb-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Tỉnh / Thành phố
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3"
                        placeholder="TP.HCM"
                        value={uniForm.city}
                        onChange={(e) =>
                          setUniForm({ ...uniForm, city: e.target.value })
                        }
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Phân loại trường
                      </label>
                      <select
                        className="form-select form-select-sm rounded-3"
                        style={{ height: "60px" }}
                        value={uniForm.type}
                        onChange={(e) =>
                          setUniForm({ ...uniForm, type: e.target.value })
                        }
                      >
                        <option value="MEDICAL_UNIVERSITY">
                          Đại Học Y Dược
                        </option>
                        <option value="MEDICAL_COLLEGE">Cao Đẳng Y Tế</option>
                        <option value="TRAINING_CENTER">
                          Trung Tâm Đào Tạo Nghề
                        </option>
                      </select>
                    </div>
                  </div>
                  <div className="form-check form-switch mt-2">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="uniActiveCheck"
                      checked={uniForm.isActive}
                      onChange={(e) =>
                        setUniForm({ ...uniForm, isActive: e.target.checked })
                      }
                    />
                    <label
                      className="form-check-label small"
                      htmlFor="uniActiveCheck"
                    >
                      Kích hoạt hiển thị cho eKYC
                    </label>
                  </div>
                </div>
                <div className="modal-footer py-2 px-3 border-0 border-top bg-light rounded-bottom-4">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setUniModalOpen(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary rounded-pill px-4"
                  >
                    Lưu
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* COMPACT MODAL: MAJOR */}
      {majorModalOpen && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered modal-md">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header py-2.5 px-3 border-0 border-bottom">
                <h6 className="modal-title fw-bold text-dark">
                  {editingMajor
                    ? "Cập Nhật Chuyên Ngành"
                    : "Thêm Chuyên Ngành Mới"}
                </h6>
                <button
                  type="button"
                  className="btn-close btn-sm"
                  onClick={() => setMajorModalOpen(false)}
                ></button>
              </div>
              <form onSubmit={handleSaveMajor}>
                <div
                  className="modal-body p-3"
                  style={{ maxHeight: "75vh", overflowY: "auto" }}
                >
                  <div className="row g-2 mb-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Tên chuyên ngành *
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3"
                        placeholder="VD: Điều dưỡng Đa khoa"
                        value={majorForm.name}
                        onChange={(e) =>
                          setMajorForm({ ...majorForm, name: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Mã ngành *
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3 font-monospace text-uppercase"
                        placeholder="NURSING"
                        value={majorForm.code}
                        onChange={(e) =>
                          setMajorForm({
                            ...majorForm,
                            code: e.target.value.toUpperCase(),
                          })
                        }
                        required
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold mb-1">
                      Hệ đào tạo
                    </label>
                    <select
                      className="form-select form-select-sm rounded-3"
                      value={majorForm.degreeLevel}
                      onChange={(e) =>
                        setMajorForm({
                          ...majorForm,
                          degreeLevel: e.target.value,
                        })
                      }
                    >
                      <option value="BACHELOR">Cử Nhân (Đại Học)</option>
                      <option value="COLLEGE">Cao Đẳng</option>
                      <option value="DOCTOR">Bác Sĩ / Chuyên Khoa</option>
                    </select>
                  </div>
                  <div className="form-check form-switch mb-2">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="majorClinicalCheck"
                      checked={majorForm.isClinical}
                      onChange={(e) =>
                        setMajorForm({
                          ...majorForm,
                          isClinical: e.target.checked,
                        })
                      }
                    />
                    <label
                      className="form-check-label small"
                      htmlFor="majorClinicalCheck"
                    >
                      Có thực hành / thực tập lâm sàng bệnh viện
                    </label>
                  </div>
                  <div className="form-check form-switch">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="majorActiveCheck"
                      checked={majorForm.isActive}
                      onChange={(e) =>
                        setMajorForm({
                          ...majorForm,
                          isActive: e.target.checked,
                        })
                      }
                    />
                    <label
                      className="form-check-label small"
                      htmlFor="majorActiveCheck"
                    >
                      Đang hoạt động trên hệ thống
                    </label>
                  </div>
                </div>
                <div className="modal-footer py-2 px-3 border-0 border-top bg-light rounded-bottom-4">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setMajorModalOpen(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary rounded-pill px-4"
                  >
                    Lưu
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* COMPACT MODAL: SKILL & TRUE SVG BADGE */}
      {skillModalOpen && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered modal-md">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header py-2.5 px-3 border-0 border-bottom">
                <h6 className="modal-title fw-bold text-dark">
                  {editingSkill
                    ? "Cập Nhật Kỹ Năng & Huy Hiệu"
                    : "Thêm Kỹ Năng / Huy Hiệu Mới"}
                </h6>
                <button
                  type="button"
                  className="btn-close btn-sm"
                  onClick={() => setSkillModalOpen(false)}
                ></button>
              </div>
              <form onSubmit={handleSaveSkill}>
                <div
                  className="modal-body p-3"
                  style={{ maxHeight: "75vh", overflowY: "auto" }}
                >
                  <div className="row g-2 mb-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Tên kỹ năng / năng lực *
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3"
                        placeholder="VD: Kỹ năng Chăm sóc Bệnh nhân Liệt Giường"
                        value={skillForm.skillName}
                        onChange={(e) =>
                          setSkillForm({
                            ...skillForm,
                            skillName: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Mã kỹ năng *
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3 font-monospace text-uppercase"
                        placeholder="BEDRIDDEN_CARE"
                        value={skillForm.skillCode}
                        onChange={(e) =>
                          setSkillForm({
                            ...skillForm,
                            skillCode: e.target.value.toUpperCase(),
                          })
                        }
                        required
                      />
                    </div>
                  </div>

                  {/* SVG Badge Selector & Live Vector Preview */}
                  <div className="mb-3 p-3 bg-light rounded-3 border">
                    <label className="form-label small fw-bold mb-2 d-flex align-items-center justify-content-between">
                      <span>Chọn Biểu Tượng Huy Hiệu (True Vector SVG)</span>
                      <span className="badge bg-primary-subtle text-primary">
                        Vector Chuẩn
                      </span>
                    </label>
                    <div className="d-flex align-items-center gap-3">
                      <div
                        className="d-flex align-items-center justify-content-center p-2 rounded-circle bg-white shadow-sm border"
                        style={{ width: "48px", height: "48px" }}
                      >
                        <BadgeSvgIcon
                          code={skillForm.badgeIconUrl || skillForm.skillCode}
                          size={30}
                        />
                      </div>
                      <select
                        className="form-select form-select-sm rounded-3 flex-grow-1"
                        value={skillForm.badgeIconUrl}
                        onChange={(e) =>
                          setSkillForm({
                            ...skillForm,
                            badgeIconUrl: e.target.value,
                          })
                        }
                      >
                        {BADGE_OPTIONS.map((opt) => (
                          <option key={opt.code} value={opt.code}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="small text-muted mt-2">
                      Biểu tượng hiển thị dưới dạng vector SVG sắc nét trên màn
                      hình và profile Hộ lý.
                    </div>
                  </div>

                  <div className="form-check form-switch">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="skillActiveCheck"
                      checked={skillForm.isActive}
                      onChange={(e) =>
                        setSkillForm({
                          ...skillForm,
                          isActive: e.target.checked,
                        })
                      }
                    />
                    <label
                      className="form-check-label small"
                      htmlFor="skillActiveCheck"
                    >
                      Cho phép cấp và hiển thị huy hiệu
                    </label>
                  </div>
                </div>
                <div className="modal-footer py-2 px-3 border-0 border-top bg-light rounded-bottom-4">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setSkillModalOpen(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary rounded-pill px-4"
                  >
                    Lưu Kỹ Năng
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* COMPACT MODAL: SERVICE CATEGORY */}
      {serviceModalOpen && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered modal-md">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header py-2.5 px-3 border-0 border-bottom">
                <h6 className="modal-title fw-bold text-dark">
                  {editingService
                    ? "Cập Nhật Gói Dịch Vụ"
                    : "Thêm Gói Dịch Vụ Mới"}
                </h6>
                <button
                  type="button"
                  className="btn-close btn-sm"
                  onClick={() => setServiceModalOpen(false)}
                ></button>
              </div>
              <form onSubmit={handleSaveService}>
                <div
                  className="modal-body p-3"
                  style={{ maxHeight: "75vh", overflowY: "auto" }}
                >
                  <div className="row g-2 mb-2.5">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Tên gói dịch vụ chăm sóc *
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3"
                        placeholder="VD: Chăm sóc Toàn diện & ADLs"
                        value={serviceForm.name}
                        onChange={(e) =>
                          setServiceForm({
                            ...serviceForm,
                            name: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Mã gói *
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3 font-monospace text-uppercase"
                        placeholder="PKG_ADL_COMPREHENSIVE"
                        value={serviceForm.code}
                        onChange={(e) =>
                          setServiceForm({
                            ...serviceForm,
                            code: e.target.value.toUpperCase(),
                          })
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="row g-2 mb-2.5">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Giá theo giờ (VND) *
                      </label>
                      <input
                        type="number"
                        step="5000"
                        className="form-control form-control-sm rounded-3 font-monospace"
                        placeholder="130000"
                        value={serviceForm.basePriceHourly}
                        onChange={(e) =>
                          setServiceForm({
                            ...serviceForm,
                            basePriceHourly: Number(e.target.value),
                          })
                        }
                        required
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Thời lượng tối thiểu (giờ)
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="24"
                        className="form-control form-control-sm rounded-3"
                        value={serviceForm.minHours}
                        onChange={(e) =>
                          setServiceForm({
                            ...serviceForm,
                            minHours: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="mb-2.5">
                    <label className="form-label small fw-bold mb-1">
                      Mô tả chi tiết gói chăm sóc
                    </label>
                    <textarea
                      rows="2"
                      className="form-control form-control-sm rounded-3"
                      placeholder="Hỗ trợ tắm rửa, thay bỉm, vệ sinh tỳ đè, cho ăn, giám sát dùng thuốc..."
                      value={serviceForm.description}
                      onChange={(e) =>
                        setServiceForm({
                          ...serviceForm,
                          description: e.target.value,
                        })
                      }
                    ></textarea>
                  </div>
                  <div className="form-check form-switch">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="svcActiveCheck"
                      checked={serviceForm.isActive}
                      onChange={(e) =>
                        setServiceForm({
                          ...serviceForm,
                          isActive: e.target.checked,
                        })
                      }
                    />
                    <label
                      className="form-check-label small"
                      htmlFor="svcActiveCheck"
                    >
                      Mở cho khách hàng đặt lịch trên app
                    </label>
                  </div>
                </div>
                <div className="modal-footer py-2 px-3 border-0 border-top bg-light rounded-bottom-4">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setServiceModalOpen(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary rounded-pill px-4"
                  >
                    Lưu Gói Dịch Vụ
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* COMPACT MODAL: BLOG CATEGORY */}
      {blogCatModalOpen && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered modal-md">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header py-2.5 px-3 border-0 border-bottom">
                <h6 className="modal-title fw-bold text-dark">
                  {editingBlogCat
                    ? "Cập Nhật Chuyên Mục Blog"
                    : "Thêm Chuyên Mục Blog Mới"}
                </h6>
                <button
                  type="button"
                  className="btn-close btn-sm"
                  onClick={() => setBlogCatModalOpen(false)}
                ></button>
              </div>
              <form onSubmit={handleSaveBlogCat}>
                <div
                  className="modal-body p-3"
                  style={{ maxHeight: "75vh", overflowY: "auto" }}
                >
                  <div className="row g-2 mb-2.5">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Tên chuyên mục *
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3"
                        placeholder="VD: Dinh Dưỡng Lão Khoa"
                        value={blogCatForm.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBlogCatForm((prev) => ({
                            ...prev,
                            name: val,
                            slug: editingBlogCat
                              ? prev.slug
                              : val
                                  .toLowerCase()
                                  .replace(/[^a-z0-9]/g, "-")
                                  .replace(/-+/g, "-"),
                          }));
                        }}
                        required
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Thứ tự hiển thị
                      </label>
                      <input
                        type="number"
                        min="1"
                        className="form-control form-control-sm rounded-3 text-center"
                        value={blogCatForm.orderIndex}
                        onChange={(e) =>
                          setBlogCatForm({
                            ...blogCatForm,
                            orderIndex: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="mb-2.5">
                    <label className="form-label small fw-bold mb-1">
                      Đường dẫn Slug
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm rounded-3 font-monospace"
                      placeholder="dinh-duong-lao-khoa"
                      value={blogCatForm.slug}
                      onChange={(e) =>
                        setBlogCatForm({ ...blogCatForm, slug: e.target.value })
                      }
                    />
                  </div>
                  <div className="mb-2.5">
                    <label className="form-label small fw-bold mb-1">
                      Mô tả chuyên mục
                    </label>
                    <textarea
                      rows="2"
                      className="form-control form-control-sm rounded-3"
                      placeholder="Cẩm nang dinh dưỡng, các bữa ăn lâm sàng cho người già tim mạch, đái tháo đường..."
                      value={blogCatForm.description}
                      onChange={(e) =>
                        setBlogCatForm({
                          ...blogCatForm,
                          description: e.target.value,
                        })
                      }
                    ></textarea>
                  </div>
                  <div className="form-check form-switch">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="catActiveCheck"
                      checked={blogCatForm.isActive}
                      onChange={(e) =>
                        setBlogCatForm({
                          ...blogCatForm,
                          isActive: e.target.checked,
                        })
                      }
                    />
                    <label
                      className="form-check-label small"
                      htmlFor="catActiveCheck"
                    >
                      Kích hoạt hiển thị trên trang tin tức
                    </label>
                  </div>
                </div>
                <div className="modal-footer py-2 px-3 border-0 border-top bg-light rounded-bottom-4">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setBlogCatModalOpen(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary rounded-pill px-4"
                  >
                    Lưu Chuyên Mục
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

export default AdminMasterData;
