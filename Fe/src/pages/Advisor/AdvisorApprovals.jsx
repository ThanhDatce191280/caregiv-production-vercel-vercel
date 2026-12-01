import React, { useState, useEffect } from "react";
import { api } from "../../utils/api";
import { badgeService } from "../../services/badgeService";
import toast from "../../utils/toast";
import { Pagination } from "../../components/shared/Pagination";

const makeSvgPlaceholder = (label) =>
  `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 320 220"><rect width="320" height="220" fill="%23f8fafc" rx="8"/><rect x="8" y="8" width="304" height="204" rx="6" fill="none" stroke="%23cbd5e1" stroke-width="1.5" stroke-dasharray="4 4"/><circle cx="160" cy="85" r="30" fill="%23e2e8f0"/><path d="M120 155 C120 128 200 128 200 155 Z" fill="%23e2e8f0"/><text x="160" y="180" text-anchor="middle" fill="%23475569" font-family="system-ui,sans-serif" font-size="13" font-weight="600">${encodeURIComponent(label)}</text></svg>`;

const resolveDocUrl = (url, fallbackLabel = "Tài liệu") => {
  if (!url || typeof url !== "string" || url.trim() === "" || url.trim().startsWith("blob:") || url.trim().endsWith(".bin")) {
    return makeSvgPlaceholder(fallbackLabel);
  }
  const trimmed = url.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("data:")) {
    return trimmed;
  }
  if (trimmed.startsWith("/uploads/")) {
    return trimmed;
  }
  if (trimmed.startsWith("uploads/")) {
    return "/" + trimmed;
  }
  if (trimmed.startsWith("documents/") || trimmed.startsWith("cccd/") || trimmed.startsWith("ekyc/") || trimmed.startsWith("biometrics/")) {
    return "/uploads/" + trimmed;
  }
  return trimmed.startsWith("/") ? trimmed : "/" + trimmed;
};

export function AdvisorApprovals() {
  const [caregivers, setCaregivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCaregiver, setSelectedCaregiver] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Zoom image modal
  const [zoomImage, setZoomImage] = useState(null);

  // Approval modal state
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [availableBadges, setAvailableBadges] = useState([]);
  const [selectedBadgeId, setSelectedBadgeId] = useState(null);
  const [loadingBadges, setLoadingBadges] = useState(false);
  const [availableSkills, setAvailableSkills] = useState([]);
  const [loadingSkills, setLoadingSkills] = useState(false);
  const [selectedSkillIds, setSelectedSkillIds] = useState([]);
  const [advisorNotes, setAdvisorNotes] = useState("");
  const [approving, setApproving] = useState(false);

  // Rejection modal state
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejecting, setRejecting] = useState(false);

  useEffect(() => {
    fetchPendingReviewCaregivers();
  }, []);

  const fetchPendingReviewCaregivers = async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/advisor/caregivers/pending-review");
      const data = Array.isArray(res) ? res : res?.data || [];

      const normalized = data.map((c, idx) => {
        const user = c.user || {};
        const uniName = typeof c.university === "object"
          ? c.university?.nameVi || c.university?.name || c.university?.code
          : c.university || "Chưa cập nhật trường";
        const majName = typeof c.major === "object"
          ? c.major?.nameVi || c.major?.name || c.major?.code
          : c.major || "Chưa cập nhật chuyên ngành";

        const isStudent = c.contractType !== "PROFESSIONAL";

        return {
          id: c.id,
          fullName: user.fullName || c.fullName || "Hộ lý chưa đặt tên",
          email: user.email || c.email || "—",
          phone: user.phoneNumber || c.phone || "—",
          idCardNumber: c.idCardNumber || user.idCardNumber || "—",
          contractType: c.contractType || (isStudent ? "STUDENT" : "PROFESSIONAL"),
          university: uniName,
          major: majName,
          academicYear: c.academicYear ? `Năm ${c.academicYear}` : (isStudent ? "Chưa rõ" : "Đã tốt nghiệp"),
          hospitalOrFacility: c.hospitalOrFacility || "",
          sopScore: c.sopTestScore ?? 100,
          sopPassed: c.sopTestPassed ?? true,
          status: c.ekycStatus || "PENDING_ADVISOR_REVIEW",
          advisorNotes: c.advisorNotes || "",
          cccdFrontUrl: resolveDocUrl(c.idCardFrontUrl || user.idCardFrontUrl, "Mặt trước CCCD"),
          cccdBackUrl: resolveDocUrl(c.idCardBackUrl || user.idCardBackUrl, "Mặt sau CCCD"),
          credentialUrl: resolveDocUrl(c.studentCardUrl, isStudent ? "Thẻ Sinh Viên Y Khoa" : "Bằng Cấp Chuyên Môn"),
          facePhotoUrl: resolveDocUrl(user.facePhotoUrl || user.avatarUrl, "Ảnh Liveness eKYC"),
          signatureUrl: resolveDocUrl(c.signatureUrl, "Chữ ký số hợp đồng"),
          rawProfile: c,
        };
      });

      setCaregivers(normalized);
      if (normalized.length > 0) {
        setSelectedCaregiver(normalized[0]);
      } else {
        setSelectedCaregiver(null);
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách hồ sơ chờ Cố vấn duyệt:", err);
      toast.error("Không thể tải danh sách hồ sơ từ máy chủ.", { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  // Open Approval & Badge Modal
  const openApproveModal = async () => {
    if (!selectedCaregiver) return;
    setApproveModalOpen(true);
    setAdvisorNotes(
      selectedCaregiver.contractType === "PROFESSIONAL"
        ? `Đã thẩm định hồ sơ: Văn bằng y khoa chuyên ngành ${selectedCaregiver.major} đạt chuẩn hành nghề lâm sàng.`
        : `Đã thẩm định thẻ SV: Sinh viên chính quy ${selectedCaregiver.major} - ${selectedCaregiver.university}. Đạt chuẩn kiến thức SOP.`
    );

    // Load available skills and badges concurrently
    try {
      setLoadingSkills(true);
      setLoadingBadges(true);
      const isPro = selectedCaregiver.contractType === "PROFESSIONAL";

      const [skillsRes, badgesRes] = await Promise.all([
        api.get("/api/lookup/skills"),
        badgeService.getAllBadges().catch(() => api.get("/api/admin/badges")),
      ]);

      const skills = Array.isArray(skillsRes) ? skillsRes : skillsRes?.data || [];
      setAvailableSkills(skills);

      const rawBadges = Array.isArray(badgesRes) ? badgesRes : badgesRes?.data || [];
      const badges = [...rawBadges].sort((a, b) => (a.badgeLevel || 0) - (b.badgeLevel || 0));
      setAvailableBadges(badges);

      // Pre-select Badge matching candidate contract track
      const matchedBadge = badges.find((b) =>
        isPro ? (b.trackType === "PROFESSIONAL" && b.badgeLevel === 5) : (b.trackType === "STUDENT" && b.badgeLevel === 1)
      ) || badges[0];
      if (matchedBadge) {
        setSelectedBadgeId(matchedBadge.id);
      }

      // Pre-select skills based on major/year
      const initialIds = [];
      skills.forEach((s) => {
        const code = (s.skillCode || "").toUpperCase();
        if (code.includes("COMPANIONSHIP") || code.includes("GENERAL_NURSING") || code.includes("BASIC")) {
          initialIds.push(s.id);
        }
      });
      setSelectedSkillIds(initialIds);
    } catch (err) {
      console.error("Lỗi khi tải danh mục huy hiệu & kỹ năng:", err);
      toast.error("Không thể tải danh mục huy hiệu kỹ năng.");
    } finally {
      setLoadingSkills(false);
      setLoadingBadges(false);
    }
  };

  const toggleSkill = (skillId) => {
    setSelectedSkillIds((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId]
    );
  };

  // Handle Approve & Assign Badge Submission
  const handleApproveSubmit = async () => {
    if (!selectedCaregiver) return;
    if (!selectedBadgeId) {
      toast.warning("Vui lòng chọn 01 Cấp Bậc Huy Hiệu Hệ Thống để phong cấp.");
      return;
    }
    if (selectedSkillIds.length === 0) {
      toast.warning("Vui lòng chọn ít nhất 01 kỹ năng chuyên môn phù hợp với trình độ.");
      return;
    }

    try {
      setApproving(true);
      await api.post(`/api/advisor/caregivers/${selectedCaregiver.id}/approve-and-assign-badge`, {
        badgeId: selectedBadgeId,
        skillIds: selectedSkillIds,
        advisorNotes: advisorNotes.trim(),
      });

      const chosenBadge = availableBadges.find((b) => b.id === selectedBadgeId);
      const badgeTitle = chosenBadge ? `Huy hiệu Cấp ${chosenBadge.badgeLevel} (${chosenBadge.badgeName})` : "Huy hiệu";

      toast.success(
        `Đã thẩm định thành công, cấp ${badgeTitle} và ${selectedSkillIds.length} kỹ năng chuyên môn cho ${selectedCaregiver.fullName}!`,
        { duration: 3000 }
      );

      setApproveModalOpen(false);

      // Remove approved item from list
      const updatedList = caregivers.filter((c) => c.id !== selectedCaregiver.id);
      setCaregivers(updatedList);
      setSelectedCaregiver(updatedList.length > 0 ? updatedList[0] : null);
    } catch (err) {
      console.error("Lỗi khi phê duyệt và cấp huy hiệu:", err);
      toast.error(err.response?.data?.message || err.message || "Lỗi khi xử lý phê duyệt bằng cấp.");
    } finally {
      setApproving(false);
    }
  };

  // Handle Reject Submission
  const handleRejectSubmit = async () => {
    if (!selectedCaregiver) return;
    if (!rejectionReason || rejectionReason.trim().length < 10) {
      toast.warning("Lý do từ chối bằng cấp bắt buộc tối thiểu 10 ký tự.");
      return;
    }

    try {
      setRejecting(true);
      await api.post(`/api/advisor/caregivers/${selectedCaregiver.id}/reject`, {
        reason: rejectionReason.trim(),
      });

      toast.success(`Đã từ chối bằng cấp của ${selectedCaregiver.fullName}.`, { duration: 2000 });
      setRejectModalOpen(false);
      setRejectionReason("");

      // Remove rejected item from pending list
      const updatedList = caregivers.filter((c) => c.id !== selectedCaregiver.id);
      setCaregivers(updatedList);
      setSelectedCaregiver(updatedList.length > 0 ? updatedList[0] : null);
    } catch (err) {
      console.error("Lỗi khi từ chối bằng cấp:", err);
      toast.error(err.response?.data?.message || err.message || "Lỗi khi từ chối hồ sơ.");
    } finally {
      setRejecting(false);
    }
  };

  // Filter caregivers by search term
  const filtered = caregivers.filter((c) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      c.fullName.toLowerCase().includes(term) ||
      c.phone.toLowerCase().includes(term) ||
      c.email.toLowerCase().includes(term) ||
      c.university.toLowerCase().includes(term) ||
      c.major.toLowerCase().includes(term)
    );
  });

  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="container-fluid py-3">
      {/* Page Title & Stats */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h4 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
            <i className="ti ti-certificate text-info fs-3"></i>
            Thẩm Định Văn Bằng & Cấp Huy Hiệu Chuyên Môn
          </h4>
          <p className="text-muted small mb-0">
            Duyệt thẻ sinh viên y dược, chứng chỉ hành nghề và phân hạng huy hiệu cho Hộ lý CareGiv.
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <button
            className="btn btn-outline-info rounded-pill px-3 py-1.5 fw-semibold d-flex align-items-center gap-1 shadow-sm"
            onClick={fetchPendingReviewCaregivers}
            disabled={loading}
          >
            <i className={`ti ti-refresh ${loading ? "ti-spin" : ""}`}></i>
            Làm Mới Danh Sách
          </button>
          <div className="badge bg-info-subtle text-info border border-info px-3 py-2 rounded-pill fs-6 fw-bold">
            <i className="ti ti-hourglass-low me-1"></i>
            {caregivers.length} Hồ Sơ Chờ Cố Vấn Duyệt
          </div>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="row g-3">
        {/* Left Column: Pending List */}
        <div className="col-lg-5">
          <div className="bg-white rounded-4 shadow-sm p-3 border">
            {/* Search Input */}
            <div className="input-group mb-3">
              <span className="input-group-text bg-light border-end-0">
                <i className="ti ti-search text-muted"></i>
              </span>
              <input
                type="text"
                className="form-control bg-light border-start-0"
                placeholder="Tìm theo tên, SĐT, trường y, chuyên ngành..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  className="btn btn-light border"
                  onClick={() => setSearchTerm("")}
                >
                  <i className="ti ti-x text-muted"></i>
                </button>
              )}
            </div>

            {loading ? (
              <div className="text-center py-5 text-muted">
                <div className="spinner-border text-info mb-2" role="status"></div>
                <div>Đang tải hồ sơ chờ Cố vấn thẩm định...</div>
              </div>
            ) : paginated.length === 0 ? (
              <div className="text-center py-5">
                <i className="ti ti-circle-check text-success display-5 d-block mb-2"></i>
                <h6 className="fw-bold text-dark">Tuyệt vời! Không còn hồ sơ chờ duyệt</h6>
                <p className="text-muted small mb-0">
                  Tất cả hồ sơ đã được Ban Cố Vấn thẩm định văn bằng và cấp huy hiệu đầy đủ.
                </p>
              </div>
            ) : (
              <div className="d-flex flex-column gap-2" style={{ maxHeight: "72vh", overflowY: "auto" }}>
                {paginated.map((c) => {
                  const isSelected = selectedCaregiver?.id === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => setSelectedCaregiver(c)}
                      className={`p-3 rounded-3 border transition-all cursor-pointer ${isSelected
                          ? "border-info bg-info-subtle shadow-sm"
                          : "bg-white hover-shadow"
                        }`}
                      style={{ cursor: "pointer", transition: "all 0.2s" }}
                    >
                      <div className="d-flex justify-content-between align-items-start mb-1">
                        <div className="d-flex align-items-center gap-2">
                          <img
                            src={c.facePhotoUrl}
                            alt={c.fullName}
                            className="rounded-circle border"
                            style={{ width: 42, height: 42, objectFit: "cover" }}
                            onError={(e) => {
                              e.target.src = "https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=100&auto=format&fit=crop&q=80";
                            }}
                          />
                          <div>
                            <h6 className="fw-bold mb-0 text-dark">{c.fullName}</h6>
                            <span className="text-muted small" style={{ fontSize: "11px" }}>
                              {c.phone} • {c.email}
                            </span>
                          </div>
                        </div>
                        <span className="badge bg-warning-subtle text-warning border border-warning-subtle rounded-pill px-2 py-0.5" style={{ fontSize: "10px" }}>
                          CHỜ CỐ VẤN DUYỆT
                        </span>
                      </div>

                      <div className="mt-2 pt-2 border-top d-flex flex-wrap gap-2 align-items-center justify-content-between text-muted small" style={{ fontSize: "11px" }}>
                        <div>
                          <i className="ti ti-school me-1 text-info"></i>
                          <strong>{c.major}</strong> ({c.university})
                        </div>
                        <span className="badge bg-success-subtle text-success px-2 py-0.5 rounded-pill">
                          <i className="ti ti-check me-1"></i>SOP {c.sopScore}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {filtered.length > pageSize && (
              <div className="mt-3">
                <Pagination
                  currentPage={currentPage}
                  totalItems={filtered.length}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Detailed Credential & Verification Workbench */}
        <div className="col-lg-7">
          {selectedCaregiver ? (
            <div className="bg-white rounded-4 shadow-sm p-4 border sticky-top" style={{ top: "85px" }}>
              {/* Profile Header */}
              <div className="d-flex justify-content-between align-items-start border-bottom pb-3 mb-3 flex-wrap gap-2">
                <div>
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <h4 className="fw-bold mb-0 text-dark">{selectedCaregiver.fullName}</h4>
                    <span className="badge bg-info-subtle text-info border border-info rounded-pill px-3 py-1">
                      {selectedCaregiver.contractType === "PROFESSIONAL" ? "Hộ Lý Chuyên Nghiệp" : "Sinh Viên Y Dược"}
                    </span>
                  </div>
                  <p className="text-muted small mb-0">
                    SĐT: <strong>{selectedCaregiver.phone}</strong> | Email: <strong>{selectedCaregiver.email}</strong> | Số CCCD: <strong>{selectedCaregiver.idCardNumber}</strong>
                  </p>
                </div>

                {/* Primary Action Buttons */}
                <div className="d-flex gap-2">
                  <button
                    className="btn btn-outline-danger rounded-pill px-3 py-1.5 fw-semibold d-flex align-items-center gap-1 shadow-sm"
                    onClick={() => setRejectModalOpen(true)}
                  >
                    <i className="ti ti-x"></i>
                    Từ Chối Bằng Cấp
                  </button>
                  <button
                    className="btn btn-info text-white rounded-pill px-3 py-1.5 fw-bold d-flex align-items-center gap-1 shadow-sm"
                    onClick={openApproveModal}
                  >
                    <i className="ti ti-award"></i>
                    Duyệt Bằng Cấp & Cấp Huy Hiệu
                  </button>
                </div>
              </div>

              {/* Admin Note if passed */}
              {selectedCaregiver.advisorNotes && (
                <div className="alert alert-info py-2 px-3 rounded-3 small mb-3 d-flex align-items-center gap-2">
                  <i className="ti ti-info-circle fs-5 text-info"></i>
                  <div>
                    <strong>Ghi chú từ Admin sơ duyệt:</strong> {selectedCaregiver.advisorNotes}
                  </div>
                </div>
              )}

              {/* Section 1: Professional Background */}
              <div className="row g-2 mb-3">
                <div className="col-sm-6">
                  <div className="p-2.5 rounded-3 bg-light border">
                    <span className="text-muted d-block small mb-1">Cơ sở đào tạo Y Dược</span>
                    <strong className="text-dark d-flex align-items-center gap-1">
                      <i className="ti ti-building-hospital text-info"></i>
                      {selectedCaregiver.university}
                    </strong>
                  </div>
                </div>
                <div className="col-sm-6">
                  <div className="p-2.5 rounded-3 bg-light border">
                    <span className="text-muted d-block small mb-1">Chuyên ngành y khoa</span>
                    <strong className="text-dark d-flex align-items-center gap-1">
                      <i className="ti ti-stethoscope text-primary"></i>
                      {selectedCaregiver.major} ({selectedCaregiver.academicYear})
                    </strong>
                  </div>
                </div>
              </div>

              {/* Section 2: Credential Preview (Bằng Cấp & Thẻ Sinh Viên) */}
              <h6 className="fw-bold text-dark mb-2 d-flex align-items-center gap-1.5">
                <i className="ti ti-file-certificate text-info"></i>
                Văn Bằng Chuyên Môn / Thẻ Sinh Viên Y Khoa
              </h6>
              <div className="row g-2 mb-4">
                <div className="col-md-7">
                  <div
                    className="position-relative border rounded-3 overflow-hidden bg-light text-center cursor-pointer group"
                    style={{ height: "220px", cursor: "zoom-in" }}
                    onClick={() => setZoomImage({ url: selectedCaregiver.credentialUrl, title: "Văn Bằng Chuyên Môn / Thẻ Sinh Viên Y Dược" })}
                  >
                    <img
                      src={selectedCaregiver.credentialUrl}
                      alt="Văn bằng y khoa"
                      style={{ width: "100%", height: "100%", objectFit: "contain" }}
                    />
                    <div className="position-absolute bottom-0 start-0 end-0 bg-dark bg-opacity-75 text-white py-1 text-center small">
                      <i className="ti ti-zoom-in me-1"></i> Bấm để phóng to kiểm tra con dấu & thông tin
                    </div>
                  </div>
                </div>
                <div className="col-md-5">
                  <div className="p-3 rounded-3 bg-light border h-100 d-flex flex-column justify-content-between">
                    <div>
                      <h6 className="fw-bold text-dark small mb-2">Tiêu chuẩn thẩm định:</h6>
                      <ul className="list-unstyled small text-muted mb-0 d-flex flex-column gap-1.5">
                        <li className="d-flex align-items-center gap-1.5">
                          <i className="ti ti-circle-check text-success"></i>
                          <span>Kiểm tra dấu giáp lai / mã SV</span>
                        </li>
                        <li className="d-flex align-items-center gap-1.5">
                          <i className="ti ti-circle-check text-success"></i>
                          <span>Trùng khớp họ tên và CCCD</span>
                        </li>
                        <li className="d-flex align-items-center gap-1.5">
                          <i className="ti ti-circle-check text-success"></i>
                          <span>Trực thuộc trường Y có trong danh mục</span>
                        </li>
                        <li className="d-flex align-items-center gap-1.5">
                          <i className="ti ti-circle-check text-success"></i>
                          <span>Điểm bài test SOP: <strong>{selectedCaregiver.sopScore}%</strong></span>
                        </li>
                      </ul>
                    </div>

                    <div className="pt-2 border-top">
                      <span className="badge bg-success-subtle text-success w-100 py-1.5 fw-semibold">
                        <i className="ti ti-shield-check me-1"></i> MRZ & Liveness Đã Khớp
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3: Identity Documents (CCCD Mặt trước & Mặt sau) */}
              <h6 className="fw-bold text-dark mb-2 d-flex align-items-center gap-1.5">
                <i className="ti ti-id text-secondary"></i>
                Căn Cước Công Dân Gắn Chip (eKYC)
              </h6>
              <div className="row g-2">
                <div className="col-6">
                  <div
                    className="border rounded-3 overflow-hidden bg-light text-center position-relative cursor-pointer"
                    style={{ height: "130px", cursor: "zoom-in" }}
                    onClick={() => setZoomImage({ url: selectedCaregiver.cccdFrontUrl, title: "CCCD Mặt Trước" })}
                  >
                    <img
                      src={selectedCaregiver.cccdFrontUrl}
                      alt="CCCD Trước"
                      style={{ width: "100%", height: "100%", objectFit: "contain" }}
                    />
                    <span className="position-absolute bottom-0 start-0 end-0 bg-dark bg-opacity-75 text-white py-0.5 text-center small" style={{ fontSize: "10px" }}>
                      Mặt trước CCCD
                    </span>
                  </div>
                </div>
                <div className="col-6">
                  <div
                    className="border rounded-3 overflow-hidden bg-light text-center position-relative cursor-pointer"
                    style={{ height: "130px", cursor: "zoom-in" }}
                    onClick={() => setZoomImage({ url: selectedCaregiver.cccdBackUrl, title: "CCCD Mặt Sau" })}
                  >
                    <img
                      src={selectedCaregiver.cccdBackUrl}
                      alt="CCCD Sau"
                      style={{ width: "100%", height: "100%", objectFit: "contain" }}
                    />
                    <span className="position-absolute bottom-0 start-0 end-0 bg-dark bg-opacity-75 text-white py-0.5 text-center small" style={{ fontSize: "10px" }}>
                      Mặt sau CCCD
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-4 shadow-sm p-5 text-center border">
              <i className="ti ti-pointer text-muted display-4 mb-2"></i>
              <h6 className="fw-bold text-dark">Chưa chọn hồ sơ nào</h6>
              <p className="text-muted small mb-0">
                Vui lòng nhấp vào một hồ sơ bên trái để xem bằng cấp và tiến hành thẩm định.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* MODAL 1: Phê Duyệt Bằng Cấp & Cấp Huy Hiệu Chuyên Môn */}
      {approveModalOpen && (
        <div className="modal fade show d-block" style={{ backgroundColor: "rgba(15, 23, 42, 0.65)" }} tabIndex="-1">
          <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content rounded-4 border-0 shadow-lg">
              <div className="modal-header bg-info-subtle border-bottom border-info-subtle p-3">
                <div className="d-flex align-items-center gap-2">
                  <div className="p-2 bg-info rounded-circle text-white d-flex align-items-center justify-content-center">
                    <i className="ti ti-award fs-5"></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold text-dark mb-0">
                      Hội Đồng Cố Vấn: Duyệt Bằng Cấp & Cấp Huy Hiệu
                    </h5>
                    <span className="text-muted small">
                      Thẩm định viên: <strong>{selectedCaregiver?.fullName}</strong> ({selectedCaregiver?.major}) — Nhánh: <strong className="text-primary">{selectedCaregiver?.contractType === "PROFESSIONAL" ? "Hộ Lý Chuyên Nghiệp" : "Sinh Viên Y Dược"}</strong>
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setApproveModalOpen(false)}
                  disabled={approving}
                ></button>
              </div>

              <div className="modal-body p-4" style={{ maxHeight: "calc(85vh - 140px)", overflowY: "auto" }}>
                {/* 1. Chọn Cấp Bậc Huy Hiệu Hệ Thống (Badges 1 - 7) */}
                <div className="mb-4">
                  <div className="d-flex align-items-center justify-content-between mb-1.5 flex-wrap gap-2">
                    <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-1.5">
                      <i className="ti ti-medal text-warning fs-5"></i>
                      1. Chọn Cấp Bậc Huy Hiệu Hệ Thống (Khung 7 Cấp Dual-Track):
                    </h6>
                    <span className="badge bg-light text-muted border small">
                      {selectedCaregiver?.contractType === "PROFESSIONAL"
                        ? "Khởi điểm khuyến nghị: Cấp 5 (Chuyên Viên Y Tế)"
                        : "Khởi điểm khuyến nghị: Cấp 1 (Tập Sự Y Khoa)"}
                    </span>
                  </div>
                  <p className="text-muted small mb-3">
                    Xếp hạng huy hiệu CareGiv chính thức trao cho Hộ lý dựa trên kết quả thẩm định văn bằng y khoa, niên khóa và cơ sở công tác.
                  </p>

                  {loadingBadges ? (
                    <div className="text-center py-3 bg-light rounded-3">
                      <div className="spinner-border text-info spinner-border-sm me-2"></div>
                      <span className="text-muted small">Đang tải danh mục 7 cấp huy hiệu hệ thống...</span>
                    </div>
                  ) : (
                    <div className="row g-2">
                      {availableBadges.map((b) => {
                        const isSelected = selectedBadgeId === b.id;
                        const isStudentCandidate = selectedCaregiver?.contractType === "STUDENT";
                        const isLockedForStudent = isStudentCandidate && b.badgeLevel > 4;

                        return (
                          <div key={b.id} className="col-sm-6 col-lg-3">
                            <div
                              onClick={() => {
                                if (isLockedForStudent) {
                                  toast.warning(
                                    "Sinh viên Y Dược bị khóa trần ở Cấp 4 (Tinh Hoa Sinh Viên). Để lên Cấp 5 cần có bằng TN Bác sĩ / Cử nhân Y khoa hoặc CCHN!"
                                  );
                                  return;
                                }
                                setSelectedBadgeId(b.id);
                              }}
                              className={`p-2.5 rounded-3 border h-100 d-flex flex-column justify-content-between transition-all position-relative ${isLockedForStudent
                                  ? "bg-light opacity-50 border-dashed"
                                  : isSelected
                                    ? "border-primary bg-primary-subtle text-primary shadow-sm"
                                    : "bg-white hover-shadow border-light-subtle cursor-pointer"
                                }`}
                              style={{
                                cursor: isLockedForStudent ? "not-allowed" : "pointer",
                                borderWidth: isSelected ? "2px" : "1px",
                              }}
                            >
                              <div>
                                <div className="d-flex align-items-center justify-content-between mb-1.5">
                                  <span
                                    className="badge text-white px-2 py-0.5 rounded-pill small fw-bold"
                                    style={{ backgroundColor: b.colorCode || "#0284c7", fontSize: "11px" }}
                                  >
                                    Cấp {b.badgeLevel}
                                  </span>
                                  <span className="small text-muted" style={{ fontSize: "11px" }}>
                                    Phí sàn: {b.platformFeePercent}%
                                  </span>
                                </div>
                                <div className="fw-bold text-dark text-truncate mb-1" style={{ fontSize: "13px" }} title={b.badgeName}>
                                  <i className={`ti ${b.badgeIconUrl || "ti-medal"} me-1`} style={{ color: b.colorCode || "#0284c7" }}></i>
                                  {b.badgeName}
                                </div>
                                <p className="small text-muted mb-0" style={{ fontSize: "11px", minHeight: "34px", lineHeight: "1.3" }} title={b.privileges}>
                                  {b.privileges || (b.trackType === "STUDENT" ? "Nhánh Sinh Viên Y Dược" : "Nhánh Cán Bộ Y Tế Chuyên Nghiệp")}
                                </p>
                              </div>

                              <div className="mt-2 pt-2 border-top d-flex align-items-center justify-content-between">
                                <span className="badge bg-light text-secondary border" style={{ fontSize: "10px" }}>
                                  {b.trackType === "PROFESSIONAL" ? "CHUYÊN NGHIỆP" : "SINH VIÊN"}
                                </span>
                                {isLockedForStudent ? (
                                  <span className="badge bg-secondary-subtle text-muted" style={{ fontSize: "10px" }}>
                                    <i className="ti ti-lock me-0.5"></i>Khóa trần SV
                                  </span>
                                ) : isSelected ? (
                                  <span className="badge bg-primary text-white" style={{ fontSize: "10px" }}>
                                    <i className="ti ti-check me-0.5"></i>Đang chọn
                                  </span>
                                ) : (
                                  <span className="small text-muted" style={{ fontSize: "10px" }}>Nhấp chọn</span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 2. Chọn Huy Hiệu Kỹ Năng / Lâm Sàng (Skills) */}
                <div className="mb-4">
                  <h6 className="fw-bold text-dark mb-1.5 d-flex align-items-center gap-1.5">
                    <i className="ti ti-shield-star text-info fs-5"></i>
                    2. Chứng Nhận Huy Hiệu Kỹ Năng / Năng Lực Chuyên Môn Cấp Cho Hộ Lý:
                  </h6>
                  <p className="text-muted small mb-3">
                    Tích chọn các kỹ năng chuyên môn phù hợp với hồ sơ lâm sàng, kinh nghiệm và chuyên ngành mà Ban Cố Vấn xác thực.
                  </p>

                  {loadingSkills ? (
                    <div className="text-center py-4 bg-light rounded-3">
                      <div className="spinner-border text-info spinner-border-sm me-2"></div>
                      <span className="text-muted small">Đang tải danh mục huy hiệu kỹ năng y khoa...</span>
                    </div>
                  ) : (
                    <div className="row g-2" style={{ maxHeight: "200px", overflowY: "auto" }}>
                      {availableSkills.map((s) => {
                        const isChecked = selectedSkillIds.includes(s.id);
                        return (
                          <div key={s.id} className="col-md-6">
                            <div
                              onClick={() => toggleSkill(s.id)}
                              className={`p-2.5 rounded-3 border d-flex align-items-center gap-2 cursor-pointer transition-all ${isChecked
                                  ? "border-info bg-info-subtle text-info fw-bold shadow-sm"
                                  : "bg-light text-dark"
                                }`}
                              style={{ cursor: "pointer" }}
                            >
                              <input
                                type="checkbox"
                                className="form-check-input mt-0"
                                checked={isChecked}
                                onChange={() => toggleSkill(s.id)}
                              />
                              <div className="d-flex align-items-center gap-2 overflow-hidden">
                                <span className="badge bg-white text-dark border px-2 py-1">
                                  <i className="ti ti-medal text-warning me-1"></i>
                                  {s.skillCode}
                                </span>
                                <span className="small text-truncate" title={s.skillName}>
                                  {s.skillName}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 3. Nhận Xét & Đánh Giá Của Ban Cố Vấn */}
                <div>
                  <h6 className="fw-bold text-dark mb-1.5 d-flex align-items-center gap-1.5">
                    <i className="ti ti-notes text-secondary fs-5"></i>
                    3. Nhận Xét & Đánh Giá Của Ban Cố Vấn (Lưu Hồ Sơ Chuyên Môn):
                  </h6>
                  <textarea
                    className="form-control rounded-3"
                    rows="3"
                    placeholder="Nhập nhận xét chuyên môn của hội đồng cố vấn..."
                    value={advisorNotes}
                    onChange={(e) => setAdvisorNotes(e.target.value)}
                  ></textarea>
                  <div className="form-text small text-muted">
                    Ghi chú này sẽ được lưu vào hồ sơ Hộ lý và gửi kèm thông báo chúc mừng tới tài khoản.
                  </div>
                </div>
              </div>

              <div className="modal-footer bg-light border-top p-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  {selectedBadgeId ? (
                    (() => {
                      const b = availableBadges.find((x) => x.id === selectedBadgeId);
                      return b ? (
                        <span className="badge text-white px-3 py-1.5 rounded-pill shadow-sm" style={{ backgroundColor: b.colorCode || "#0284c7" }}>
                          <i className={`ti ${b.badgeIconUrl || "ti-medal"} me-1`}></i>
                          Cấp {b.badgeLevel}: {b.badgeName}
                        </span>
                      ) : null;
                    })()
                  ) : (
                    <span className="badge bg-warning text-dark px-3 py-1.5 rounded-pill">
                      Chưa chọn cấp bậc huy hiệu
                    </span>
                  )}
                  <span className="small text-muted">
                    • Kỹ năng chuyên môn: <strong className="text-info">{selectedSkillIds.length}</strong> đã chọn
                  </span>
                </div>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-light border rounded-pill px-3"
                    onClick={() => setApproveModalOpen(false)}
                    disabled={approving}
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="button"
                    className="btn btn-info text-white rounded-pill px-4 fw-bold shadow-sm"
                    onClick={handleApproveSubmit}
                    disabled={approving || !selectedBadgeId || selectedSkillIds.length === 0}
                  >
                    {approving ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-1"></span>
                        Đang Lưu & Cấp Huy Hiệu...
                      </>
                    ) : (
                      <>
                        <i className="ti ti-check me-1"></i>
                        Xác Nhận Phê Duyệt & Kích Hoạt
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Từ Chối Bằng Cấp */}
      {rejectModalOpen && (
        <div className="modal fade show d-block" style={{ backgroundColor: "rgba(15, 23, 42, 0.65)" }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow-lg">
              <div className="modal-header bg-danger-subtle border-bottom border-danger-subtle p-3">
                <div className="d-flex align-items-center gap-2">
                  <i className="ti ti-alert-triangle text-danger fs-4"></i>
                  <h5 className="modal-title fw-bold text-danger mb-0">
                    Từ Chối Văn Bằng / Thẻ Sinh Viên
                  </h5>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setRejectModalOpen(false)}
                  disabled={rejecting}
                ></button>
              </div>

              <div className="modal-body p-4">
                <p className="text-muted small mb-3">
                  Vui lòng cung cấp lý do cụ thể vì sao bằng cấp hoặc thẻ SV của <strong>{selectedCaregiver?.fullName}</strong> chưa đạt chuẩn (tối thiểu 10 ký tự):
                </p>
                <textarea
                  className="form-control rounded-3"
                  rows="4"
                  placeholder="Ví dụ: Ảnh scan bằng tốt nghiệp bị mờ con dấu giáp lai; Mã sinh viên không khớp với niên khóa..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                ></textarea>
              </div>

              <div className="modal-footer bg-light border-top p-3 d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-light border rounded-pill px-3"
                  onClick={() => setRejectModalOpen(false)}
                  disabled={rejecting}
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  className="btn btn-danger rounded-pill px-4 fw-bold shadow-sm"
                  onClick={handleRejectSubmit}
                  disabled={rejecting || rejectionReason.trim().length < 10}
                >
                  {rejecting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-1"></span>
                      Đang Xử Lý...
                    </>
                  ) : (
                    "Xác Nhận Từ Chối"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Zoom Ảnh Tài Liệu */}
      {zoomImage && (
        <div
          className="modal fade show d-block"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.85)", zIndex: 1060 }}
          tabIndex="-1"
          onClick={() => setZoomImage(null)}
        >
          <div className="modal-dialog modal-xl modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content bg-transparent border-0">
              <div className="d-flex justify-content-between align-items-center text-white mb-2">
                <h6 className="fw-bold mb-0">{zoomImage.title}</h6>
                <button
                  type="button"
                  className="btn btn-sm btn-light rounded-circle"
                  onClick={() => setZoomImage(null)}
                >
                  <i className="ti ti-x"></i>
                </button>
              </div>
              <div className="text-center bg-dark rounded-4 p-2">
                <img
                  src={zoomImage.url}
                  alt={zoomImage.title}
                  style={{ maxWidth: "100%", maxHeight: "80vh", objectFit: "contain" }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdvisorApprovals;

