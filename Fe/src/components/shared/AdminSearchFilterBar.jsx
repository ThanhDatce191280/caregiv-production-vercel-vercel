import React from "react";

/**
 * AdminSearchFilterBar — Standard card container with an 8px rounded search input
 * (with icon inside) on the left, and adjacent 8px rounded filter dropdowns matching
 * height (40px) and style from reference image (media_1791081919263_2c8cd664.png).
 */
export function AdminSearchFilterBar({
  searchValue = "",
  onSearchChange,
  placeholder = "Search by name or email...",
  filters = [], // Array of { value, onChange, options: [{ value, label }], minWidth, title, icon }
  extraRight = null,
  className = "mb-4",
}) {
  return (
    <div
      className={`admin-search-filter-card bg-white px-3 py-3 rounded-3 shadow-sm border border-light-subtle d-flex flex-wrap align-items-center justify-content-between gap-3 ${className}`}
      style={{ minHeight: "68px" }}
    >
      {/* Left controls cluster: Search input + Filter dropdowns side-by-side */}
      <div className="d-flex align-items-center flex-wrap gap-10 flex-grow-1">
        {/* 1. Rectangular 8px Rounded Search Input with icon inside */}
        <div className="admin-search-wrapper position-relative">
          <i className="ti ti-search admin-search-icon"></i>
          <input
            type="text"
            className="admin-search-input"
            placeholder={placeholder}
            value={searchValue}
            onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
          />
          {searchValue && (
            <button
              type="button"
              className="admin-search-clear"
              onClick={() => onSearchChange && onSearchChange("")}
              title="Xóa tìm kiếm"
            >
              <i className="ti ti-x fs-6"></i>
            </button>
          )}
        </div>

        {/* 2. Filter Dropdowns adjacent to search input */}
        {filters.map((f, idx) => (
          <div key={idx} className="d-flex align-items-center">
            {f.icon && (
              <i className={`ti ${f.icon} me-1.5 small text-secondary`}></i>
            )}
            <select
              className="admin-filter-select"
              style={{
                minWidth: f.minWidth || "135px",
              }}
              value={f.value}
              onChange={(e) => f.onChange && f.onChange(e.target.value)}
              title={f.title || undefined}
            >
              {f.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      {/* 3. Extra right actions (if any) */}
      {extraRight && (
        <div className="d-flex align-items-center ms-auto">{extraRight}</div>
      )}
    </div>
  );
}

export default AdminSearchFilterBar;
