/**
 * CareGiv Platform — Mascot Global Event Dispatcher
 * Cho phép bất kỳ trang hoặc modal nào kích hoạt Mascot nhảy ăn mừng khi hoàn thành nhiệm vụ
 */

export const triggerMascotCelebrate = (
  message = "Chúc mừng bạn đã hoàn thành nhiệm vụ!",
  title = "Hoan hô! 🎉"
) => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("caregiv-mascot-celebrate", {
        detail: { message, title },
      })
    );
  }
};

export const triggerMascotReplayIntro = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("caregiv-mascot-replay-intro"));
  }
};

// Đính kèm vào window để tiện test trực tiếp từ Console hoặc các script
if (typeof window !== "undefined") {
  window.triggerMascotCelebrate = triggerMascotCelebrate;
  window.triggerMascotReplayIntro = triggerMascotReplayIntro;
}

export default triggerMascotCelebrate;

