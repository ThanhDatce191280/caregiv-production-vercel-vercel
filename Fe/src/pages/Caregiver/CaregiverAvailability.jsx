import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import { api } from "../../utils/api";
import toast from "../../utils/toast";
import { caregiverService } from "../../services/caregiverService";
import { sessionService } from "../../services/sessionService";

export function CaregiverAvailability() {
  const navigate = useNavigate();
  const shiftSlots = [
    { key: "MORNING", label: "Ca Sáng", time: "08:00 - 12:00" },
    { key: "AFTERNOON", label: "Ca Chiều", time: "13:00 - 17:00" },
    { key: "EVENING", label: "Ca Tối", time: "17:30 - 21:30" },
  ];

  // Trạng thái eKYC của hộ lý (VERIFIED | UNVERIFIED | REJECTED)
  const [ekycStatus, setEkycStatus] = useState("VERIFIED");

  // Khởi tạo khoảng ngày mặc định: Thứ Hai đến Chủ Nhật tuần hiện tại
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [activePreset, setActivePreset] = useState("THIS_WEEK"); // 'LAST_WEEK' | 'THIS_WEEK' | 'NEXT_WEEK' | 'CUSTOM'

  // Schedule lưu theo ngày cụ thể: { "2026-10-12": ["MORNING", "AFTERNOON"], ... }
  const [schedule, setSchedule] = useState({});
  const [lockedShifts, setLockedShifts] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [hasEverConfigured, setHasEverConfigured] = useState(false);
  const [caregiverId, setCaregiverId] = useState(null);

  // Modal yêu cầu xin đổi lịch gửi Admin
  const [changeRequestModalOpen, setChangeRequestModalOpen] = useState(false);
  const [selectedDayForRequest, setSelectedDayForRequest] = useState(null);
  const [selectedShiftForRequest, setSelectedShiftForRequest] = useState(null);
  const [requestReason, setRequestReason] = useState("Trùng lịch thi/học đột xuất tại trường Y");
  const [customReason, setCustomReason] = useState("");
  const [submittingRequest, setSubmittingRequest] = useState(false);

  // Hàm chuyển Date sang định dạng ISO YYYY-MM-DD
  const formatISO = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  // Áp dụng bộ lọc tuần nhanh
  const applyWeekPreset = (preset) => {
    setActivePreset(preset);
    const now = new Date();
    const currentDay = now.getDay();
    const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;

    let offsetDays = 0;
    if (preset === "LAST_WEEK") offsetDays = -7;
    if (preset === "NEXT_WEEK") offsetDays = 7;

    const mon = new Date(now);
    mon.setDate(now.getDate() + diffToMonday + offsetDays);

    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);

    setStartDate(formatISO(mon));
    setEndDate(formatISO(sun));
  };

  // Thiết lập tuần hiện tại khi component mount
  useEffect(() => {
    applyWeekPreset("THIS_WEEK");
    fetchAvailability();
  }, []);

  // Tải danh sách ca rảnh đã lưu từ server & kiểm tra eKYC
  const fetchAvailability = async () => {
    try {
      setLoading(true);

      // Kiểm tra trạng thái phê duyệt eKYC của Hộ lý
      let cId = null;
      try {
        const prof = await caregiverService.getMyProfile().catch(() => null);
        const st = prof?.ekycStatus || (prof?.user?.isEkycVerified ? "VERIFIED" : "UNVERIFIED");
        setEkycStatus(st);
        cId = prof?.id || prof?.user?.id || prof?.user?.email;
        if (cId) setCaregiverId(cId);
      } catch (errProf) {
        console.warn("Không thể kiểm tra ekycStatus:", errProf);
      }

      const res = await api
        .get("/api/caregivers/availabilities")
        .catch(() => null);

      if (Array.isArray(res) && res.length > 0) {
        setHasEverConfigured(true);
        if (cId) {
          localStorage.setItem(`caregiv_avail_activated_${cId}`, "true");
        }
      } else if (cId && localStorage.getItem(`caregiv_avail_activated_${cId}`)) {
        setHasEverConfigured(true);
      }

      const loaded = {};
      if (Array.isArray(res)) {
        const shiftMap = {
          MORNING_4H: "MORNING",
          MORNING: "MORNING",
          AFTERNOON_4H: "AFTERNOON",
          AFTERNOON: "AFTERNOON",
          NIGHT_12H: "EVENING",
          EVENING: "EVENING",
          NIGHT: "EVENING",
        };

        res.forEach((item) => {
          const slot = shiftMap[item.shiftType];
          if (!slot) return;

          // Nếu có specificDate thì lưu chính xác theo ngày
          if (item.specificDate) {
            const dStr = String(item.specificDate);
            if (!loaded[dStr]) loaded[dStr] = [];
            if (!loaded[dStr].includes(slot)) loaded[dStr].push(slot);
          }
        });
      }

      // Tải danh sách ca trực đã nhận (CONFIRMED / IN_PROGRESS) để khóa các ô lịch rảnh tương ứng
      try {
        const myShifts = await sessionService.getMySessions().catch(() => []);
        const shiftList = Array.isArray(myShifts) ? myShifts : (myShifts?.data || []);
        const lockMap = {};
        shiftList.forEach((s) => {
          if (["CONFIRMED", "ASSIGNED", "IN_PROGRESS"].includes(s.status)) {
            const d = s.scheduledStartTime ? new Date(s.scheduledStartTime) : (s.sessionDate ? new Date(s.sessionDate) : null);
            if (d && !isNaN(d.getTime())) {
              const dStr = formatISO(d);
              const hour = d.getHours();
              const slotKey = hour < 12 ? "MORNING" : hour < 18 ? "AFTERNOON" : "EVENING";
              const slotLabel = slotKey === "MORNING" ? "Ca Sáng (08:00 - 12:00)" : (slotKey === "AFTERNOON" ? "Ca Chiều (13:00 - 17:00)" : "Ca Tối (17:30 - 21:30)");
              lockMap[`${dStr}_${slotKey}`] = {
                id: s.id,
                sessionCode: s.sessionCode || ("CG" + String(s.id).substring(0, 8).toUpperCase()),
                seniorName: s.senior?.fullName || s.seniorName || "Người cao tuổi",
                seniorAddress: s.senior?.addressFull || s.address || "TP. Hồ Chí Minh",
                serviceName: s.serviceCategory?.name || s.serviceCategoryName || "Chăm sóc & Bầu bạn",
                status: s.status,
                slotKey,
                slotLabel,
                dateStr: dStr,
              };
              // Bắt buộc giữ slot này trong schedule
              if (!loaded[dStr]) loaded[dStr] = [];
              if (!loaded[dStr].includes(slotKey)) loaded[dStr].push(slotKey);
            }
          }
        });
        setLockedShifts(lockMap);
      } catch (errShifts) {
        console.warn("Could not load booked shifts:", errShifts);
      }

      setSchedule(loaded);
    } catch (e) {
      console.error("Lỗi tải lịch rảnh:", e);
    } finally {
      setLoading(false);
    }
  };

  // Sinh danh sách các ngày trong khoảng [startDate, endDate]
  const dateList = useMemo(() => {
    if (!startDate || !endDate) return [];
    const list = [];
    const start = new Date(startDate);
    const stop = new Date(endDate);

    if (start > stop) return [];

    const curr = new Date(start);
    const dayNames = [
      "Chủ Nhật",
      "Thứ Hai",
      "Thứ Ba",
      "Thứ Tư",
      "Thứ Năm",
      "Thứ Sáu",
      "Thứ Bảy",
    ];
    let count = 0;

    // Giới hạn an toàn tối đa 31 ngày
    while (curr <= stop && count < 31) {
      const dateStr = formatISO(curr);
      const dayNum = curr.getDay();
      const dd = String(curr.getDate()).padStart(2, "0");
      const mm = String(curr.getMonth() + 1).padStart(2, "0");
      const yyyy = curr.getFullYear();

      list.push({
        dateStr,
        dayLabel: dayNames[dayNum],
        formattedDate: `${dd}/${mm}/${yyyy}`,
        isWeekend: dayNum === 0 || dayNum === 6,
      });

      curr.setDate(curr.getDate() + 1);
      count++;
    }
    return list;
  }, [startDate, endDate]);

  const toggleSlot = (dateStr, slotKey) => {
    if (ekycStatus !== "VERIFIED") {
      toast.warning("Bạn cần hoàn tất và được duyệt xác minh danh tính trước khi cài đặt lịch rảnh cá nhân!", {
        duration: 2500,
      });
      return;
    }

    const lockKey = `${dateStr}_${slotKey}`;
    if (lockedShifts[lockKey]) {
      toast.error(
        `Bạn đã nhận ca trực cho ${lockedShifts[lockKey].seniorName} trong khung giờ này. Không thể tự ý đổi/hủy lịch rảnh. Vui lòng liên hệ Admin kèm lý do để được hỗ trợ điều phối!`,
        { duration: 4000 }
      );
      return;
    }

    setSchedule((prev) => {
      const daySlots = [...(prev[dateStr] || [])];
      const idx = daySlots.indexOf(slotKey);
      if (idx > -1) {
        daySlots.splice(idx, 1);
      } else {
        daySlots.push(slotKey);
      }
      return { ...prev, [dateStr]: daySlots };
    });
  };

  const handleSelectAllDay = (dateStr) => {
    if (ekycStatus !== "VERIFIED") {
      toast.warning("Bạn cần hoàn tất và được duyệt xác minh danh tính trước khi cài đặt lịch rảnh cá nhân!", {
        duration: 2500,
      });
      return;
    }
    setSchedule((prev) => {
      const current = prev[dateStr] || [];
      const allSlots = shiftSlots.map((s) => s.key);
      const isAllSelected = allSlots.every((s) => current.includes(s));
      let newSlots = isAllSelected ? [] : allSlots;
      if (isAllSelected) {
        shiftSlots.forEach((s) => {
          if (lockedShifts[`${dateStr}_${s.key}`]) {
            newSlots.push(s.key);
          }
        });
      }
      return {
        ...prev,
        [dateStr]: newSlots,
      };
    });
  };

  const handleClearVisibleDays = () => {
    if (ekycStatus !== "VERIFIED") {
      toast.warning("Bạn cần hoàn tất và được duyệt xác minh danh tính trước khi cài đặt lịch rảnh cá nhân!", {
        duration: 2500,
      });
      return;
    }
    setSchedule((prev) => {
      const updated = { ...prev };
      dateList.forEach((d) => {
        delete updated[d.dateStr];
      });
      return updated;
    });
    toast.info("Đã xóa ca trực trong khoảng ngày đang chọn.", {
      duration: 1200,
    });
  };

  const handleOpenChangeRequest = (dayItem, specificLock = null) => {
    setSelectedDayForRequest(dayItem);
    const dayLocks = shiftSlots
      .map((slot) => lockedShifts[`${dayItem.dateStr}_${slot.key}`])
      .filter(Boolean);
    setSelectedShiftForRequest(specificLock || dayLocks[0] || null);
    setRequestReason("Trùng lịch thi/học đột xuất tại trường Y");
    setCustomReason("");
    setChangeRequestModalOpen(true);
  };

  const handleSubmitChangeRequest = async (e) => {
    e.preventDefault();
    const finalReason =
      requestReason === "Khác"
        ? customReason.trim()
        : customReason.trim()
          ? `${requestReason}: ${customReason.trim()}`
          : requestReason;

    if (!finalReason) {
      toast.warning("Vui lòng nêu rõ lý do xin đổi lịch ca trực!");
      return;
    }

    try {
      setSubmittingRequest(true);
      const res = await caregiverService.requestScheduleChange({
        date: selectedDayForRequest?.dateStr,
        reason: finalReason,
        shiftId: selectedShiftForRequest?.id,
        sessionCode: selectedShiftForRequest?.sessionCode,
      });
      toast.success(
        res?.message ||
        "Đã gửi yêu cầu đổi lịch tới Ban Quản Trị thành công! Admin sẽ liên hệ hỗ trợ điều phối nhân sự thay thế.",
        { duration: 4500 }
      );
      setChangeRequestModalOpen(false);
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
        err.message ||
        "Không thể gửi yêu cầu. Vui lòng thử lại sau."
      );
    } finally {
      setSubmittingRequest(false);
    }
  };

  // Đếm tổng số ca trực đã chọn trong toàn bộ lịch
  const totalSelectedSlots = useMemo(() => {
    return Object.values(schedule).reduce((acc, slots) => acc + (slots?.length || 0), 0);
  }, [schedule]);

  const handleSave = async () => {
    if (ekycStatus !== "VERIFIED") {
      toast.warning("Bạn cần hoàn tất và được duyệt xác minh danh tính trước khi cài đặt lịch rảnh cá nhân!", {
        duration: 3000,
      });
      return;
    }

    if (totalSelectedSlots === 0) {
      toast.warning("Bắt buộc phải chọn và lưu ngày, giờ cùng ít nhất một khung thời gian nhận ca rảnh!", {
        duration: 3000,
      });
      return;
    }

    try {
      setSaving(true);
      // Gửi toàn bộ schedule theo ngày cụ thể (YYYY-MM-DD)
      await api.post("/api/caregivers/availabilities/batch", schedule);

      const storageKey = caregiverId ? `caregiv_avail_activated_${caregiverId}` : "caregiv_avail_activated";
      const alreadyActivated = hasEverConfigured || !!localStorage.getItem(storageKey);

      if (!alreadyActivated) {
        setSavedSuccess(true);
        setHasEverConfigured(true);
        localStorage.setItem(storageKey, "true");
        toast.success("Lịch rảnh khả dụng đã được kích hoạt thành công! Bạn đã đủ điều kiện để nhận ca trực từ khách hàng.", {
          duration: 3000,
        });
      } else {
        setSavedSuccess(false);
        toast.success("Đã cập nhật lịch rảnh thành công!", {
          duration: 2000,
        });
      }

      await fetchAvailability();
    } catch (err) {
      console.error(err);
      toast.error(
        "Lỗi khi lưu lịch rảnh: " + (err.message || "Vui lòng thử lại."),
        { duration: 1500 },
      );
    } finally {
      setSaving(false);
    }
  };

  // Đếm tổng số ca trực đã chọn trong khoảng lọc hiện tại
  const visibleSelectedCount = useMemo(() => {
    return dateList.reduce(
      (acc, d) => acc + (schedule[d.dateStr]?.length || 0),
      0,
    );
  }, [dateList, schedule]);

  const isWideSchedule = dateList.length > 7;

  return (
    <div className="bg-light min-vh-100 pb-5">
      <div className="container mw-1685 pt-3">
        {/* Banner cảnh báo chặn cấu hình lịch khi chưa xác minh eKYC */}
        {ekycStatus !== "VERIFIED" && (
          <div className="alert alert-warning border-0 rounded-4 shadow-sm p-3 p-md-4 mb-3 d-flex flex-wrap align-items-center justify-content-between gap-3 bg-warning-subtle text-dark border-start border-warning border-4">
            <div className="d-flex align-items-center gap-3">
              <div
                className="p-3 bg-warning text-dark rounded-circle d-flex align-items-center justify-content-center shadow-xs flex-shrink-0"
                style={{ width: "48px", height: "48px", minWidth: "48px" }}
              >
                <i className="ti ti-alert-triangle fs-2"></i>
              </div>
              <div>
                <h5 className="fw-bold mb-1 text-dark">
                  Yêu Cầu Hoàn Tất Xác Minh Danh Tính Trước Khi Cài Đặt Lịch Rảnh
                </h5>
                <p className="mb-0 text-secondary small">
                  Tài khoản của bạn hiện đang ở trạng thái{" "}
                  <strong>
                    {ekycStatus === "REJECTED"
                      ? "Bị từ chối duyệt"
                      : "Chưa hoàn tất xác minh"}
                  </strong>
                  . Bạn cần hoàn thành xác minh CCCD và ký hợp đồng cam kết trước khi cài đặt lịch rảnh cá nhân để đảm bảo an toàn nghiệp vụ y tế.
                </p>
              </div>
            </div>
            <Link
              to={ROUTES.CAREGIVER_EKYC}
              className="btn btn-warning fw-bold px-4 py-2 rounded-pill shadow-sm d-flex align-items-center justify-content-center gap-2 text-decoration-none w-100 w-sm-auto"
            >
              <i className="ti ti-scan fs-5"></i>
              <span>Hoàn tất xác minh ngay</span>
              <i className="ti ti-arrow-right fs-5"></i>
            </Link>
          </div>
        )}

        {/* Banner chúc mừng & dẫn về Dashboard Tất cả yêu cầu khi kích hoạt lần đầu thành công */}
        {savedSuccess && (
          <div className="alert alert-success border-0 rounded-4 shadow-sm p-4 mb-3 d-flex flex-wrap align-items-center justify-content-between gap-3 bg-success-subtle text-dark">
            <div className="d-flex align-items-center gap-3">
              <div className="p-3 bg-success text-white rounded-circle d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px', minWidth: '48px' }}>
                <i className="ti ti-circle-check fs-3"></i>
              </div>
              <div>
                <h5 className="fw-bold mb-1 text-dark">Lịch rảnh đã được lưu thành công!</h5>
                <p className="mb-0 text-muted small">
                  Bạn đã hoàn thành xác minh danh tính và cài đặt lịch rảnh thành công. Quyền nhận ca trực đã sẵn sàng!
                </p>
              </div>
            </div>
            <div className="d-flex align-items-center gap-2">
              <Link
                to={ROUTES.CAREGIVER_DASHBOARD}
                className="btn btn-success fw-bold px-4 py-2 rounded-pill shadow-sm d-flex align-items-center gap-2 text-decoration-none"
              >
                <span>Về Bảng Điều Khiển</span>
                <i className="ti ti-arrow-right fs-5"></i>
              </Link>
              <button
                type="button"
                className="btn-close ms-2"
                aria-label="Đóng"
                onClick={() => setSavedSuccess(false)}
              ></button>
            </div>
          </div>
        )}

        {/* Compact & Modern Header Panel */}
        <div className="bg-white p-3 p-md-4 rounded-4 shadow-sm mb-3 border border-light-subtle">
          {/* Top Row: Title & Actions */}
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-2">
            <div>
              <h4 className="fw-bold mb-1 text-dark">
                Cấu Hình Lịch Rảnh Cá Nhân
              </h4>
              <p className="text-muted small mb-0">
                Lịch rảnh được áp dụng chính xác theo từng ngày cụ thể, không bị
                trùng lặp sang các tuần khác.
              </p>
            </div>

            <div className="d-flex align-items-center gap-2 w-100 w-sm-auto">
              <button
                type="button"
                className="btn btn-sm btn-outline-danger rounded-pill px-3 py-2 fw-semibold flex-grow-1 flex-sm-grow-0 d-flex align-items-center justify-content-center"
                onClick={handleClearVisibleDays}
                disabled={saving || loading || dateList.length === 0 || ekycStatus !== "VERIFIED"}
              >
                <i className="ti ti-trash me-1"></i> Xóa ngày hiển thị
              </button>
              <button
                type="button"
                className={`btn btn-sm rounded-pill px-4 py-2 fw-bold shadow-sm flex-grow-1 flex-sm-grow-0 d-flex align-items-center justify-content-center ${ekycStatus === "VERIFIED" ? "btn-primary" : "btn-secondary opacity-75"
                  }`}
                onClick={handleSave}
                disabled={saving || loading || ekycStatus !== "VERIFIED"}
                title={ekycStatus !== "VERIFIED" ? "Bạn cần hoàn tất và được duyệt xác minh danh tính để lưu lịch rảnh" : ""}
              >
                <i className="ti ti-device-floppy me-1"></i>{" "}
                {saving
                  ? "Đang lưu..."
                  : ekycStatus !== "VERIFIED"
                    ? "Chưa Xác Minh Danh Tính (Khóa)"
                    : "Lưu Lịch Rảnh"}
              </button>
            </div>
          </div>

          <hr className="my-2.5 opacity-10" />

          {/* Bottom Row: Filter Controls */}
          <div className="d-flex flex-column flex-lg-row justify-content-between align-items-stretch align-items-lg-center gap-2.5 pt-1">
            <div className="d-flex flex-column flex-md-row align-items-stretch align-items-md-center gap-2 flex-grow-1">
              {/* Modern Segmented Control */}
              <div
                className="d-flex align-items-center p-1 rounded-pill w-100 w-md-auto"
                style={{
                  backgroundColor: "#f1f5f9",
                  border: "1px solid #e2e8f0",
                  height: "40px",
                }}
              >
                <button
                  type="button"
                  className={`btn btn-sm rounded-pill px-2.5 px-sm-3 fw-semibold border-0 transition-all flex-grow-1 d-flex align-items-center justify-content-center ${activePreset === "LAST_WEEK"
                      ? "bg-primary text-white shadow-xs"
                      : "text-secondary hover-text-dark bg-transparent"
                    }`}
                  style={{ fontSize: "0.82rem", height: "32px", whiteSpace: "nowrap" }}
                  onClick={() => applyWeekPreset("LAST_WEEK")}
                >
                  <i className="ti ti-chevron-left me-1"></i>Tuần trước
                </button>
                <button
                  type="button"
                  className={`btn btn-sm rounded-pill px-2.5 px-sm-3 fw-semibold border-0 transition-all flex-grow-1 d-flex align-items-center justify-content-center ${activePreset === "THIS_WEEK"
                      ? "bg-primary text-white shadow-xs"
                      : "text-secondary hover-text-dark bg-transparent"
                    }`}
                  style={{ fontSize: "0.82rem", height: "32px", whiteSpace: "nowrap" }}
                  onClick={() => applyWeekPreset("THIS_WEEK")}
                >
                  Tuần này
                </button>
                <button
                  type="button"
                  className={`btn btn-sm rounded-pill px-2.5 px-sm-3 fw-semibold border-0 transition-all flex-grow-1 d-flex align-items-center justify-content-center ${activePreset === "NEXT_WEEK"
                      ? "bg-primary text-white shadow-xs"
                      : "text-secondary hover-text-dark bg-transparent"
                    }`}
                  style={{ fontSize: "0.82rem", height: "32px", whiteSpace: "nowrap" }}
                  onClick={() => applyWeekPreset("NEXT_WEEK")}
                >
                  Tuần tới<i className="ti ti-chevron-right ms-1"></i>
                </button>
              </div>

              {/* Custom Date Range Picker - Single Unified Pill */}
              <div
                className="d-flex align-items-center justify-content-between px-3 rounded-pill transition-all w-100 w-md-auto flex-grow-1 overflow-hidden"
                style={{
                  height: "40px",
                  backgroundColor: "#f8fafc",
                  border:
                    activePreset === "CUSTOM"
                      ? "1.5px solid var(--primary-color, #0d9488)"
                      : "1px solid #e2e8f0",
                  boxShadow:
                    activePreset === "CUSTOM"
                      ? "0 0 0 2px rgba(13, 148, 136, 0.12)"
                      : "none",
                }}
              >
                {/* Ngày bắt đầu */}
                <div className="d-flex align-items-center flex-grow-1 justify-content-center" style={{ minWidth: 0 }}>
                  <i
                    className="ti ti-calendar text-primary me-1.5 flex-shrink-0 d-none d-sm-inline"
                    style={{ fontSize: "0.95rem" }}
                  ></i>
                  <input
                    type="date"
                    className="border-0 bg-transparent fw-semibold text-dark text-center p-0 w-100 availability-date-input"
                    style={{
                      outline: "none",
                      fontSize: "0.85rem",
                      cursor: "pointer",
                      minWidth: 0,
                      height: "32px",
                      lineHeight: "32px",
                    }}
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      setActivePreset("CUSTOM");
                    }}
                    title="Chọn ngày bắt đầu"
                  />
                </div>

                {/* Mũi tên ngăn cách */}
                <i
                  className="ti ti-arrow-right text-muted mx-2 flex-shrink-0"
                  style={{ fontSize: "0.75rem" }}
                ></i>

                {/* Ngày kết thúc */}
                <div className="d-flex align-items-center flex-grow-1 justify-content-center" style={{ minWidth: 0 }}>
                  <input
                    type="date"
                    className="border-0 bg-transparent fw-semibold text-dark text-center p-0 w-100 availability-date-input"
                    style={{
                      outline: "none",
                      fontSize: "0.85rem",
                      cursor: "pointer",
                      minWidth: 0,
                      height: "32px",
                      lineHeight: "32px",
                    }}
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      setActivePreset("CUSTOM");
                    }}
                    title="Chọn ngày kết thúc"
                  />
                </div>
              </div>
            </div>

            {/* Selected stats badge */}
            <div className="d-flex align-items-center w-100 w-lg-auto">
              <span
                className="badge bg-success-subtle text-success px-3.5 rounded-pill fw-bold d-flex align-items-center justify-content-center w-100 w-lg-auto"
                style={{ height: "40px", fontSize: "0.85rem" }}
              >
                <i className="ti ti-check me-1.5 fs-6"></i> Đã chọn: {visibleSelectedCount} ca trực
              </span>
            </div>
          </div>
        </div>

        {/* Schedule Table Container */}
        <div className="bg-white rounded-4 shadow-sm p-3 p-md-4 border border-light-subtle">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status"></div>
              <p className="mt-2 text-muted small">
                Đang đồng bộ lịch rảnh cá nhân...
              </p>
            </div>
          ) : dateList.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="ti ti-calendar-x fs-1 text-secondary opacity-50 d-block mb-2"></i>
              <span>
                Khoảng ngày không hợp lệ. Vui lòng chọn ngày bắt đầu trước ngày
                kết thúc.
              </span>
            </div>
          ) : (
            <>
              {/* Mobile swipe helper */}
              <div className="d-flex align-items-center justify-content-center mb-2 d-md-none text-muted">
                <span className="small d-flex align-items-center gap-1 text-secondary">
                  <i className="ti ti-arrows-left-right text-primary"></i> Vuốt ngang để xem đủ các ca trực (Sáng / Chiều / Tối)
                </span>
              </div>

              <div className="table-responsive w-100 overflow-x-auto">
                <table
                  className="table table-bordered text-center align-middle mb-0"
                  style={{ minWidth: isWideSchedule ? "850px" : "600px" }}
                >
                  <thead className="table-light">
                    <tr>
                      <th style={{ width: "105px", minWidth: "95px" }} className="text-start py-3 px-2 px-sm-3">
                        <span className="text-secondary small fw-bold text-uppercase" style={{ fontSize: "0.75rem", whiteSpace: "nowrap" }}>
                          NGÀY & THỨ
                        </span>
                      </th>
                      {shiftSlots.map((slot) => (
                        <th key={slot.key} className="py-3" style={{ minWidth: "135px" }}>
                          <div className="fw-bold text-dark">{slot.label}</div>
                          <span className="small text-muted fw-normal">
                            {slot.time}
                          </span>
                        </th>
                      ))}
                      <th style={{ width: "120px", minWidth: "110px" }} className="py-3">
                        <span className="text-secondary small fw-bold text-uppercase">
                          THAO TÁC
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {dateList.map((dayItem) => {
                      const daySlots = schedule[dayItem.dateStr] || [];
                      const isAllSelected = shiftSlots.every((s) =>
                        daySlots.includes(s.key),
                      );

                      return (
                        <tr
                          key={dayItem.dateStr}
                          className={
                            dayItem.isWeekend ? "table-light bg-opacity-25" : ""
                          }
                        >
                          <td className="text-start py-2.5 px-2 px-sm-3" style={{ width: "105px", minWidth: "95px" }}>
                            <div
                              className="fw-bold text-dark"
                              style={{ fontSize: "0.88rem", whiteSpace: "nowrap" }}
                            >
                              {dayItem.dayLabel}
                            </div>
                            <div className="small text-primary fw-semibold" style={{ fontSize: "0.78rem", whiteSpace: "nowrap" }}>
                              <i className="ti ti-calendar me-1"></i>
                              {dayItem.formattedDate}
                            </div>
                          </td>

                          {shiftSlots.map((slot) => {
                            const lockKey = `${dayItem.dateStr}_${slot.key}`;
                            const isLocked = Boolean(lockedShifts[lockKey]);
                            const lockInfo = lockedShifts[lockKey];
                            const isSelected = daySlots.includes(slot.key) || isLocked;
                            return (
                              <td
                                key={slot.key}
                                onClick={() => {
                                  if (isLocked) {
                                    handleOpenChangeRequest(dayItem, lockInfo);
                                  } else {
                                    toggleSlot(dayItem.dateStr, slot.key);
                                  }
                                }}
                                className={`transition-all ${isLocked
                                    ? "bg-danger-subtle text-danger"
                                    : isSelected
                                      ? "bg-primary-subtle text-primary fw-bold"
                                      : "hover-bg-light text-muted"
                                  }`}
                                style={{
                                  cursor: "pointer",
                                  transition: "all 0.15s ease-in-out",
                                }}
                                title={
                                  isLocked
                                    ? `Ca trực #${lockInfo?.sessionCode || ""} đã nhận chăm sóc cho ${lockInfo?.seniorName || "Cụ"}. Nhấp để gửi yêu cầu đổi lịch tới Admin`
                                    : "Nhấp để bật/tắt lịch rảnh"
                                }
                              >
                                <div className="d-flex align-items-center justify-content-center gap-1.5 py-2">
                                  <i
                                    className={`ti ${isLocked
                                        ? "ti-lock text-danger fs-5"
                                        : isSelected
                                          ? "ti-square-check-filled fs-5 text-primary"
                                          : "ti-square fs-5 text-secondary opacity-50"
                                      }`}
                                  ></i>
                                  <span
                                    className={
                                      isLocked
                                        ? "text-danger fw-bold"
                                        : isSelected
                                          ? "text-primary"
                                          : "text-muted"
                                    }
                                  >
                                    {isLocked
                                      ? "Đã nhận ca (Khóa)"
                                      : isSelected
                                        ? "Sẵn sàng nhận ca"
                                        : "Bận học / Nghỉ ngơi"}
                                  </span>
                                  {isLocked && (
                                    <span className="badge bg-danger text-white rounded-pill px-1.5 py-0.5 ms-1" style={{ fontSize: "9px" }}>
                                      Xin đổi
                                    </span>
                                  )}
                                </div>
                              </td>
                            );
                          })}

                          {(() => {
                            const dayLocks = shiftSlots
                              .map((slot) => lockedShifts[`${dayItem.dateStr}_${slot.key}`])
                              .filter(Boolean);
                            const hasLockedShiftInDay = dayLocks.length > 0;

                            return (
                              <td className="text-center">
                                <div className="d-flex align-items-center justify-content-center gap-1.5 flex-wrap">
                                  <button
                                    type="button"
                                    className={`btn btn-sm rounded-pill px-2.5 py-1 ${isAllSelected
                                        ? "btn-outline-danger"
                                        : "btn-outline-primary"
                                      }`}
                                    style={{ fontSize: "0.78rem" }}
                                    onClick={() => handleSelectAllDay(dayItem.dateStr)}
                                  >
                                    {isAllSelected ? "Bỏ chọn" : "Chọn cả ngày"}
                                  </button>

                                  {/* CHỈ KHI CÓ CA ĐÃ KHÓA MỚI HIỂN THỊ NÚT YÊU CẦU ĐỔI LỊCH (THEO YÊU CẦU BR) */}
                                  {hasLockedShiftInDay && (
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-warning text-dark rounded-pill px-2.5 py-1 d-inline-flex align-items-center gap-1 shadow-xs fw-bold border border-warning"
                                      style={{ fontSize: "0.78rem" }}
                                      onClick={() => handleOpenChangeRequest(dayItem, dayLocks[0])}
                                      title="Có ca trực đã nhận trong ngày này. Nhấp để gửi yêu cầu đổi lịch tới Admin"
                                    >
                                      <i className="ti ti-mail-forward"></i>
                                      <span>Yêu cầu</span>
                                    </button>
                                  )}
                                </div>
                              </td>
                            );
                          })()}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Hướng Dẫn & Gợi Ý */}
        <div className="row g-3 mt-1">
          <div className="col-md-4">
            <div className="p-3 bg-white rounded-4 border shadow-xs h-100">
              <div className="d-flex align-items-center gap-2 text-primary fw-bold mb-1">
                <i className="ti ti-bulb fs-5"></i>
                <span className="small">Ca Sáng (07:30 - 11:30)</span>
              </div>
              <p className="text-muted tiny mb-0">
                Hỗ trợ cụ thức dậy, vệ sinh cá nhân ADLs, dùng bữa sáng, uống
                thuốc và đi dạo nhẹ nhàng.
              </p>
            </div>
          </div>
          <div className="col-md-4">
            <div className="p-3 bg-white rounded-4 border shadow-xs h-100">
              <div className="d-flex align-items-center gap-2 text-success fw-bold mb-1">
                <i className="ti ti-sun fs-5"></i>
                <span className="small">Ca Chiều (13:00 - 17:00)</span>
              </div>
              <p className="text-muted tiny mb-0">
                Thích hợp sau giờ học giảng đường: đo sinh hiệu huyết áp, phục
                hồi chức năng và bầu bạn tâm lý.
              </p>
            </div>
          </div>
          <div className="col-md-4">
            <div className="p-3 bg-white rounded-4 border shadow-xs h-100">
              <div className="d-flex align-items-center gap-2 text-info fw-bold mb-1">
                <i className="ti ti-moon fs-5"></i>
                <span className="small">Ca Tối (17:30 - 21:30)</span>
              </div>
              <p className="text-muted tiny mb-0">
                Đồng hành bữa tối, vệ sinh trước khi ngủ, nhắc nhở thuốc buổi
                tối và canh chừng té ngã.
              </p>
            </div>
          </div>
        </div>

        {/* MODAL YÊU CẦU ĐỔI LỊCH CA TRỰC GỬI ADMIN (REDESIGNED LUXURY & BALANCED UX) */}
        {changeRequestModalOpen && (
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            style={{ backgroundColor: "rgba(15, 23, 42, 0.72)", zIndex: 10550, backdropFilter: "blur(4px)" }}
          >
            <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: "580px" }}>
              <div className="modal-content rounded-4 border-0 shadow-2xl overflow-hidden bg-white">
                {/* Header */}
                <div className="modal-header p-3 p-sm-4 border-bottom bg-white d-flex justify-content-between align-items-start position-relative">
                  <div className="d-flex align-items-start gap-2.5 pe-2" style={{ minWidth: 0, flex: 1 }}>
                    <div
                      className="rounded-circle bg-warning text-dark d-flex align-items-center justify-content-center flex-shrink-0 shadow-xs mt-0.5"
                      style={{ width: "42px", height: "42px" }}
                    >
                      <i className="ti ti-calendar-exclamation fs-3"></i>
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <h5 className="modal-title fw-bold text-dark mb-0 fs-6 fs-sm-5" style={{ wordBreak: 'break-word', lineHeight: 1.35 }}>
                        Yêu Cầu Thay Đổi Lịch Ca Đã Nhận
                      </h5>
                      <small className="text-muted d-block" style={{ fontSize: '11px', lineHeight: 1.3 }}>
                        Đề xuất Ban Quản Trị CareGiv hỗ trợ điều phối nhân sự thay thế
                      </small>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-close flex-shrink-0 mt-1"
                    onClick={() => setChangeRequestModalOpen(false)}
                    disabled={submittingRequest}
                    aria-label="Đóng"
                  ></button>
                </div>

                <form onSubmit={handleSubmitChangeRequest}>
                  <div className="modal-body p-4 bg-light-subtle">
                    {/* Shift Details Summary Card */}
                    {selectedShiftForRequest ? (
                      <div className="card border-0 rounded-4 shadow-sm mb-3.5 overflow-hidden bg-white">
                        <div className="card-header bg-warning-subtle border-0 py-2.5 px-3.5 d-flex justify-content-between align-items-center">
                          <span className="badge bg-warning text-dark fw-bold rounded-pill px-2.5 py-1">
                            <i className="ti ti-lock me-1"></i>Ca trực đang bị khóa
                          </span>
                          <span className="small text-muted fw-semibold font-monospace">
                            #{selectedShiftForRequest.sessionCode || String(selectedShiftForRequest.id).substring(0, 10).toUpperCase()}
                          </span>
                        </div>
                        <div className="card-body p-3.5">
                          <div className="row g-2.5">
                            <div className="col-sm-6">
                              <div className="small text-muted mb-0.5">Người cao tuổi:</div>
                              <div className="fw-bold text-dark d-flex align-items-center gap-1.5">
                                <i className="ti ti-user-heart text-primary"></i>
                                <span>{selectedShiftForRequest.seniorName}</span>
                              </div>
                            </div>
                            <div className="col-sm-6">
                              <div className="small text-muted mb-0.5">Gói dịch vụ:</div>
                              <div className="fw-semibold text-dark d-flex align-items-center gap-1.5">
                                <i className="ti ti-heart-handshake text-success"></i>
                                <span>{selectedShiftForRequest.serviceName}</span>
                              </div>
                            </div>
                            <div className="col-sm-6">
                              <div className="small text-muted mb-0.5">Ngày thực hiện:</div>
                              <div className="fw-semibold text-dark d-flex align-items-center gap-1.5">
                                <i className="ti ti-calendar text-info"></i>
                                <span>{selectedDayForRequest?.formattedDate || selectedDayForRequest?.dateStr}</span>
                              </div>
                            </div>
                            <div className="col-sm-6">
                              <div className="small text-muted mb-0.5">Khung giờ ca:</div>
                              <div className="fw-bold text-danger d-flex align-items-center gap-1.5">
                                <i className="ti ti-clock text-danger"></i>
                                <span>{selectedShiftForRequest.slotLabel || "Ca trực"}</span>
                              </div>
                            </div>
                            {selectedShiftForRequest.seniorAddress && (
                              <div className="col-12 pt-1 border-top mt-2">
                                <div className="small text-muted mb-0.5">Địa chỉ nơi làm việc:</div>
                                <div className="small text-dark text-truncate d-flex align-items-center gap-1">
                                  <i className="ti ti-map-pin text-secondary"></i>
                                  <span>{selectedShiftForRequest.seniorAddress}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="alert alert-info border-0 rounded-3 mb-3 d-flex align-items-center gap-2">
                        <i className="ti ti-info-circle fs-5"></i>
                        <span className="small">
                          Ngày xin đổi: <strong>{selectedDayForRequest?.formattedDate || selectedDayForRequest?.dateStr}</strong>
                        </span>
                      </div>
                    )}

                    {/* Selector if multiple locked shifts in this day */}
                    {(() => {
                      const dayLocks = shiftSlots
                        .map((slot) => lockedShifts[`${selectedDayForRequest?.dateStr}_${slot.key}`])
                        .filter(Boolean);
                      if (dayLocks.length > 1) {
                        return (
                          <div className="mb-3">
                            <label className="form-label fw-bold small text-dark mb-1">
                              Chọn ca trực cần xin đổi lịch:
                            </label>
                            <select
                              className="form-select form-select-sm rounded-3"
                              value={selectedShiftForRequest?.id || ""}
                              onChange={(e) => {
                                const found = dayLocks.find((l) => l.id === e.target.value);
                                if (found) setSelectedShiftForRequest(found);
                              }}
                            >
                              {dayLocks.map((lock, idx) => (
                                <option key={idx} value={lock.id}>
                                  {lock.slotLabel} - Cụ {lock.seniorName} (#{lock.sessionCode})
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      }
                      return null;
                    })()}

                    {/* Reason Selection */}
                    <div className="mb-3">
                      <label className="form-label fw-bold small text-dark mb-1">
                        Lý do phát sinh xin đổi lịch: <span className="text-danger">*</span>
                      </label>
                      <select
                        className="form-select rounded-3 py-2 text-dark"
                        value={requestReason}
                        onChange={(e) => setRequestReason(e.target.value)}
                        required
                      >
                        <option value="Trùng lịch thi/học đột xuất tại trường Y">
                          🎓 Trùng lịch thi / thực tập lâm sàng đột xuất tại trường Y Dược
                        </option>
                        <option value="Trùng lịch phân công trực tại bệnh viện">
                          🏥 Trùng lịch phân công trực tại bệnh viện / cơ sở y tế
                        </option>
                        <option value="Sức khỏe không đảm bảo (ốm, sốt, chấn thương)">
                          🤒 Sức khỏe không đảm bảo (ốm sốt, cảm cúm, chấn thương...)
                        </option>
                        <option value="Gia đình có việc đột xuất / khẩn cấp">
                          👨‍👩‍👧 Gia đình có việc đột xuất / bất khả kháng khẩn cấp
                        </option>
                        <option value="Khác">
                          ✍️ Lý do bất khả kháng khác...
                        </option>
                      </select>
                    </div>

                    {/* Detailed Reason Description */}
                    <div className="mb-3">
                      <label className="form-label fw-bold small text-dark mb-1">
                        Mô tả chi tiết &amp; đề xuất hỗ trợ: <span className="text-danger">*</span>
                      </label>
                      <textarea
                        className="form-control rounded-3 p-2.5 small"
                        rows="3"
                        placeholder="Vui lòng nêu rõ hoàn cảnh phát sinh để Ban Quản Trị xác minh và liên hệ điều phối nhân sự thay thế cho Cụ đúng giờ..."
                        value={customReason}
                        onChange={(e) => setCustomReason(e.target.value)}
                        required={requestReason === "Khác"}
                      ></textarea>
                      <div className="d-flex justify-content-between align-items-center mt-1">
                        <small className="text-muted" style={{ fontSize: "11px" }}>
                          Tối thiểu 10 ký tự để Admin nắm rõ tình hình
                        </small>
                        <small className="text-muted" style={{ fontSize: "11px" }}>
                          {customReason.length} ký tự
                        </small>
                      </div>
                    </div>

                    {/* Policy Notice Box */}
                    <div className="p-3 bg-white rounded-3 border border-info-subtle shadow-xs">
                      <div className="d-flex align-items-start gap-2">
                        <i className="ti ti-shield-check text-primary fs-5 mt-0.5"></i>
                        <div style={{ fontSize: "12px", lineHeight: "1.4" }} className="text-muted">
                          <strong className="text-dark">Chính sách hỗ trợ của CareGiv:</strong> Vì sự an toàn và liên tục của người cao tuổi, Admin sẽ đối soát lý do và liên hệ hộ lý thay thế gần nhất. Bạn sẽ không bị tính lỗi vi phạm nếu báo trước giờ ca bắt đầu ít nhất 4 giờ.
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="modal-footer p-3 bg-white border-top d-flex justify-content-between align-items-center">
                    <button
                      type="button"
                      className="btn btn-outline-secondary rounded-pill px-4 fw-medium"
                      onClick={() => setChangeRequestModalOpen(false)}
                      disabled={submittingRequest}
                    >
                      Hủy / Đóng
                    </button>
                    <button
                      type="submit"
                      className="btn btn-warning text-dark fw-bold rounded-pill px-4 shadow-sm d-flex align-items-center gap-2"
                      disabled={submittingRequest}
                    >
                      {submittingRequest ? (
                        <>
                          <span className="spinner-border spinner-border-sm"></span>
                          <span>Đang gửi yêu cầu...</span>
                        </>
                      ) : (
                        <>
                          <i className="ti ti-send fs-5"></i>
                          <span>Gửi Yêu Cầu Cho Ban Quản Trị</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default CaregiverAvailability;
