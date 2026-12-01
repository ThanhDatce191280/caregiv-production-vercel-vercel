import React, { useState, useEffect, useRef } from "react";
import { sessionService } from "../../services/sessionService";
import toast from "../../utils/toast";

export function SessionChatModal({
  isOpen,
  onClose,
  sessionId,
  sessionCode,
  seniorName,
  userRole = "CUSTOMER", // "CUSTOMER" | "CAREGIVER"
  onViewDetails,
  onRebook,
}) {
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [chatData, setChatData] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen && sessionId) {
      loadChat();
      const interval = setInterval(loadChatSilently, 2500);
      return () => clearInterval(interval);
    }
  }, [isOpen, sessionId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadChat = async () => {
    try {
      setLoading(true);
      const res = await sessionService.getSessionMessages(sessionId);
      setChatData(res);
      setMessages(res?.messages || []);
    } catch (err) {
      console.warn("Could not load session chat:", err);
      toast.error(err.response?.data?.message || "Không thể tải tin nhắn trao đổi.");
    } finally {
      setLoading(false);
    }
  };

  const loadChatSilently = async () => {
    if (!sessionId) return;
    try {
      const res = await sessionService.getSessionMessages(sessionId);
      if (res?.messages) {
        setMessages(res.messages);
      }
    } catch {
      // silent
    }
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!inputText.trim() || sending) return;

    const textToSend = inputText.trim();
    setInputText("");

    try {
      setSending(true);
      const res = await sessionService.sendSessionMessage(sessionId, textToSend);
      if (res?.id) {
        setMessages((prev) => [...prev, res]);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Không thể gửi tin nhắn.");
      setInputText(textToSend);
    } finally {
      setSending(false);
    }
  };

  if (!isOpen) return null;

  const isCaregiver = userRole === "CAREGIVER";
  const partnerName = isCaregiver ? chatData?.customerName || "Gia đình khách hàng" : chatData?.caregiverName || "Hộ lý CareGiv";
  const partnerPhone = isCaregiver ? chatData?.customerPhone : chatData?.caregiverPhone;
  const isLocked = chatData?.isChatLocked || false;
  const isArchived = chatData?.isArchived || false;
  const daysSince = chatData?.daysSinceCompletion || 0;

  return (
    <div
      className="modal fade show d-block"
      tabIndex="-1"
      style={{ backgroundColor: "rgba(0, 0, 0, 0.65)", zIndex: 10550 }}
    >
      <div className="modal-dialog modal-dialog-centered modal-lg">
        <div className="modal-content rounded-4 border-0 shadow-lg overflow-hidden">
          {/* Header with Call Option */}
          <div className="modal-header bg-dark text-white p-3 border-0 d-flex justify-content-between align-items-center">
            <div className="d-flex align-items-center gap-2.5">
              <div
                className="rounded-circle bg-white text-dark d-flex align-items-center justify-content-center fw-bold shadow-sm"
                style={{ width: "42px", height: "42px", fontSize: "16px" }}
              >
                {partnerName.charAt(0).toUpperCase()}
              </div>
              <div>
                <h6 className="mb-0 fw-bold text-white d-flex align-items-center gap-1.5">
                  <span>{partnerName}</span>
                  <span className="badge bg-success-subtle text-success small py-0.5 px-2 rounded-pill" style={{ fontSize: "10px" }}>
                    {isCaregiver ? "Khách hàng" : "Hộ lý phụ trách"}
                  </span>
                </h6>
                <div className="text-white-50 small" style={{ fontSize: "11px" }}>
                  Ca #{chatData?.sessionCode || sessionCode} • Chăm sóc: <strong>{chatData?.seniorName || seniorName || "Cụ"}</strong>
                </div>
              </div>
            </div>

            <div className="d-flex align-items-center gap-2">
              {/* Direct Calling Button */}
              {partnerPhone ? (
                <a
                  href={`tel:${partnerPhone}`}
                  className="btn btn-sm btn-success rounded-pill px-3 py-1.5 fw-bold d-flex align-items-center gap-1.5 shadow-sm"
                  title="Gọi điện trực tiếp dặn dò thói quen ăn uống, uống thuốc của cụ"
                >
                  <i className="ti ti-phone-call fs-5"></i>
                  <span className="d-none d-sm-inline">Gọi trực tiếp</span>
                </a>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-light rounded-pill px-3 py-1.5"
                  disabled
                  title="Chưa có số điện thoại"
                >
                  <i className="ti ti-phone me-1"></i>Chưa có SĐT
                </button>
              )}

              <button
                type="button"
                className="btn-close btn-close-white"
                onClick={onClose}
              ></button>
            </div>
          </div>

          {/* Quick Notice Banner */}
          <div className="bg-light px-3 py-2 border-bottom d-flex align-items-center justify-content-between text-muted small">
            <div className="d-flex align-items-center gap-1.5">
              <i className="ti ti-shield-lock text-success fs-5"></i>
              <span>Kênh trao đổi chính thức trước &amp; trong ca làm việc (Dặn dò thói quen ăn uống, sinh hoạt).</span>
            </div>
            <span className="badge bg-secondary-subtle text-dark" style={{ fontSize: "10px" }}>
              Bảo mật CareGiv
            </span>
          </div>

          {/* Messages Body */}
          <div
            className="modal-body p-3 bg-white d-flex flex-column gap-2"
            style={{ height: "420px", overflowY: "auto" }}
          >
            {loading && messages.length === 0 ? (
              <div className="text-center my-auto py-5 text-muted">
                <span className="spinner-border spinner-border-sm me-2"></span>
                Đang tải tin nhắn trao đổi...
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center my-auto py-5 text-muted">
                <i className="ti ti-messages fs-1 text-secondary opacity-50 d-block mb-2"></i>
                <div className="fw-semibold">Chưa có tin nhắn nào trong ca trực này.</div>
                <small className="text-muted d-block mt-1">
                  Hai bên hãy gửi tin nhắn hoặc gọi điện trực tiếp để dặn dò chu đáo về thói quen ăn uống, giờ uống thuốc của cụ trước khi đến!
                </small>
              </div>
            ) : (
              messages.map((m, idx) => {
                const isMe = m.isMe;
                const timeStr = m.createdAt
                  ? new Date(m.createdAt).toLocaleTimeString("vi-VN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "";

                if (m.isSystem) {
                  return (
                    <div key={m.id || idx} className="text-center my-1">
                      <span className="badge bg-light text-muted border px-2.5 py-1 small rounded-pill">
                        {m.content} • {timeStr}
                      </span>
                    </div>
                  );
                }

                return (
                  <div
                    key={m.id || idx}
                    className={`d-flex flex-column ${
                      isMe ? "align-items-end" : "align-items-start"
                    }`}
                  >
                    <div className="d-flex align-items-end gap-1.5" style={{ maxWidth: "80%" }}>
                      {!isMe && (
                        <div
                          className="rounded-circle bg-secondary text-white small d-flex align-items-center justify-content-center flex-shrink-0"
                          style={{ width: "28px", height: "28px", fontSize: "11px" }}
                        >
                          {(m.senderName || "U").charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div
                        className={`p-2.5 rounded-3 ${
                          isMe
                            ? "bg-primary text-white"
                            : "bg-light text-dark border"
                        }`}
                        style={{
                          borderBottomRightRadius: isMe ? 0 : "8px",
                          borderBottomLeftRadius: !isMe ? 0 : "8px",
                          wordBreak: "break-word",
                        }}
                      >
                        {!isMe && (
                          <div
                            className="fw-bold mb-0.5 text-primary"
                            style={{ fontSize: "11px" }}
                          >
                            {m.senderName}
                          </div>
                        )}
                        <div style={{ fontSize: "13.5px", whiteSpace: "pre-wrap" }}>
                          {m.content}
                        </div>
                      </div>
                    </div>
                    <span
                      className="text-muted mt-0.5 px-1"
                      style={{ fontSize: "10px" }}
                    >
                      {timeStr}
                    </span>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Footer Area: Active vs Completed Modes */}
          <div className="modal-footer p-2.5 bg-light border-0 border-top d-flex flex-column align-items-stretch">
            {isLocked ? (
              // LOCKED MODE (COMPLETED OR CANCELLED)
              <div className="d-flex flex-column gap-2 w-100">
                <div className="alert alert-warning py-2 px-3 mb-0 rounded-3 small d-flex align-items-center gap-2">
                  <i className="ti ti-lock text-warning-emphasis fs-4 flex-shrink-0"></i>
                  <div>
                    <strong>Ca làm việc đã kết thúc. Tính năng nhắn tin tạm khóa để bảo vệ quyền riêng tư.</strong>
                    <div className="text-muted" style={{ fontSize: "11px" }}>
                      {isArchived
                        ? "Đoạn chat này đã được hệ thống lưu trữ vĩnh viễn (Archived) phục vụ kiểm định và đối soát khiếu nại."
                        : `Lịch sử trao đổi được giữ trong 7 ngày ở chế độ Chỉ đọc (Read-only) để xem lại (đã qua ${daysSince} ngày).`}
                    </div>
                  </div>
                </div>

                {/* 2 Clean Action Buttons as specified */}
                <div className="d-flex gap-2 w-100 mt-1">
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill flex-grow-1 py-2 fw-semibold d-flex align-items-center justify-content-center gap-1.5"
                    onClick={() => {
                      onClose();
                      if (onViewDetails) onViewDetails(sessionId);
                    }}
                  >
                    <i className="ti ti-file-text fs-5"></i>
                    <span>Xem chi tiết</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-success rounded-pill flex-grow-1 py-2 fw-bold text-white shadow-sm d-flex align-items-center justify-content-center gap-1.5"
                    style={{ backgroundColor: "#068075", borderColor: "#068075" }}
                    onClick={() => {
                      onClose();
                      if (onRebook) onRebook(sessionId, chatData?.caregiverId);
                    }}
                  >
                    <i className="ti ti-calendar-plus fs-5"></i>
                    <span>Đặt lại ca</span>
                  </button>
                </div>
              </div>
            ) : (
              // ACTIVE CHAT MODE: TYPING AND SENDING
              <form onSubmit={handleSend} className="d-flex gap-2 w-100 align-items-center">
                <input
                  type="text"
                  className="form-control rounded-pill px-3 py-2 border shadow-sm"
                  placeholder="Nhập tin nhắn dặn dò thói quen ăn uống, giờ uống thuốc của cụ..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={sending}
                  style={{ fontSize: "14px" }}
                />
                <button
                  type="submit"
                  className="btn btn-primary rounded-pill px-4 py-2 fw-bold shadow-sm d-flex align-items-center gap-1.5"
                  disabled={!inputText.trim() || sending}
                >
                  {sending ? (
                    <span className="spinner-border spinner-border-sm"></span>
                  ) : (
                    <>
                      <span>Gửi</span>
                      <i className="ti ti-send"></i>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default SessionChatModal;
