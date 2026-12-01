import React, { useState, useEffect } from "react";
import { api } from "../../utils/api";
import toast from "../../utils/toast";
import { validateCaregiverEkyc } from "../../utils/validation";
import { lookupService } from "../../services/lookupService";
import { caregiverService } from "../../services/caregiverService";
import { getStoredUser } from "../../utils/auth";
import { CccdDualScannerModal } from "../../components/ekyc/CccdDualScannerModal";

export function CaregiverEkyc() {
  const user = getStoredUser() || {};
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [showScannerModal, setShowScannerModal] = useState(false);

  // Reference Catalogs từ Real API
  const [universities, setUniversities] = useState([]);
  const [majors, setMajors] = useState([]);
  const [skillsList, setSkillsList] = useState([]);

  // Thông tin danh tính eKYC đã xác thực ở bước đăng ký (Read-only)
  const [verifiedIdentity, setVerifiedIdentity] = useState({
    fullName: "",
    idCardNumber: "",
    phoneNumber: "",
    email: "",
    frontImageUrl: "",
    backImageUrl: "",
    facePhotoUrl: "",
    ekycStatus: "NOT_STARTED",
    contractType: "STUDENT",
    contractSignedAt: null,
    isVerified: false,
  });

  // Toggle nếu người dùng muốn nộp lại/cập nhật ảnh CCCD mới
  const [showCccdUpdate, setShowCccdUpdate] = useState(false);

  // Form State hồ sơ chuyên môn
  const [formData, setFormData] = useState({
    professionalTarget: "Sinh viên năm 3",
    hospitalOrFacility: "",
    universityId: "",
    majorId: "",
    academicYear: "Năm 3",
    voiceAccent: "Miền Nam",
    bio: "",
    selectedSkillIds: [],
  });

  // Tệp nhị phân tải lên (Multipart files)
  const [cccdFrontFile, setCccdFrontFile] = useState(null);
  const [cccdBackFile, setCccdBackFile] = useState(null);
  const [studentCardFile, setStudentCardFile] = useState(null);
  const [studentCardPreview, setStudentCardPreview] = useState("");

  const [errors, setErrors] = useState({});

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      setInitialLoading(true);

      // 1. Tải danh mục Master Data từ API thật
      const [uniRes, majRes, skRes] = await Promise.all([
        lookupService.getUniversities().catch(() => []),
        lookupService.getMajors().catch(() => []),
        lookupService.getSkills().catch(() => []),
      ]);

      const uList = Array.isArray(uniRes) ? uniRes : [];
      const mList = Array.isArray(majRes) ? majRes : [];
      const sList = Array.isArray(skRes) ? skRes : [];

      setUniversities(uList);
      setMajors(mList);
      setSkillsList(sList);

      // 2. Lấy thông tin tài khoản người dùng đăng nhập & profile Hộ lý từ API thật
      const stored = getStoredUser() || {};
      let userMe = null;
      let caregiverProf = null;

      try {
        userMe = await api.get("/api/users/me");
      } catch (err) {
        userMe = stored;
      }

      try {
        caregiverProf = await caregiverService.getMyProfile();
      } catch (err) {
        caregiverProf = null;
      }

      const activeUser = userMe || stored;
      const rawId =
        caregiverProf?.idCardNumber ||
        activeUser?.idCardNumber ||
        stored?.idCardNumber ||
        "";
      const idNum =
        rawId && !rawId.startsWith("PENDING_") && rawId !== "079198001234"
          ? rawId
          : "";

      const frontImg =
        caregiverProf?.idCardFrontUrl &&
        !caregiverProf.idCardFrontUrl.includes("default") &&
        !caregiverProf.idCardFrontUrl.includes("placeholder")
          ? caregiverProf.idCardFrontUrl
          : activeUser?.idCardFrontUrl || "";
      const backImg =
        caregiverProf?.idCardBackUrl &&
        !caregiverProf.idCardBackUrl.includes("default") &&
        !caregiverProf.idCardBackUrl.includes("placeholder")
          ? caregiverProf.idCardBackUrl
          : activeUser?.idCardBackUrl || "";
      const faceImg =
        activeUser?.facePhotoUrl ||
        activeUser?.avatarUrl ||
        caregiverProf?.user?.facePhotoUrl ||
        "";

      const rawStatus = caregiverProf?.ekycStatus;
      const ekycStatus =
        rawStatus === "VERIFIED"
          ? "VERIFIED"
          : rawStatus === "REJECTED"
            ? "REJECTED"
            : (activeUser?.isEkycVerified ? "VERIFIED" : "UNVERIFIED");

      setVerifiedIdentity({
        fullName: activeUser?.fullName || "HỘ LÝ SINH VIÊN Y DƯỢC",
        idCardNumber: idNum,
        phoneNumber: activeUser?.phoneNumber || "",
        email: activeUser?.email || "",
        frontImageUrl: frontImg,
        backImageUrl: backImg,
        facePhotoUrl: faceImg,
        ekycStatus: ekycStatus,
        contractType: caregiverProf?.contractType || "STUDENT",
        contractSignedAt: caregiverProf?.contractSignedAt || null,
        isVerified: ekycStatus === "VERIFIED",
      });

      // 3. Khởi tạo dữ liệu form từ profile đã lưu
      const initialUniId =
        caregiverProf?.university?.id || (uList.length > 0 ? uList[0].id : "");
      const initialMajId =
        caregiverProf?.major?.id || (mList.length > 0 ? mList[0].id : "");
      const yr = caregiverProf?.academicYear;
      const isCertified =
        caregiverProf?.caregiverType === "CERTIFIED_CAREGIVER" ||
        activeUser?.caregiverType === "CERTIFIED_CAREGIVER" ||
        localStorage.getItem("caregiv_group_type") === "CERTIFIED_CAREGIVER" ||
        caregiverProf?.contractType === "PROFESSIONAL";

      let initialTarget = isCertified ? "Hộ lý chuyên" : "Sinh viên năm 3";
      if (!isCertified && yr) {
        const yNum = Number(String(yr).replace(/\D/g, ""));
        if (yNum === 1) initialTarget = "Sinh viên năm 1";
        else if (yNum === 2) initialTarget = "Sinh viên năm 2";
        else if (yNum === 3) initialTarget = "Sinh viên năm 3";
        else if (yNum === 4) initialTarget = "Sinh viên năm 4";
        else if (yNum >= 5) initialTarget = "Đã ra trường";
      }

      const initialYear = yr
        ? String(yr).startsWith("Năm")
          ? yr
          : `Năm ${yr}`
        : "Năm 3";
      const initialBio =
        caregiverProf?.bio ||
        `Sinh viên chuyên ngành Điều dưỡng / Y khoa, có kiến thức chuyên môn và lòng thấu cảm sâu sắc. Tự tin chăm sóc sinh hoạt, đo sinh hiệu và hỗ trợ dinh dưỡng chuẩn quy trình y tế.`;

      const savedSkills =
        Array.isArray(caregiverProf?.skillIds) &&
        caregiverProf.skillIds.length > 0
          ? caregiverProf.skillIds.map(Number)
          : sList.length > 0
            ? [Number(sList[0].id)]
            : [];

      setFormData({
        professionalTarget: initialTarget,
        hospitalOrFacility: caregiverProf?.hospitalOrFacility || "",
        universityId: String(initialUniId),
        majorId: String(initialMajId),
        academicYear: initialYear,
        voiceAccent: caregiverProf?.voiceAccent || "Miền Nam",
        bio: initialBio,
        selectedSkillIds: savedSkills,
      });

      const rawCard = caregiverProf?.studentCardUrl;
      if (
        rawCard &&
        !rawCard.includes("default") &&
        !rawCard.includes("placeholder") &&
        !rawCard.includes("card.jpg")
      ) {
        setStudentCardPreview(rawCard);
      } else {
        setStudentCardPreview("");
      }
    } catch (error) {
      console.error("Lỗi khi tải thông tin hồ sơ eKYC:", error);
      toast.error("Không thể tải toàn bộ dữ liệu hồ sơ. Vui lòng thử lại.", {
        duration: 1500,
      });
    } finally {
      setInitialLoading(false);
    }
  };

  const isSkillSelected = (skillId) => {
    return formData.selectedSkillIds.some(
      (id) => Number(id) === Number(skillId),
    );
  };

  const handleToggleSkill = (skillId) => {
    const idNum = Number(skillId);
    setFormData((prev) => {
      const exists = prev.selectedSkillIds.some((id) => Number(id) === idNum);
      const updated = exists
        ? prev.selectedSkillIds.filter((id) => Number(id) !== idNum)
        : [...prev.selectedSkillIds, idNum];
      return { ...prev, selectedSkillIds: updated };
    });
  };

  const handleStudentCardChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast.error("Vui lòng chọn tệp định dạng hình ảnh (PNG, JPG, JPEG).", {
          duration: 1500,
        });
        return;
      }
      setStudentCardFile(file);
      setStudentCardPreview(URL.createObjectURL(file));
      if (errors.studentCard) {
        setErrors((prev) => ({ ...prev, studentCard: null }));
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});

    const isPro = formData.professionalTarget === "Hộ lý chuyên";

    let academicYearNum = 3;
    if (formData.professionalTarget === "Sinh viên năm 1") academicYearNum = 1;
    else if (formData.professionalTarget === "Sinh viên năm 2") academicYearNum = 2;
    else if (formData.professionalTarget === "Sinh viên năm 3") academicYearNum = 3;
    else if (formData.professionalTarget === "Sinh viên năm 4") academicYearNum = 4;
    else if (formData.professionalTarget === "Đã ra trường") academicYearNum = 5;
    else if (formData.professionalTarget === "Hộ lý chuyên") academicYearNum = 4;

    const finalUniId = formData.universityId || universities[0]?.id || 1;
    const finalMajId = formData.majorId || majors[0]?.id || 1;

    // Nếu chưa verified mới validate thẻ CCCD
    if (!verifiedIdentity.isVerified) {
      const validation = validateCaregiverEkyc({
        idCardNumber: verifiedIdentity.idCardNumber,
        universityId: finalUniId,
        majorId: finalMajId,
        academicYear: formData.professionalTarget,
        bio: formData.bio,
        isEkycAlreadyVerified: true,
        hasCccdFront: !!cccdFrontFile || !!verifiedIdentity.frontImageUrl,
        hasCccdBack: !!cccdBackFile || !!verifiedIdentity.backImageUrl,
        hasStudentCard: !!studentCardFile || !!studentCardPreview,
      });

      if (!validation.isValid) {
        setErrors(validation.errors);
        toast.error("Vui lòng kiểm tra lại thông tin hồ sơ chuyên môn.", {
          duration: 1500,
        });
        return;
      }
    }

    try {
      setLoading(true);

      const payload = {
        idCardNumber: verifiedIdentity.idCardNumber,
        universityId: Number(finalUniId),
        majorId: Number(finalMajId),
        academicYear: academicYearNum,
        voiceAccent: formData.voiceAccent,
        bio: formData.bio,
        hospitalOrFacility: formData.hospitalOrFacility,
        frontIdFile: cccdFrontFile,
        backIdFile: cccdBackFile,
        studentCardFile: studentCardFile,
        skillIds: formData.selectedSkillIds
          .map(Number)
          .filter((n) => !isNaN(n)),
      };

      await caregiverService.submitEkyc(payload);
      toast.success(
        verifiedIdentity.isVerified
          ? "Đã cập nhật thông tin Cơ Sở Đào Tạo & Chuyên Ngành Y Dược thành công!"
          : "Hồ sơ Chuyên môn Y Dược đã được cập nhật thành công và sẵn sàng nhận ca trực!",
        { duration: 2500 },
      );
      await loadAllData();
    } catch (err) {
      console.error("Lỗi khi nộp hồ sơ eKYC:", err);
      toast.error(err.message || "Lỗi khi gửi hồ sơ eKYC lên máy chủ.", {
        duration: 1500,
      });
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="bg-light min-vh-100 d-flex align-items-center justify-content-center">
        <div className="text-center">
          <div className="spinner-border text-primary mb-3" role="status">
            <span className="visually-hidden">Đang tải...</span>
          </div>
          <p className="text-muted fw-semibold">
            Đang tải thông tin hồ sơ danh tính &amp; Danh mục Y Dược...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-light min-vh-100 pb-5">
      <div className="container mw-1685 pt-3">
        {/* Header Thông báo Định danh */}
        <div className="bg-white p-4 rounded-4 shadow-sm mb-4">
          <div className="d-flex align-items-center gap-2 mb-2 flex-wrap">
            {verifiedIdentity.ekycStatus === "VERIFIED" ? (
              <span className="badge bg-success-subtle text-success fw-semibold px-3 py-1 rounded-pill small">
                <i className="ti ti-shield-check me-1"></i> ĐÃ HOÀN TẤT & QUẢN
                TRỊ VIÊN ĐÃ PHÊ DUYỆT
              </span>
            ) : (verifiedIdentity.ekycStatus === "UNVERIFIED" && verifiedIdentity.contractSignedAt) ? (
              <span className="badge bg-warning-subtle text-warning-emphasis fw-semibold px-3 py-1 rounded-pill small">
                <i className="ti ti-clock-hour-4 me-1"></i> ĐANG CHỜ QUẢN TRỊ VIÊN XÉT DUYỆT
              </span>
            ) : verifiedIdentity.ekycStatus === "REJECTED" ? (
              <span className="badge bg-danger-subtle text-danger fw-semibold px-3 py-1 rounded-pill small">
                <i className="ti ti-alert-triangle me-1"></i> HỒ SƠ BỊ TỪ CHỐI DUYỆT
              </span>
            ) : (
              <span className="badge bg-secondary-subtle text-secondary fw-semibold px-3 py-1 rounded-pill small">
                <i className="ti ti-id me-1"></i> CHƯA XÁC THỰC DANH TÍNH
              </span>
            )}
          </div>

          <h3 className="fw-bold mb-1">
            Xác Thực Danh Tính &amp; Hồ Sơ Chuyên Môn Hộ Lý Y Dược
          </h3>

          {(verifiedIdentity.ekycStatus === "UNVERIFIED" && verifiedIdentity.contractSignedAt) ? (
            <div className="alert alert-info border-0 rounded-3 p-3 mt-3 mb-0 bg-info-subtle text-dark">
              <div className="d-flex align-items-start gap-2">
                <i className="ti ti-clock fs-5 text-primary mt-0.5"></i>
                <div>
                  <strong className="d-block mb-1">
                    Hồ sơ đang chờ Quản trị viên xét duyệt để bắt đầu nhận ca
                  </strong>
                  <p className="mb-0 text-muted small">
                    Hồ sơ CCCD 2 mặt, khuôn mặt và hợp đồng cam kết (
                    {verifiedIdentity.contractType === "PROFESSIONAL"
                      ? "Hợp đồng Hộ lý Chuyên nghiệp"
                      : "Hợp đồng Sinh viên Y Dược"}
                    ) của bạn đã được ghi nhận và đang chờ xét duyệt. Khi
                    được duyệt, hệ thống sẽ gửi thông báo để bạn bắt đầu nhận ca!
                  </p>
                </div>
              </div>
            </div>
          ) : verifiedIdentity.ekycStatus === "VERIFIED" ? (
            <p className="text-muted small mb-0">
              Hồ sơ danh tính và hợp đồng đã được Ban Quản trị phê duyệt chính
              thức. Bạn đã đủ điều kiện tiếp nhận các ca trực lâm sàng.
            </p>
          ) : verifiedIdentity.ekycStatus === "REJECTED" ? (
            <div className="alert alert-danger border-0 rounded-3 p-3 mt-3 mb-0 d-flex justify-content-between align-items-center flex-wrap gap-2">
              <div>
                <strong>Hồ sơ xác thực CCCD chưa đạt yêu cầu kiểm định.</strong>
                <p className="mb-0 small text-muted">
                  Vui lòng bấm nút bên cạnh để chụp lại ảnh CCCD và khuôn mặt rõ nét hơn.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-danger rounded-pill px-3 fw-semibold"
                onClick={() => setShowScannerModal(true)}
              >
                <i className="ti ti-scan me-1"></i> Chụp lại CCCD ngay
              </button>
            </div>
          ) : (
            <p className="text-muted small mb-0">
              Thông tin căn cước công dân gắn chip và khuôn mặt
              được hệ thống bảo mật theo quy định. Vui lòng
              quét CCCD và hoàn tất hồ sơ trường Y Dược.
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit}>
          <div className="row g-4">
            {/* Cột trái: Thẻ CCCD Đã Xác Thực (Read-only) & Thông tin chuyên ngành */}
            <div className="col-lg-7">
              {/* KHỐI 1: THẺ DANH TÍNH SỐ ĐÃ TRÍCH XUẤT TỪ BƯỚC ĐĂNG KÝ (READ-ONLY) */}
              <div className={`bg-white rounded-4 shadow-sm p-4 mb-4 border ${verifiedIdentity.ekycStatus === "VERIFIED" ? "border-success-subtle" : (verifiedIdentity.ekycStatus === "UNVERIFIED" && verifiedIdentity.contractSignedAt) ? "border-warning-subtle" : verifiedIdentity.ekycStatus === "REJECTED" ? "border-danger-subtle" : "border-light-subtle"} position-relative overflow-hidden`}>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div className="d-flex align-items-center gap-2">
                    <div
                      className={`rounded-circle p-2 d-flex align-items-center justify-content-center ${verifiedIdentity.ekycStatus === "VERIFIED" ? "bg-success text-white" : (verifiedIdentity.ekycStatus === "UNVERIFIED" && verifiedIdentity.contractSignedAt) ? "bg-warning text-dark" : verifiedIdentity.ekycStatus === "REJECTED" ? "bg-danger text-white" : "bg-light text-secondary border"}`}
                      style={{ width: 36, height: 36 }}
                    >
                      <i className="ti ti-id fs-5"></i>
                    </div>
                    <div>
                      <h5 className="fw-bold mb-0 text-dark">
                        1. Dữ Liệu Danh Tính CCCD & Sinh Trắc Học
                      </h5>
                      {verifiedIdentity.ekycStatus === "VERIFIED" ? (
                        <small className="text-success fw-semibold">
                          <i className="ti ti-check me-1"></i> Đã xác thực CCCD &amp; Khuôn mặt
                        </small>
                      ) : (verifiedIdentity.ekycStatus === "UNVERIFIED" && verifiedIdentity.contractSignedAt) ? (
                        <small className="text-warning-emphasis fw-semibold">
                          <i className="ti ti-clock me-1"></i> Đang chờ xét duyệt hồ sơ
                        </small>
                      ) : verifiedIdentity.ekycStatus === "REJECTED" ? (
                        <small className="text-danger fw-semibold">
                          <i className="ti ti-alert-triangle me-1"></i> Hồ sơ bị từ chối
                        </small>
                      ) : (
                        <small className="text-muted">
                          Chưa quét CCCD &amp; khuôn mặt
                        </small>
                      )}
                    </div>
                  </div>

                  {verifiedIdentity.ekycStatus === "VERIFIED" ? (
                    <span className="badge bg-success px-3 py-2 rounded-pill fw-semibold">
                      <i className="ti ti-shield-lock me-1"></i> ĐÃ XÁC THỰC
                    </span>
                  ) : (verifiedIdentity.ekycStatus === "UNVERIFIED" && verifiedIdentity.contractSignedAt) ? (
                    <span className="badge bg-warning text-dark px-3 py-2 rounded-pill fw-semibold">
                      <i className="ti ti-clock me-1"></i> ĐANG CHỜ DUYỆT
                    </span>
                  ) : verifiedIdentity.ekycStatus === "REJECTED" ? (
                    <span className="badge bg-danger px-3 py-2 rounded-pill fw-semibold">
                      <i className="ti ti-x me-1"></i> BỊ TỪ CHỐI
                    </span>
                  ) : (
                    <span className="badge bg-secondary px-3 py-2 rounded-pill fw-semibold">
                      <i className="ti ti-alert-circle me-1"></i> CHƯA QUÉT
                    </span>
                  )}
                </div>

                {!verifiedIdentity.idCardNumber ? (
                  <div className="p-4 text-center bg-light rounded-3 mb-3 border">
                    <i className="ti ti-scan text-primary fs-1 mb-2 d-block"></i>
                    <h5 className="fw-bold text-dark mb-1">
                      Chưa có dữ liệu CCCD &amp; Xác thực khuôn mặt
                    </h5>
                    <p className="text-muted small mb-3">
                      Vui lòng quét 2 mặt thẻ CCCD và xác thực khuôn mặt để tự động điền thông tin định danh và ký hợp đồng cam kết.
                    </p>
                    <button
                      type="button"
                      className="btn btn-primary rounded-pill px-4 py-2 fw-semibold shadow-sm"
                      onClick={() => setShowScannerModal(true)}
                    >
                      <i className="ti ti-camera me-1"></i> Bắt đầu Quét CCCD &amp; Xác thực ngay
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Chi tiết thông tin đã trích xuất */}
                    <div className="p-3 bg-light rounded-3 mb-3 border">
                      <div className="row g-2">
                        <div className="col-sm-6">
                          <span className="text-muted small d-block">
                            Họ và tên công dân:
                          </span>
                          <strong className="text-dark fs-6 text-uppercase">
                            {verifiedIdentity.fullName}
                          </strong>
                        </div>
                        <div className="col-sm-6">
                          <span className="text-muted small d-block">
                            Số Căn cước công dân (12 số):
                          </span>
                          <strong className="text-primary fs-6 font-monospace letter-spacing-1">
                            {verifiedIdentity.idCardNumber.replace(
                              /(\d{3})(\d{3})(\d{3})(\d{3})/,
                              "$1 $2 $3 $4",
                            )}
                          </strong>
                        </div>
                        <div className="col-sm-6">
                          <span className="text-muted small d-block">
                            Số điện thoại liên kết:
                          </span>
                          <span className="text-dark fw-semibold small">
                            {verifiedIdentity.phoneNumber || "---"}
                          </span>
                        </div>
                        <div className="col-sm-6">
                          <span className="text-muted small d-block">
                            Email tài khoản:
                          </span>
                          <span className="text-dark fw-semibold small">
                            {verifiedIdentity.email || "---"}
                          </span>
                        </div>
                        <div className="col-12 mt-2 pt-2 border-top">
                          <div className="d-flex align-items-center gap-3 text-muted small flex-wrap">
                            <span>
                              <i className="ti ti-cpu text-primary me-1"></i>{" "}
                              CCCD gắn chip: <strong>Hợp lệ</strong>
                            </span>
                            <span>
                              <i className="ti ti-face-id text-success me-1"></i>{" "}
                              Xác thực khuôn mặt:{" "}
                              <strong>Đạt chuẩn</strong>
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Hợp Đồng Cam Kết Điện Tử Đã Ký */}
                    <div className="p-3 bg-white rounded-3 mb-3 border">
                      <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
                        <h6 className="fw-bold mb-0 text-dark d-flex align-items-center gap-1">
                          <i className="ti ti-file-certificate text-primary"></i>{" "}
                          Hợp Đồng Cam Kết Điện Tử Đã Ký
                        </h6>
                        <span className="badge bg-primary-subtle text-primary rounded-pill small px-2.5 py-1">
                          {verifiedIdentity.contractType === "PROFESSIONAL"
                            ? "Hộ Lý Chuyên Nghiệp"
                            : "Thực Tập Sinh Y Dược"}
                        </span>
                      </div>
                      <div className="row g-2 small text-muted">
                        <div className="col-sm-6">
                          <span>Loại hợp đồng: </span>
                          <strong className="text-dark">
                            {verifiedIdentity.contractType === "PROFESSIONAL"
                              ? "Hợp đồng Hộ lý Chăm sóc Sức khỏe Chuyên nghiệp"
                              : "Hợp đồng Thực tập sinh / Sinh viên Y Dược"}
                          </strong>
                        </div>
                        <div className="col-sm-6">
                          <span>Thời điểm ký xác thực: </span>
                          <strong className="text-dark">
                            {verifiedIdentity.contractSignedAt
                              ? new Date(
                                  verifiedIdentity.contractSignedAt,
                                ).toLocaleString("vi-VN")
                              : "Đã ký lúc quét"}
                          </strong>
                        </div>
                        <div className="col-sm-6">
                          <span>Số CCCD xác thực ký: </span>
                          <strong className="text-primary font-monospace">
                            {verifiedIdentity.idCardNumber}
                          </strong>
                        </div>
                        <div className="col-sm-6">
                          <span>Phân chia thù lao: </span>
                          <strong className="text-success font-monospace">
                            90% thực nhận (10% phí sàn)
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* 3 Khung ảnh đã trích xuất & lưu trữ */}
                    <div className="row g-3 mb-2">
                      <div className="col-4">
                        <div className="border rounded-3 p-2 text-center bg-white shadow-sm">
                          <div className="text-muted small fw-semibold mb-1 text-truncate">
                            <i className="ti ti-id me-1 text-primary"></i> Mặt trước CCCD
                          </div>
                          <div className="ratio ratio-16x9 rounded-2 overflow-hidden bg-light border d-flex align-items-center justify-content-center">
                            {verifiedIdentity.frontImageUrl ? (
                              <img
                                src={verifiedIdentity.frontImageUrl}
                                alt="Mặt trước CCCD"
                                className="w-100 h-100 object-fit-cover"
                                onError={(e) => {
                                  e.target.src =
                                    "https://placehold.co/320x180/e2e8f0/475569?text=CCCD+M%E1%BA%B7t+Tr%C6%B0%E1%BB%9Bc";
                                }}
                              />
                            ) : (
                              <span className="text-muted small">
                                Chưa có ảnh
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="col-4">
                        <div className="border rounded-3 p-2 text-center bg-white shadow-sm">
                          <div className="text-muted small fw-semibold mb-1 text-truncate">
                            <i className="ti ti-id me-1 text-primary"></i> Mặt sau CCCD
                          </div>
                          <div className="ratio ratio-16x9 rounded-2 overflow-hidden bg-light border d-flex align-items-center justify-content-center">
                            {verifiedIdentity.backImageUrl ? (
                              <img
                                src={verifiedIdentity.backImageUrl}
                                alt="Mặt sau CCCD"
                                className="w-100 h-100 object-fit-cover"
                                onError={(e) => {
                                  e.target.src =
                                    "https://placehold.co/320x180/e2e8f0/475569?text=CCCD+M%E1%BA%B7t+Sau";
                                }}
                              />
                            ) : (
                              <span className="text-muted small">
                                Chưa có ảnh
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="col-4">
                        <div className="border rounded-3 p-2 text-center bg-white shadow-sm">
                          <div className="text-muted small fw-semibold mb-1 text-truncate">
                            <i className="ti ti-face-id me-1 text-success"></i> Ảnh khuôn mặt
                          </div>
                          <div className="ratio ratio-16x9 rounded-2 overflow-hidden bg-light border d-flex align-items-center justify-content-center">
                            {verifiedIdentity.facePhotoUrl ? (
                              <img
                                src={verifiedIdentity.facePhotoUrl}
                                alt="Ảnh khuôn mặt"
                                className="w-100 h-100 object-fit-cover"
                                onError={(e) => {
                                  e.target.src =
                                    "https://placehold.co/320x180/e2e8f0/475569?text=Khu%C3%B4n+M%E1%BA%B7t";
                                }}
                              />
                            ) : (
                              <span className="text-muted small">
                                Chưa có ảnh
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Khi đã được Admin duyệt chính thức -> Trạng thái bảo vệ danh tính cố định */}
                    {verifiedIdentity.isVerified ? (
                      <div className="mt-3 p-2 bg-success-subtle border border-success-subtle rounded-3 text-center">
                        <small className="text-success fw-bold d-flex align-items-center justify-content-center gap-1">
                          <i className="ti ti-shield-lock fs-5"></i>
                          Hồ sơ danh tính đã được Ban Quản trị phê duyệt chính thức.
                        </small>
                      </div>
                    ) : (
                      /* Nút Quét lại CCCD hoặc tải lại ảnh */
                      <div className="d-flex justify-content-between align-items-center mt-3 flex-wrap gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold"
                          onClick={() => setShowScannerModal(true)}
                        >
                          <i className="ti ti-scan me-1"></i> Quét lại CCCD &amp; Khuôn mặt
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-link text-decoration-none text-muted small p-0"
                          onClick={() => setShowCccdUpdate(!showCccdUpdate)}
                        >
                          <i
                            className={`ti ${showCccdUpdate ? "ti-chevron-up" : "ti-chevron-down"} me-1`}
                          ></i>
                          {showCccdUpdate
                            ? "Thu gọn tùy chọn ảnh CCCD"
                            : "Tải lại ảnh CCCD nếu muốn cập nhật"}
                        </button>
                      </div>
                    )}
                  </>
                )}

                {!verifiedIdentity.isVerified && showCccdUpdate && (
                  <div className="mt-3 p-3 border rounded-3 bg-light">
                    <h6 className="fw-bold small mb-2 text-dark">
                      Cập nhật ảnh CCCD mới (Không bắt buộc):
                    </h6>
                    <div className="row g-2">
                      <div className="col-sm-6">
                        <label className="form-label small text-muted">
                          Ảnh mặt trước mới:
                        </label>
                        <input
                          type="file"
                          accept="image/*"
                          className="form-control form-control-sm"
                          onChange={(e) => setCccdFrontFile(e.target.files[0])}
                        />
                      </div>
                      <div className="col-sm-6">
                        <label className="form-label small text-muted">
                          Ảnh mặt sau mới:
                        </label>
                        <input
                          type="file"
                          accept="image/*"
                          className="form-control form-control-sm"
                          onChange={(e) => setCccdBackFile(e.target.files[0])}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* KHỐI 2: THÔNG TIN ĐÀO TẠO Y DƯỢC & CHUYÊN MÔN */}
              <div className="bg-white rounded-4 shadow-sm p-4 mb-4">
                <div className="d-flex align-items-center gap-2 mb-3">
                  <div
                    className="bg-primary text-white rounded-circle p-2 d-flex align-items-center justify-content-center"
                    style={{ width: 36, height: 36 }}
                  >
                    <i className="ti ti-school fs-5"></i>
                  </div>
                  <div>
                    <h5 className="fw-bold mb-0 text-primary">
                      2. Cơ Sở Đào Tạo & Chuyên Ngành Y Dược
                    </h5>
                    <small className="text-muted">
                      Chọn trường đại học và chuyên ngành y tế bạn đang theo học
                      hoặc đã tốt nghiệp
                    </small>
                  </div>
                </div>

                <div className="row g-3">
                  {/* Đối tượng chuyên môn */}
                  <div className="col-md-6">
                    <label className="form-label fw-semibold small">
                      Đối tượng chuyên môn *
                    </label>
                    <select
                      className="form-select"
                      value={formData.professionalTarget}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          professionalTarget: e.target.value,
                        })
                      }
                    >
                      <option value="Sinh viên năm 1">Sinh viên năm 1</option>
                      <option value="Sinh viên năm 2">Sinh viên năm 2</option>
                      <option value="Sinh viên năm 3">Sinh viên năm 3</option>
                      <option value="Sinh viên năm 4">Sinh viên năm 4</option>
                      <option value="Đã ra trường">Đã ra trường</option>
                      <option value="Hộ lý chuyên">Hộ lý chuyên</option>
                    </select>
                  </div>

                  {/* Giọng nói giao tiếp */}
                  <div className="col-md-6">
                    <label className="form-label fw-semibold small">
                      Giọng nói giao tiếp *
                    </label>
                    <select
                      className="form-select"
                      value={formData.voiceAccent}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          voiceAccent: e.target.value,
                        })
                      }
                    >
                      <option value="Miền Nam">
                        Giọng Miền Nam (Ấm áp, gần gũi)
                      </option>
                      <option value="Miền Bắc">
                        Giọng Miền Bắc (Rõ ràng, chuẩn mực)
                      </option>
                      <option value="Miền Trung">
                        Giọng Miền Trung (Thân thiện, mộc mạc)
                      </option>
                    </select>
                  </div>

                  {/* Điều kiện hiển thị: Hộ lý chuyên -> Cơ sở đào tạo / Bệnh viện */}
                  {formData.professionalTarget === "Hộ lý chuyên" ? (
                    <div className="col-12">
                      <label className="form-label fw-semibold small">
                        Cơ sở đào tạo / Bệnh viện từng công tác
                      </label>
                      <input
                        type="text"
                        className={`form-control ${errors.hospitalOrFacility ? "is-invalid" : ""}`}
                        placeholder="Ví dụ: Bệnh viện Chợ Rẫy, Bệnh viện Thống Nhất, Viện Dưỡng Lão..."
                        value={formData.hospitalOrFacility}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            hospitalOrFacility: e.target.value,
                          })
                        }
                      />
                      {errors.hospitalOrFacility && (
                        <div className="invalid-feedback">
                          {errors.hospitalOrFacility}
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      {/* Sinh viên năm 1,2,3,4 hoặc Đã ra trường -> Hiển thị Trường Y Dược & Chuyên ngành */}
                      <div className="col-md-6">
                        <label className="form-label fw-semibold small">
                          Trường Y Dược theo học
                        </label>
                        <select
                          className={`form-select ${errors.universityId ? "is-invalid" : ""}`}
                          value={formData.universityId}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              universityId: e.target.value,
                            })
                          }
                        >
                          <option value="">-- Chọn trường Y Dược theo học --</option>
                          {universities.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name}
                            </option>
                          ))}
                        </select>
                        {errors.universityId && (
                          <div className="invalid-feedback">
                            {errors.universityId}
                          </div>
                        )}
                      </div>

                      <div className="col-md-6">
                        <label className="form-label fw-semibold small">
                          Chuyên ngành đào tạo *
                        </label>
                        <select
                          className={`form-select ${errors.majorId ? "is-invalid" : ""}`}
                          value={formData.majorId}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              majorId: e.target.value,
                            })
                          }
                        >
                          <option value="">-- Chọn chuyên ngành đào tạo --</option>
                          {majors.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.nameVi || m.name || m.code}
                            </option>
                          ))}
                        </select>
                        {errors.majorId && (
                          <div className="invalid-feedback">
                            {errors.majorId}
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {/* Giới thiệu bản thân & Kinh nghiệm */}
                  <div className="col-12">
                    <label className="form-label fw-semibold small">
                      Giới thiệu bản thân & Kinh nghiệm lâm sàng *
                    </label>
                    <textarea
                      rows="4"
                      className={`form-control ${errors.bio ? "is-invalid" : ""}`}
                      placeholder="Mô tả quá trình học tập, kinh nghiệm thực tập lâm sàng tại các bệnh viện hoặc kỹ năng chăm sóc người cao tuổi..."
                      value={formData.bio}
                      onChange={(e) =>
                        setFormData({ ...formData, bio: e.target.value })
                      }
                    />
                    {errors.bio && (
                      <div className="invalid-feedback">{errors.bio}</div>
                    )}
                    <small className="text-muted">
                      Tối thiểu 20 ký tự để gia đình người cao tuổi an tâm tin
                      tưởng.
                    </small>
                  </div>
                </div>
              </div>
            </div>

            {/* Cột phải: Upload Thẻ Sinh Viên Y Dược (16:9 Dropzone) & Nộp hồ sơ */}
            <div className="col-lg-5">
              <div
                className="bg-white rounded-4 shadow-sm p-4 sticky-top"
                style={{ top: "90px" }}
              >
                <div className="d-flex align-items-center gap-2 mb-3">
                  <div
                    className="bg-warning-subtle text-warning-emphasis rounded-circle p-2 d-flex align-items-center justify-content-center"
                    style={{ width: 36, height: 36 }}
                  >
                    <i className="ti ti-certificate fs-5"></i>
                  </div>
                  <div>
                    <h5 className="fw-bold mb-0 text-dark">
                      3. Thẻ Sinh Viên Y Dược / Bằng Tốt Nghiệp
                    </h5>
                    <small className="text-muted">
                      Tải lên hình ảnh rõ nét để Ban Quản Trị đối soát
                    </small>
                  </div>
                </div>

                {/* Khu vực Upload thẻ sinh viên dạng khung chữ nhật 16:9 chuyên nghiệp */}
                <div className="mb-4">
                  <label className="form-label fw-semibold small text-dark d-flex align-items-center gap-1">
                    <i className="ti ti-photo me-1 text-primary"></i> Ảnh Thẻ
                    Sinh Viên / Chứng Chỉ Hành Nghề *
                  </label>

                  {studentCardPreview ? (
                    <div className="position-relative border rounded-3 overflow-hidden bg-light shadow-sm">
                      <div
                        className="ratio ratio-16x9"
                        style={{ maxHeight: "200px" }}
                      >
                        <img
                          src={studentCardPreview}
                          alt="Thẻ sinh viên / Bằng cấp xem trước"
                          className="w-100 h-100 object-fit-cover"
                        />
                      </div>
                      <div className="position-absolute bottom-0 start-0 end-0 p-2 bg-dark bg-opacity-75 d-flex justify-content-between align-items-center">
                        <span className="text-white small text-truncate pe-2">
                          {studentCardFile
                            ? studentCardFile.name
                            : (formData.professionalTarget === "Hộ lý chuyên"
                              ? "Bằng cấp / Chứng chỉ y tế đã lưu"
                              : "Thẻ sinh viên đã lưu")}
                        </span>
                        <div className="d-flex gap-1">
                          <label
                            className="btn btn-sm btn-light py-0 px-2 rounded-pill small mb-0 cursor-pointer"
                            style={{ cursor: "pointer" }}
                          >
                            <i className="ti ti-reload me-1"></i> Đổi ảnh
                            <input
                              type="file"
                              accept="image/*"
                              className="d-none"
                              onChange={handleStudentCardChange}
                            />
                          </label>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger py-0 px-2 rounded-pill small"
                            onClick={() => {
                              setStudentCardFile(null);
                              setStudentCardPreview("");
                            }}
                          >
                            <i className="ti ti-trash"></i>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`border-2 border-dashed rounded-3 p-4 text-center d-flex flex-column align-items-center justify-content-center bg-light w-100 transition-all ${
                        errors.studentCard
                          ? "border-danger bg-danger-subtle"
                          : "border-secondary-subtle"
                      }`}
                      style={{ minHeight: "190px" }}
                    >
                      <div className="bg-white rounded-circle p-3 shadow-sm mb-2 text-secondary">
                        <i className="ti ti-photo-x fs-2"></i>
                      </div>
                      <span className="fw-bold text-dark small mb-1">
                        Chưa có ảnh nào
                      </span>
                      <small
                        className="text-muted d-block mb-3"
                        style={{ fontSize: "11px" }}
                      >
                        {formData.professionalTarget === "Hộ lý chuyên"
                          ? "Chưa có ảnh Bằng tốt nghiệp hoặc Chứng chỉ hành nghề y tế"
                          : "Chưa có ảnh Thẻ sinh viên Y Dược. Vui lòng tải ảnh rõ nét MSSV và Trường."}
                      </small>
                      <label
                        className="btn btn-sm btn-primary rounded-pill px-4 fw-semibold shadow-sm cursor-pointer mb-0"
                        style={{ cursor: "pointer" }}
                      >
                        <i className="ti ti-upload me-1"></i> Tải ảnh lên ngay
                        <input
                          type="file"
                          accept="image/*"
                          className="d-none"
                          onChange={handleStudentCardChange}
                        />
                      </label>
                    </div>
                  )}

                  {errors.studentCard && (
                    <div className="text-danger small mt-2">
                      {errors.studentCard}
                    </div>
                  )}
                </div>

                {/* Cam kết tiêu chuẩn y tế */}
                <div className="p-3 bg-light rounded-3 mb-4 border">
                  <div className="d-flex align-items-start gap-2">
                    <i className="ti ti-shield-check text-success fs-5 mt-1"></i>
                    <div>
                      <strong className="text-dark small d-block mb-1">
                        Cam Kết Quy Chuẩn Đạo Đức Y Khoa
                      </strong>
                      <p
                        className="text-muted small mb-0"
                        style={{ fontSize: "12px" }}
                      >
                        Bằng việc nộp hồ sơ, bạn cam kết tuân thủ 100% quy trình
                        SOP chăm sóc người cao tuổi, không nhận hoa hồng ngoài
                        ứng dụng và thực hiện đúng thời lượng ca trực.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Nút Submit */}
                <button
                  type="submit"
                  className="btn btn-primary w-100 py-3 rounded-pill fw-bold shadow d-flex align-items-center justify-content-center gap-2"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm"
                        role="status"
                        aria-hidden="true"
                      ></span>
                      <span>Đang lưu thông tin...</span>
                    </>
                  ) : (
                    <>
                      <i className="ti ti-device-floppy"></i>
                      <span>
                        {verifiedIdentity.isVerified
                          ? "Lưu thông tin"
                          : "Lưu & Gửi Hồ Sơ Chuyên Môn Y Dược"}
                      </span>
                    </>
                  )}
                </button>

                <p
                  className="text-muted small text-center mt-3 mb-0"
                  style={{ fontSize: "12px" }}
                >
                  <i className="ti ti-lock text-success me-1"></i>
                  Hồ sơ được mã hóa và bảo mật nghiêm ngặt theo chuẩn Bộ Y Tế.
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* Modal Quét CCCD 2 mặt & Liveness */}
      <CccdDualScannerModal
        isOpen={showScannerModal}
        onClose={() => setShowScannerModal(false)}
        initialRole={
          verifiedIdentity?.contractType ||
          user?.groupType ||
          (user?.email &&
            localStorage.getItem(`caregiv_group_type_${user.email}`)) ||
          localStorage.getItem("caregiv_group_type") ||
          "STUDENT"
        }
        onVerificationSuccess={() => {
          loadAllData();
          setShowScannerModal(false);
        }}
      />
    </div>
  );
}

export default CaregiverEkyc;
