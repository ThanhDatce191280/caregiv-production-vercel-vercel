import React, { useRef, useState, useEffect, useCallback } from 'react';

/**
 * CardScanner: Component quét CCCD 2 mặt theo chuẩn ISO/IEC 7810 ID-1 (1.586 : 1)
 * Tích hợp kiểm tra độ sáng thời gian thực qua HTML5 Canvas
 */
export function CardScanner({ onComplete, onError, onCancel }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);

  const [step, setStep] = useState('FRONT'); // 'FRONT' | 'BACK'
  const [frontBlob, setFrontBlob] = useState(null);
  const [frontPreview, setFrontPreview] = useState('');
  const [backBlob, setBackBlob] = useState(null);
  const [backPreview, setBackPreview] = useState('');

  const [warningMessage, setWarningMessage] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Khởi động Camera
  useEffect(() => {
    let currentStream = null;
    const startCamera = async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            facingMode: 'environment', // Ưu tiên camera sau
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
        console.warn('Camera access error:', err);
        setCameraError('Không thể truy cập camera. Bạn có thể tải ảnh chụp trực tiếp bên dưới.');
      }
    };

    startCamera();

    return () => {
      if (currentStream) {
        currentStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Kiểm tra độ sáng trung bình qua Canvas
  const checkBrightness = useCallback((canvas) => {
    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) return true;
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;
      let colorSum = 0;
      for (let x = 0; x < data.length; x += 4) {
        colorSum += Math.floor((data[x] + data[x + 1] + data[x + 2]) / 3);
      }
      const brightness = Math.floor(colorSum / (canvas.width * canvas.height));
      if (brightness < 60) {
        setWarningMessage('Môi trường quá tối! Vui lòng bật thêm đèn để số CCCD rõ nét.');
        return false;
      } else if (brightness > 220) {
        setWarningMessage('Ảnh bị lóa sáng! Vui lòng nghiêng nhẹ tránh phản quang bóng đèn.');
        return false;
      }
      setWarningMessage('');
      return true;
    } catch (e) {
      return true;
    }
  }, []);

  // Chụp ảnh từ Camera
  const captureFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return null;
    const video = videoRef.current;
    const canvas = canvasRef.current;

    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    checkBrightness(canvas);

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.95);
    });
  }, [checkBrightness]);

  const handleCapture = async () => {
    setIsProcessing(true);
    try {
      const blob = await captureFrame();
      if (!blob) {
        onError?.('Không thể chụp ảnh từ camera');
        setIsProcessing(false);
        return;
      }

      if (step === 'FRONT') {
        setFrontBlob(blob);
        setFrontPreview(URL.createObjectURL(blob));
        setStep('BACK');
      } else {
        setBackBlob(blob);
        setBackPreview(URL.createObjectURL(blob));
        if (frontBlob) {
          onComplete(frontBlob, blob);
        }
      }
    } catch (err) {
      onError?.(err.message || 'Lỗi chụp ảnh');
    } finally {
      setIsProcessing(false);
    }
  };

  // Hỗ trợ chọn file ảnh từ máy (fallback an toàn)
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (step === 'FRONT') {
      setFrontBlob(file);
      setFrontPreview(URL.createObjectURL(file));
      setStep('BACK');
    } else {
      setBackBlob(file);
      setBackPreview(URL.createObjectURL(file));
      if (frontBlob) {
        onComplete(frontBlob, file);
      }
    }
  };

  return (
    <div className="card-scanner-container bg-dark rounded-4 p-3 text-white position-relative shadow-lg overflow-hidden">
      {/* Hidden processing canvas */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {/* Header bar */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div className="d-flex align-items-center gap-2">
          <span className="badge bg-emerald-subtle text-emerald px-2.5 py-1.5 rounded-pill fw-bold border border-emerald">
            {step === 'FRONT' ? 'Bước 1/2' : 'Bước 2/2'}
          </span>
          <span className="fw-bold fs-6">
            {step === 'FRONT' ? 'Quét CCCD Mặt Trước (Chân dung & Số)' : 'Quét CCCD Mặt Sau (Chip & 3 dòng MRZ)'}
          </span>
        </div>
        {onCancel && (
          <button type="button" className="btn btn-sm btn-outline-secondary text-white" onClick={onCancel}>
            <i className="ti ti-x"></i>
          </button>
        )}
      </div>

      {/* Camera Viewport / ID-1 Frame */}
      <div
        className="viewport-wrapper position-relative mx-auto rounded-3 overflow-hidden bg-black d-flex align-items-center justify-content-center"
        style={{ width: '100%', maxWidth: '520px', aspectRatio: '4/3' }}
      >
        {cameraActive && !cameraError ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-100 h-100"
            style={{ objectFit: 'cover' }}
          />
        ) : (
          <div className="text-center p-4">
            <i className="ti ti-camera-off fs-1 text-secondary mb-2 d-block"></i>
            <p className="small text-secondary mb-3">{cameraError || 'Đang kết nối camera an toàn...'}</p>
          </div>
        )}

        {/* Khung hướng dẫn Bounding Box tỉ lệ chuẩn ID-1 (1.586 : 1) */}
        <div
          className="position-absolute top-50 start-50 translate-middle pointer-events-none d-flex flex-column align-items-center justify-content-between p-2"
          style={{
            width: '86%',
            aspectRatio: '1.586',
            border: '2px dashed #10b981',
            borderRadius: '12px',
            boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.55)',
            pointerEvents: 'none',
          }}
        >
          {/* 4 góc định vị công nghệ nhận diện thẻ */}
          <div
            className="position-absolute"
            style={{
              top: '-2px',
              left: '-2px',
              width: '24px',
              height: '24px',
              borderTop: '4px solid #10b981',
              borderLeft: '4px solid #10b981',
              borderTopLeftRadius: '8px',
            }}
          />
          <div
            className="position-absolute"
            style={{
              top: '-2px',
              right: '-2px',
              width: '24px',
              height: '24px',
              borderTop: '4px solid #10b981',
              borderRight: '4px solid #10b981',
              borderTopRightRadius: '8px',
            }}
          />
          <div
            className="position-absolute"
            style={{
              bottom: '-2px',
              left: '-2px',
              width: '24px',
              height: '24px',
              borderBottom: '4px solid #10b981',
              borderLeft: '4px solid #10b981',
              borderBottomLeftRadius: '8px',
            }}
          />
          <div
            className="position-absolute"
            style={{
              bottom: '-2px',
              right: '-2px',
              width: '24px',
              height: '24px',
              borderBottom: '4px solid #10b981',
              borderRight: '4px solid #10b981',
              borderBottomRightRadius: '8px',
            }}
          />

          <span
            className="badge bg-black bg-opacity-75 text-emerald border border-emerald px-2 py-1 small mt-2"
            style={{ fontSize: '11px' }}
          >
            {step === 'FRONT' ? 'ĐẶT MẶT TRƯỚC VÀO KHUNG' : 'ĐẶT MẶT SAU (CHIP & MRZ) VÀO KHUNG'}
          </span>
          <span className="small text-white-50" style={{ fontSize: '10px' }}>
            Giữ thẻ thẳng góc & không bị ngón tay che
          </span>
        </div>

        {/* Cảnh báo độ sáng */}
        {warningMessage && (
          <div
            className="position-absolute top-2 start-50 translate-middle-x bg-warning text-dark px-3 py-1 rounded-pill small fw-bold shadow"
            style={{ zIndex: 10, fontSize: '11px', whiteSpace: 'nowrap' }}
          >
            ⚠️ {warningMessage}
          </div>
        )}
      </div>

      {/* Thumbnails preview */}
      <div className="d-flex justify-content-center gap-3 mt-3">
        <div
          className={`p-1 rounded-2 border text-center ${step === 'FRONT' ? 'border-primary' : 'border-secondary'}`}
          style={{ width: '90px' }}
        >
          <div
            className="bg-secondary bg-opacity-25 rounded d-flex align-items-center justify-content-center overflow-hidden"
            style={{ height: '52px' }}
          >
            {frontPreview ? (
              <img src={frontPreview} alt="Mặt trước" className="w-100 h-100 object-fit-cover" />
            ) : (
              <span className="small text-white-50" style={{ fontSize: '10px' }}>
                Mặt trước
              </span>
            )}
          </div>
        </div>

        <div
          className={`p-1 rounded-2 border text-center ${step === 'BACK' ? 'border-primary' : 'border-secondary'}`}
          style={{ width: '90px' }}
        >
          <div
            className="bg-secondary bg-opacity-25 rounded d-flex align-items-center justify-content-center overflow-hidden"
            style={{ height: '52px' }}
          >
            {backPreview ? (
              <img src={backPreview} alt="Mặt sau" className="w-100 h-100 object-fit-cover" />
            ) : (
              <span className="small text-white-50" style={{ fontSize: '10px' }}>
                Mặt sau
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="d-flex flex-column align-items-center gap-2 mt-3">
        {cameraActive && !cameraError ? (
          <button
            type="button"
            className="btn btn-primary btn-lg rounded-pill px-5 fw-bold shadow-sm"
            onClick={handleCapture}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <span className="spinner-border spinner-border-sm me-2"></span>
            ) : (
              <i className="ti ti-camera me-1"></i>
            )}
            {step === 'FRONT' ? 'Chụp Mặt Trước' : 'Chụp Mặt Sau & Bóc Tách'}
          </button>
        ) : null}

        {/* Fallback upload file button */}
        <label className="btn btn-outline-light btn-sm rounded-pill px-3 mt-1 cursor-pointer">
          <i className="ti ti-upload me-1"></i>
          {step === 'FRONT' ? 'Hoặc Tải Ảnh Mặt Trước Từ Thiết Bị' : 'Hoặc Tải Ảnh Mặt Sau Từ Thiết Bị'}
          <input
            type="file"
            accept="image/*"
            className="d-none"
            onChange={handleFileUpload}
          />
        </label>
      </div>
    </div>
  );
}
