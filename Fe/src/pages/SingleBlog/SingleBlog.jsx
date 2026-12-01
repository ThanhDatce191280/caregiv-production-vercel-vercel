import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import PageBanner from '../../components/shared/PageBanner';
import { useScrollCue } from '../../hooks/useScrollCue';
import { blogService } from '../../services/blogService';

export function SingleBlog() {
  useScrollCue();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const slug = searchParams.get('slug');

  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [recentBlogs, setRecentBlogs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchKeyword, setSearchKeyword] = useState('');

  useEffect(() => {
    loadPost();
    loadSidebarData();
  }, [slug]);

  const loadPost = async () => {
    setLoading(true);
    setError(null);
    try {
      if (slug) {
        const data = await blogService.getBlogBySlug(slug);
        setBlog(data);
      } else {
        // Fallback: fetch latest published post
        const res = await blogService.getPublicBlogs(0, 1);
        const first = res?.content?.[0] || (Array.isArray(res) ? res[0] : null);
        if (first) {
          setBlog(first);
        } else {
          setError('Chưa có bài viết nào được xuất bản.');
        }
      }
    } catch (err) {
      console.error(err);
      setError('Không tìm thấy bài viết hoặc bài viết đã bị ẩn.');
    } finally {
      setLoading(false);
    }
  };

  const loadSidebarData = async () => {
    try {
      const [recentsRes, catsRes] = await Promise.all([
        blogService.getPublicBlogs(0, 4).catch(() => []),
        blogService.getCategories().catch(() => []),
      ]);
      const recents = recentsRes?.content || (Array.isArray(recentsRes) ? recentsRes : []);
      setRecentBlogs(recents);
      if (Array.isArray(catsRes)) setCategories(catsRes);
    } catch (e) {
      console.warn('Sidebar data load error:', e);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchKeyword.trim()) {
      navigate(`${ROUTES.BLOG}?keyword=${encodeURIComponent(searchKeyword.trim())}`);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '01/01/2026';
    const d = new Date(dateStr);
    const day = d.getDate().toString().padStart(2, '0');
    const m = (d.getMonth() + 1).toString().padStart(2, '0');
    const y = d.getFullYear();
    return `${day}/${m}/${y}`;
  };

  return (
    <>
      <PageBanner
        title={blog?.title ? (blog.title.length > 40 ? blog.title.substring(0, 40) + '...' : blog.title) : 'Chi Tiết Bài Viết'}
        bgImage="/assets/images/page-bg16.jpg"
      />

      {/* Start Blog Area */}
      <div className="blog-area ptb-120">
        <div className="container mw-1685">
          <div className="row g-4 justify-content-center">
            {/* Left 8 Cols: Blog Content */}
            <div className="col-xl-8">
              {loading ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Đang tải...</span>
                  </div>
                  <p className="mt-2 text-muted">Đang tải nội dung bài viết...</p>
                </div>
              ) : error || !blog ? (
                <div className="text-center py-5 bg-light rounded-4">
                  <i className="ti ti-alert-triangle fs-1 text-warning mb-3 d-block"></i>
                  <h4 className="fw-bold">{error || 'Không tìm thấy bài viết'}</h4>
                  <p className="text-muted small">Bài viết này có thể đã bị gỡ hoặc đường dẫn không chính xác.</p>
                  <Link to={ROUTES.BLOG} className="btn btn-primary rounded-pill px-4 mt-2">
                    <i className="ti ti-arrow-left me-1"></i> Quay lại danh sách bài viết
                  </Link>
                </div>
              ) : (
                <div className="blog-details-content">
                  <div className="blog-details-img mb-4 overflow-hidden rounded-4">
                    <img
                      src={blog.thumbnailUrl || '/assets/images/blog14.jpg'}
                      alt={blog.title}
                      className="w-100 object-fit-cover"
                      style={{ maxHeight: '480px' }}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/assets/images/blog14.jpg';
                      }}
                    />
                  </div>

                  <ul className="p-0 mt-0 list-unstyled d-flex flex-wrap align-items-center gap-3 info mb-3">
                    <li className="d-flex align-items-center gap-2 text-muted small">
                      <i className="ti ti-user-circle text-primary fs-18"></i>
                      <span className="fw-semibold text-dark">{blog.authorName || 'Ban Chuyên môn CareGiv'}</span>
                    </li>
                    <li className="d-flex align-items-center gap-2 text-muted small">
                      <i className="ti ti-calendar text-primary fs-18"></i>
                      <span>{formatDate(blog.createdAt)}</span>
                    </li>
                    {blog.category && (
                      <li className="d-flex align-items-center gap-2">
                        <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-1">
                          {blog.category}
                        </span>
                      </li>
                    )}
                    <li className="d-flex align-items-center gap-2 text-muted small ms-auto">
                      <i className="ti ti-eye text-secondary"></i>
                      <span>{blog.viewsCount || 1} lượt xem</span>
                    </li>
                  </ul>

                  <h2 className="fw-bold mb-3 text-dark">{blog.title}</h2>

                  {blog.summary && (
                    <div className="p-3 bg-light rounded-3 border-start border-4 border-primary mb-4 text-dark fst-italic">
                      {blog.summary}
                    </div>
                  )}

                  {/* Body Content */}
                  <div className="blog-body-text fs-16" style={{ lineHeight: '1.8' }}>
                    {blog.content.split('\n\n').map((paragraph, idx) => {
                      if (!paragraph.trim()) return null;
                      return (
                        <p key={idx} className="mb-3 text-secondary">
                          {paragraph}
                        </p>
                      );
                    })}
                  </div>

                  {/* Back and Share */}
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 pt-4 mt-4 border-top">
                    <Link to={ROUTES.BLOG} className="btn btn-outline-primary rounded-pill px-4">
                      <i className="ti ti-arrow-left me-1"></i> Tất cả bài viết
                    </Link>

                    <div className="d-flex align-items-center gap-2 text-muted small">
                      <span>Chia sẻ bài viết:</span>
                      <button
                        className="btn btn-sm btn-light rounded-circle"
                        onClick={() => {
                          if (navigator.clipboard) {
                            navigator.clipboard.writeText(window.location.href);
                            alert('Đã sao chép liên kết bài viết!');
                          }
                        }}
                        title="Sao chép liên kết"
                      >
                        <i className="ti ti-link"></i>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right 4 Cols: Sidebar */}
            <div className="col-xl-4">
              <div className="sidebar">
                {/* Search */}
                <div className="sidebar-widget widget-search bg-f2f3f5 rounded-4 p-4 mb-4">
                  <h3 className="fs-18 fw-bold mb-3">Tìm Kiếm Bài Viết</h3>
                  <form className="position-relative" onSubmit={handleSearchSubmit}>
                    <input
                      type="text"
                      className="form-control rounded-pill pe-5"
                      placeholder="Tìm kiếm cẩm nang..."
                      value={searchKeyword}
                      onChange={(e) => setSearchKeyword(e.target.value)}
                    />
                    <button type="submit" className="search-btn position-absolute top-50 end-0 translate-middle-y me-2 border-0 bg-transparent text-primary">
                      <i className="ti ti-search fs-18"></i>
                    </button>
                  </form>
                </div>

                {/* Recent Posts */}
                {recentBlogs.length > 0 && (
                  <div className="sidebar-widget bg-f2f3f5 rounded-4 p-4 mb-4">
                    <h3 className="fs-18 fw-bold mb-3">Bài Viết Mới Nhất</h3>
                    <div className="popular-post-list d-flex flex-column gap-3">
                      {recentBlogs
                        .filter((p) => p.id !== blog?.id)
                        .slice(0, 3)
                        .map((p) => (
                          <Link key={p.id || p.slug} to={`${ROUTES.SINGLE_BLOG}?slug=${p.slug || p.id}`} className="d-flex align-items-center gap-3 text-decoration-none">
                            <div className="flex-shrink-0">
                              <img
                                src={p.thumbnailUrl || '/assets/images/service-img.jpg'}
                                className="rounded-3 object-fit-cover"
                                style={{ width: '70px', height: '70px' }}
                                alt={p.title}
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.src = '/assets/images/service-img.jpg';
                                }}
                              />
                            </div>
                            <div className="flex-grow-1">
                              <span className="small text-muted d-block mb-1">{formatDate(p.createdAt)}</span>
                              <h4 className="fs-14 fw-bold text-dark mb-0 line-clamp-2" style={{ lineHeight: '1.4' }}>
                                {p.title}
                              </h4>
                            </div>
                          </Link>
                        ))}
                    </div>
                  </div>
                )}

                {/* Categories */}
                {categories.length > 0 && (
                  <div className="sidebar-widget bg-f2f3f5 rounded-4 p-4 mb-4">
                    <h3 className="fs-18 fw-bold mb-3">Chuyên Mục Sức Khỏe</h3>
                    <ul className="category-list p-0 m-0 list-unstyled">
                      {categories.map((c) => (
                        <li key={c.id || c.name} className="py-2 border-bottom">
                          <Link
                            to={`${ROUTES.BLOG}?category=${encodeURIComponent(c.name)}`}
                            className="d-flex justify-content-between align-items-center text-decoration-none text-dark"
                          >
                            <span>{c.name}</span>
                            <i className="ti ti-chevron-right text-muted"></i>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Consultation Card */}
                <div className="sidebar-widget bg-primary text-white rounded-4 p-4 text-center">
                  <i className="ti ti-shield-check fs-1 mb-2 d-block"></i>
                  <h5 className="text-white fw-bold mb-2">Đăng Ký Đặt Hộ Lý Chăm Sóc</h5>
                  <p className="small text-white-50 mb-3">
                    Hộ lý sinh viên Y Dược được thẩm định hồ sơ lâm sàng và kiểm tra SOP đạo đức nghiêm ngặt.
                  </p>
                  <Link to={ROUTES.CUSTOMER_BOOKING} className="btn btn-warning rounded-pill px-4 fw-bold text-dark shadow-sm">
                    Đặt Ca Trực Ngay
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* End Blog Area */}
    </>
  );
}

export default SingleBlog;
