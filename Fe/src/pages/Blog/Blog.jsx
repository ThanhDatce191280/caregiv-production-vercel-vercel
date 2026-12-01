import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import PageBanner from '../../components/shared/PageBanner';
import { useScrollCue } from '../../hooks/useScrollCue';
import { blogService } from '../../services/blogService';

export function Blog() {
  useScrollCue();
  const [searchParams, setSearchParams] = useSearchParams();

  const [blogs, setBlogs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [popularPosts, setPopularPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [searchInput, setSearchInput] = useState(searchParams.get('keyword') || '');
  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');

  // Load Categories & Popular Posts on mount
  useEffect(() => {
    loadCategories();
    loadPopularPosts();
  }, []);

  // Update query params and load blogs
  useEffect(() => {
    loadBlogs();
  }, [page, selectedCategory, keyword]);

  const loadCategories = async () => {
    try {
      const res = await blogService.getCategories();
      if (Array.isArray(res)) setCategories(res);
    } catch (e) {
      console.warn('Could not load blog categories:', e);
    }
  };

  const loadPopularPosts = async () => {
    try {
      const res = await blogService.getPublicBlogs(0, 5, '', '');
      const content = res?.content || (Array.isArray(res) ? res : []);
      // Sort by viewsCount desc
      const sorted = [...content].sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0));
      setPopularPosts(sorted.slice(0, 3));
    } catch (e) {
      console.warn('Could not load popular posts:', e);
    }
  };

  const loadBlogs = async () => {
    setLoading(true);
    try {
      const res = await blogService.getPublicBlogs(page, 6, selectedCategory, keyword);
      if (res?.content) {
        setBlogs(res.content);
        setTotalPages(res.totalPages || 1);
        setTotalElements(res.totalElements || res.content.length);
      } else if (Array.isArray(res)) {
        setBlogs(res);
        setTotalPages(1);
        setTotalElements(res.length);
      } else {
        setBlogs([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } catch (err) {
      console.error('Error fetching blogs:', err);
      setBlogs([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setKeyword(searchInput.trim());
    setPage(0);
  };

  const handleCategoryClick = (catName) => {
    setSelectedCategory(catName === selectedCategory ? '' : catName);
    setPage(0);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return { day: '01', month: 'Th01', full: '01/01/2026' };
    const d = new Date(dateStr);
    const day = d.getDate().toString().padStart(2, '0');
    const m = (d.getMonth() + 1).toString().padStart(2, '0');
    const y = d.getFullYear();
    return {
      day,
      month: `Th${m}`,
      full: `${day}/${m}/${y}`,
    };
  };

  return (
    <>
      <PageBanner title="Tin Tức & Cẩm Nang Sức Khỏe" bgImage="/assets/images/page-bg15.jpg" />

      {/* Start Blog Area */}
      <div className="blog-area ptb-120">
        <div className="container mw-1685">
          <div className="row g-4 justify-content-center">
            {/* Left 8 Cols: Blog Posts */}
            <div className="col-xl-8">
              {/* Category Active Filter Bar */}
              {(selectedCategory || keyword) && (
                <div className="d-flex align-items-center justify-content-between bg-light p-3 rounded-4 mb-4">
                  <div className="small">
                    Đang lọc theo:
                    {selectedCategory && (
                      <span className="badge bg-primary rounded-pill ms-2 px-3 py-1 fs-13">
                        Chuyên mục: {selectedCategory}
                      </span>
                    )}
                    {keyword && (
                      <span className="badge bg-secondary rounded-pill ms-2 px-3 py-1 fs-13">
                        Từ khóa: &quot;{keyword}&quot;
                      </span>
                    )}
                  </div>
                  <button
                    className="btn btn-sm btn-outline-danger rounded-pill px-3 py-1"
                    onClick={() => {
                      setSelectedCategory('');
                      setKeyword('');
                      setSearchInput('');
                      setPage(0);
                    }}
                  >
                    <i className="ti ti-x me-1"></i> Xóa bộ lọc
                  </button>
                </div>
              )}

              {loading ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Đang tải...</span>
                  </div>
                  <p className="mt-2 text-muted">Đang cập nhật bài viết mới nhất...</p>
                </div>
              ) : blogs.length === 0 ? (
                <div className="text-center py-5 bg-light rounded-4">
                  <i className="ti ti-news-off fs-1 text-secondary mb-3 d-block"></i>
                  <h5 className="fw-bold">Chưa tìm thấy bài viết phù hợp</h5>
                  <p className="text-muted small">Vui lòng thử tìm kiếm với từ khóa khác hoặc chọn chuyên mục khác.</p>
                  <button
                    className="btn btn-primary rounded-pill px-4"
                    onClick={() => {
                      setSelectedCategory('');
                      setKeyword('');
                      setSearchInput('');
                      setPage(0);
                    }}
                  >
                    Xem tất cả bài viết
                  </button>
                </div>
              ) : (
                <div className="row g-4">
                  {blogs.map((post) => {
                    const dateObj = formatDate(post.createdAt);
                    const thumbnail = post.thumbnailUrl || '/assets/images/blog8.jpg';
                    const postUrl = `${ROUTES.SINGLE_BLOG}?slug=${post.slug || post.id}`;

                    return (
                      <div key={post.id || post.slug} className="col-md-6">
                        <div className="blog-single-item text-decoration-none h-100 d-flex flex-column">
                          <Link to={postUrl} className="position-relative d-block text-decoration-none overflow-hidden rounded-4">
                            <img
                              src={thumbnail}
                              alt={post.title}
                              className="w-100 object-fit-cover"
                              style={{ height: '240px' }}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = '/assets/images/blog8.jpg';
                              }}
                            />
                            <span className="tag text-center rounded-2 bg-warning fs-14 fw-normal lh-1">
                              <span className="fs-20 fw-800 d-block mb-1">{dateObj.day}</span> {dateObj.month}
                            </span>
                          </Link>

                          <div className="blog-content mt-3 d-flex flex-column flex-grow-1">
                            <div className="d-flex align-items-center justify-content-between mb-2 small text-muted">
                              <div className="d-flex align-items-center gap-1">
                                <i className="ti ti-user-circle text-primary fs-16"></i>
                                <span>{post.authorName || 'Ban Chuyên môn CareGiv'}</span>
                              </div>
                              {post.category && (
                                <span className="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1">
                                  {post.category}
                                </span>
                              )}
                            </div>

                            <Link to={postUrl} className="text-decoration-none d-block">
                              <h3 className="fs-18 fw-bold mb-2 text-dark line-clamp-2" style={{ lineHeight: '1.4' }}>
                                {post.title}
                              </h3>
                              <p className="text-muted small mb-3 line-clamp-3" style={{ lineHeight: '1.6' }}>
                                {post.summary || (post.content ? post.content.replace(/<[^>]+>/g, '').substring(0, 130) + '...' : '')}
                              </p>
                            </Link>

                            <div className="mt-auto pt-2 border-top d-flex align-items-center justify-content-between">
                              <Link to={postUrl} className="read-more d-inline-flex align-items-center text-primary fw-bold text-decoration-none small">
                                <span className="me-1">Đọc chi tiết</span>
                                <i className="ti ti-arrow-right"></i>
                              </Link>
                              <span className="small text-muted d-flex align-items-center gap-1">
                                <i className="ti ti-eye"></i> {post.viewsCount || 0} lượt xem
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="col-lg-12">
                      <div className="pagination-area mt-4 d-flex align-items-center justify-content-center gap-2">
                        <button
                          className="next page-numbers border-0 rounded-circle"
                          type="button"
                          disabled={page === 0}
                          onClick={() => setPage((p) => Math.max(0, p - 1))}
                          aria-label="Previous page"
                        >
                          <i className="ti ti-chevron-left"></i>
                        </button>

                        {Array.from({ length: totalPages }).map((_, idx) => (
                          <button
                            key={idx}
                            className={`page-numbers border-0 rounded-circle ${idx === page ? 'current' : ''}`}
                            type="button"
                            onClick={() => setPage(idx)}
                          >
                            {idx + 1}
                          </button>
                        ))}

                        <button
                          className="next page-numbers border-0 rounded-circle"
                          type="button"
                          disabled={page >= totalPages - 1}
                          onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                          aria-label="Next page"
                        >
                          <i className="ti ti-chevron-right"></i>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right 4 Cols: Sidebar */}
            <div className="col-xl-4">
              <div className="sidebar">
                {/* Search Widget */}
                <div className="sidebar-widget widget-search bg-f2f3f5 rounded-4 p-4 mb-4">
                  <h3 className="fs-18 fw-bold mb-3">Tìm Kiếm Bài Viết</h3>
                  <form className="position-relative" onSubmit={handleSearchSubmit}>
                    <input
                      type="text"
                      className="form-control rounded-pill pe-5"
                      placeholder="Nhập triệu chứng, dinh dưỡng..."
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                    />
                    <button type="submit" className="search-btn position-absolute top-50 end-0 translate-middle-y me-2 border-0 bg-transparent text-primary">
                      <i className="ti ti-search fs-18"></i>
                    </button>
                  </form>
                </div>

                {/* Popular Posts */}
                {popularPosts.length > 0 && (
                  <div className="sidebar-widget bg-f2f3f5 rounded-4 p-4 mb-4">
                    <h3 className="fs-18 fw-bold mb-3">Bài Viết Đọc Nhiều Nhất</h3>
                    <div className="popular-post-list d-flex flex-column gap-3">
                      {popularPosts.map((pop) => {
                        const dateObj = formatDate(pop.createdAt);
                        const popUrl = `${ROUTES.SINGLE_BLOG}?slug=${pop.slug || pop.id}`;
                        return (
                          <Link key={pop.id || pop.slug} to={popUrl} className="d-flex align-items-center gap-3 text-decoration-none">
                            <div className="flex-shrink-0">
                              <img
                                src={pop.thumbnailUrl || '/assets/images/service-img.jpg'}
                                className="rounded-3 object-fit-cover"
                                style={{ width: '70px', height: '70px' }}
                                alt={pop.title}
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.src = '/assets/images/service-img.jpg';
                                }}
                              />
                            </div>
                            <div className="flex-grow-1">
                              <span className="small text-muted d-block mb-1">{dateObj.full}</span>
                              <h4 className="fs-14 fw-bold text-dark mb-0 line-clamp-2" style={{ lineHeight: '1.4' }}>
                                {pop.title}
                              </h4>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Categories Widget */}
                <div className="sidebar-widget bg-f2f3f5 rounded-4 p-4 mb-4">
                  <h3 className="fs-18 fw-bold mb-3">Chuyên Mục Tin Tức</h3>
                  <ul className="category-list p-0 m-0 list-unstyled">
                    <li>
                      <button
                        type="button"
                        className={`d-flex justify-content-between align-items-center text-decoration-none w-100 border-0 bg-transparent py-2 text-start ${selectedCategory === '' ? 'text-primary fw-bold' : 'text-dark'}`}
                        onClick={() => handleCategoryClick('')}
                      >
                        <span>Tất cả bài viết ({totalElements})</span>
                        <i className="ti ti-chevron-right"></i>
                      </button>
                    </li>
                    {categories.map((c) => (
                      <li key={c.id || c.name} className="border-top">
                        <button
                          type="button"
                          className={`d-flex justify-content-between align-items-center text-decoration-none w-100 border-0 bg-transparent py-2 text-start ${selectedCategory === c.name ? 'text-primary fw-bold' : 'text-dark'}`}
                          onClick={() => handleCategoryClick(c.name)}
                        >
                          <span>{c.name}</span>
                          <i className="ti ti-chevron-right"></i>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Hotline Care Banner */}
                <div className="sidebar-widget bg-primary text-white rounded-4 p-4 text-center">
                  <i className="ti ti-headset fs-1 mb-2 d-block"></i>
                  <h5 className="text-white fw-bold mb-2">Cần Tư Vấn Chăm Sóc Người Già?</h5>
                  <p className="small text-white-50 mb-3">
                    Đội ngũ Bác sĩ, Điều dưỡng và Hộ lý CareGiv luôn sẵn sàng đồng hành cùng gia đình bạn 24/7.
                  </p>
                  <a href="tel:19006789" className="btn btn-warning rounded-pill px-4 fw-bold text-dark shadow-sm">
                    <i className="ti ti-phone-call me-1"></i> Hotline: 1900 6789
                  </a>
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

export default Blog;
