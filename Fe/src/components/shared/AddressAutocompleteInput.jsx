import React, { useState, useEffect, useRef } from "react";
import { lookupService } from "../../services/lookupService";
import GoongAddressPicker from "./GoongAddressPicker";

const GOONG_API_KEY = import.meta.env.VITE_GOONG_API_KEY || "";

export const DEFAULT_POPULAR_ADDRESSES = [
  {
    displayName:
      "215 Hồng Bàng, Phường 11, Quận 5, TP. Hồ Chí Minh (BV Đại học Y Dược TP.HCM)",
    shortName: "BV ĐH Y Dược TP.HCM, Quận 5",
    latitude: 10.755432,
    longitude: 106.658632,
  },
  {
    displayName:
      "201B Nguyễn Chí Thanh, Phường 12, Quận 5, TP. Hồ Chí Minh (Bệnh viện Chợ Rẫy)",
    shortName: "BV Chợ Rẫy, Quận 5, TP.HCM",
    latitude: 10.757823,
    longitude: 106.659845,
  },
  {
    displayName: "63 Lý Tự Trọng, Bến Nghé, Quận 1, TP. Hồ Chí Minh",
    shortName: "63 Lý Tự Trọng, Quận 1",
    latitude: 10.77732,
    longitude: 106.700537,
  },
  {
    displayName: "Quận 1, TP. Hồ Chí Minh",
    shortName: "Quận 1, TP.HCM",
    latitude: 10.776889,
    longitude: 106.700806,
  },
  {
    displayName: "Quận 3, TP. Hồ Chí Minh",
    shortName: "Quận 3, TP.HCM",
    latitude: 10.784347,
    longitude: 106.684379,
  },
  {
    displayName: "Quận 5, TP. Hồ Chí Minh",
    shortName: "Quận 5, TP.HCM",
    latitude: 10.754041,
    longitude: 106.663375,
  },
  {
    displayName: "Quận 7, TP. Hồ Chí Minh",
    shortName: "Quận 7, TP.HCM",
    latitude: 10.734034,
    longitude: 106.721897,
  },
  {
    displayName: "Quận 10, TP. Hồ Chí Minh",
    shortName: "Quận 10, TP.HCM",
    latitude: 10.771595,
    longitude: 106.667822,
  },
  {
    displayName: "Quận Bình Thạnh, TP. Hồ Chí Minh",
    shortName: "Bình Thạnh, TP.HCM",
    latitude: 10.810583,
    longitude: 106.697432,
  },
  {
    displayName: "Quận Cầu Giấy, TP. Hà Nội",
    shortName: "Cầu Giấy, Hà Nội",
    latitude: 21.031313,
    longitude: 105.793802,
  },
  {
    displayName:
      "Bệnh viện Bạch Mai, 78 Giải Phóng, Phương Mai, Đống Đa, TP. Hà Nội",
    shortName: "BV Bạch Mai, Hà Nội",
    latitude: 21.002871,
    longitude: 105.841523,
  },
  {
    displayName: "Quận Ninh Kiều, TP. Cần Thơ",
    shortName: "Ninh Kiều, Cần Thơ",
    latitude: 10.033451,
    longitude: 105.782341,
  },
];

const removeAccents = (str) => {
  if (!str) return "";
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
};

export function AddressAutocompleteInput({
  value = "",
  latitude = null,
  longitude = null,
  showAddressNotes = true,
  onChange,
  onSelect,
  placeholder = "Nhập số nhà, tên đường, quận/huyện...",
  className = "form-control",
  error,
  id,
  name,
  disabled = false,
  required = false,
  inputStyle = {},
  style = {},
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [showMapModal, setShowMapModal] = useState(false);
  const containerRef = useRef(null);
  const debounceTimerRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleInputChange = (e) => {
    const val = e.target.value;
    if (onChange) onChange(val);
    triggerSearch(val);

    // Debounced geocoding if user types custom address
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    if (val.trim().length >= 6) {
      debounceTimerRef.current = setTimeout(async () => {
        try {
          if (GOONG_API_KEY && !GOONG_API_KEY.includes("your_goong")) {
            const geoUrl = `https://rsapi.goong.io/Geocode?api_key=${GOONG_API_KEY}&address=${encodeURIComponent(
              val.trim(),
            )}`;
            const gRes = await fetch(geoUrl)
              .then((r) => r.json())
              .catch(() => null);
            if (gRes && gRes.status === "OK" && gRes.results?.length > 0) {
              const loc = gRes.results[0].geometry?.location;
              if (loc && onSelect) {
                onSelect(
                  { displayName: val, latitude: loc.lat, longitude: loc.lng },
                  { address: val, latitude: loc.lat, longitude: loc.lng },
                );
              }
            }
          }
        } catch (err) {}
      }, 900);
    }
  };

  const handleFocus = () => {
    triggerSearch(value || "");
    setIsOpen(true);
  };

  const triggerSearch = async (query) => {
    const rawQuery = (query || "").trim();
    if (rawQuery.length < 2) {
      setSuggestions(DEFAULT_POPULAR_ADDRESSES.slice(0, 7));
      setIsOpen(true);
      return;
    }

    const norm = removeAccents(rawQuery.toLowerCase());
    const immediateMatches = DEFAULT_POPULAR_ADDRESSES.filter(
      (loc) =>
        removeAccents((loc.displayName || "").toLowerCase()).includes(norm) ||
        removeAccents((loc.shortName || "").toLowerCase()).includes(norm),
    );
    if (immediateMatches.length > 0) {
      setSuggestions(immediateMatches);
    }

    setIsSearching(true);
    setIsOpen(true);

    try {
      // 1. Try Goong Place AutoComplete
      if (GOONG_API_KEY && !GOONG_API_KEY.includes("your_goong")) {
        const goongUrl = `https://rsapi.goong.io/Place/AutoComplete?api_key=${GOONG_API_KEY}&input=${encodeURIComponent(
          rawQuery,
        )}`;
        const gRes = await fetch(goongUrl)
          .then((r) => r.json())
          .catch(() => null);

        if (gRes && gRes.status === "OK" && Array.isArray(gRes.predictions)) {
          const mapped = gRes.predictions.map((p) => ({
            placeId: p.place_id,
            displayName: p.description,
            shortName:
              p.structured_formatting?.main_text ||
              p.description.split(",")[0],
            secondaryText: p.structured_formatting?.secondary_text || "",
          }));
          if (mapped.length > 0) {
            setSuggestions(mapped);
            setIsSearching(false);
            return;
          }
        }
      }

      // 2. Fallback to lookupService
      const res = await lookupService.getAddressSuggestions(rawQuery);
      if (Array.isArray(res) && res.length > 0) {
        setSuggestions(res);
      } else if (immediateMatches.length > 0) {
        setSuggestions(immediateMatches);
      } else {
        setSuggestions(DEFAULT_POPULAR_ADDRESSES.slice(0, 5));
      }
    } catch (err) {
      if (immediateMatches.length > 0) {
        setSuggestions(immediateMatches);
      }
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelect = async (item) => {
    const fullAddr =
      item.displayName ||
      item.display_name ||
      item.formattedAddress ||
      item.address ||
      item.shortName ||
      "";
    let lat = item.latitude ?? item.lat ?? null;
    let lng = item.longitude ?? item.lon ?? null;

    // Fetch place details if placeId is present
    if ((!lat || !lng) && item.placeId && GOONG_API_KEY) {
      try {
        const detailUrl = `https://rsapi.goong.io/Place/Detail?api_key=${GOONG_API_KEY}&place_id=${item.placeId}`;
        const dRes = await fetch(detailUrl)
          .then((r) => r.json())
          .catch(() => null);
        if (dRes && dRes.status === "OK" && dRes.result?.geometry?.location) {
          lat = Number(dRes.result.geometry.location.lat);
          lng = Number(dRes.result.geometry.location.lng);
        }
      } catch (err) {
        console.warn("Place detail fetch error:", err);
      }
    }

    // Geocode fallback if still missing
    if ((!lat || !lng) && GOONG_API_KEY) {
      try {
        const geoUrl = `https://rsapi.goong.io/Geocode?api_key=${GOONG_API_KEY}&address=${encodeURIComponent(
          fullAddr,
        )}`;
        const gRes = await fetch(geoUrl)
          .then((r) => r.json())
          .catch(() => null);
        if (gRes && gRes.status === "OK" && gRes.results?.length > 0) {
          lat = Number(gRes.results[0].geometry?.location?.lat);
          lng = Number(gRes.results[0].geometry?.location?.lng);
        }
      } catch (err) {}
    }

    if (onChange) onChange(fullAddr);
    if (onSelect) {
      onSelect(item, {
        address: fullAddr,
        latitude: lat,
        longitude: lng,
      });
    }

    setIsOpen(false);
  };

  return (
    <div
      className="position-relative w-100"
      ref={containerRef}
      style={{ zIndex: isOpen ? 100 : "auto", ...style }}
    >
      <div className="input-group" style={{ height: inputStyle?.height || "auto" }}>
        <input
          type="text"
          id={id}
          name={name}
          className={`${className} ${error ? "is-invalid" : ""}`}
          placeholder={placeholder}
          value={value}
          onChange={handleInputChange}
          onFocus={handleFocus}
          disabled={disabled}
          required={required}
          style={{ ...inputStyle }}
          autoComplete="off"
        />
        <button
          type="button"
          className="btn btn-outline-primary d-flex align-items-center gap-1 px-2 px-sm-3"
          style={{ height: inputStyle?.height || "auto" }}
          title="Bật bản đồ Goong Maps kéo thả ghim vị trí chuẩn xác"
          onClick={() => setShowMapModal(true)}
          disabled={disabled}
        >
          <i className="ti ti-map-pin fs-5"></i>
          <span className="small d-none d-sm-inline fw-semibold">Ghim</span>
        </button>
      </div>

      {isSearching && (
        <span
          className="spinner-border spinner-border-sm text-secondary position-absolute"
          style={{
            right: "120px",
            top: "50%",
            transform: "translateY(-50%)",
            pointerEvents: "none",
            zIndex: 5,
          }}
        ></span>
      )}

      {error && <div className="invalid-feedback d-block">{error}</div>}

      {/* Floating Suggestions Dropdown */}
      {isOpen && suggestions.length > 0 && (
        <div
          className="position-absolute start-0 end-0 bg-white border rounded-3 shadow-lg p-1 mt-1 z-3"
          style={{
            maxHeight: "240px",
            overflowY: "auto",
            zIndex: 10550,
            boxShadow:
              "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
          }}
        >
          <div className="px-2 py-1 small text-muted border-bottom d-flex justify-content-between align-items-center">
            <span>
              <i className="ti ti-sparkles text-warning me-1"></i>
              Gợi ý địa chỉ từ bản đồ Goong Maps ({suggestions.length})
            </span>
            <button
              type="button"
              className="btn-close btn-sm"
              style={{ fontSize: "8px" }}
              onClick={() => setIsOpen(false)}
            ></button>
          </div>

          {suggestions.map((item, idx) => {
            const mainName =
              item.shortName ||
              (item.displayName || item.display_name || "").split(",")[0] ||
              "Địa chỉ";
            const fullAddr =
              item.displayName ||
              item.display_name ||
              item.formattedAddress ||
              item.address ||
              mainName;

            return (
              <button
                key={idx}
                type="button"
                className="dropdown-item text-start p-2 border-bottom text-wrap border-0 rounded-2"
                style={{ cursor: "pointer" }}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(item);
                }}
              >
                <div className="d-flex align-items-start gap-2">
                  <i className="ti ti-map-pin text-primary mt-1 flex-shrink-0"></i>
                  <div>
                    <div className="fw-semibold text-dark small">
                      {mainName}
                    </div>
                    <div
                      className="text-muted"
                      style={{ fontSize: "11px", lineHeight: "1.3" }}
                    >
                      {fullAddr}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Interactive Goong Map Modal for Pin Dropping */}
      {showMapModal && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.65)", zIndex: 10600 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 rounded-4 overflow-hidden shadow-2xl">
              <GoongAddressPicker
                initialAddress={value}
                initialLat={latitude}
                initialLng={longitude}
                showAddressNotes={showAddressNotes}
                onLocationSelect={(loc) => {
                  const addr = loc.address || loc.formattedAddress;
                  if (onChange) onChange(addr);
                  if (onSelect) {
                    onSelect(loc, {
                      address: addr,
                      latitude: loc.latitude,
                      longitude: loc.longitude,
                      addressNotes: loc.addressNotes,
                    });
                  }
                  setShowMapModal(false);
                }}
                onClose={() => setShowMapModal(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AddressAutocompleteInput;
