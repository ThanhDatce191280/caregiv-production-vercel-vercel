import React from "react";

export function Pagination({
  currentPage = 1,
  totalItems = 0,
  pageSize = 10,
  onPageChange,
  className = "",
}) {
  // Chỉ hiển thị phân trang khi có từ 10 bản ghi trở lên
  if (!totalItems || totalItems < 10) {
    return null;
  }

  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const startIndex = (safeCurrentPage - 1) * pageSize + 1;
  const endIndex = Math.min(safeCurrentPage * pageSize, totalItems);

  // Tính toán dãy số trang hiển thị
  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      let start = Math.max(1, safeCurrentPage - 2);
      let end = Math.min(totalPages, start + maxVisible - 1);

      if (end - start < maxVisible - 1) {
        start = Math.max(1, end - maxVisible + 1);
      }

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
    }
    return pages;
  };

  const pages = getPageNumbers();

  return (
    <div
      className={`d-flex flex-wrap align-items-center justify-content-between gap-3 ${className}`}
    >
      <div className="text-muted small fw-medium">
        Hiển thị <span className="fw-bold text-dark">{startIndex}</span> -{" "}
        <span className="fw-bold text-dark">{endIndex}</span> trên{" "}
        <span className="fw-bold text-dark">{totalItems}</span>
      </div>

      <nav aria-label="Phân trang danh sách">
        <ul className="pagination pagination-sm mb-0 gap-1">
          <li className={`page-item ${safeCurrentPage <= 1 ? "disabled" : ""}`}>
            <button
              type="button"
              className="page-link rounded-pill px-2.5 py-1 border-0 bg-light text-dark shadow-xs"
              onClick={() =>
                safeCurrentPage > 1 && onPageChange(safeCurrentPage - 1)
              }
              disabled={safeCurrentPage <= 1}
              title="Trang trước"
            >
              <i className="ti ti-chevron-left me-1"></i>
            </button>
          </li>

          {pages[0] > 1 && (
            <>
              <li className="page-item">
                <button
                  type="button"
                  className="page-link rounded-pill px-3 py-1 border-0 bg-light text-dark shadow-xs"
                  onClick={() => onPageChange(1)}
                >
                  1
                </button>
              </li>
              {pages[0] > 2 && (
                <li className="page-item disabled">
                  <span className="page-link border-0 bg-transparent px-1 text-muted">
                    ...
                  </span>
                </li>
              )}
            </>
          )}

          {pages.map((p) => {
            const isActive = p === safeCurrentPage;
            return (
              <li key={p} className={`page-item ${isActive ? "active" : ""}`}>
                <button
                  type="button"
                  className={`page-link rounded-pill px-3 py-1 border-0 shadow-xs fw-semibold ${
                    isActive ? "bg-primary text-white" : "bg-light text-dark"
                  }`}
                  onClick={() => onPageChange(p)}
                >
                  {p}
                </button>
              </li>
            );
          })}

          {pages[pages.length - 1] < totalPages && (
            <>
              {pages[pages.length - 1] < totalPages - 1 && (
                <li className="page-item disabled">
                  <span className="page-link border-0 bg-transparent px-1 text-muted">
                    ...
                  </span>
                </li>
              )}
              <li className="page-item">
                <button
                  type="button"
                  className="page-link rounded-pill px-3 py-1 border-0 bg-light text-dark shadow-xs"
                  onClick={() => onPageChange(totalPages)}
                >
                  {totalPages}
                </button>
              </li>
            </>
          )}

          <li
            className={`page-item ${
              safeCurrentPage >= totalPages ? "disabled" : ""
            }`}
          >
            <button
              type="button"
              className="page-link rounded-pill px-2.5 py-1 border-0 bg-light text-dark shadow-xs"
              onClick={() =>
                safeCurrentPage < totalPages &&
                onPageChange(safeCurrentPage + 1)
              }
              disabled={safeCurrentPage >= totalPages}
              title="Trang kế tiếp"
            >
              <i className="ti ti-chevron-right ms-1"></i>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

export default Pagination;
