import React, { useState, useEffect } from "react";
import toast from "../../utils/toast";
import { trainingService } from "../../services/trainingService";
import { BadgeSvgIcon } from "../../components/shared/BadgeSvgIcon";
import { AdminSearchFilterBar } from "../../components/shared/AdminSearchFilterBar";
import { Pagination } from "../../components/shared/Pagination";

export function AdminTraining() {
  const [activeTab, setActiveTab] = useState("lessons"); // 'lessons' | 'questions' | 'badges'
  const [loading, setLoading] = useState(false);

  // Lessons State
  const [lessons, setLessons] = useState([]);
  const [lessonSearch, setLessonSearch] = useState("");
  const [lessonCategoryFilter, setLessonCategoryFilter] = useState("");
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [uploadingLessonFile, setUploadingLessonFile] = useState(false);
  const [lessonForm, setLessonForm] = useState({
    title: "",
    category: "SOP_ETHICS",
    badgeTarget: "SOP_ETHICS",
    videoUrl: "",
    fileName: "",
    durationMinutes: 15,
    sortOrder: 1,
    isMandatory: true,
    description: "",
    transcript: "",
  });

  // Questions State
  const [questions, setQuestions] = useState([]);
  const [questionSearch, setQuestionSearch] = useState("");
  const [questionBadgeFilter, setQuestionBadgeFilter] = useState("");
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [questionForm, setQuestionForm] = useState({
    badgeTarget: "SOP_ETHICS",
    questionText: "",
    optionA: "",
    optionB: "",
    optionC: "",
    optionD: "",
    correctOption: "A",
    explanation: "",
    difficulty: "MEDIUM",
    sortOrder: 1,
  });

  // Fetch all counts concurrently on initial mount
  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (activeTab === "lessons") {
      loadLessons();
    } else if (activeTab === "questions") {
      loadQuestions();
    }
  }, [activeTab, lessonCategoryFilter, questionBadgeFilter]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [lData, qData] = await Promise.all([
        trainingService.adminGetLessons("").catch(() => []),
        trainingService.adminGetQuestions("").catch(() => []),
      ]);
      setLessons(Array.isArray(lData) ? lData : []);
      setQuestions(Array.isArray(qData) ? qData : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadLessons = async () => {
    setLoading(true);
    try {
      const data = await trainingService.adminGetLessons(lessonCategoryFilter);
      setLessons(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      toast.error("Không thể tải danh sách bài giảng.");
    } finally {
      setLoading(false);
    }
  };

  const loadQuestions = async () => {
    setLoading(true);
    try {
      const data = await trainingService.adminGetQuestions(questionBadgeFilter);
      setQuestions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      toast.error("Không thể tải ngân hàng câu hỏi.");
    } finally {
      setLoading(false);
    }
  };

  // --- LESSON HANDLERS ---
  const handleOpenLessonModal = (lesson = null) => {
    if (lesson) {
      setEditingLesson(lesson);
      setLessonForm({
        title: lesson.title || "",
        category: lesson.category || "SOP_ETHICS",
        badgeTarget: lesson.badgeTarget || "SOP_ETHICS",
        videoUrl: lesson.videoUrl || "",
        fileName:
          lesson.fileName ||
          (lesson.videoUrl ? lesson.videoUrl.split("/").pop() : ""),
        durationMinutes: lesson.durationMinutes || 15,
        sortOrder: lesson.sortOrder || 1,
        isMandatory: lesson.isMandatory !== false,
        description: lesson.description || "",
        transcript: lesson.transcript || "",
      });
    } else {
      setEditingLesson(null);
      setLessonForm({
        title: "",
        category: "SOP_ETHICS",
        badgeTarget: "SOP_ETHICS",
        videoUrl: "",
        fileName: "",
        durationMinutes: 15,
        sortOrder: lessons.length + 1,
        isMandatory: true,
        description: "",
        transcript: "",
      });
    }
    setLessonModalOpen(true);
  };

  const handleLessonFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      setUploadingLessonFile(true);
      const formData = new FormData();
      formData.append("file", file);
      const res = await api.upload("/api/upload", formData);
      setLessonForm((prev) => ({
        ...prev,
        videoUrl: res.url,
        fileName: res.fileName || file.name,
      }));
      toast.success(`Đã chọn và tải lên tệp: ${file.name}`, { duration: 1500 });
    } catch (err) {
      const blobUrl = URL.createObjectURL(file);
      setLessonForm((prev) => ({
        ...prev,
        videoUrl: blobUrl,
        fileName: file.name,
      }));
      toast.success(`Đã chọn tệp: ${file.name}`, { duration: 1500 });
    } finally {
      setUploadingLessonFile(false);
      e.target.value = "";
    }
  };

  const handleSaveLesson = async (e) => {
    e.preventDefault();
    if (!lessonForm.title.trim()) {
      toast.error("Vui lòng nhập tiêu đề bài giảng.");
      return;
    }
    if (!lessonForm.fileName && !lessonForm.videoUrl.trim()) {
      toast.error("Vui lòng chọn hoặc tải lên tệp bài giảng.");
      return;
    }

    try {
      if (editingLesson) {
        await trainingService.adminUpdateLesson(editingLesson.id, lessonForm);
        toast.success("Cập nhật bài giảng thành công!", { duration: 1500 });
      } else {
        await trainingService.adminCreateLesson(lessonForm);
        toast.success("Thêm bài giảng mới thành công!", { duration: 1500 });
      }
      setLessonModalOpen(false);
      loadLessons();
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi lưu bài giảng.");
    }
  };

  const handleDeleteLesson = async (id) => {
    if (!window.confirm("Bạn có chắc muốn xóa bài giảng này?")) return;
    try {
      await trainingService.adminDeleteLesson(id);
      toast.success("Đã xóa bài giảng.", { duration: 1500 });
      loadLessons();
    } catch (err) {
      console.error(err);
      toast.error("Không thể xóa bài giảng.");
    }
  };

  // --- QUESTION HANDLERS ---
  const handleOpenQuestionModal = (question = null) => {
    if (question) {
      setEditingQuestion(question);
      setQuestionForm({
        badgeTarget: question.badgeTarget || "SOP_ETHICS",
        questionText: question.questionText || "",
        optionA: question.optionA || "",
        optionB: question.optionB || "",
        optionC: question.optionC || "",
        optionD: question.optionD || "",
        correctOption: question.correctOption || "A",
        explanation: question.explanation || "",
        difficulty: question.difficulty || "MEDIUM",
        targetAudience: question.targetAudience || "ALL",
        category: question.category || "BASIC_CARE",
        sortOrder: question.sortOrder || 1,
      });
    } else {
      setEditingQuestion(null);
      setQuestionForm({
        badgeTarget: "SOP_ETHICS",
        targetAudience: "ALL",
        category: "BASIC_CARE",
        difficulty: "MEDIUM",
        questionText: "",
        optionA: "",
        optionB: "",
        optionC: "",
        optionD: "",
        correctOption: "A",
        explanation: "",
        sortOrder: questions.length + 1,
      });
    }
    setQuestionModalOpen(true);
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    if (!questionForm.questionText.trim()) {
      toast.error("Vui lòng nhập nội dung câu hỏi.");
      return;
    }
    if (!questionForm.optionA.trim() || !questionForm.optionB.trim()) {
      toast.error("Vui lòng nhập ít nhất 2 đáp án A và B.");
      return;
    }

    try {
      if (editingQuestion) {
        await trainingService.adminUpdateQuestion(
          editingQuestion.id,
          questionForm,
        );
        toast.success("Cập nhật câu hỏi thành công!", { duration: 1500 });
      } else {
        await trainingService.adminCreateQuestion(questionForm);
        toast.success("Thêm câu hỏi mới thành công!", { duration: 1500 });
      }
      setQuestionModalOpen(false);
      loadQuestions();
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi lưu câu hỏi.");
    }
  };

  const handleDeleteQuestion = async (id) => {
    if (!window.confirm("Bạn có chắc muốn xóa câu hỏi này?")) return;
    try {
      await trainingService.adminDeleteQuestion(id);
      toast.success("Đã xóa câu hỏi.", { duration: 1500 });
      loadQuestions();
    } catch (err) {
      console.error(err);
      toast.error("Không thể xóa câu hỏi.");
    }
  };

  const getBadgeLabel = (target) => {
    switch (target) {
      case "SOP_ETHICS":
        return { text: "Chuẩn Đạo Đức & SOP", badge: "bg-primary" };
      case "COMPANIONSHIP":
        return { text: "Huy hiệu Đồng Hành", badge: "bg-info text-dark" };
      case "BEDRIDDEN_CARE":
        return { text: "Huy hiệu Liệt Giường (ADLs)", badge: "bg-danger" };
      case "CPR_FIRSTAID":
        return { text: "Huy hiệu Sơ Cứu CPR", badge: "bg-success" };
      default:
        return { text: target || "Đào tạo", badge: "bg-secondary" };
    }
  };

  // Pagination States
  const [lessonPage, setLessonPage] = useState(1);
  const [questionPage, setQuestionPage] = useState(1);
  const pageSize = 10;

  // Overview stats counts
  const totalLessons = lessons.length;
  const mandatoryLessons = lessons.filter((l) => l.isMandatory).length;
  const totalQuestions = questions.length;
  const totalBadges = 4;

  // Instant filter for lessons
  const filteredLessons = lessons.filter((l) => {
    if (lessonSearch.trim()) {
      const q = lessonSearch.trim().toLowerCase();
      const matchTitle = l.title && l.title.toLowerCase().includes(q);
      const matchDesc =
        l.description && l.description.toLowerCase().includes(q);
      if (!matchTitle && !matchDesc) return false;
    }
    return true;
  });

  const paginatedLessons = filteredLessons.slice(
    (lessonPage - 1) * pageSize,
    lessonPage * pageSize
  );

  // Instant filter for questions
  const filteredQuestions = questions.filter((q) => {
    if (questionSearch.trim()) {
      const kw = questionSearch.trim().toLowerCase();
      const matchText =
        q.questionText && q.questionText.toLowerCase().includes(kw);
      const matchExp =
        q.explanation && q.explanation.toLowerCase().includes(kw);
      if (!matchText && !matchExp) return false;
    }
    return true;
  });

  const paginatedQuestions = filteredQuestions.slice(
    (questionPage - 1) * pageSize,
    questionPage * pageSize
  );

  return (
    <div className="container-fluid py-3 px-4">
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-4 pb-2 border-bottom">
        <div>
          <h4 className="fw-bold mb-1 text-dark">
            <i className="ti ti-school me-2 text-primary"></i>
            Quản Lý Đào Tạo, Quiz & Hệ Thống Huy Hiệu Năng Lực
          </h4>
          <p className="text-muted small mb-0">
            Quản lý kho bài giảng video, ngân hàng câu hỏi kiểm tra nghiệp vụ
            SOP và cấp huy hiệu định danh năng lực tự động cho Hộ lý.
          </p>
        </div>
        <div className="d-flex gap-2 mt-2 mt-md-0">
          {activeTab === "lessons" && (
            <button
              className="btn btn-primary btn-sm rounded-pill px-3 shadow-sm d-flex align-items-center gap-1"
              onClick={() => handleOpenLessonModal()}
            >
              <i className="ti ti-plus"></i> Thêm Bài Giảng
            </button>
          )}
          {activeTab === "questions" && (
            <button
              className="btn btn-primary btn-sm rounded-pill px-3 shadow-sm d-flex align-items-center gap-1"
              onClick={() => handleOpenQuestionModal()}
            >
              <i className="ti ti-plus"></i> Thêm Câu Hỏi Quiz
            </button>
          )}
        </div>
      </div>

      {/* 4 Cards Hiển Thị Tổng Quan (Overview Stats - Chỉ hiển thị, không lọc) */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <div className="bg-white p-3 rounded-4 shadow-sm border border-light-subtle">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <div
                  className="text-secondary small fw-bold text-uppercase letter-spacing-1 mb-1"
                  style={{ fontSize: "11px" }}
                >
                  TỔNG BÀI GIẢNG VIDEO
                </div>
                <div className="fs-3 fw-bold text-dark">{totalLessons}</div>
              </div>
              <div
                className="rounded-3 d-flex align-items-center justify-content-center"
                style={{
                  width: "44px",
                  height: "44px",
                  backgroundColor: "#e0f2fe",
                  color: "#0284c7",
                }}
              >
                <i className="ti ti-video fs-4"></i>
              </div>
            </div>
          </div>
        </div>

        <div className="col-6 col-md-3">
          <div className="bg-white p-3 rounded-4 shadow-sm border border-light-subtle">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <div
                  className="text-secondary small fw-bold text-uppercase letter-spacing-1 mb-1"
                  style={{ fontSize: "11px" }}
                >
                  BÀI GIẢNG BẮT BUỘC (SOP)
                </div>
                <div className="fs-3 fw-bold text-danger">{mandatoryLessons}</div>
              </div>
              <div
                className="rounded-3 d-flex align-items-center justify-content-center"
                style={{
                  width: "44px",
                  height: "44px",
                  backgroundColor: "#fef2f2",
                  color: "#dc2626",
                }}
              >
                <i className="ti ti-alert-triangle fs-4"></i>
              </div>
            </div>
          </div>
        </div>

        <div className="col-6 col-md-3">
          <div className="bg-white p-3 rounded-4 shadow-sm border border-light-subtle">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <div
                  className="text-secondary small fw-bold text-uppercase letter-spacing-1 mb-1"
                  style={{ fontSize: "11px" }}
                >
                  CÂU HỎI TRẮC NGHIỆM
                </div>
                <div className="fs-3 fw-bold text-success">{totalQuestions}</div>
              </div>
              <div
                className="rounded-3 d-flex align-items-center justify-content-center"
                style={{
                  width: "44px",
                  height: "44px",
                  backgroundColor: "#ecfdf5",
                  color: "#059669",
                }}
              >
                <i className="ti ti-help fs-4"></i>
              </div>
            </div>
          </div>
        </div>

        <div className="col-6 col-md-3">
          <div className="bg-white p-3 rounded-4 shadow-sm border border-light-subtle">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <div
                  className="text-secondary small fw-bold text-uppercase letter-spacing-1 mb-1"
                  style={{ fontSize: "11px" }}
                >
                  HUY HIỆU NĂNG LỰC
                </div>
                <div className="fs-3 fw-bold text-warning">{totalBadges} Nhóm Chuẩn</div>
              </div>
              <div
                className="rounded-3 d-flex align-items-center justify-content-center"
                style={{
                  width: "44px",
                  height: "44px",
                  backgroundColor: "#fffbeb",
                  color: "#d97706",
                }}
              >
                <i className="ti ti-award fs-4"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <ul className="nav nav-pills mb-4 gap-2">
        <li className="nav-item">
          <button
            className={`nav-link rounded-pill px-4 ${activeTab === "lessons" ? "active" : "bg-light text-dark"}`}
            onClick={() => setActiveTab("lessons")}
          >
            <i className="ti ti-video me-2"></i> Kho Bài Giảng & Video (
            {lessons.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link rounded-pill px-4 ${activeTab === "questions" ? "active" : "bg-light text-dark"}`}
            onClick={() => setActiveTab("questions")}
          >
            <i className="ti ti-help me-2"></i> Ngân Hàng Câu Hỏi Trắc Nghiệm (
            {questions.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link rounded-pill px-4 ${activeTab === "badges" ? "active" : "bg-light text-dark"}`}
            onClick={() => setActiveTab("badges")}
          >
            <i className="ti ti-award me-2"></i> Hệ Thống Huy Hiệu Định Danh
          </button>
        </li>
      </ul>

      {/* TAB 1: LESSONS */}
      {activeTab === "lessons" && (
        <>
          <AdminSearchFilterBar
            placeholder="Tìm bài học theo tiêu đề, mô tả..."
            searchValue={lessonSearch}
            onSearchChange={(val) => {
              setLessonSearch(val);
              setLessonPage(1);
            }}
            filters={[
              {
                value: lessonCategoryFilter,
                onChange: (val) => {
                  setLessonCategoryFilter(val);
                  setLessonPage(1);
                },
                minWidth: "200px",
                options: [
                  { value: "", label: "Tất cả chuyên mục" },
                  { value: "SOP_ETHICS", label: "Quy tắc ứng xử & SOP" },
                  { value: "COMPANIONSHIP", label: "Kỹ năng Đồng hành" },
                  { value: "BEDRIDDEN_CARE", label: "Chăm sóc người nằm liệt" },
                  { value: "CPR_FIRSTAID", label: "Sơ cấp cứu CPR" },
                ],
              },
            ]}
            extraRight={
              <span className="small text-muted d-none d-sm-inline">
                Hiển thị: <strong>{filteredLessons.length}</strong> bài giảng
              </span>
            }
          />

          <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
            <div className="card-header bg-white py-3 px-4 border-0 d-flex align-items-center justify-content-between">
              <h6 className="fw-bold mb-0 text-dark">
                Danh sách bài học nghiệp vụ & Video lâm sàng
              </h6>
            </div>

            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: "60px" }} className="text-center">
                      Thứ tự
                    </th>
                    <th>Tiêu Đề Bài Giảng</th>
                    <th>Phân Nhóm & Huy Hiệu</th>
                    <th>Thời Lượng</th>
                    <th>Bắt Buộc</th>
                    <th>Video Demo</th>
                    <th className="text-end pe-4">Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="text-center py-4 text-muted">
                        Đang tải danh sách bài giảng...
                      </td>
                    </tr>
                  ) : filteredLessons.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="text-center py-5 text-muted">
                        <i className="ti ti-folder-off fs-1 d-block mb-2 text-secondary"></i>
                        Không tìm thấy bài giảng nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    paginatedLessons.map((lesson) => {
                      const badgeInfo = getBadgeLabel(lesson.badgeTarget);
                      return (
                        <tr key={lesson.id}>
                          <td className="text-center fw-bold text-muted">
                            #{lesson.sortOrder}
                          </td>
                          <td>
                            <div className="fw-bold text-dark">
                              {lesson.title}
                            </div>
                            <div
                              className="small text-muted text-truncate"
                              style={{ maxWidth: "350px" }}
                            >
                              {lesson.description || "Chưa có mô tả tóm tắt."}
                            </div>
                          </td>
                          <td>
                            <span
                              className={`badge ${badgeInfo.badge} rounded-pill px-3 py-1`}
                            >
                              {badgeInfo.text}
                            </span>
                          </td>
                          <td>
                            <span className="badge bg-light text-dark rounded-pill border">
                              <i className="ti ti-clock me-1 text-primary"></i>
                              {lesson.durationMinutes || 15} phút
                            </span>
                          </td>
                          <td>
                            {lesson.isMandatory ? (
                              <span className="badge bg-danger-subtle text-danger rounded-pill px-2">
                                Bắt buộc
                              </span>
                            ) : (
                              <span className="badge bg-light text-muted rounded-pill px-2 border">
                                Tự chọn
                              </span>
                            )}
                          </td>
                          <td>
                            <a
                              href={lesson.videoUrl || "#"}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-sm btn-outline-primary rounded-pill px-2.5 py-1 small text-truncate d-inline-flex align-items-center"
                              style={{ maxWidth: "200px" }}
                              title={
                                lesson.fileName ||
                                (lesson.videoUrl
                                  ? lesson.videoUrl.split("/").pop()
                                  : "Tệp bài giảng")
                              }
                            >
                              <i className="ti ti-file-text me-1"></i>
                              <span className="text-truncate">
                                {lesson.fileName ||
                                  (lesson.videoUrl
                                    ? lesson.videoUrl.split("/").pop()
                                    : "Tệp bài giảng")}
                              </span>
                            </a>
                          </td>
                          <td className="text-end pe-4">
                            <button
                              className="btn btn-sm btn-outline-primary rounded-circle me-1"
                              style={{
                                width: "32px",
                                height: "32px",
                                padding: 0,
                              }}
                              onClick={() => handleOpenLessonModal(lesson)}
                              title="Sửa bài giảng"
                            >
                              <i className="ti ti-edit"></i>
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger rounded-circle"
                              style={{
                                width: "32px",
                                height: "32px",
                                padding: 0,
                              }}
                              onClick={() => handleDeleteLesson(lesson.id)}
                              title="Xóa bài giảng"
                            >
                              <i className="ti ti-trash"></i>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Phân trang bài giảng */}
            <div className="card-footer bg-white border-0 py-3">
              <Pagination
                currentPage={lessonPage}
                totalItems={filteredLessons.length}
                pageSize={pageSize}
                onPageChange={setLessonPage}
              />
            </div>
          </div>
        </>
      )}

      {/* TAB 2: QUESTIONS */}
      {activeTab === "questions" && (
        <>
          <AdminSearchFilterBar
            placeholder="Tìm câu hỏi theo nội dung, giải thích..."
            searchValue={questionSearch}
            onSearchChange={(val) => {
              setQuestionSearch(val);
              setQuestionPage(1);
            }}
            filters={[
              {
                value: questionBadgeFilter,
                onChange: (val) => {
                  setQuestionBadgeFilter(val);
                  setQuestionPage(1);
                },
                minWidth: "220px",
                options: [
                  { value: "", label: "Tất cả bài thi & Huy hiệu" },
                  { value: "SOP_ETHICS", label: "Sát hạch SOP & Đạo đức" },
                  { value: "COMPANIONSHIP", label: "Huy hiệu Đồng Hành" },
                  {
                    value: "BEDRIDDEN_CARE",
                    label: "Huy hiệu Liệt Giường (ADLs)",
                  },
                  { value: "CPR_FIRSTAID", label: "Huy hiệu Sơ Cứu CPR" },
                ],
              },
            ]}
            extraRight={
              <span className="small text-muted d-none d-sm-inline">
                Hiển thị: <strong>{filteredQuestions.length}</strong> câu hỏi
              </span>
            }
          />

          <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
            <div className="card-header bg-white py-3 px-4 border-0 d-flex align-items-center justify-content-between">
              <h6 className="fw-bold mb-0 text-dark">
                Ngân Hàng Câu Hỏi Trắc Nghiệm Nghiệp Vụ
              </h6>
            </div>

            <div className="p-3">
              {loading ? (
                <div className="text-center py-5 text-muted">
                  Đang tải câu hỏi...
                </div>
              ) : filteredQuestions.length === 0 ? (
                <div className="text-center py-5 text-muted">
                  <i className="ti ti-help-off fs-1 d-block mb-2 text-secondary"></i>
                  Không tìm thấy câu hỏi nào phù hợp.
                </div>
              ) : (
                <div className="row g-3">
                  {paginatedQuestions.map((q, idx) => {
                    const badgeInfo = getBadgeLabel(q.badgeTarget);
                    return (
                      <div key={q.id} className="col-12 col-lg-6">
                        <div className="card h-100 border border-light-subtle rounded-3 p-3 shadow-none bg-light bg-opacity-25">
                          <div className="d-flex justify-content-between align-items-start mb-2">
                            <span
                              className={`badge ${badgeInfo.badge} rounded-pill px-2 py-1 small`}
                            >
                              {badgeInfo.text}
                            </span>
                            <div className="d-flex gap-1">
                              <button
                                className="btn btn-sm btn-light border rounded-circle"
                                style={{
                                  width: "28px",
                                  height: "28px",
                                  padding: 0,
                                }}
                                onClick={() => handleOpenQuestionModal(q)}
                              >
                                <i className="ti ti-pencil small"></i>
                              </button>
                              <button
                                className="btn btn-sm btn-light border text-danger rounded-circle"
                                style={{
                                  width: "28px",
                                  height: "28px",
                                  padding: 0,
                                }}
                                onClick={() => handleDeleteQuestion(q.id)}
                              >
                                <i className="ti ti-trash small"></i>
                              </button>
                            </div>
                          </div>

                          <div className="fw-semibold text-dark mb-2">
                            Câu {(questionPage - 1) * pageSize + idx + 1}: {q.questionText}
                          </div>

                          <div className="small mb-3">
                            <div
                              className={`p-1 px-2 rounded mb-1 ${q.correctOption === "A" ? "bg-success bg-opacity-10 text-success fw-bold border border-success-subtle" : "text-muted"}`}
                            >
                              A. {q.optionA}
                            </div>
                            <div
                              className={`p-1 px-2 rounded mb-1 ${q.correctOption === "B" ? "bg-success bg-opacity-10 text-success fw-bold border border-success-subtle" : "text-muted"}`}
                            >
                              B. {q.optionB}
                            </div>
                            {q.optionC && (
                              <div
                                className={`p-1 px-2 rounded mb-1 ${q.correctOption === "C" ? "bg-success bg-opacity-10 text-success fw-bold border border-success-subtle" : "text-muted"}`}
                              >
                                C. {q.optionC}
                              </div>
                            )}
                            {q.optionD && (
                              <div
                                className={`p-1 px-2 rounded mb-1 ${q.correctOption === "D" ? "bg-success bg-opacity-10 text-success fw-bold border border-success-subtle" : "text-muted"}`}
                              >
                                D. {q.optionD}
                              </div>
                            )}
                          </div>

                          {q.explanation && (
                            <div className="small text-muted bg-white p-2 rounded border border-light-subtle">
                              <i className="ti ti-bulb text-warning me-1"></i>
                              <strong>Giải thích:</strong> {q.explanation}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Phân trang câu hỏi */}
              <div className="mt-3">
                <Pagination
                  currentPage={questionPage}
                  totalItems={filteredQuestions.length}
                  pageSize={pageSize}
                  onPageChange={setQuestionPage}
                />
              </div>
            </div>
          </div>
        </>
      )}

      {/* TAB 3: SKILL BADGES OVERVIEW (TRUE VECTOR SVG) */}
      {activeTab === "badges" && (
        <div className="row g-4">
          <div className="col-12 col-md-6 col-lg-4">
            <div className="card h-100 border-0 shadow-sm rounded-4 p-4 text-center">
              <div
                className="rounded-circle bg-primary bg-opacity-10 text-primary mx-auto mb-3 d-flex align-items-center justify-content-center shadow-xs"
                style={{ width: "64px", height: "64px" }}
              >
                <BadgeSvgIcon code="SOP_ETHICS" size={36} />
              </div>
              <h5 className="fw-bold text-dark">SOP Ethics</h5>
              <span className="badge bg-primary rounded-pill mb-3">
                Bắt buộc kích hoạt
              </span>
              <p className="small text-muted mb-3">
                Quy tắc ứng xử, trung thực bảo vệ tài sản thân chủ, bảo mật
                thông tin và tuân thủ quy trình chấm công GPS Geofence.
              </p>
              <div className="mt-auto pt-3 border-top small text-secondary">
                Điều kiện: Đạt ≥ 80% bài kiểm tra SOP
              </div>
            </div>
          </div>

          <div className="col-12 col-md-6 col-lg-4">
            <div className="card h-100 border-0 shadow-sm rounded-4 p-4 text-center">
              <div
                className="rounded-circle bg-info bg-opacity-10 text-info mx-auto mb-3 d-flex align-items-center justify-content-center shadow-xs"
                style={{ width: "64px", height: "64px" }}
              >
                <BadgeSvgIcon code="COMPANIONSHIP" size={36} />
              </div>
              <h5 className="fw-bold text-dark">Huy Hiệu Đồng Hành</h5>
              <span className="badge bg-info text-dark rounded-pill mb-3">
                Sinh viên Y Dược
              </span>
              <p className="small text-muted mb-3">
                Giao tiếp thấu cảm, tâm lý người già, nhắc uống thuốc, cùng tập
                dưỡng sinh và dạo bộ an toàn.
              </p>
              <div className="mt-auto pt-3 border-top small text-secondary">
                Dành cho SV Y Dược Năm 1 & 2 sau khi vượt qua bài thi Đồng hành.
              </div>
            </div>
          </div>

          <div className="col-12 col-md-6 col-lg-4">
            <div className="card h-100 border-0 shadow-sm rounded-4 p-4 text-center border border-danger-subtle">
              <div
                className="rounded-circle bg-danger bg-opacity-10 text-danger mx-auto mb-3 d-flex align-items-center justify-content-center shadow-xs"
                style={{ width: "64px", height: "64px" }}
              >
                <BadgeSvgIcon code="BEDRIDDEN_CARE" size={36} />
              </div>
              <h5 className="fw-bold text-dark">Huy Hiệu Liệt Giường</h5>
              <span className="badge bg-danger rounded-pill mb-3">
                ADLs Chuyên Nghiệp
              </span>
              <p className="small text-muted mb-3">
                Kỹ thuật xoay trở chống loét tỳ đè, thay tã bỉm tại giường, vệ
                sinh ống thông sonde, chăm sóc bệnh nhân tai biến.
              </p>
              <div className="mt-auto pt-3 border-top small text-danger fw-semibold">
                Chỉ cấp cho SV Điều dưỡng từ Năm 3 trở lên hoặc CCHN.
              </div>
            </div>
          </div>

          <div className="col-12 col-md-6 col-lg-4">
            <div className="card h-100 border-0 shadow-sm rounded-4 p-4 text-center">
              <div
                className="rounded-circle bg-success bg-opacity-10 text-success mx-auto mb-3 d-flex align-items-center justify-content-center shadow-xs"
                style={{ width: "64px", height: "64px" }}
              >
                <BadgeSvgIcon code="CPR_FIRSTAID" size={36} />
              </div>
              <h5 className="fw-bold text-dark">Sơ Cấp Cứu CPR</h5>
              <span className="badge bg-success rounded-pill mb-3">
                Cứu Sinh Khẩn Cấp
              </span>
              <p className="small text-muted mb-3">
                Thao tác ép tim ngoài lồng ngực, xử trí dị vật đường thở
                (Heimlich), xử lý ngất xỉu, đột quỵ và kích hoạt còi SOS.
              </p>
              <div className="mt-auto pt-3 border-top small text-secondary">
                Được cộng điểm uy tín & ưu tiên ghép ca chăm sóc cấp độ 3.
              </div>
            </div>
          </div>

          <div className="col-12 col-md-6 col-lg-4">
            <div className="card h-100 border-0 shadow-sm rounded-4 p-4 text-center">
              <div
                className="rounded-circle bg-warning bg-opacity-10 text-warning mx-auto mb-3 d-flex align-items-center justify-content-center shadow-xs"
                style={{ width: "64px", height: "64px" }}
              >
                <BadgeSvgIcon code="BASIC_ADL" size={36} />
              </div>
              <h5 className="fw-bold text-dark">Chăm Sóc Sinh Hoạt ADLs</h5>
              <span className="badge bg-warning text-dark rounded-pill mb-3">
                Sinh Hoạt Hàng Ngày
              </span>
              <p className="small text-muted mb-3">
                Hỗ trợ vệ sinh thân thể, tắm rửa an toàn, hỗ trợ ăn uống đúng tư thế,
                uống thuốc đúng giờ và di chuyển an toàn phòng ngừa té ngã.
              </p>
              <div className="mt-auto pt-3 border-top small text-secondary">
                Kỹ năng nền tảng cho mọi hộ lý chăm sóc người cao tuổi.
              </div>
            </div>
          </div>

          <div className="col-12 col-md-6 col-lg-4">
            <div className="card h-100 border-0 shadow-sm rounded-4 p-4 text-center">
              <div
                className="rounded-circle bg-teal bg-opacity-10 text-teal mx-auto mb-3 d-flex align-items-center justify-content-center shadow-xs"
                style={{ width: "64px", height: "64px", color: "#068075", backgroundColor: "rgba(6, 128, 117, 0.1)" }}
              >
                <BadgeSvgIcon code="VITAL_SIGNS_PRO" size={36} color="#068075" />
              </div>
              <h5 className="fw-bold text-dark">Theo Dõi Dấu Hiệu Sinh Tồn</h5>
              <span className="badge rounded-pill mb-3 text-white" style={{ backgroundColor: "#068075" }}>
                Kỹ Năng Lâm Sàng
              </span>
              <p className="small text-muted mb-3">
                Kỹ thuật đo huyết áp cơ/điện tử chuẩn xác, đo nồng độ SpO2, đo thân nhiệt,
                đếm mạch và lập biểu đồ sinh hiệu theo dõi cho bác sĩ gia đình.
              </p>
              <div className="mt-auto pt-3 border-top small text-secondary">
                Yêu cầu hoàn thành bài thực hành lâm sàng đo sinh hiệu.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COMPACT MODAL: LESSON EDIT/CREATE */}
      {lessonModalOpen && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered modal-md">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header py-2.5 px-3 border-0 border-bottom bg-light">
                <h6 className="modal-title fw-bold text-dark mb-0">
                  <i className="ti ti-video me-1.5 text-primary"></i>
                  {editingLesson
                    ? "Chỉnh Sửa Bài Giảng Video"
                    : "Thêm Bài Giảng Nghiệp Vụ"}
                </h6>
                <button
                  type="button"
                  className="btn-close btn-sm"
                  onClick={() => setLessonModalOpen(false)}
                ></button>
              </div>
              <form onSubmit={handleSaveLesson}>
                <div
                  className="modal-body p-6"
                  style={{ maxHeight: "75vh", overflowY: "auto" }}
                >
                  <div className="row g-2 mb-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Tiêu đề bài học *
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3"
                        placeholder="VD: Kỹ thuật xoay trở chống loét cho người già nằm liệt"
                        value={lessonForm.title}
                        onChange={(e) =>
                          setLessonForm({
                            ...lessonForm,
                            title: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Thời lượng (phút) *
                      </label>
                      <input
                        type="number"
                        min="1"
                        className="form-control form-control-sm rounded-3"
                        value={lessonForm.durationMinutes}
                        onChange={(e) =>
                          setLessonForm({
                            ...lessonForm,
                            durationMinutes: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="row g-2 mb-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Nhóm năng lực liên kết *
                      </label>
                      <select
                        className="form-select form-select-sm rounded-3"
                        value={lessonForm.badgeTarget}
                        onChange={(e) =>
                          setLessonForm({
                            ...lessonForm,
                            badgeTarget: e.target.value,
                            category: e.target.value,
                          })
                        }
                      >
                        <option value="SOP_ETHICS">Quy tắc ứng xử & SOP</option>
                        <option value="COMPANIONSHIP">Kỹ năng Đồng hành</option>
                        <option value="BEDRIDDEN_CARE">
                          Chăm sóc Liệt Giường (ADLs)
                        </option>
                        <option value="CPR_FIRSTAID">Sơ cấp cứu CPR</option>
                      </select>
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        <i className="ti ti-brand-youtube text-danger me-1"></i>
                        Đường dẫn URL
                      </label>
                      <input
                        type="url"
                        className="form-control form-control-sm rounded-3"
                        style={{ height: "45px" }}
                        placeholder="Dán link YouTube (VD: https://youtu.be/...)"
                        value={lessonForm.videoUrl}
                        onChange={(e) => {
                          const val = e.target.value;
                          setLessonForm((prev) => ({
                            ...prev,
                            videoUrl: val,
                            fileName:
                              prev.fileName ||
                              (val ? "Video YouTube/Trực Tuyến" : ""),
                          }));
                        }}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold mb-1">
                      <i className="ti ti-upload text-primary me-1"></i>
                      Hoặc Tải Lên Tệp Bài Giảng
                    </label>
                    <div className="d-flex align-items-center gap-1.5">
                      <label className="btn btn-sm btn-outline-primary rounded-3 px-3 py-1 cursor-pointer mb-0 flex-grow-1 text-truncate text-center">
                        <i className="ti ti-file-upload me-1"></i>
                        {uploadingLessonFile
                          ? "Đang tải..."
                          : lessonForm.fileName &&
                              !lessonForm.videoUrl?.startsWith("http")
                            ? lessonForm.fileName
                            : "Chọn tệp máy tính"}
                        <input
                          type="file"
                          accept="video/*,audio/*,.pdf,.doc,.docx,.ppt,.pptx"
                          className="d-none"
                          onChange={handleLessonFileUpload}
                          disabled={uploadingLessonFile}
                        />
                      </label>
                      {lessonForm.fileName && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger rounded-3 px-2 py-1"
                          onClick={() =>
                            setLessonForm((prev) => ({
                              ...prev,
                              fileName: "",
                              videoUrl: "",
                            }))
                          }
                          title="Xóa tệp/URL"
                        >
                          <i className="ti ti-trash"></i>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold mb-1">
                      Tóm tắt nội dung bài học
                    </label>
                    <textarea
                      rows="2"
                      className="form-control form-control-sm rounded-3"
                      placeholder="Mô tả ngắn gọn các kỹ năng và quy trình cần nhớ..."
                      value={lessonForm.description}
                      onChange={(e) =>
                        setLessonForm({
                          ...lessonForm,
                          description: e.target.value,
                        })
                      }
                    ></textarea>
                  </div>

                  <div className="form-check form-switch mt-2">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="isMandatoryCheck"
                      checked={lessonForm.isMandatory}
                      onChange={(e) =>
                        setLessonForm({
                          ...lessonForm,
                          isMandatory: e.target.checked,
                        })
                      }
                    />
                    <label
                      className="form-check-label small"
                      htmlFor="isMandatoryCheck"
                    >
                      Bắt buộc phải xem trước khi làm bài thi trắc nghiệm SOP
                    </label>
                  </div>
                </div>
                <div className="modal-footer py-2 px-3 border-0 border-top bg-light rounded-bottom-4">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setLessonModalOpen(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary rounded-pill px-4"
                  >
                    Lưu Bài Giảng
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* COMPACT MODAL: QUESTION EDIT/CREATE */}
      {questionModalOpen && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered modal-md">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header py-2.5 px-3 border-0 border-bottom bg-light">
                <h6 className="modal-title fw-bold text-dark mb-0">
                  <i className="ti ti-help me-1.5 text-primary"></i>
                  {editingQuestion
                    ? "Chỉnh Sửa Câu Hỏi Quiz"
                    : "Thêm Câu Hỏi Trắc Nghiệm"}
                </h6>
                <button
                  type="button"
                  className="btn-close btn-sm"
                  onClick={() => setQuestionModalOpen(false)}
                ></button>
              </div>
              <form onSubmit={handleSaveQuestion}>
                <div
                  className="modal-body p-3"
                  style={{ maxHeight: "75vh", overflowY: "auto" }}
                >
                  <div className="row g-2 mb-2.5">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Bộ câu hỏi bài thi *
                      </label>
                      <select
                        className="form-select form-select-sm rounded-3"
                        value={questionForm.badgeTarget}
                        onChange={(e) =>
                          setQuestionForm({
                            ...questionForm,
                            badgeTarget: e.target.value,
                          })
                        }
                      >
                        <option value="SOP_ETHICS">
                          Sát hạch Chuẩn Đạo Đức & SOP
                        </option>
                        <option value="COMPANIONSHIP">
                          Huy hiệu Đồng Hành
                        </option>
                        <option value="BEDRIDDEN_CARE">
                          Huy hiệu Liệt Giường (ADLs)
                        </option>
                        <option value="CPR_FIRSTAID">
                          Huy hiệu Sơ Cứu CPR
                        </option>
                      </select>
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Đáp án đúng *
                      </label>
                      <select
                        className="form-select form-select-sm rounded-3 fw-bold text-success"
                        value={questionForm.correctOption}
                        onChange={(e) =>
                          setQuestionForm({
                            ...questionForm,
                            correctOption: e.target.value,
                          })
                        }
                      >
                        <option value="A">Đáp án A</option>
                        <option value="B">Đáp án B</option>
                        <option value="C">Đáp án C</option>
                        <option value="D">Đáp án D</option>
                      </select>
                    </div>
                  </div>

                  <div className="row g-2 mb-2.5">
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold mb-1">
                        Nhóm đối tượng
                      </label>
                      <select
                        className="form-select form-select-sm rounded-3"
                        value={questionForm.targetAudience || "ALL"}
                        onChange={(e) =>
                          setQuestionForm({
                            ...questionForm,
                            targetAudience: e.target.value,
                          })
                        }
                      >
                        <option value="ALL">Tất cả Hộ lý</option>
                        <option value="STUDENT">Sinh viên Y Dược</option>
                        <option value="PROFESSIONAL">Điều dưỡng viên</option>
                      </select>
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold mb-1">
                        Chuyên môn / Danh mục
                      </label>
                      <select
                        className="form-select form-select-sm rounded-3"
                        value={questionForm.category || "BASIC_CARE"}
                        onChange={(e) =>
                          setQuestionForm({
                            ...questionForm,
                            category: e.target.value,
                          })
                        }
                      >
                        <option value="BASIC_CARE">Chăm sóc cơ bản</option>
                        <option value="BEDRIDDEN">Chăm sóc liệt giường</option>
                        <option value="MEDICAL_TECH">Kỹ thuật y tế</option>
                        <option value="ETHICS">Chuẩn đạo đức SOP</option>
                      </select>
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold mb-1">
                        Mức độ khó
                      </label>
                      <select
                        className="form-select form-select-sm rounded-3"
                        value={questionForm.difficulty || "MEDIUM"}
                        onChange={(e) =>
                          setQuestionForm({
                            ...questionForm,
                            difficulty: e.target.value,
                          })
                        }
                      >
                        <option value="EASY">Dễ (Cơ bản)</option>
                        <option value="MEDIUM">Trung bình</option>
                        <option value="HARD">Khó (Chuyên sâu)</option>
                      </select>
                    </div>
                  </div>

                  <div className="mb-2.5">
                    <label className="form-label small fw-bold mb-1">
                      Nội dung câu hỏi *
                    </label>
                    <textarea
                      rows="2"
                      className="form-control form-control-sm rounded-3"
                      placeholder="VD: Khi người già có dấu hiệu nghẹn sặc, bước đầu tiên cần làm là gì?"
                      value={questionForm.questionText}
                      onChange={(e) =>
                        setQuestionForm({
                          ...questionForm,
                          questionText: e.target.value,
                        })
                      }
                      required
                    ></textarea>
                  </div>

                  <div className="row g-2 mb-2">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold mb-1">
                        Đáp án A *
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3"
                        placeholder="Nội dung lựa chọn A"
                        value={questionForm.optionA}
                        onChange={(e) =>
                          setQuestionForm({
                            ...questionForm,
                            optionA: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold mb-1">
                        Đáp án B *
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3"
                        placeholder="Nội dung lựa chọn B"
                        value={questionForm.optionB}
                        onChange={(e) =>
                          setQuestionForm({
                            ...questionForm,
                            optionB: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="row g-2 mb-2.5">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold mb-1">
                        Đáp án C (tùy chọn)
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3"
                        placeholder="Lựa chọn C"
                        value={questionForm.optionC}
                        onChange={(e) =>
                          setQuestionForm({
                            ...questionForm,
                            optionC: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold mb-1">
                        Đáp án D (tùy chọn)
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm rounded-3"
                        placeholder="Lựa chọn D"
                        value={questionForm.optionD}
                        onChange={(e) =>
                          setQuestionForm({
                            ...questionForm,
                            optionD: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="mb-2">
                    <label className="form-label small fw-bold mb-1">
                      Giải thích đáp án
                    </label>
                    <textarea
                      rows="2"
                      className="form-control form-control-sm rounded-3"
                      placeholder="Giải thích lý do y khoa vì sao đáp án này chính xác..."
                      value={questionForm.explanation}
                      onChange={(e) =>
                        setQuestionForm({
                          ...questionForm,
                          explanation: e.target.value,
                        })
                      }
                    ></textarea>
                  </div>
                </div>
                <div className="modal-footer py-2 px-3 border-0 border-top bg-light rounded-bottom-4">
                  <button
                    type="button"
                    className="btn btn-sm btn-light rounded-pill px-3"
                    onClick={() => setQuestionModalOpen(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary rounded-pill px-4"
                  >
                    Lưu Câu Hỏi
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminTraining;
