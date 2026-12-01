import React, { useState, useEffect } from "react";
import toast from "../../utils/toast";
import { blogService } from "../../services/blogService";
import { AdminSearchFilterBar } from "../../components/shared/AdminSearchFilterBar";
import { Pagination } from "../../components/shared/Pagination";

export function AdminBlogs() {
  const [blogs, setBlogs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  // Modal State for Blog
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBlog, setEditingBlog] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [blogForm, setBlogForm] = useState({
    title: "",
    slug: "",
    category: "Sức khỏe & Trí nhớ",
    summary: "",
    content: "",
    thumbnailUrl: "",
    fileName: "",
    authorName: "Ban Chuyên môn CareGiv",
    isPublished: true,
  });

  // Modal State for Category Quick Management
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");

  // Load Categories on mount
  useEffect(() => {
    loadCategories();
  }, []);

  // Instant Debounced Search on keyword or categoryFilter change
  useEffect(() => {
    const timer = setTimeout(() => {
      loadBlogs();
    }, 300);
    return () => clearTimeout(timer);
  }, [keyword, categoryFilter, page]);

  const loadCategories = async () => {
    try {
      const res = await blogService.adminGetCategories();
      if (Array.isArray(res)) {
        setCategories(res);
      }
    } catch (err) {
      console.warn("Could not load categories:", err);
    }
  };

  const loadBlogs = async () => {
    setLoading(true);
    try {
      const res = await blogService.adminGetBlogs(
        page,
        10,
        keyword,
        categoryFilter,
      );
      if (res && res.content) {
        setBlogs(res.content);
        setTotalElements(res.totalElements || res.content.length);
      } else if (Array.isArray(res)) {
        setBlogs(res);
        setTotalElements(res.length);
      } else {
        setBlogs([]);
      }
    } catch (err) {
      console.error(err);
      toast.error("Không thể tải danh sách bài viết blog.");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (blog = null) => {
    if (blog) {
      setEditingBlog(blog);
      setBlogForm({
        title: blog.title || "",
        slug: blog.slug || "",
        category: blog.category || categories[0]?.name || "Sức khỏe & Trí nhớ",
        summary: blog.summary || "",
        content: blog.content || "",
        thumbnailUrl: blog.thumbnailUrl || "",
        fileName:
          blog.fileName ||
          (blog.thumbnailUrl ? blog.thumbnailUrl.split("/").pop() : ""),
        authorName: blog.authorName || "Ban Chuyên môn CareGiv",
        isPublished: blog.isPublished !== false,
      });
    } else {
      setEditingBlog(null);
      setBlogForm({
        title: "",
        slug: "",
        category: categories[0]?.name || "Sức khỏe & Trí nhớ",
        summary: "",
        content: "",
        thumbnailUrl: "",
        fileName: "",
        authorName: "Ban Chuyên môn CareGiv",
        isPublished: true,
      });
    }
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      setUploadingImage(true);
      const formData = new FormData();
      formData.append("file", file);
      const res = await api.upload("/api/upload", formData);
      setBlogForm((prev) => ({
        ...prev,
        thumbnailUrl: res.url,
        fileName: res.fileName || file.name,
      }));
      toast.success(`Đã chọn và tải lên ảnh: ${file.name}`, { duration: 1500 });
    } catch (err) {
      const blobUrl = URL.createObjectURL(file);
      setBlogForm((prev) => ({
        ...prev,
        thumbnailUrl: blobUrl,
        fileName: file.name,
      }));
      toast.success(`Đã chọn ảnh: ${file.name}`, { duration: 1500 });
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const generateSlug = (title) => {
    return title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[đĐ]/g, "d")
      .replace(/[^a-z0-9 -]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  };

  const handleTitleChange = (e) => {
    const val = e.target.value;
    if (!editingBlog) {
      setBlogForm((prev) => ({
        ...prev,
        title: val,
        slug: generateSlug(val),
      }));
    } else {
      setBlogForm((prev) => ({ ...prev, title: val }));
    }
  };

  const handleSaveBlog = async (e) => {
    e.preventDefault();
    if (!blogForm.title.trim()) {
      toast.error("Vui lòng nhập tiêu đề bài viết.");
      return;
    }
    if (!blogForm.content.trim()) {
      toast.error("Vui lòng nhập nội dung bài viết.");
      return;
    }

    try {
      if (editingBlog) {
        await blogService.adminUpdateBlog(editingBlog.id, blogForm);
        toast.success("Cập nhật bài viết thành công!", { duration: 1500 });
      } else {
        await blogService.adminCreateBlog(blogForm);
        toast.success("Đăng bài viết mới thành công!", { duration: 1500 });
      }
      setModalOpen(false);
      loadBlogs();
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi lưu bài viết.");
    }
  };

  const handleDeleteBlog = async (id, title) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa bài viết "${title}"?`))
      return;
    try {
      await blogService.adminDeleteBlog(id);
      toast.success("Đã xóa bài viết.", { duration: 1500 });
      loadBlogs();
    } catch (err) {
      console.error(err);
      toast.error("Không thể xóa bài viết.");
    }
  };

  const handleTogglePublish = async (blog) => {
    try {
      await blogService.adminUpdateBlog(blog.id, {
        ...blog,
        isPublished: !blog.isPublished,
      });
      toast.success(
        !blog.isPublished ? "Đã xuất bản bài viết!" : "Đã chuyển về bản nháp.",
        { duration: 1500 },
      );
      loadBlogs();
    } catch (err) {
      console.error(err);
      toast.error("Lỗi thay đổi trạng thái xuất bản.");
    }
  };

  const handleQuickAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await blogService.adminCreateCategory({
        name: newCatName.trim(),
        slug: generateSlug(newCatName.trim()),
        orderIndex: categories.length + 1,
        isActive: true,
      });
      toast.success("Thêm chuyên mục mới thành công!", { duration: 1500 });
      setNewCatName("");
      loadCategories();
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi thêm chuyên mục.");
    }
  };

  const handleDeleteCategory = async (id, name) => {
    if (!window.confirm(`Xóa chuyên mục "${name}"?`)) return;
    try {
      await blogService.adminDeleteCategory(id);
      toast.success("Đã xóa chuyên mục.", { duration: 1500 });
      loadCategories();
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
            <i className="ti ti-news me-2 text-primary"></i>
            Quản Lý Blog & Tin Tức Sức Khỏe Người Cao Tuổi
          </h4>
          <p className="text-muted small mb-0">
            Đăng tải, cập nhật các cẩm nang chăm sóc sức khỏe, chế độ dinh dưỡng
            và kỹ năng lâm sàng cho gia đình và hộ lý.
          </p>
        </div>
        <div className="d-flex gap-2 mt-2 mt-md-0">
          <button
            className="btn btn-outline-secondary btn-sm rounded-pill px-3 shadow-xs d-flex align-items-center gap-1"
            onClick={() => setCatModalOpen(true)}
          >
            <i className="ti ti-folder"></i> Quản Lý Chuyên Mục (
            {categories.length})
          </button>
          <button
            className="btn btn-primary btn-sm rounded-pill px-3 shadow-sm d-flex align-items-center gap-1"
            onClick={() => handleOpenModal()}
          >
            <i className="ti ti-plus"></i> Đăng Bài Viết Mới
          </button>
        </div>
      </div>

      {/* 4 Cards Hiển Thị Tổng Quan (Overview Stats) */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <div className="bg-white p-3 rounded-4 shadow-sm border border-light-subtle d-flex align-items-center justify-content-between">
            <div>
              <div
                className="text-secondary small fw-bold text-uppercase letter-spacing-1 mb-1"
                style={{ fontSize: "11px" }}
              >
                TỔNG SỐ BÀI VIẾT
              </div>
              <div className="fs-3 fw-bold text-dark">{totalElements}</div>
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
              <i className="ti ti-news fs-4"></i>
            </div>
          </div>
        </div>

        <div className="col-6 col-md-3">
          <div className="bg-white p-3 rounded-4 shadow-sm border border-light-subtle d-flex align-items-center justify-content-between">
            <div>
              <div
                className="text-secondary small fw-bold text-uppercase letter-spacing-1 mb-1"
                style={{ fontSize: "11px" }}
              >
                ĐÃ XUẤT BẢN
              </div>
              <div className="fs-3 fw-bold text-success">
                {blogs.filter((b) => b.isPublished !== false).length}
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
              <i className="ti ti-circle-check fs-4"></i>
            </div>
          </div>
        </div>

        <div className="col-6 col-md-3">
          <div className="bg-white p-3 rounded-4 shadow-sm border border-light-subtle d-flex align-items-center justify-content-between">
            <div>
              <div
                className="text-secondary small fw-bold text-uppercase letter-spacing-1 mb-1"
                style={{ fontSize: "11px" }}
              >
                BẢN NHÁP
              </div>
              <div className="fs-3 fw-bold text-warning">
                {blogs.filter((b) => b.isPublished === false).length}
              </div>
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
              <i className="ti ti-file-pencil fs-4"></i>
            </div>
          </div>
        </div>

        <div className="col-6 col-md-3">
          <div className="bg-white p-3 rounded-4 shadow-sm border border-light-subtle d-flex align-items-center justify-content-between">
            <div>
              <div
                className="text-secondary small fw-bold text-uppercase letter-spacing-1 mb-1"
                style={{ fontSize: "11px" }}
              >
                CHUYÊN MỤC BÀI VIẾT
              </div>
              <div className="fs-3 fw-bold text-info">{categories.length}</div>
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
              <i className="ti ti-folder fs-4"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Unified Seamless Search & Filter Bar */}
      <AdminSearchFilterBar
        placeholder="Tìm kiếm tức thì theo tiêu đề, tác giả..."
        searchValue={keyword}
        onSearchChange={(val) => setKeyword(val)}
        filters={[
          {
            value: categoryFilter,
            onChange: (val) => {
              setCategoryFilter(val);
              setPage(0);
            },
            minWidth: "200px",
            options: [
              { value: "", label: `Tất cả chuyên mục (${categories.length})` },
              ...categories.map((c) => ({ value: c.name, label: c.name })),
            ],
          },
        ]}
        extraRight={
          <div className="d-flex align-items-center gap-2">
            {(keyword || categoryFilter) && (
              <button
                type="button"
                className="btn btn-sm btn-light rounded-pill px-3 text-muted py-1"
                onClick={() => {
                  setKeyword("");
                  setCategoryFilter("");
                  setPage(0);
                }}
              >
                <i className="ti ti-x me-1"></i> Xóa lọc
              </button>
            )}
            <span className="small text-muted d-none d-sm-inline">
              Tổng cộng: <strong>{totalElements}</strong> bài viết
            </span>
          </div>
        }
      />

      {/* Blogs Table */}
      <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: "80px" }}>Ảnh Bìa</th>
                <th>Tiêu Đề Bài Viết</th>
                <th>Chuyên Mục</th>
                <th>Tác Giả</th>
                <th>Lượt Xem</th>
                <th>Trạng Thái</th>
                <th className="text-end pe-4">Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-4 text-muted">
                    Đang tìm kiếm bài viết...
                  </td>
                </tr>
              ) : blogs.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-5 text-muted">
                    <i className="ti ti-news-off fs-1 d-block mb-2 text-secondary"></i>
                    Không tìm thấy bài viết nào phù hợp.
                  </td>
                </tr>
              ) : (
                blogs.map((b) => (
                  <tr key={b.id || b.slug}>
                    <td>
                      <img
                        src={b.thumbnailUrl || "/assets/images/service-img.jpg"}
                        alt={b.title}
                        className="rounded-3 object-fit-cover shadow-xs flex-shrink-0"
                        style={{ width: "56px", height: "36px" }}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = "/assets/images/service-img.jpg";
                        }}
                      />
                    </td>
                    <td>
                      <div
                        className="fw-semibold text-dark mb-0 line-clamp-1"
                        style={{ maxWidth: "320px" }}
                      >
                        {b.title}
                      </div>
                      <small className="text-muted font-monospace">
                        {b.slug}
                      </small>
                    </td>
                    <td>
                      <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill">
                        {b.category || "Sức khỏe người già"}
                      </span>
                    </td>
                    <td>
                      <div className="small fw-semibold text-dark">
                        {b.authorName || "CareGiv"}
                      </div>
                      <small className="text-muted">
                        {b.createdAt
                          ? new Date(b.createdAt).toLocaleDateString("vi-VN")
                          : ""}
                      </small>
                    </td>
                    <td>
                      <span className="small text-muted font-monospace">
                        <i className="ti ti-eye me-1"></i>
                        {b.viewsCount || 0}
                      </span>
                    </td>
                    <td>
                      <button
                        className={`badge border-0 rounded-pill px-3 py-1.5 cursor-pointer ${
                          b.isPublished !== false
                            ? "bg-success-subtle text-success"
                            : "bg-secondary-subtle text-secondary"
                        }`}
                        onClick={() => handleTogglePublish(b)}
                        title="Bấm để đổi trạng thái"
                      >
                        {b.isPublished !== false ? "Đã xuất bản" : "Bản nháp"}
                      </button>
                    </td>
                    <td className="text-end pe-4">
                      <button
                        className="btn btn-sm btn-outline-primary rounded-circle me-1"
                        style={{ width: "32px", height: "32px", padding: 0 }}
                        onClick={() => handleOpenModal(b)}
                        title="Chỉnh sửa"
                      >
                        <i className="ti ti-edit"></i>
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger rounded-circle"
                        style={{ width: "32px", height: "32px", padding: 0 }}
                        onClick={() => handleDeleteBlog(b.id, b.title)}
                        title="Xóa bài"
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

        {/* Phân trang khi có từ 10 bản ghi trở lên */}
        <div className="p-3 bg-white border-top">
          <Pagination
            currentPage={page + 1}
            totalItems={totalElements}
            pageSize={10}
            onPageChange={(p) => setPage(p - 1)}
          />
        </div>
      </div>

      {/* COMPACT MODAL: CREATE / EDIT BLOG */}
      {modalOpen && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header py-2.5 px-3 border-0 border-bottom">
                <h6 className="modal-title fw-bold text-dark">
                  {editingBlog ? "Chỉnh Sửa Bài Viết" : "Soạn Bài Viết Mới"}
                </h6>
                <button
                  type="button"
                  className="btn-close btn-sm"
                  onClick={() => setModalOpen(false)}
                ></button>
              </div>
              <form onSubmit={handleSaveBlog}>
                <div
                  className="modal-body p-3"
                  style={{ maxHeight: "75vh", overflowY: "auto" }}
                >
                  <div className="row g-2 mb-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Tiêu đề bài viết *
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3"
                        placeholder="VD: 5 Dấu hiệu nhận biết sớm bệnh sa sút trí tuệ ở người cao tuổi..."
                        value={blogForm.title}
                        onChange={handleTitleChange}
                        required
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Đường dẫn Slug URL *
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3 font-monospace"
                        placeholder="5-dau-hieu-sa-sut-tri-tue"
                        value={blogForm.slug}
                        onChange={(e) =>
                          setBlogForm({ ...blogForm, slug: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="row g-2 mb-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Chuyên mục bài viết *
                      </label>
                      <select
                        className="form-select form-select-sm rounded-3"
                        value={blogForm.category}
                        onChange={(e) =>
                          setBlogForm({ ...blogForm, category: e.target.value })
                        }
                        required
                      >
                        {categories.map((c) => (
                          <option key={c.id || c.name} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Tác giả / Bác sĩ chuyên môn
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3"
                        style={{ height: "45px" }}
                        placeholder="VD: BS. CK1 Nguyễn Hoài Nam"
                        value={blogForm.authorName}
                        onChange={(e) =>
                          setBlogForm({
                            ...blogForm,
                            authorName: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  {/* Rectangular Image Upload & Preview Frame (16:9) */}
                  <div className="mb-3">
                    <label className="form-label small fw-bold mb-1.5 d-flex align-items-center">
                      <i className="ti ti-photo text-primary me-1.5"></i>
                      <span>Ảnh bìa bài viết (Khung chữ nhật chuẩn 16:9)</span>
                    </label>

                    {blogForm.thumbnailUrl ? (
                      <div
                        className="position-relative rounded-3 overflow-hidden border shadow-xs"
                        style={{
                          width: "100%",
                          height: "190px",
                          backgroundColor: "#f1f5f9",
                        }}
                      >
                        <img
                          src={blogForm.thumbnailUrl}
                          alt="Ảnh bìa bài viết"
                          className="w-100 h-100"
                          style={{ objectFit: "cover" }}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = "/assets/images/service-img.jpg";
                          }}
                        />
                        <div className="position-absolute top-0 start-0 m-2 badge bg-dark bg-opacity-75 px-2.5 py-1.5 rounded-pill small d-flex align-items-center gap-1">
                          <i className="ti ti-aspect-ratio text-info"></i>
                          <span>Khung chữ nhật chuẩn 16:9</span>
                        </div>
                        <div className="position-absolute top-0 end-0 m-2 d-flex gap-1.5">
                          <label
                            className="btn btn-sm btn-light shadow-sm rounded-pill px-3 py-1 mb-0 cursor-pointer text-primary fw-semibold d-flex align-items-center gap-1"
                            title="Thay đổi ảnh"
                          >
                            <i className="ti ti-refresh"></i>
                            <span>
                              {uploadingImage ? "Đang tải..." : "Đổi ảnh"}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="d-none"
                              onChange={handleImageUpload}
                              disabled={uploadingImage}
                            />
                          </label>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger shadow-sm rounded-circle p-1 d-flex align-items-center justify-content-center"
                            style={{ width: "28px", height: "28px" }}
                            onClick={() =>
                              setBlogForm((prev) => ({
                                ...prev,
                                thumbnailUrl: "",
                                fileName: "",
                              }))
                            }
                            title="Xóa ảnh"
                          >
                            <i className="ti ti-trash fs-6"></i>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label
                        className="d-flex flex-column align-items-center justify-content-center rounded-3 border border-2 border-dashed p-4 cursor-pointer transition-all"
                        style={{
                          width: "100%",
                          height: "160px",
                          backgroundColor: "#f8fafc",
                          borderColor: "#cbd5e1",
                          cursor: "pointer",
                        }}
                      >
                        <div className="bg-primary-subtle text-primary rounded-circle p-2.5 mb-2">
                          <i className="ti ti-photo-plus fs-3"></i>
                        </div>
                        <span className="fw-semibold text-dark small mb-0.5">
                          {uploadingImage
                            ? "Đang tải ảnh lên máy chủ..."
                            : "Nhấp hoặc thả ảnh bìa bài viết vào đây"}
                        </span>
                        <span
                          className="text-muted"
                          style={{ fontSize: "11px" }}
                        >
                          Khung hiển thị chữ nhật tỉ lệ 16:9 (Khuyên dùng
                          1200x675px, JPG, PNG, WebP)
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="d-none"
                          onChange={handleImageUpload}
                          disabled={uploadingImage}
                        />
                      </label>
                    )}
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold mb-1">
                      Tóm tắt ngắn (Lead text)
                    </label>
                    <textarea
                      rows="2"
                      className="form-control form-control-sm rounded-3"
                      placeholder="Tóm tắt 1-2 câu quan trọng nhất của bài viết..."
                      value={blogForm.summary}
                      onChange={(e) =>
                        setBlogForm({ ...blogForm, summary: e.target.value })
                      }
                    ></textarea>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold mb-1">
                      Nội dung chi tiết bài viết *
                    </label>
                    <textarea
                      rows="6"
                      className="form-control form-control-sm rounded-3"
                      placeholder="Soạn thảo toàn văn cẩm nang sức khỏe..."
                      value={blogForm.content}
                      onChange={(e) =>
                        setBlogForm({ ...blogForm, content: e.target.value })
                      }
                      required
                    ></textarea>
                  </div>

                  <div className="form-check form-switch mt-2">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="publishSwitch"
                      checked={blogForm.isPublished}
                      onChange={(e) =>
                        setBlogForm({
                          ...blogForm,
                          isPublished: e.target.checked,
                        })
                      }
                    />
                    <label
                      className="form-check-label small"
                      htmlFor="publishSwitch"
                    >
                      Xuất bản công khai trên website cho cộng đồng và gia đình
                      đọc
                    </label>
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
                    {editingBlog ? "Cập Nhật Bài Viết" : "Đăng Bài Viết"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* COMPACT MODAL: CATEGORY QUICK MANAGEMENT */}
      {catModalOpen && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered modal-md">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header py-2.5 px-3 border-0 border-bottom">
                <h6 className="modal-title fw-bold text-dark">
                  <i className="ti ti-folder me-1 text-primary"></i> Quản Lý
                  Chuyên Mục Blog
                </h6>
                <button
                  type="button"
                  className="btn-close btn-sm"
                  onClick={() => setCatModalOpen(false)}
                ></button>
              </div>
              <div
                className="modal-body p-3"
                style={{ maxHeight: "70vh", overflowY: "auto" }}
              >
                {/* Quick Add Form */}
                <form
                  onSubmit={handleQuickAddCategory}
                  className="mb-3 p-2.5 bg-light rounded-3 border"
                >
                  <label className="form-label small fw-bold mb-1">
                    Thêm chuyên mục nhanh
                  </label>
                  <div className="input-group input-group-sm">
                    <input
                      type="text"
                      className="form-control rounded-start-pill"
                      placeholder="VD: Phục Hồi Chức Năng Sau Đột Quỵ"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="btn btn-primary rounded-end-pill px-3"
                    >
                      <i className="ti ti-plus me-1"></i> Thêm
                    </button>
                  </div>
                </form>

                {/* Categories List */}
                <div className="list-group list-group-flush rounded-3 border">
                  {categories.map((c) => (
                    <div
                      key={c.id || c.name}
                      className="list-group-item d-flex align-items-center justify-content-between py-2 px-3"
                    >
                      <div>
                        <div className="fw-semibold small text-dark">
                          {c.name}
                        </div>
                        <small className="text-muted font-monospace">
                          {c.slug}
                        </small>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger rounded-circle p-0"
                        style={{ width: "28px", height: "28px" }}
                        onClick={() => handleDeleteCategory(c.id, c.name)}
                        title="Xóa chuyên mục"
                      >
                        <i className="ti ti-trash fs-14"></i>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="modal-footer py-2 px-3 border-0 border-top bg-light rounded-bottom-4">
                <button
                  type="button"
                  className="btn btn-sm btn-secondary rounded-pill px-4"
                  onClick={() => setCatModalOpen(false)}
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

export default AdminBlogs;
