import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { blogService } from '../../services/blogService';

export function SearchModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('ALL'); // 'ALL' | 'ACTION' | 'SERVICE' | 'BLOG'
  const [blogResults, setBlogResults] = useState([]);
  const [loadingBlogs, setLoadingBlogs] = useState(false);

  // System quick navigation options
  const defaultActions = [
    {
      id: 'act-booking',
      title: 'Đặt Hộ Lý Chăm Sóc Tại Gia',
      subtitle: 'Thiết lập ca trực mới, chọn người thân và thời gian chăm sóc',
      category: 'ACTION',
      icon: 'ti-calendar-plus',
      color: '#068075',
      route: ROUTES.CUSTOMER_BOOKING,
    },
    {
      id: 'act-pricing',
      title: 'Bảng Giá Dịch Vụ Minh Bạch',
      subtitle: 'Biểu phí 280k - 480k/ca 4h, thanh toán trực tiếp cho hộ lý',
      category: 'SERVICE',
      icon: 'ti-coin',
      color: '#0284c7',
      route: ROUTES.PRICING,
    },
    {
      id: 'act-companion',
      title: 'Gói Đồng Hành & Bầu Bạn (100.000 đ/h)',
      subtitle: 'Tâm sự, đọc báo, dìu dạo mát, nhắc uống thuốc cho người già tự chủ',
      category: 'SERVICE',
      icon: 'ti-user-heart',
      color: '#10b981',
      route: `${ROUTES.CUSTOMER_BOOKING}?category=companion`,
    },
    {
      id: 'act-adls',
      title: 'Gói Sinh Hoạt Toàn Diện & ADLs (130.000 đ/h)',
      subtitle: 'Hỗ trợ tắm rửa, bỉm tã, đo sinh hiệu lâm sàng, xoay trở chống loét',
      category: 'SERVICE',
      icon: 'ti-shield-heart',
      color: '#f59e0b',
      route: `${ROUTES.CUSTOMER_BOOKING}?category=adl`,
    },
    {
      id: 'act-seniors',
      title: 'Quản Lý Hồ Sơ Người Cao Tuổi',
      subtitle: 'Thêm, sửa bệnh nền, thói quen sinh hoạt và thuốc men của cụ',
      category: 'ACTION',
      icon: 'ti-heart-rate-monitor',
      color: '#ef4444',
      route: ROUTES.CUSTOMER_SENIORS,
    },
    {
      id: 'act-sessions',
      title: 'Lịch Sử Ca Trực & Nhật Ký Care Log',
      subtitle: 'Theo dõi sinh hiệu, hình ảnh check-in và đánh giá hộ lý',
      category: 'ACTION',
      icon: 'ti-clock-play',
      color: '#8b5cf6',
      route: ROUTES.CUSTOMER_SESSIONS,
    },
    {
      id: 'act-wallet',
      title: 'Ví CareGiv & Nạp Tiền VNPay Demo',
      subtitle: 'Quản lý chi phí và lịch sử dịch vụ',
      category: 'ACTION',
      icon: 'ti-wallet',
      color: '#068075',
      route: ROUTES.CUSTOMER_WALLET,
    },
    {
      id: 'act-contact',
      title: 'Tổng Đài Hỗ Trợ Khẩn Cấp 24/7',
      subtitle: 'Hotline 1900 6868 hoặc gửi thắc mắc cho đội ngũ y vụ',
      category: 'ACTION',
      icon: 'ti-phone-call',
      color: '#14b8a6',
      route: ROUTES.CONTACT,
    },
  ];

  // Popular search suggestion chips
  const popularKeywords = [
    'Bảng giá',
    'Đặt hộ lý',
    'Chăm sóc liệt giường',
    'Sinh hoạt ADLs',
    'Nạp tiền VNPay',
    'Đo huyết áp',
    'Hồ sơ người cao tuổi',
  ];

  // Focus on mount & Listen to Escape
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 80);
      setSearchTerm('');
      setFilterType('ALL');
    }
  }, [isOpen]);

  // Global key listener for Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else {
          // Open handled by caller if triggered
        }
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Fetch blogs matching search keyword
  useEffect(() => {
    if (!isOpen) return;
    if (!searchTerm.trim()) {
      setBlogResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoadingBlogs(true);
      try {
        const res = await blogService.getPublicBlogs(0, 5, '', searchTerm.trim());
        const list = res?.content || (Array.isArray(res) ? res : []);
        setBlogResults(list);
      } catch (e) {
        setBlogResults([]);
      } finally {
        setLoadingBlogs(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchTerm, isOpen]);

  if (!isOpen) return null;

  // Filter actions
  const filteredActions = defaultActions.filter((item) => {
    if (filterType !== 'ALL' && item.category !== filterType) return false;
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      item.title.toLowerCase().includes(term) ||
      item.subtitle.toLowerCase().includes(term)
    );
  });

  const handleSelect = (route) => {
    onClose();
    navigate(route);
  };

  return (
    <div
      className="modal fade show d-block"
      style={{
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(8px)',
        zIndex: 1060,
      }}
      onClick={onClose}
    >
      <div
        className="modal-dialog modal-dialog-centered"
        style={{ maxWidth: '680px', margin: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-content rounded-4 border-0 shadow-lg overflow-hidden bg-white">
          {/* Top Search Bar */}
          <div className="p-3 border-bottom d-flex align-items-center gap-2 bg-light">
            <i className="ti ti-search fs-4 text-primary ms-2"></i>
            <input
              ref={inputRef}
              type="text"
              className="form-control border-0 bg-transparent shadow-none fs-6"
              placeholder="Tìm kiếm gói dịch vụ, thao tác nhanh, bài viết sức khỏe... (Esc để thoát)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ fontWeight: 500 }}
            />
            {searchTerm && (
              <button
                type="button"
                className="btn btn-sm btn-link text-muted p-0 me-2"
                onClick={() => setSearchTerm('')}
              >
                <i className="ti ti-x fs-5"></i>
              </button>
            )}
            <button
              type="button"
              className="btn-close me-2"
              onClick={onClose}
              aria-label="Close"
            ></button>
          </div>

          {/* Quick Filter Category Tabs */}
          <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom bg-white overflow-x-auto">
            <span className="small text-muted fw-semibold me-1">Bộ lọc:</span>
            {[
              { id: 'ALL', label: 'Tất cả' },
              { id: 'SERVICE', label: 'Gói Dịch Vụ' },
              { id: 'ACTION', label: 'Thao Tác Nhanh' },
              { id: 'BLOG', label: 'Tin Tức Y Tế' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`btn btn-sm rounded-pill px-3 py-1 ${
                  filterType === tab.id
                    ? 'btn-primary'
                    : 'btn-light text-secondary border'
                }`}
                style={{ fontSize: '12px', fontWeight: 600 }}
                onClick={() => setFilterType(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Popular Search Suggestions (when input is empty) */}
          {!searchTerm && filterType === 'ALL' && (
            <div className="p-3 bg-light border-bottom">
              <span className="small text-muted fw-semibold d-block mb-2">
                <i className="ti ti-flame me-1 text-danger"></i> Gợi ý tìm kiếm phổ biến:
              </span>
              <div className="d-flex flex-wrap gap-2">
                {popularKeywords.map((kw, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="btn btn-sm btn-white bg-white border rounded-pill px-2 py-1 text-dark small shadow-sm"
                    style={{ fontSize: '12px' }}
                    onClick={() => setSearchTerm(kw)}
                  >
                    {kw}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Search Results List */}
          <div
            className="p-3 overflow-y-auto"
            style={{ maxHeight: '52vh' }}
          >
            {/* 1. Fast Actions & Services */}
            {filterType !== 'BLOG' && filteredActions.length > 0 && (
              <div className="mb-3">
                <div className="small fw-bold text-muted text-uppercase letter-spacing-1 mb-2">
                  Dịch Vụ & Điều Hướng Nhanh ({filteredActions.length})
                </div>
                <div className="list-group list-group-flush gap-1">
                  {filteredActions.map((item) => (
                    <div
                      key={item.id}
                      className="list-group-item list-group-item-action border rounded-3 p-2 d-flex align-items-center justify-content-between cursor-pointer"
                      onClick={() => handleSelect(item.route)}
                      style={{ transition: 'all 0.15s ease' }}
                    >
                      <div className="d-flex align-items-center gap-3">
                        <div
                          className="rounded-3 d-flex align-items-center justify-content-center text-white flex-shrink-0"
                          style={{
                            width: 38,
                            height: 38,
                            backgroundColor: item.color,
                          }}
                        >
                          <i className={`ti ${item.icon} fs-5`}></i>
                        </div>
                        <div>
                          <div className="fw-bold text-dark small mb-0">
                            {item.title}
                          </div>
                          <span className="text-muted" style={{ fontSize: '11px' }}>
                            {item.subtitle}
                          </span>
                        </div>
                      </div>
                      <i className="ti ti-chevron-right text-muted small ms-2"></i>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 2. Blog Posts matching search */}
            {(filterType === 'ALL' || filterType === 'BLOG') && searchTerm.trim() && (
              <div className="mt-2">
                <div className="small fw-bold text-muted text-uppercase letter-spacing-1 mb-2 d-flex align-items-center justify-content-between">
                  <span>Bài Viết Blog Y Tế & Chăm Sóc ({blogResults.length})</span>
                  {loadingBlogs && <span className="spinner-border spinner-border-sm text-primary"></span>}
                </div>

                {blogResults.length === 0 && !loadingBlogs && (
                  <div className="p-3 text-center text-muted small bg-light rounded-3">
                    Không tìm thấy bài viết y tế nào chứa từ khóa "{searchTerm}".
                  </div>
                )}

                <div className="list-group list-group-flush gap-1">
                  {blogResults.map((blog) => (
                    <div
                      key={blog.id}
                      className="list-group-item list-group-item-action border rounded-3 p-2 d-flex align-items-center justify-content-between cursor-pointer"
                      onClick={() => handleSelect(`/single-blog?slug=${blog.slug}`)}
                    >
                      <div className="d-flex align-items-center gap-3">
                        <div
                          className="rounded-3 bg-primary-subtle text-primary d-flex align-items-center justify-content-center flex-shrink-0"
                          style={{ width: 38, height: 38 }}
                        >
                          <i className="ti ti-news fs-5"></i>
                        </div>
                        <div>
                          <div className="fw-bold text-dark small mb-0 line-clamp-1">
                            {blog.title}
                          </div>
                          <div className="d-flex align-items-center gap-2 mt-1">
                            <span className="badge bg-light text-secondary border" style={{ fontSize: '10px' }}>
                              {blog.categoryName || 'Y tế gia đình'}
                            </span>
                            <span className="text-muted" style={{ fontSize: '11px' }}>
                              {blog.publishedAt ? new Date(blog.publishedAt).toLocaleDateString('vi-VN') : ''}
                            </span>
                          </div>
                        </div>
                      </div>
                      <i className="ti ti-arrow-up-right text-primary small ms-2"></i>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Empty state */}
            {filteredActions.length === 0 && blogResults.length === 0 && !loadingBlogs && (
              <div className="text-center py-4 text-muted">
                <i className="ti ti-search-off fs-1 d-block mb-2 text-secondary"></i>
                <div className="fw-semibold">Không tìm thấy kết quả phù hợp</div>
                <small>Hãy thử tìm với các từ khóa khác như "Bảng giá", "Đặt hộ lý", "ADLs"...</small>
              </div>
            )}
          </div>

          {/* Footer Info */}
          <div className="p-2 px-3 bg-light border-top d-flex justify-content-between align-items-center small text-muted">
            <span>
              Nhấn <strong>Enter</strong> hoặc bấm vào mục để truy cập trực tiếp
            </span>
            <span className="badge bg-white text-secondary border">ESC để đóng</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SearchModal;
