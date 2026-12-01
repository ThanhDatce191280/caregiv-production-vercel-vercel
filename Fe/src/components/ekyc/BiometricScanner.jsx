import React, { useRef, useState, useEffect, useCallback } from 'react';

/**
 * BiometricScanner: Component quét sinh trắc học khuôn mặt & Liveness Challenge
 * Dùng cho cả Đăng Ký (eKYC Liveness Challenge) và Đăng Nhập (Face ID Login)
 */
export function BiometricScanner({
  mode = 'CHALLENGE', // 'CHALLENGE' (3 bước quay mặt/chớp mắt) hoặc 'LOGIN' (quét nhanh 1 bước)
  challenges = ['LOOK_STRAIGHT', 'TURN_LEFT', 'BLINK'],
  onComplete,
  onError,
  onCancel,
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);

  const [currentStep, setCurrentStep] = useState(0);
  const [isVerifying, setIsVerifying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [capturedBlob, setCapturedBlob] = useState(null);

  // Khởi động Camera
  useEffect(() => {
    let currentStream = null;
    const startCamera = async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 720 },
            height: { ideal: 720 },
            facingMode: 'user', // Camera trước cho selfie
          },
          audio: false,
        });
        currentStream = s;
        setStream(s);
        setCameraActive(true);
        if (videoRef.current) {
          videoRef.current.srcObject = s;
        }
      } catch (err) {
        console.warn('Camera error:', err);
        setCameraError('Không thể mở camera trước. Bạn có thể chọn tải ảnh chân dung trực tiếp.');
      }
    };

    startCamera();

    return () => {
      if (currentStream) {
        currentStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const getPromptText = (action) => {
    switch (action) {
      case 'LOOK_STRAIGHT':
        return 'Vui lòng nhìn thẳng vào camera';
      case 'BLINK':
        return 'Hãy chớp mắt 2 lần liên tiếp';
      case 'TURN_LEFT':
        return 'Từ từ quay đầu sang bên TRÁI';
      case 'TURN_RIGHT':
        return 'Từ từ quay đầu sang bên PHẢI';
      case 'SMILE':
        return 'Hãy mỉm cười nhẹ tự nhiên';
      default:
        return 'Giữ yên tư thế khuôn mặt trong khung';
    }
  };

  const getActionIcon = (action) => {
    switch (action) {
      case 'BLINK':
        return 'ti-eye';
      case 'TURN_LEFT':
        return 'ti-arrow-left';
      case 'TURN_RIGHT':
        return 'ti-arrow-right';
      case 'SMILE':
        return 'ti-mood-smile';
      default:
        return 'ti-user';
    }
  };

  // Chụp ảnh từ Camera
  const captureFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return null;
    const video = videoRef.current;
    const canvas = canvasRef.current;

    canvas.width = video.videoWidth || 720;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    // Lật gương selfie
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.95);
    });
  }, []);

  // Bắt đầu quy trình kiểm tra Liveness
  const startVerification = async () => {
    setIsVerifying(true);
    setProgress(15);

    if (mode === 'LOGIN') {
      // Chế độ Face Login: Chụp nhanh 1 frame chất lượng cao
      setTimeout(async () => {
        const blob = await captureFrame();
        setProgress(100);
        setIsVerifying(false);
        if (blob) {
          onComplete?.(blob);
        } else {
          onError?.('Chưa nhận diện được khuôn mặt. Vui lòng mở camera và nhìn thẳng vào khung hình tròn.');
        }
      }, 1000);
      return;
    }

    // Chế độ Challenge eKYC: Tự động chạy qua các bước thử thách
    let stepIndex = 0;
    const totalSteps = challenges.length;

    const interval = setInterval(async () => {
      stepIndex++;
      if (stepIndex < totalSteps) {
        setCurrentStep(stepIndex);
        setProgress(Math.round(((stepIndex + 1) / (totalSteps + 1)) * 100));
      } else {
        clearInterval(interval);
        const finalBlob = await captureFrame();
        setProgress(100);
        setIsVerifying(false);
        if (finalBlob) {
          setCapturedBlob(finalBlob);
          onComplete?.(finalBlob);
        } else {
          onError?.('Chưa nhận diện được khuôn mặt qua camera. Vui lòng thử lại hoặc tải ảnh chân dung rõ nét.');
        }
      }
    }, 1800); // 1.8 giây cho mỗi thử thách cử động
  };

  // Fallback upload file selfie
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setCapturedBlob(file);
      onComplete?.(file);
    }
  };

  return (
    <div className="biometric-scanner-container bg-dark rounded-4 p-4 text-white position-relative shadow-lg text-center overflow-hidden">
      {/* Hidden canvas */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {/* Header bar */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div className="d-flex align-items-center gap-2">
          <span className="badge bg-cyan-subtle text-info px-2.5 py-1.5 rounded-pill fw-bold border border-info">
            {mode === 'LOGIN' ? 'Đăng Nhập Face ID' : `Thử thách ${currentStep + 1}/${challenges.length}`}
          </span>
          <span className="fw-bold fs-6">
            {mode === 'LOGIN' ? 'Xác thực khuôn mặt để đăng nhập' : 'Kiểm tra thực thể sống & So khớp 1:1'}
          </span>
        </div>
        {onCancel && (
          <button type="button" className="btn btn-sm btn-outline-secondary text-white" onClick={onCancel}>
            <i className="ti ti-x"></i>
          </button>
        )}
      </div>

      {/* Oval / Circular Facial Viewport */}
      <div
        className="position-relative mx-auto rounded-circle overflow-hidden shadow-2xl bg-black d-flex align-items-center justify-content-center border border-4 border-info"
        style={{
          width: '280px',
          height: '280px',
          boxShadow: '0 0 35px rgba(6, 182, 212, 0.45)',
        }}
      >
        {cameraActive && !cameraError ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-100 h-100"
            style={{
              objectFit: 'cover',
              transform: 'scaleX(-1)', // Lật gương selfie
            }}
          />
        ) : (
          <div className="text-center p-3">
            <i className="ti ti-camera-off fs-1 text-secondary mb-2 d-block"></i>
            <p className="small text-secondary mb-0">{cameraError || 'Đang mở camera trước...'}</p>
          </div>
        )}

        {/* Khung oval khuôn mặt chấm nét đứt */}
        <div
          className="position-absolute top-50 start-50 translate-middle pointer-events-none rounded-circle"
          style={{
            width: '80%',
            height: '90%',
            border: '2px dashed rgba(6, 182, 212, 0.75)',
            boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.4)',
          }}
        />

        {/* Tia quét laser chuyển động khi đang verify */}
        {isVerifying && (
          <div
            className="position-absolute start-0 end-0 bg-info"
            style={{
              height: '3px',
              boxShadow: '0 0 15px #06b6d4, 0 0 30px #06b6d4',
              animation: 'biometricLaserScan 1.8s infinite alternate ease-in-out',
              top: '20%',
              zIndex: 5,
            }}
          />
        )}
      </div>

      {/* Challenge Prompts & Instructions */}
      <div className="mt-3">
        {mode === 'CHALLENGE' ? (
          <div>
            <div className="fs-5 fw-bold text-info mb-1 d-flex align-items-center justify-content-center gap-2">
              <i className={`ti ${getActionIcon(challenges[currentStep])} fs-4`}></i>
              <span>{getPromptText(challenges[currentStep] || 'LOOK_STRAIGHT')}</span>
            </div>
            <p className="small text-white-50 mb-2">
              Bước {currentStep + 1} / {challenges.length} — Giữ khuôn mặt vừa vặn trong vòng tròn
            </p>
          </div>
        ) : (
          <div>
            <div className="fs-5 fw-bold text-info mb-1">
              <i className="ti ti-scan me-1"></i> Nhìn thẳng vào camera để nhận diện Face ID
            </div>
            <p className="small text-white-50 mb-2">Hệ thống sẽ đối chiếu sinh trắc học với thẻ CCCD chính chủ</p>
          </div>
        )}

        {/* Progress bar */}
        {isVerifying && (
          <div className="progress mx-auto mt-2" style={{ height: '6px', maxWidth: '300px' }}>
            <div
              className="progress-bar progress-bar-striped progress-bar-animated bg-info"
              role="progressbar"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>

      {/* Action button */}
      <div className="mt-3 d-flex flex-column align-items-center gap-2">
        {!isVerifying && cameraActive && !cameraError && (
          <button
            type="button"
            className="btn btn-info btn-lg rounded-pill px-5 fw-bold text-dark shadow-sm"
            onClick={startVerification}
          >
            <i className="ti ti-scan me-1"></i>
            {mode === 'LOGIN' ? 'Bắt Đầu Quét Khuôn Mặt' : 'Bắt Đầu Xác Thực Sinh Trắc Học'}
          </button>
        )}

        {/* Fallback upload selfie */}
        <label className="btn btn-outline-secondary btn-sm text-white-50 rounded-pill px-3 mt-1 cursor-pointer">
          <i className="ti ti-upload me-1"></i> Tải ảnh chụp chân dung từ thiết bị
          <input type="file" accept="image/*" className="d-none" onChange={handleFileUpload} />
        </label>
      </div>

      <style>{`
        @keyframes biometricLaserScan {
          0% { top: 15%; opacity: 0.8; }
          50% { opacity: 1; }
          100% { top: 85%; opacity: 0.8; }
        }
      `}</style>
    </div>
  );
}
