import React, { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import { triggerMascotCelebrate } from "../../utils/mascotEvents";
import "../../styles/mascot-buddy.css";

/**
 * CareGiv Mascot Assistant — Bé Gấu Hộ Lý Bắc Cực
 * Chuỗi hoạt cảnh chuẩn hóa tỷ lệ 1:1 (Chiều cao Bé Gấu luôn đồng nhất 115px):
 * 1. PEEKING (2.8s): Trồi lên nhanh, dứt khoát và dẻo dai (1.2s qua 5 bậc),
 *    dừng ở Frame 6 vẫy tay chào và hiển thị bóng thoại chào mừng (1.6s).
 * 2. WALKING (7.5s): Chuyển tiếp mượt không giật pixel, bước đi thực sự chậm rãi,
 *    lắc lư gấu waddle mềm mại từ mép dưới màn hình sang góc phải.
 * 3. INTO_BED (1.4s): Tiếp cận giường nhanh gọn, đặt bảng kẹp hồ sơ, trèo lên giường kéo chăn và ngủ say.
 * 4. IDLE: Nằm ngủ thư thái (Sleeping). Khi hover/click: thức dậy và đứng vẫy tay chào (Waking) + mở bóng thoại.
 * 5. CELEBRATING: Nhảy bật lên cao tại chỗ ăn mừng (Jumping) kèm hiệu ứng sao lấp lánh khi hoàn thành nhiệm vụ.
/**
 * Cờ cấu hình hiển thị Bé Gấu Mascot CareGiv
 * (Tạm thời ẩn theo yêu cầu người dùng; đổi thành true khi muốn kích hoạt lại)
 */
export const ENABLE_MASCOT = false;

export function MascotAssistant() {
  if (!ENABLE_MASCOT) {
    return null;
  }

  // Trạng thái vòng đời: 'peeking' | 'walking' | 'into_bed' | 'idle' | 'celebrating'
  const [mascotState, setMascotState] = useState("peeking");
  const [isAwake, setIsAwake] = useState(false);
  const [bubbleOpen, setBubbleOpen] = useState(false);
  const [celebrateInfo, setCelebrateInfo] = useState({
    title: "Hoan hô! 🎉",
    message: "Chúc mừng bạn đã hoàn thành nhiệm vụ!",
  });

  const navigate = useNavigate();
  const stateTimerRef = useRef(null);
  const sleepTimerRef = useRef(null);
  const celebrateTimerRef = useRef(null);

  // Bắt đầu chuỗi hoạt cảnh chào mừng ban đầu (Peeking -> Walking -> Into Bed -> Idle)
  const startIntroSequence = useCallback(() => {
    if (stateTimerRef.current) clearTimeout(stateTimerRef.current);
    if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    if (celebrateTimerRef.current) clearTimeout(celebrateTimerRef.current);

    // 1. Giai đoạn Peeking ở góc trái (Lúc đầu nhô lên chậm, sau đó trồi lên hơi nhanh: 1.8s + 1.8s đứng vẫy tay chào)
    setMascotState("peeking");
    setIsAwake(true);
    setBubbleOpen(false);

    // 2. Sau 3.6s peeking & chào mừng -> Chuyển êm ái sang đi bộ tự nhiên
    stateTimerRef.current = setTimeout(() => {
      setMascotState("walking");

      // 3. Sau 5.5s đi bộ tự nhiên qua màn hình -> Tiếp cận giường bệnh góc phải
      stateTimerRef.current = setTimeout(() => {
        setMascotState("into_bed");

        // 4. Sau 1.2s trèo nhanh lên giường kéo chăn nằm ngủ -> Chuyển sang Idle ngủ đúng khung hình
        stateTimerRef.current = setTimeout(() => {
          setMascotState("idle");
          setIsAwake(false);
        }, 1200);
      }, 5500);
    }, 3600);
  }, []);

  // Kích hoạt trạng thái nhảy ăn mừng (Jumping Celebration)
  const startCelebration = useCallback((message, title = "Hoan hô! 🎉") => {
    if (stateTimerRef.current) clearTimeout(stateTimerRef.current);
    if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    if (celebrateTimerRef.current) clearTimeout(celebrateTimerRef.current);

    setCelebrateInfo({
      title: title || "Hoan hô! 🎉",
      message: message || "Chúc mừng bạn đã hoàn thành nhiệm vụ!",
    });
    setMascotState("celebrating");
    setIsAwake(true);
    setBubbleOpen(false);

    // Nhảy ăn mừng trong 4.5 giây rồi nhanh nhẹn trèo vào giường ngủ lại
    celebrateTimerRef.current = setTimeout(() => {
      setMascotState("into_bed");
      celebrateTimerRef.current = setTimeout(() => {
        setMascotState("idle");
        setIsAwake(false);
      }, 1200);
    }, 4500);
  }, []);

  // Lắng nghe sự kiện toàn cục khi người dùng hoàn thành nhiệm vụ
  useEffect(() => {
    const handleCelebrateEvent = (e) => {
      const { message, title } = e.detail || {};
      startCelebration(message, title);
    };

    const handleReplayEvent = () => {
      startIntroSequence();
    };

    window.addEventListener("caregiv-mascot-celebrate", handleCelebrateEvent);
    window.addEventListener("caregiv-mascot-replay-intro", handleReplayEvent);

    return () => {
      window.removeEventListener(
        "caregiv-mascot-celebrate",
        handleCelebrateEvent
      );
      window.removeEventListener(
        "caregiv-mascot-replay-intro",
        handleReplayEvent
      );
    };
  }, [startCelebration, startIntroSequence]);

  // Khởi chạy hoạt cảnh Peeking khi mới truy cập trang
  useEffect(() => {
    startIntroSequence();

    return () => {
      if (stateTimerRef.current) clearTimeout(stateTimerRef.current);
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
      if (celebrateTimerRef.current) clearTimeout(celebrateTimerRef.current);
    };
  }, [startIntroSequence]);

  // Xử lý hover chuột khi mascot đang ở giường bệnh (Idle)
  const handleMouseEnter = () => {
    if (mascotState !== "idle") return;
    if (sleepTimerRef.current) {
      clearTimeout(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
    setIsAwake(true);
    setBubbleOpen(true);
  };

  const handleMouseLeave = () => {
    if (mascotState !== "idle") return;
    // Cho phép người dùng đọc thông tin 3.8s trước khi bé gấu quay lại giấc ngủ
    sleepTimerRef.current = setTimeout(() => {
      setIsAwake(false);
      setBubbleOpen(false);
    }, 3800);
  };

  const handleClickMascot = (e) => {
    e.stopPropagation();
    if (mascotState === "celebrating") {
      setMascotState("idle");
      setIsAwake(false);
      return;
    }

    if (mascotState !== "idle") return;

    if (sleepTimerRef.current) {
      clearTimeout(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
    setIsAwake(true);
    setBubbleOpen((prev) => !prev);
  };

  const handleNavigate = (path) => {
    navigate(path);
    setBubbleOpen(false);
    setIsAwake(false);
  };

  // Xác định class CSS cho Container và Sprite theo trạng thái
  const containerClass = `caregiv-mascot-container state-${mascotState.replace("_", "-")}`;

  let spriteClass = "sleeping";
  if (mascotState === "peeking") {
    spriteClass = "peeking";
  } else if (mascotState === "walking") {
    spriteClass = "walking";
  } else if (mascotState === "into_bed") {
    spriteClass = "into-bed";
  } else if (mascotState === "celebrating") {
    spriteClass = "jumping";
  } else if (mascotState === "idle") {
    spriteClass = isAwake ? "waking" : "sleeping";
  }

  return (
    <div
      className={containerClass}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* 1. Bóng thoại chào hỏi khi Peeking ở góc trái */}
      {mascotState === "peeking" && (
        <div className="caregiv-mascot-peek-bubble">
          <div className="caregiv-mascot-bubble-header">
            <span className="caregiv-mascot-badge">
              <i className="ti ti-sparkles"></i> Dr. Gấu CareGiv
            </span>
          </div>
          <div className="caregiv-mascot-bubble-text mb-0">
            <strong>Xin chào! 👋</strong> Mình là Bé Gấu Hộ Lý CareGiv. Chúc bạn
            và gia đình một ngày an lành! ✨
          </div>
        </div>
      )}

      {/* 2. Hiệu ứng hạt sao lấp lánh & Bóng thoại ăn mừng khi Jumping */}
      {mascotState === "celebrating" && (
        <>
          <div className="mascot-celebrate-particles">
            <span className="mascot-sparkle-item sp-1">⭐</span>
            <span className="mascot-sparkle-item sp-2">✨</span>
            <span className="mascot-sparkle-item sp-3">💖</span>
            <span className="mascot-sparkle-item sp-4">🌟</span>
            <span className="mascot-sparkle-item sp-5">🎉</span>
            <span className="mascot-sparkle-item sp-6">✨</span>
          </div>

          <div
            className="caregiv-mascot-celebrate-bubble"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="caregiv-mascot-bubble-header">
              <span className="caregiv-mascot-badge celebrate">
                <i className="ti ti-trophy"></i> Thành Công
              </span>
              <button
                type="button"
                className="caregiv-mascot-close"
                onClick={() => {
                  setMascotState("idle");
                  setIsAwake(false);
                }}
                title="Đóng"
              >
                <i className="ti ti-x"></i>
              </button>
            </div>
            <div className="caregiv-mascot-celebrate-title">
              {celebrateInfo.title}
            </div>
            <div className="caregiv-mascot-bubble-text mb-0">
              {celebrateInfo.message}
            </div>
          </div>
        </>
      )}

      {/* 3. Speech Bubble tương tác khi bé gấu thức dậy ở giường bệnh */}
      {mascotState === "idle" && bubbleOpen && (
        <div
          className="caregiv-mascot-bubble"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="caregiv-mascot-bubble-header">
            <span className="caregiv-mascot-badge">
              <i className="ti ti-heart-handshake"></i> Hộ Lý CareGiv
            </span>
            <button
              type="button"
              className="caregiv-mascot-close"
              onClick={() => {
                setBubbleOpen(false);
                setIsAwake(false);
              }}
              title="Thu nhỏ"
            >
              <i className="ti ti-x"></i>
            </button>
          </div>

          <div className="caregiv-mascot-bubble-text">
            <strong>Chào bạn! 👋</strong> Em là Bé Gấu Hộ Lý. Gia đình mình cần
            hỗ trợ chăm sóc sức khỏe cho người thân hôm nay không ạ?
          </div>

          <div className="caregiv-mascot-actions">
            <button
              type="button"
              className="caregiv-mascot-btn-primary"
              onClick={() => handleNavigate(ROUTES.CUSTOMER_BOOKING)}
            >
              <i className="ti ti-calendar-plus"></i> Đặt lịch chăm sóc ngay
            </button>
            <button
              type="button"
              className="caregiv-mascot-btn-secondary"
              onClick={() => handleNavigate(ROUTES.PRICING)}
            >
              <i className="ti ti-receipt-2"></i> Xem bảng giá & Gói dịch vụ
            </button>

            {/* Các tính năng tương tác bổ sung: Nhảy ăn mừng & Chạy lại lời chào */}
            <button
              type="button"
              className="caregiv-mascot-btn-action"
              onClick={() =>
                startCelebration(
                  "Bé Gấu chúc bạn và gia đình luôn an khang, tràn ngập niềm vui và sức khỏe! 💖",
                  "Hoan hô! Bé Gấu Nhảy Ăn Mừng 🎉"
                )
              }
            >
              <i className="ti ti-sparkles"></i> Xem Bé Gấu nhảy ăn mừng
            </button>
            <button
              type="button"
              className="caregiv-mascot-btn-action"
              onClick={() => startIntroSequence()}
            >
              <i className="ti ti-reload"></i> Chào mừng lại từ đầu
            </button>
          </div>
        </div>
      )}

      {/* 4. Tag chỉ báo trạng thái ngủ khi rảnh (Idle & Sleeping) */}
      {mascotState === "idle" && !isAwake && (
        <span className="caregiv-mascot-sleep-tag">
          <i className="ti ti-moon-stars me-1 text-primary"></i>Zzz...
        </span>
      )}

      {/* 5. Khung hình Sprite Viewport */}
      <div
        className={`caregiv-mascot-sprite ${spriteClass}`}
        onClick={handleClickMascot}
        role="button"
        tabIndex={0}
        aria-label="Bé Gấu Hộ Lý CareGiv"
      />
    </div>
  );
}

export default MascotAssistant;
