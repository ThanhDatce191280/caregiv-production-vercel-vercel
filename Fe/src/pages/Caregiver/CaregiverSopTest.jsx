import React, { useState, useEffect } from 'react';
import toast from '../../utils/toast';
import { trainingService } from '../../services/trainingService';
import { BadgeSvgIcon } from '../../components/shared/BadgeSvgIcon';

export function CaregiverSopTest() {
  const [activeTab, setActiveTab] = useState('lessons'); // 'lessons' | 'exam' | 'badges'
  const [selectedTrack, setSelectedTrack] = useState('SOP_ETHICS'); // 'SOP_ETHICS' | 'COMPANIONSHIP' | 'BEDRIDDEN_CARE' | 'CPR_FIRSTAID'

  // Data State
  const [lessons, setLessons] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [badgeProgress, setBadgeProgress] = useState(null);
  const [loading, setLoading] = useState(false);

  // Active Video Modal
  const [playingVideo, setPlayingVideo] = useState(null);

  // Quiz State
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [quizResult, setQuizResult] = useState(null);

  const getEmbedUrl = (url) => {
    if (!url) return '';
    try {
      const trimmed = url.trim();
      const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
      const match = trimmed.match(regExp);
      if (match && match[2].length === 11) {
        return `https://www.youtube.com/embed/${match[2]}?autoplay=1&rel=0`;
      }
      if (trimmed.includes('youtube.com/embed/')) {
        return trimmed;
      }
      return trimmed;
    } catch {
      return url;
    }
  };

  useEffect(() => {
    loadBadgeProgress();
    loadLessons();
  }, []);

  useEffect(() => {
    if (activeTab === 'exam') {
      loadQuizForTrack(selectedTrack);
    }
  }, [activeTab, selectedTrack]);

  const loadBadgeProgress = async () => {
    try {
      const res = await trainingService.getBadgesAndProgress();
      if (res) setBadgeProgress(res);
    } catch (err) {
      console.warn('Could not load badge progress:', err);
    }
  };

  const loadLessons = async () => {
    setLoading(true);
    try {
      const data = await trainingService.getLessons();
      setLessons(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Lỗi tải bài học đào tạo:', err);
      setLessons([]);
    } finally {
      setLoading(false);
    }
  };

  const loadQuizForTrack = async (track) => {
    setLoading(true);
    setAnswers({});
    setSubmitted(false);
    setQuizResult(null);
    try {
      const data = await trainingService.getQuizQuestions(track);
      setQuestions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Lỗi tải câu hỏi bài thi:', err);
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAnswer = (qId, option) => {
    setAnswers((prev) => ({ ...prev, [qId]: option }));
  };

  const handleSubmitQuiz = async (e) => {
    e.preventDefault();
    if (Object.keys(answers).length < questions.length) {
      toast.warning('Vui lòng trả lời đầy đủ tất cả câu hỏi trước khi nộp bài!', { duration: 1500 });
      return;
    }

    setSubmitting(true);
    try {
      const res = await trainingService.submitQuiz(selectedTrack, answers);

      if (res) {
        setQuizResult(res);
        setSubmitted(true);
        if (res.passed) {
          toast.success(
            `Chúc mừng! Bạn đã đạt ${res.scorePercent}% và được cấp Huy hiệu ${res.awardedBadgeName || selectedTrack}!`,
            { duration: 2500 }
          );
          loadBadgeProgress();
        } else {
          toast.error(
            `Bạn đạt ${res.scorePercent}%. Theo chuẩn BR-CG01, cần đạt tối thiểu 85% để đạt chuẩn SOP. Hãy ôn lại bài giảng và thi lại nhé!`,
            { duration: 2500 }
          );
        }
      }
    } catch (err) {
      console.error(err);
      // Fallback local scoring
      let correct = 0;
      questions.forEach((q) => {
        if (answers[q.id] === q.correctOption) correct++;
      });
      const percent = Math.round((correct / questions.length) * 100);
      const passed = percent >= 85;
      setQuizResult({
        passed,
        scorePercent: percent,
        correctCount: correct,
        totalQuestions: questions.length,
        awardedBadgeCode: passed ? selectedTrack : null,
      });
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const tracks = [
    { code: 'SOP_ETHICS', name: 'Chuẩn Đạo Đức & SOP', icon: 'ti-shield-check', color: 'primary' },
    { code: 'COMPANIONSHIP', name: 'Huy Hiệu Đồng Hành', icon: 'ti-heart-handshake', color: 'info' },
    { code: 'BEDRIDDEN_CARE', name: 'Huy Hiệu Liệt Giường (ADLs)', icon: 'ti-bed', color: 'danger' },
    { code: 'CPR_FIRSTAID', name: 'Huy Hiệu Sơ Cấp Cứu CPR', icon: 'ti-first-aid-kit', color: 'success' },
  ];

  return (
    <div className="container-fluid py-3 px-4">
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-4 pb-2 border-bottom">
        <div>
          <h4 className="fw-bold mb-1 text-dark">
            <i className="ti ti-school me-2 text-primary"></i>
            Trung Tâm Đào Tạo & Hệ Thống Huy Hiệu Năng Lực
          </h4>
          <p className="text-muted small mb-0">
            Học các video tình huống thực tế, làm bài kiểm tra trắc nghiệm nâng bậc năng lực để mở khóa các phân khúc ca trực cao cấp.
          </p>
        </div>
      </div>

      {/* Top Badge Showcase */}
      {badgeProgress && (
        <div className="card border-0 shadow-sm rounded-4 mb-4 bg-primary bg-opacity-10 border border-primary-subtle">
          <div className="card-body p-3">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
              <div className="d-flex align-items-center gap-3">
                <div
                  className="rounded-circle bg-white text-primary d-flex align-items-center justify-content-center shadow-sm"
                  style={{ width: '54px', height: '54px', fontSize: '26px' }}
                >
                  <i className="ti ti-medal"></i>
                </div>
                <div>
                  <h6 className="fw-bold mb-0 text-dark">Hồ sơ Huy hiệu của bạn</h6>
                  <span className="small text-muted">
                    SOP Chuẩn: {badgeProgress.sopPassed ? <strong className="text-success">ĐÃ ĐẠT ({badgeProgress.sopScore}%)</strong> : <span className="text-warning">Chưa đạt</span>}
                  </span>
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2">
                {badgeProgress.badges?.map((b) => (
                  <div
                    key={b.id || b.skillCode}
                    className={`d-flex align-items-center gap-2 px-3 py-1.5 rounded-pill border ${b.unlocked
                        ? 'bg-white shadow-xs border-success text-success fw-bold'
                        : 'bg-light text-muted border-secondary-subtle opacity-75'
                      }`}
                  >
                    <BadgeSvgIcon code={b.skillCode} size={20} />
                    <span className="small">{b.skillName}</span>
                    {b.unlocked ? (
                      <span className="badge bg-success-subtle text-success p-1 rounded-circle">
                        <i className="ti ti-check small"></i>
                      </span>
                    ) : (
                      <i className="ti ti-lock text-muted small"></i>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <ul className="nav nav-pills mb-4 gap-2">
        <li className="nav-item">
          <button
            className={`nav-link rounded-pill px-4 ${activeTab === 'lessons' ? 'active' : 'bg-light text-dark'}`}
            onClick={() => setActiveTab('lessons')}
          >
            <i className="ti ti-player-play me-2"></i> 1. Kho Video Tình Huống Lâm Sàng ({lessons.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link rounded-pill px-4 ${activeTab === 'exam' ? 'active' : 'bg-light text-dark'}`}
            onClick={() => setActiveTab('exam')}
          >
            <i className="ti ti-help me-2"></i> 2. Làm Bài Thi Nâng Bậc & Mở Khóa Ca Trực
          </button>
        </li>
      </ul>

      {/* TAB 1: VIDEO LESSONS */}
      {activeTab === 'lessons' && (
        <div className="row g-4">
          {lessons.map((lesson) => (
            <div key={lesson.id} className="col-12 col-md-6 col-lg-6">
              <div className="card h-100 border-0 shadow-sm rounded-4 overflow-hidden d-flex flex-column">
                <div
                  className="position-relative bg-dark d-flex align-items-center justify-content-center"
                  style={{ height: '180px', cursor: 'pointer' }}
                  onClick={() => setPlayingVideo(lesson)}
                >
                  <img
                    src="https://images.unsplash.com/photo-1576765608535-5f04d1e3f289?w=600"
                    alt={lesson.title}
                    className="w-100 h-100 object-fit-cover opacity-75"
                  />
                  <div
                    className="position-absolute rounded-circle bg-primary text-white d-flex align-items-center justify-content-center shadow-lg"
                    style={{ width: '56px', height: '56px', fontSize: '24px' }}
                  >
                    <i className="ti ti-player-play-filled"></i>
                  </div>
                  <div className="position-absolute bottom-0 start-0 m-3">
                    <span className="badge bg-black bg-opacity-75 rounded-pill px-3 py-1">
                      <i className="ti ti-clock me-1 text-warning"></i> {lesson.durationMinutes || 15} phút
                    </span>
                  </div>
                </div>

                <div className="card-body p-4 d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-1 small">
                      {lesson.category}
                    </span>
                    {lesson.isMandatory && (
                      <span className="badge bg-danger-subtle text-danger rounded-pill px-2 small">
                        Bắt buộc thi
                      </span>
                    )}
                  </div>
                  <h6 className="fw-bold text-dark mb-2">{lesson.title}</h6>
                  <p className="small text-muted mb-4 flex-grow-1">{lesson.description}</p>

                  <div className="d-flex gap-2 pt-2 border-top">
                    <button
                      className="btn btn-outline-primary rounded-pill w-100 d-flex align-items-center justify-content-center gap-1"
                      onClick={() => setPlayingVideo(lesson)}
                    >
                      <i className="ti ti-player-play"></i> Học Video
                    </button>
                    <button
                      className="btn btn-primary rounded-pill w-100 d-flex align-items-center justify-content-center gap-1"
                      onClick={() => {
                        setSelectedTrack(lesson.badgeTarget || 'SOP_ETHICS');
                        setActiveTab('exam');
                      }}
                    >
                      <i className="ti ti-award"></i> Thi Huy Hiệu
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: EXAM */}
      {activeTab === 'exam' && (
        <div className="row g-4">
          {/* Left Column: Track Selector */}
          <div className="col-12 col-lg-4">
            <div className="card border-0 shadow-sm rounded-4 p-3 mb-4">
              <h6 className="fw-bold text-dark mb-3">
                <i className="ti ti-list-check me-2 text-primary"></i>
                Chọn Bài Thi Nâng Bậc
              </h6>
              <div className="d-flex flex-column gap-2">
                {tracks.map((t) => (
                  <button
                    key={t.code}
                    className={`btn text-start p-3 rounded-3 d-flex align-items-center justify-content-between border ${selectedTrack === t.code ? 'bg-primary text-white border-primary shadow-sm' : 'btn-light text-dark'}`}
                    onClick={() => setSelectedTrack(t.code)}
                  >
                    <div className="d-flex align-items-center gap-2">
                      <i className={`ti ${t.icon} fs-5`}></i>
                      <div>
                        <div className="fw-bold small">{t.name}</div>
                        <div className={`tiny ${selectedTrack === t.code ? 'text-white-50' : 'text-muted'}`}>
                          Đạt ≥ 80% để mở quyền
                        </div>
                      </div>
                    </div>
                    <i className="ti ti-chevron-right"></i>
                  </button>
                ))}
              </div>
            </div>

            <div className="card border-0 shadow-sm rounded-4 p-3 bg-light bg-opacity-50">
              <h6 className="fw-bold text-dark small mb-2">
                <i className="ti ti-info-circle text-info me-1"></i> Điều kiện Nhận Ca Trực:
              </h6>
              <ul className="small text-muted ps-3 mb-0">
                <li className="mb-2">
                  <strong>Sinh viên Năm 1 & 2:</strong> Sau khi đạt bài thi <em>Huy hiệu Đồng hành</em> sẽ được cấp quyền nhận ca trò chuyện, đi dạo, nhắc thuốc.
                </li>
                <li>
                  <strong>Huy hiệu Liệt Giường (ADLs):</strong> Chỉ mở cho SV Điều dưỡng Năm 3+ hoặc có CCHN Y tế sau khi đạt ≥ 80% bài sát hạch kỹ năng xoay trở.
                </li>
              </ul>
            </div>
          </div>

          {/* Right Column: Quiz Questions Form */}
          <div className="col-12 col-lg-8">
            <div className="card border-0 shadow-sm rounded-4 p-4">
              <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom">
                <div>
                  <h5 className="fw-bold text-dark mb-1">
                    Bài Sát Hạch: {tracks.find((t) => t.code === selectedTrack)?.name}
                  </h5>
                  <span className="small text-muted">
                    Gồm {questions.length} câu hỏi tình huống thực tế • Chuẩn đạt: 85%
                  </span>
                </div>
                <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2">
                  Đã trả lời: {Object.keys(answers).length}/{questions.length}
                </span>
              </div>

              {submitted && quizResult ? (
                <div className={`p-4 rounded-4 text-center mb-4 ${quizResult.passed ? 'bg-success bg-opacity-10 border border-success-subtle' : 'bg-danger bg-opacity-10 border border-danger-subtle'}`}>
                  <div
                    className={`rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center ${quizResult.passed ? 'bg-success text-white' : 'bg-danger text-white'}`}
                    style={{ width: '64px', height: '64px', fontSize: '32px' }}
                  >
                    <i className={`ti ${quizResult.passed ? 'ti-check' : 'ti-x'}`}></i>
                  </div>
                  <h4 className="fw-bold text-dark mb-1">
                    {quizResult.passed ? 'CHÚC MỪNG BẠN ĐÃ ĐẠT YÊU CẦU!' : 'BẠN CHƯA ĐẠT ĐIỂM CHUẨN'}
                  </h4>
                  <p className="lead mb-3">
                    Kết quả: <strong className={quizResult.passed ? 'text-success' : 'text-danger'}>{quizResult.scorePercent}%</strong> ({quizResult.correctCount}/{quizResult.totalQuestions} câu đúng)
                  </p>
                  {quizResult.passed && quizResult.awardedBadgeCode && (
                    <div className="alert alert-success d-inline-block rounded-pill px-4 py-2 mb-3">
                      <i className="ti ti-award me-2 fs-5"></i>
                      Hệ thống đã kích hoạt: <strong>{quizResult.awardedBadgeName || quizResult.awardedBadgeCode}</strong> vào hồ sơ của bạn!
                    </div>
                  )}
                  <div>
                    <button
                      className="btn btn-outline-primary rounded-pill px-4"
                      onClick={() => loadQuizForTrack(selectedTrack)}
                    >
                      <i className="ti ti-reload me-1"></i> Thi Lại Lần Nữa
                    </button>
                  </div>
                </div>
              ) : null}

              {loading ? (
                <div className="text-center py-5 text-muted">Đang tải bộ câu hỏi...</div>
              ) : (
                <form onSubmit={handleSubmitQuiz}>
                  <div className="d-flex flex-column gap-4">
                    {questions.map((q, idx) => (
                      <div key={q.id} className="p-3 rounded-3 border border-light-subtle bg-light bg-opacity-25">
                        <div className="fw-bold text-dark mb-3">
                          Câu {idx + 1}: {q.questionText}
                        </div>

                        <div className="d-flex flex-column gap-2">
                          {['A', 'B', 'C', 'D'].map((optKey) => {
                            const optText = q[`option${optKey}`];
                            if (!optText) return null;
                            const isSelected = answers[q.id] === optKey;
                            const isCorrect = submitted && q.correctOption === optKey;
                            const isWrongSelection = submitted && isSelected && !isCorrect;

                            return (
                              <label
                                key={optKey}
                                className={`d-flex align-items-center gap-3 p-3 rounded-3 border cursor-pointer transition-all ${isCorrect
                                    ? 'bg-success bg-opacity-10 border-success text-success fw-bold'
                                    : isWrongSelection
                                      ? 'bg-danger bg-opacity-10 border-danger text-danger'
                                      : isSelected
                                        ? 'bg-primary bg-opacity-10 border-primary text-primary fw-bold'
                                        : 'bg-white border-light-subtle text-dark'
                                  }`}
                                style={{ cursor: submitted ? 'default' : 'pointer' }}
                              >
                                <input
                                  type="radio"
                                  name={`question_${q.id}`}
                                  value={optKey}
                                  checked={isSelected}
                                  disabled={submitted}
                                  onChange={() => handleSelectAnswer(q.id, optKey)}
                                  className="form-check-input mt-0"
                                />
                                <div>
                                  <strong>{optKey}.</strong> {optText}
                                </div>
                              </label>
                            );
                          })}
                        </div>

                        {submitted && q.explanation && (
                          <div className="small text-muted mt-2 bg-white p-2 rounded border border-light-subtle">
                            <i className="ti ti-bulb text-warning me-1"></i>
                            <strong>Giải thích:</strong> {q.explanation}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {!submitted && (
                    <div className="mt-4 pt-3 border-top text-end">
                      <button
                        type="submit"
                        className="btn btn-primary rounded-pill px-5 py-2 fw-bold shadow-sm"
                        disabled={submitting}
                      >
                        {submitting ? 'Đang chấm điểm...' : 'Nộp Bài Thi & Nhận Huy Hiệu'}
                      </button>
                    </div>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIDEO POPUP MODAL VỚI YOUTUBE NHÚNG TRỰC TIẾP */}
      {playingVideo && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 1060 }}
          tabIndex="-1"
          role="dialog"
        >
          <div className="modal-dialog modal-dialog-centered modal-xl" style={{ maxWidth: '960px' }}>
            <div className="modal-content rounded-4 border-0 shadow-lg overflow-hidden bg-dark text-white">
              {/* Header */}
              <div className="modal-header border-bottom border-secondary py-3 px-4 d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center gap-2 overflow-hidden me-3">
                  <span className="badge bg-danger px-2.5 py-1 text-uppercase fw-bold">
                    <i className="ti ti-brand-youtube me-1"></i> Video Đào Tạo
                  </span>
                  <h6 className="modal-title fw-bold text-white text-truncate mb-0">
                    {playingVideo.title}
                  </h6>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  aria-label="Close"
                  onClick={() => setPlayingVideo(null)}
                ></button>
              </div>

              {/* Video Player Body */}
              <div
                className="modal-body p-0 bg-black position-relative"
                style={{ width: '100%', height: '520px', maxHeight: '70vh' }}
              >
                {playingVideo.videoUrl && (playingVideo.videoUrl.includes('youtube') || playingVideo.videoUrl.includes('youtu.be')) ? (
                  <iframe
                    src={getEmbedUrl(playingVideo.videoUrl)}
                    title={playingVideo.title}
                    className="w-100 h-100 border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                ) : (
                  <video
                    src={playingVideo.videoUrl}
                    controls
                    autoPlay
                    className="w-100 h-100"
                    style={{ objectFit: 'contain' }}
                  >
                    Trình duyệt của bạn không hỗ trợ thẻ video.
                  </video>
                )}
              </div>

              {/* Footer */}
              <div className="modal-footer border-top border-secondary py-3 px-4 d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center gap-2 text-white-50 small">
                  <i className="ti ti-clock text-warning"></i>
                  <span>Thời lượng: {playingVideo.durationMinutes || 15} phút</span>
                  <span className="mx-2">•</span>
                  <span>Bạn có thể xem trực tiếp video để nắm vững chuyên môn chăm sóc người cao tuổi.</span>
                </div>
                <div className="d-flex gap-2">
                  <a
                    href={playingVideo.videoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline-light btn-sm rounded-pill px-3"
                  >
                    <i className="ti ti-external-link me-1"></i> Mở trên YouTube
                  </a>
                  <button
                    className="btn btn-primary btn-sm rounded-pill px-4 fw-bold"
                    onClick={() => {
                      const target = playingVideo.badgeTarget || 'SOP_ETHICS';
                      setPlayingVideo(null);
                      setSelectedTrack(target);
                      setActiveTab('exam');
                    }}
                  >
                    <i className="ti ti-award me-1"></i> Thi Sát Hạch Ngay
                  </button>
                  <button
                    className="btn btn-secondary btn-sm rounded-pill px-3"
                    onClick={() => setPlayingVideo(null)}
                  >
                    Đóng
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CaregiverSopTest;
