import React, { useState, useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet default marker icons for Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const GOONG_MAPTILES_KEY = import.meta.env.VITE_GOONG_MAPTILES_KEY || "";
const GOONG_API_KEY = import.meta.env.VITE_GOONG_API_KEY || "";

const GOONG_VECTOR_STYLE_URL = `https://tiles.goong.io/assets/goong_map_web.json?api_key=${GOONG_MAPTILES_KEY}`;

// Reliable high-resolution Google Satellite style for MapLibre
const MAPLIBRE_SATELLITE_STYLE = {
  version: 8,
  sources: {
    "google-satellite": {
      type: "raster",
      tiles: ["https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"],
      tileSize: 256,
    },
  },
  layers: [
    {
      id: "google-satellite-layer",
      type: "raster",
      source: "google-satellite",
    },
  ],
};

export function GoongAddressPicker({
  initialAddress = "",
  initialLat = 10.776889,
  initialLng = 106.700806,
  showAddressNotes = true,
  onLocationSelect,
  onClose,
}) {
  const mapContainerRef = useRef(null);
  const mapEngineRef = useRef(null); // 'maplibre' | 'leaflet'
  const maplibreMapRef = useRef(null);
  const maplibreMarkerRef = useRef(null);
  const leafletMapRef = useRef(null);
  const leafletMarkerRef = useRef(null);

  const [searchQuery, setSearchQuery] = useState(initialAddress || "");
  const [predictions, setPredictions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isMapLoading, setIsMapLoading] = useState(true);
  const [isLocating, setIsLocating] = useState(false);
  const [addressNotes, setAddressNotes] = useState("");
  const [currentCoords, setCurrentCoords] = useState({
    lat: Number(initialLat) || 10.776889,
    lng: Number(initialLng) || 106.700806,
  });
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [mapType, setMapType] = useState("streets"); // 'streets' | 'satellite'

  // Reverse Geocoding when pin moves
  const handleReverseGeocode = async (lat, lng) => {
    try {
      setIsGeocoding(true);
      // 1. Primary: Goong Geocode API
      if (GOONG_API_KEY && !GOONG_API_KEY.includes("your_goong")) {
        const url = `https://rsapi.goong.io/Geocode?latlng=${lat},${lng}&api_key=${GOONG_API_KEY}`;
        const res = await fetch(url)
          .then((r) => r.json())
          .catch(() => null);
        if (res && res.status === "OK" && res.results && res.results.length > 0) {
          const foundAddr = res.results[0].formatted_address;
          if (foundAddr) {
            setSearchQuery(foundAddr);
            return;
          }
        }
      }

      // 2. Fallback: OpenStreetMap Nominatim
      const nomUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
      const nomRes = await fetch(nomUrl, {
        headers: { "Accept-Language": "vi" },
      })
        .then((r) => r.json())
        .catch(() => null);

      if (nomRes && (nomRes.display_name || nomRes.name)) {
        setSearchQuery(nomRes.display_name || nomRes.name);
      }
    } catch (err) {
      console.warn("Reverse geocode error:", err);
    } finally {
      setIsGeocoding(false);
    }
  };

  // Primary Map Initializer
  useEffect(() => {
    if (!mapContainerRef.current) return;

    let destroyed = false;
    let resizeObserver = null;

    const startLat = Number(initialLat) || 10.776889;
    const startLng = Number(initialLng) || 106.700806;

    // Helper: Initialize Leaflet Fallback (Used when WebGL is unavailable)
    const initLeafletFallback = () => {
      if (destroyed || !mapContainerRef.current) return;
      try {
        mapEngineRef.current = "leaflet";
        mapContainerRef.current.innerHTML = "";

        const lMap = L.map(mapContainerRef.current, {
          center: [startLat, startLng],
          zoom: 16,
          zoomControl: true,
          attributionControl: true,
        });
        leafletMapRef.current = lMap;

        // Google Streets layer with full Vietnamese labels & house numbers
        L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
          maxZoom: 20,
          attribution: '&copy; Goong Maps | CareGiv GPS',
        }).addTo(lMap);

        const customPinIcon = L.divIcon({
          className: "caregiv-leaflet-pin",
          html: `
            <div style="position: relative; width: 40px; height: 46px; display: flex; align-items: center; justify-content: center; cursor: grab;">
              <div style="font-size: 38px; color: #0d6efd; line-height: 1; filter: drop-shadow(0 4px 8px rgba(0,0,0,0.35));">
                <i class="ti ti-map-pin-filled"></i>
              </div>
              <div style="position: absolute; width: 8px; height: 8px; background: #ffffff; border-radius: 50%; top: 12px;"></div>
            </div>
          `,
          iconSize: [40, 46],
          iconAnchor: [20, 44],
          popupAnchor: [0, -42],
        });

        const lMarker = L.marker([startLat, startLng], {
          draggable: true,
          icon: customPinIcon,
        }).addTo(lMap);
        leafletMarkerRef.current = lMarker;

        lMarker
          .bindPopup(
            "<div style='font-size:12px;font-weight:700;color:#0d6efd;'>Vị trí được chọn</div><div style='font-size:11px;color:#555;'>Bạn có thể chạm kéo ghim đến đúng cổng nhà.</div>"
          )
          .openPopup();

        lMarker.on("dragend", async () => {
          const pos = lMarker.getLatLng();
          setCurrentCoords({ lat: pos.lat, lng: pos.lng });
          await handleReverseGeocode(pos.lat, pos.lng);
        });

        lMap.on("click", async (e) => {
          const { lat, lng } = e.latlng;
          lMarker.setLatLng([lat, lng]);
          setCurrentCoords({ lat, lng });
          await handleReverseGeocode(lat, lng);
        });

        setIsMapLoading(false);

        [80, 200, 500, 1000].forEach((delay) => {
          setTimeout(() => {
            if (!destroyed && leafletMapRef.current) {
              leafletMapRef.current.invalidateSize();
            }
          }, delay);
        });
      } catch (lErr) {
        console.error("Leaflet fallback failed:", lErr);
        setIsMapLoading(false);
      }
    };

    // Attempt MapLibre GL with Goong Vector Style
    const initMapLibre = () => {
      try {
        const hasWebGL = () => {
          try {
            const canvas = document.createElement("canvas");
            return !!(
              window.WebGLRenderingContext &&
              (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
            );
          } catch (e) {
            return false;
          }
        };

        if (!hasWebGL()) {
          console.warn("WebGL not supported, using Leaflet fallback");
          initLeafletFallback();
          return;
        }

        mapContainerRef.current.innerHTML = "";
        mapEngineRef.current = "maplibre";

        const map = new maplibregl.Map({
          container: mapContainerRef.current,
          style: GOONG_VECTOR_STYLE_URL,
          center: [startLng, startLat],
          zoom: 16,
          attributionControl: true,
          transformRequest: (url) => {
            if (url.includes("goong.io") && !url.includes("api_key=")) {
              const sep = url.includes("?") ? "&" : "?";
              return { url: `${url}${sep}api_key=${GOONG_MAPTILES_KEY}` };
            }
            return { url };
          },
        });

        maplibreMapRef.current = map;

        // Navigation Controls (+ / - & Compass)
        map.addControl(new maplibregl.NavigationControl({ showCompass: true, showZoom: true }), "top-left");

        // Draggable Marker
        const marker = new maplibregl.Marker({
          draggable: true,
          color: "#0d6efd",
        })
          .setLngLat([startLng, startLat])
          .addTo(map);

        maplibreMarkerRef.current = marker;

        const popup = new maplibregl.Popup({ offset: 25 }).setHTML(
          "<div style='font-size:12px;font-weight:700;color:#0d6efd;'>Vị trí được chọn</div><div style='font-size:11px;color:#555;'>Bạn có thể chạm kéo ghim đến đúng cổng nhà.</div>"
        );
        marker.setPopup(popup);
        marker.togglePopup();

        // Dragend Event
        marker.on("dragend", async () => {
          const lngLat = marker.getLngLat();
          setCurrentCoords({ lat: lngLat.lat, lng: lngLat.lng });
          await handleReverseGeocode(lngLat.lat, lngLat.lng);
        });

        // Click Event
        map.on("click", async (e) => {
          const { lng, lat } = e.lngLat;
          marker.setLngLat([lng, lat]);
          setCurrentCoords({ lat, lng });
          await handleReverseGeocode(lat, lng);
        });

        map.on("load", () => {
          if (!destroyed) {
            setIsMapLoading(false);
            map.resize();
          }
        });

        // Ignore harmless 404 on low-zoom base tiles; only catch fatal errors
        map.on("error", (e) => {
          if (e?.error?.status === 401 || e?.error?.status === 403) {
            console.warn("Goong key auth error, switching to Leaflet fallback:", e);
            initLeafletFallback();
          }
        });

        // Multi-phase resize for Bootstrap modal open animation
        [60, 180, 400, 800, 1400].forEach((delay) => {
          setTimeout(() => {
            if (!destroyed && maplibreMapRef.current) {
              maplibreMapRef.current.resize();
            }
          }, delay);
        });

        setTimeout(() => {
          if (!destroyed) {
            setIsMapLoading(false);
            if (maplibreMapRef.current) {
              maplibreMapRef.current.resize();
            }
          }
        }, 800);
      } catch (err) {
        console.warn("MapLibre init error, falling back to Leaflet:", err);
        initLeafletFallback();
      }
    };

    // Initialize with a short tick so container DOM is fully mounted
    const initTimer = setTimeout(() => {
      initMapLibre();
    }, 40);

    // ResizeObserver on container
    if (typeof ResizeObserver !== "undefined" && mapContainerRef.current) {
      resizeObserver = new ResizeObserver(() => {
        if (!destroyed) {
          if (maplibreMapRef.current) {
            maplibreMapRef.current.resize();
          }
          if (leafletMapRef.current) {
            leafletMapRef.current.invalidateSize();
          }
        }
      });
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      destroyed = true;
      clearTimeout(initTimer);
      if (resizeObserver) {
        try {
          resizeObserver.disconnect();
        } catch (e) {}
      }
      if (maplibreMapRef.current) {
        try {
          maplibreMapRef.current.remove();
        } catch (e) {}
        maplibreMapRef.current = null;
      }
      if (leafletMapRef.current) {
        try {
          leafletMapRef.current.remove();
        } catch (e) {}
        leafletMapRef.current = null;
      }
    };
  }, []);

  // Switch Map Layer (Street vs Satellite)
  const handleChangeMapType = (type) => {
    setMapType(type);
    if (mapEngineRef.current === "maplibre" && maplibreMapRef.current) {
      const map = maplibreMapRef.current;
      if (type === "satellite") {
        map.setStyle(MAPLIBRE_SATELLITE_STYLE);
      } else {
        map.setStyle(GOONG_VECTOR_STYLE_URL);
      }
    } else if (mapEngineRef.current === "leaflet" && leafletMapRef.current) {
      const lMap = leafletMapRef.current;
      lMap.eachLayer((layer) => {
        if (layer instanceof L.TileLayer) {
          lMap.removeLayer(layer);
        }
      });
      if (type === "satellite") {
        L.tileLayer("https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}", {
          maxZoom: 20,
          attribution: '&copy; Google Satellite | Goong Maps',
        }).addTo(lMap);
      } else {
        L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
          maxZoom: 20,
          attribution: '&copy; Goong Maps | CareGiv GPS',
        }).addTo(lMap);
      }
    }
  };

  // Browser Geolocation ("Vị trí của tôi")
  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Trình duyệt không hỗ trợ định vị GPS trực tiếp");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setCurrentCoords({ lat: latitude, lng: longitude });

        // Update MapLibre
        if (maplibreMapRef.current && maplibreMarkerRef.current) {
          maplibreMapRef.current.flyTo({
            center: [longitude, latitude],
            zoom: 16.5,
          });
          maplibreMarkerRef.current.setLngLat([longitude, latitude]);
        }

        // Update Leaflet
        if (leafletMapRef.current && leafletMarkerRef.current) {
          leafletMapRef.current.setView([latitude, longitude], 17);
          leafletMarkerRef.current.setLatLng([latitude, longitude]);
        }

        await handleReverseGeocode(latitude, longitude);
        setIsLocating(false);
      },
      (err) => {
        console.warn("Geolocation warning:", err.message);
        setIsLocating(false);
        alert(
          "Không thể truy cập GPS hiện tại. Vui lòng nhập địa chỉ vào ô tìm kiếm hoặc kéo thả ghim trên bản đồ."
        );
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  // Goong Autocomplete search
  const handleSearchChange = async (e) => {
    const val = e.target.value;
    setSearchQuery(val);

    if (val.trim().length < 2) {
      setPredictions([]);
      return;
    }

    try {
      setIsSearching(true);
      if (GOONG_API_KEY && !GOONG_API_KEY.includes("your_goong")) {
        const url = `https://rsapi.goong.io/Place/AutoComplete?api_key=${GOONG_API_KEY}&input=${encodeURIComponent(
          val.trim()
        )}&limit=6`;
        const res = await fetch(url)
          .then((r) => r.json())
          .catch(() => null);

        if (res && res.status === "OK" && res.predictions) {
          setPredictions(
            res.predictions.map((p) => ({
              displayName: p.description,
              formattedAddress: p.description,
              place_id: p.place_id,
              shortName: p.structured_formatting?.main_text || p.description,
              secondaryText: p.structured_formatting?.secondary_text || "",
            }))
          );
          return;
        }
      }

      // Fallback: Nominatim Autocomplete
      const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=vn&addressdetails=1&q=${encodeURIComponent(
        val.trim()
      )}&limit=6`;
      const nomRes = await fetch(nomUrl, {
        headers: { "Accept-Language": "vi" },
      })
        .then((r) => r.json())
        .catch(() => []);

      if (Array.isArray(nomRes)) {
        setPredictions(
          nomRes.map((n) => ({
            displayName: n.display_name,
            formattedAddress: n.display_name,
            latitude: Number(n.lat),
            longitude: Number(n.lon),
            shortName: n.name || n.display_name.split(",")[0],
          }))
        );
      }
    } catch (err) {
      console.warn("Search error:", err);
    } finally {
      setIsSearching(false);
    }
  };

  // Select prediction and pan to position
  const handleSelectPrediction = async (prediction) => {
    const fullText = prediction.displayName || prediction.formattedAddress;
    setSearchQuery(fullText);
    setPredictions([]);

    let targetLat = prediction.latitude;
    let targetLng = prediction.longitude;

    if ((!targetLat || !targetLng) && prediction.place_id && GOONG_API_KEY) {
      try {
        const detailUrl = `https://rsapi.goong.io/Place/Detail?place_id=${prediction.place_id}&api_key=${GOONG_API_KEY}`;
        const detailRes = await fetch(detailUrl)
          .then((r) => r.json())
          .catch(() => null);
        if (detailRes && detailRes.result?.geometry?.location) {
          targetLat = detailRes.result.geometry.location.lat;
          targetLng = detailRes.result.geometry.location.lng;
        }
      } catch (e) {
        console.warn("Detail fetch error:", e);
      }
    }

    if (targetLat && targetLng) {
      const latNum = Number(targetLat);
      const lngNum = Number(targetLng);
      setCurrentCoords({ lat: latNum, lng: lngNum });

      // Pan MapLibre
      if (maplibreMapRef.current && maplibreMarkerRef.current) {
        maplibreMapRef.current.flyTo({
          center: [lngNum, latNum],
          zoom: 16.5,
        });
        maplibreMarkerRef.current.setLngLat([lngNum, latNum]);
      }

      // Pan Leaflet
      if (leafletMapRef.current && leafletMarkerRef.current) {
        leafletMapRef.current.setView([latNum, lngNum], 17);
        leafletMarkerRef.current.setLatLng([latNum, lngNum]);
      }
    }
  };

  // Confirm Location selection
  const handleConfirm = () => {
    if (onLocationSelect) {
      onLocationSelect({
        address: searchQuery,
        formattedAddress: searchQuery,
        latitude: currentCoords.lat,
        longitude: currentCoords.lng,
        addressNotes: addressNotes.trim(),
      });
    }
    if (onClose) onClose();
  };

  return (
    <div className="goong-address-picker bg-white rounded-4 shadow-lg border p-3 p-md-4">
      {/* Header */}
      <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2">
        <div className="d-flex align-items-center gap-2">
          <span className="badge bg-primary-subtle text-primary p-2 rounded-circle">
            <i className="ti ti-map-pin fs-5"></i>
          </span>
          <div>
            <h5 className="fw-bold mb-0 text-dark">
              Bản Đồ Định Vị &amp; Ghim Tọa Độ GPS
            </h5>
            <small className="text-muted">
              Kéo thả ghim xanh đến chính xác cổng nhà / nóc nhà trong hẻm
            </small>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            className="btn-close"
            onClick={onClose}
            aria-label="Close"
          ></button>
        )}
      </div>

      {/* Search Input Box */}
      <div className="position-relative mb-3">
        <div className="d-flex justify-content-between align-items-center mb-1">
          <label className="form-label small fw-bold text-dark mb-0">
            <i className="ti ti-search me-1 text-primary"></i>Tìm kiếm số nhà,
            tên đường hoặc địa danh:
          </label>
          <button
            type="button"
            className="btn btn-sm btn-link text-primary text-decoration-none p-0 d-flex align-items-center gap-1 small fw-semibold"
            onClick={handleGetCurrentLocation}
            disabled={isLocating}
            title="Lấy tọa độ vị trí hiện tại của thiết bị"
          >
            <i
              className={`ti ${
                isLocating ? "ti-loader animate-spin" : "ti-crosshair"
              }`}
            ></i>
            <span>{isLocating ? "Đang định vị..." : "Vị trí của tôi"}</span>
          </button>
        </div>
        <div className="input-group">
          <input
            type="text"
            className="form-control"
            placeholder="Nhập địa chỉ, hẻm, tên đường... (VD: 63 Lý Tự Trọng, Bến Nghé, Quận 1)"
            value={searchQuery}
            onChange={handleSearchChange}
          />
          {isSearching && (
            <span className="input-group-text bg-white">
              <div
                className="spinner-border spinner-border-sm text-primary"
                role="status"
              ></div>
            </span>
          )}
        </div>

        {/* Predictions Dropdown */}
        {predictions.length > 0 && (
          <div
            className="position-absolute start-0 end-0 bg-white border rounded-3 shadow mt-1 p-1"
            style={{ maxHeight: "200px", overflowY: "auto", zIndex: 10560 }}
          >
            {predictions.map((p, idx) => (
              <button
                key={idx}
                type="button"
                className="dropdown-item p-2 text-start small border-bottom rounded-2"
                onClick={() => handleSelectPrediction(p)}
              >
                <div className="fw-semibold text-dark">
                  <i className="ti ti-map-pin text-primary me-1"></i>
                  {p.shortName || (p.displayName || "").split(",")[0]}
                </div>
                <div
                  className="text-muted text-truncate"
                  style={{ fontSize: "11px" }}
                >
                  {p.secondaryText || p.displayName || p.formattedAddress}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Map Container */}
      <div
        className="position-relative mb-3 rounded-4 overflow-hidden border shadow-sm goong-map-canvas-container"
        style={{ width: "100%", height: "380px", minHeight: "380px", background: "#e9ecef" }}
      >
        {/* Style Tag ensuring MapLibre canvas & Leaflet container fit 100% */}
        <style>{`
          .goong-map-canvas-container .maplibregl-map {
            width: 100% !important;
            height: 100% !important;
            position: absolute !important;
            top: 0;
            left: 0;
          }
          .goong-map-canvas-container .leaflet-container {
            width: 100% !important;
            height: 100% !important;
            position: absolute !important;
            top: 0;
            left: 0;
          }
          .goong-map-canvas-container .leaflet-container img {
            max-width: none !important;
          }
          .caregiv-leaflet-pin {
            transition: transform 0.15s ease-out;
          }
          .caregiv-leaflet-pin:hover {
            transform: scale(1.1);
          }
        `}</style>

        <div
          ref={mapContainerRef}
          style={{ width: "100%", height: "100%", position: "relative" }}
        ></div>

        {/* Layer Switcher Pill */}
        <div
          className="position-absolute top-0 end-0 m-2 bg-white bg-opacity-95 p-1 rounded-pill shadow-sm border d-flex gap-1"
          style={{ zIndex: 900, fontSize: "11px" }}
        >
          <button
            type="button"
            className={`btn btn-xs py-1 px-2.5 rounded-pill fw-semibold ${mapType === "streets" ? "btn-primary text-white" : "btn-light text-dark"}`}
            onClick={() => handleChangeMapType("streets")}
          >
            <i className="ti ti-map-2 me-1"></i>Đường phố
          </button>
          <button
            type="button"
            className={`btn btn-xs py-1 px-2.5 rounded-pill fw-semibold ${mapType === "satellite" ? "btn-primary text-white" : "btn-light text-dark"}`}
            onClick={() => handleChangeMapType("satellite")}
          >
            <i className="ti ti-world me-1"></i>Vệ tinh
          </button>
        </div>

        {/* Loading Overlay */}
        {isMapLoading && (
          <div
            className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center bg-white bg-opacity-90"
            style={{ backdropFilter: "blur(2px)", zIndex: 1000 }}
          >
            <div
              className="spinner-border text-primary mb-2"
              style={{ width: "2.4rem", height: "2.4rem" }}
              role="status"
            >
              <span className="visually-hidden">Loading...</span>
            </div>
            <div className="fw-bold text-dark small">
              <i className="ti ti-map-2 text-primary me-1"></i>
              Đang tải bản đồ số Goong Maps...
            </div>
            <div className="text-muted mt-0.5" style={{ fontSize: "11px" }}>
              Định vị chính xác từng tuyến đường, ngõ hẻm &amp; số nhà
            </div>
          </div>
        )}

        {/* Coordinates Badge */}
        <div
          className="position-absolute bottom-0 start-0 m-2 bg-white px-2.5 py-1 rounded-pill shadow-sm small d-flex align-items-center gap-1 border"
          style={{ fontSize: "11px", zIndex: 900 }}
        >
          <i className="ti ti-current-location text-primary"></i>
          <span>
            {isGeocoding
              ? "Đang lấy địa chỉ từ Goong GPS..."
              : `Tọa độ: ${currentCoords.lat.toFixed(6)}, ${currentCoords.lng.toFixed(6)}`}
          </span>
        </div>
      </div>

      {/* Address Notes (Hẻm / Cổng / Chỉ dẫn) */}
      {showAddressNotes && (
        <div className="mb-3">
          <label className="form-label small fw-bold text-dark mb-1">
            <i className="ti ti-notes me-1 text-secondary"></i>Ghi chú chỉ
            đường thêm (Hẻm, số cổng, đối diện...):
          </label>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Ví dụ: Hẻm 12 đối diện cây xăng, cổng sắt màu xanh..."
            value={addressNotes}
            onChange={(e) => setAddressNotes(e.target.value)}
          />
        </div>
      )}

      {/* Action Footer */}
      <div className="d-flex align-items-center justify-content-between pt-2 border-top">
        <div
          className="small text-muted text-truncate me-2"
          style={{ maxWidth: "60%" }}
        >
          <i className="ti ti-check text-success me-1"></i>
          <strong>Địa chỉ đã chọn:</strong>{" "}
          {searchQuery || "Chưa chọn vị trí"}
        </div>
        <div className="d-flex gap-2">
          {onClose && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary px-3 rounded-pill"
              onClick={onClose}
            >
              Hủy
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm btn-primary px-4 rounded-pill fw-bold shadow-sm"
            onClick={handleConfirm}
            disabled={!searchQuery.trim()}
          >
            <i className="ti ti-map-pin me-1"></i> Xác Nhận Vị Trí Này
          </button>
        </div>
      </div>
    </div>
  );
}

export default GoongAddressPicker;
