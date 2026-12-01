import React, { useState, useRef, useEffect, useCallback } from 'react';
import toast from '../../utils/toast';
import { api } from '../../utils/api';
import { getStoredUser } from '../../utils/auth';

const EKYC_ERROR_MESSAGES = {
  MISSING_SIDES: 'Vui lòng tải đủ cả Mặt trước và Mặt sau CCCD!',
  CARD_TOO_FAR: 'Thẻ CCCD đặt quá xa camera. Vui lòng đưa thẻ lại gần lấp đầy khung viền!',
  CARD_SKEWED: 'Thẻ đang bị đặt xéo/nghiêng. Vui lòng căn thẳng song song với khung hình!',
  CARD_ROTATED_90: 'Thẻ đang bị xoay dọc. Vui lòng đặt ngang thẻ đúng chiều!',
  CARD_UPSIDE_DOWN: 'Ảnh đang bị lật ngược! Vui lòng xoay xuôi chiều thẻ lại.',
  WRONG_SIDE_CARDS: 'Không tìm thấy dãy mã MRZ ở Mặt sau. Vui lòng chụp đúng Mặt sau thẻ CCCD!',
  SECURITY_BREACH: 'CẢNH BÁO: Chữ ký tệp không hợp lệ. Chỉ chấp nhận JPEG/PNG/WEBP!',
  LIVENESS_FAILED: 'Phát hiện dấu hiệu giả mạo sinh trắc học hoặc cử động không hợp lệ. Vui lòng thao tác lại!',
  FACE_MISMATCH: 'Khuôn mặt không trùng khớp với ảnh trên thẻ CCCD. Vui lòng thử lại!',
};

export function CccdDualScannerModal({ isOpen, onClose, onVerificationSuccess, initialRole = 'STUDENT' }) {
  const user = getStoredUser() || {};
  
  // STEPS: 'CARD_SCAN' | 'LIVENESS' | 'CONTRACT' | 'WAITING_APPROVAL'
  const [step, setStep] = useState('CARD_SCAN');
  
  // Role: 'STUDENT' | 'PROFESSIONAL' - Đồng bộ theo lựa chọn lúc đăng ký
  const effectiveRole = initialRole || user?.groupType || (user?.email && localStorage.getItem(`caregiv_group_type_${user.email}`)) || localStorage.getItem('caregiv_group_type') || 'STUDENT';
  const [contractRole, setContractRole] = useState(effectiveRole);

  // =========================================================
  // BƯỚC 1: FILES, CCCD OCR & CREDENTIAL UPLOAD STATES
  // =========================================================
  const [frontFile, setFrontFile] = useState(null);
  const [backFile, setBackFile] = useState(null);
  const [frontPreviewUrl, setFrontPreviewUrl] = useState('');
  const [backPreviewUrl, setBackPreviewUrl] = useState('');
  const [scanningLoading, setScanningLoading] = useState(false);
  const [extractedData, setExtractedData] = useState(null);

  // Form xác nhận/chỉnh sửa thông tin bóc tách từ CCCD
  const [confirmedData, setConfirmedData] = useState({
    fullName: '',
    idNumber: '',
    dob: '',
    gender: 'Nam',
    residence: '',
    origin: '',
    expiryDate: '',
  });

  // Tải lên Thẻ sinh viên hoặc Bằng cấp / Chứng chỉ hành nghề
  const [studentCardFile, setStudentCardFile] = useState(null);
  const [studentCardPreview, setStudentCardPreview] = useState('');
  const [studentCardUrl, setStudentCardUrl] = useState('');
  const [uploadingCredential, setUploadingCredential] = useState(false);

  // =========================================================
  // BƯỚC 2: REAL BIOMETRIC LIVENESS & GESTURE DETECTION STATES
  // =========================================================
  const [livenessStep, setLivenessStep] = useState(0); // 0: LOOK_STRAIGHT, 1: TURN_LEFT, 2: BLINK
  const [challengeProgress, setChallengeProgress] = useState(0); // 0 -> 100%
  const [livenessPassedSteps, setLivenessPassedSteps] = useState([false, false, false]);
  const [livenessFeedback, setLivenessFeedback] = useState('Vui lòng căn chỉnh khuôn mặt vào giữa khung tròn...');
  const [blinksCount, setBlinksCount] = useState(0);
  const [livenessLoading, setLivenessLoading] = useState(false);
  const [capturedLiveFaceUrl, setCapturedLiveFaceUrl] = useState('');

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const analysisCanvasRef = useRef(null);
  const livenessLoopRef = useRef(null);

  // Bộ theo dõi cử chỉ qua từng khung hình (Real-time Computer Vision Tracker)
  const trackerRef = useRef({
    stableFrames: 0,
    baselineCentroidX: null,
    turnedFrames: 0,
    prevEyeEnergy: null,
    blinkState: 'IDLE', // 'IDLE' | 'PEAK'
    blinkCooldown: 0,
    faceDetectedFrames: 0,
  });

  const LIVENESS_CHALLENGES = [
    { key: 'LOOK_STRAIGHT', label: '1. Nhìn thẳng vào khung hình', hint: 'Căn chỉnh khuôn mặt vào giữa khung tròn và giữ yên' },
    { key: 'TURN_LEFT', label: '2. Nghiêng nhẹ đầu sang bên trái', hint: 'Từ từ quay mặt sang trái khoảng 20-30 độ' },
    { key: 'BLINK', label: '3. Chớp mắt tự nhiên 2 lần', hint: 'Chớp mắt tự nhiên để cảm biến xác nhận sự sống' },
  ];

  // =========================================================
  // BƯỚC 3: A4 CONTRACT & DUAL SIGNATURES STATES
  // =========================================================
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [submittingContract, setSubmittingContract] = useState(false);
  const [signatureMode, setSignatureMode] = useState('DRAW'); // 'DRAW' | 'UPLOAD'
  const sigCanvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawnSignature, setHasDrawnSignature] = useState(false);
  const [uploadedSignatureFile, setUploadedSignatureFile] = useState(null);
  const [uploadedSignaturePreview, setUploadedSignaturePreview] = useState('');
  const [finalSignatureUrl, setFinalSignatureUrl] = useState('');

  // Đồng bộ role khi mở modal
  useEffect(() => {
    if (isOpen) {
      setStep('CARD_SCAN');
      setContractRole(effectiveRole);
      setFrontFile(null);
      setBackFile(null);
      setFrontPreviewUrl('');
      setBackPreviewUrl('');
      setExtractedData(null);
      setConfirmedData({
        fullName: user?.fullName || '',
        idNumber: user?.idCardNumber || '',
        dob: '',
        gender: 'Nam',
        residence: '',
        origin: '',
        expiryDate: '',
      });
      setStudentCardFile(null);
      setStudentCardPreview('');
      setStudentCardUrl('');
      setLivenessStep(0);
      setChallengeProgress(0);
      setLivenessPassedSteps([false, false, false]);
      setBlinksCount(0);
      setLivenessFeedback('Vui lòng căn chỉnh khuôn mặt vào giữa khung tròn...');
      setAgreeTerms(false);
      setHasDrawnSignature(false);
      setUploadedSignatureFile(null);
      setUploadedSignaturePreview('');
      setFinalSignatureUrl('');
      clearSignatureCanvas();
    }
  }, [isOpen, effectiveRole]);

  // Quản lý Camera khi vào bước LIVENESS
  useEffect(() => {
    if (step === 'LIVENESS' && isOpen) {
      startCamera();
      setLivenessStep(0);
      setChallengeProgress(0);
      setLivenessPassedSteps([false, false, false]);
      setBlinksCount(0);
      trackerRef.current = {
        stableFrames: 0,
        baselineCentroidX: null,
        turnedFrames: 0,
        prevEyeEnergy: null,
        blinkState: 'IDLE',
        blinkCooldown: 0,
        faceDetectedFrames: 0,
      };
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [step, isOpen]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 640 }, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch (err) {
      console.warn('Lỗi mở camera:', err);
      toast.warning('Không thể mở camera. Vui lòng cấp quyền truy cập camera!', { duration: 2500 });
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (livenessLoopRef.current) {
      cancelAnimationFrame(livenessLoopRef.current);
      livenessLoopRef.current = null;
    }
    setCameraActive(false);
  };

  // =========================================================
  // XỬ LÝ CHỌN VÀ QUÉT CCCD 2 MẶT
  // =========================================================
  const handleSelectCccdFile = (side, file) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (side === 'FRONT') {
      setFrontFile(file);
      setFrontPreviewUrl(url);
    } else {
      setBackFile(file);
      setBackPreviewUrl(url);
    }
    setExtractedData(null);
  };

  const computeDefaultExpiry = (dobStr) => {
    if (!dobStr || !dobStr.includes('/')) return 'Không thời hạn';
    try {
      const parts = dobStr.split('/');
      if (parts.length === 3) {
        const d = parts[0];
        const m = parts[1];
        const birthYear = parseInt(parts[2], 10);
        const currentYear = new Date().getFullYear();
        const age = currentYear - birthYear;
        if (age < 25) {
          return `${d}/${m}/${birthYear + 25}`;
        } else if (age < 40) {
          return `${d}/${m}/${birthYear + 40}`;
        } else if (age < 60) {
          return `${d}/${m}/${birthYear + 60}`;
        } else {
          return 'Không thời hạn';
        }
      }
    } catch {
      // ignore
    }
    return 'Không thời hạn';
  };

  const handleScanBothSides = async () => {
    if (!frontFile || !backFile) {
      toast.warning('Vui lòng tải đủ cả Mặt trước và Mặt sau CCCD!', { duration: 2000 });
      return;
    }

    setScanningLoading(true);
    try {
      const formData = new FormData();
      formData.append('frontImage', frontFile);
      formData.append('backImage', backFile);

      const data = await api.upload('/api/ekyc/extract-preview', formData);

      if (!data || !data.valid) {
        const errorMsg = EKYC_ERROR_MESSAGES[data?.errorCode] || data?.errorMessage || 'Ảnh thẻ không đạt chuẩn hình học!';
        toast.error(errorMsg, { duration: 3000 });
        return;
      }

      const extractedResidence = data.residence || data.address || '';
      let extractedExpiry = data.expiryDate;
      if (!extractedExpiry || extractedExpiry.trim() === '' || extractedExpiry.toLowerCase() === 'không thời hạn') {
        if (data.dob) {
          extractedExpiry = computeDefaultExpiry(data.dob);
        } else {
          extractedExpiry = 'Không thời hạn';
        }
      }

      setExtractedData(data);
      setConfirmedData({
        fullName: data.fullName || user?.fullName || '',
        idNumber: data.idNumber || user?.idCardNumber || '',
        dob: data.dob || '',
        gender: data.gender || data.sex || 'Nam',
        residence: extractedResidence,
        origin: data.origin || '',
        expiryDate: extractedExpiry,
      });

      // YÊU CẦU 1: KHÔNG TỰ ĐỘNG NHẢY BƯỚC - CHO PHÉP XÁC NHẬN VÀ BỔ SUNG THẺ SINH VIÊN / BẰNG CẤP
      toast.success('Bóc tách thông tin CCCD thành công! Vui lòng kiểm tra lại thông tin và tải lên giấy tờ chuyên môn.', { duration: 3000 });
    } catch (err) {
      console.error('Lỗi quét CCCD:', err);
      const msg = err.response?.data?.message || err.message || 'Lỗi kết nối máy chủ phân tích ảnh!';
      toast.error(msg, { duration: 2500 });
    } finally {
      setScanningLoading(false);
    }
  };

  // =========================================================
  // YÊU CẦU 2: TẢI LÊN THẺ SINH VIÊN / BẰNG CẤP CHUYÊN MÔN
  // =========================================================
  const handleCredentialUpload = async (file) => {
    if (!file) return;
    setStudentCardFile(file);

    // Đọc preview bằng DataURL để không bị mất khi tab đóng/máy chủ khác
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      setStudentCardPreview(dataUrl);
      if (!studentCardUrl || studentCardUrl.startsWith('blob:')) {
        setStudentCardUrl(dataUrl);
      }
    };
    reader.readAsDataURL(file);

    try {
      setUploadingCredential(true);
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.upload('/api/upload', formData);
      if (res?.url) {
        setStudentCardUrl(res.url);
        toast.success(
          contractRole === 'STUDENT'
            ? 'Đã tải lên Thẻ sinh viên Y Dược thành công!'
            : 'Đã tải lên Bằng cấp / Chứng chỉ hành nghề thành công!',
          { duration: 2000 }
        );
      }
    } catch (err) {
      console.warn('Lỗi tải tệp chứng chỉ lên máy chủ:', err);
    } finally {
      setUploadingCredential(false);
    }
  };

  const handleConfirmCccdAndProceedToLiveness = () => {
    if (!confirmedData.fullName.trim()) {
      toast.warning('Vui lòng kiểm tra và nhập Họ và tên!');
      return;
    }
    const cleanId = confirmedData.idNumber.replace(/\s+/g, '');
    if (!cleanId || cleanId.length < 9) {
      toast.warning('Vui lòng kiểm tra số CCCD (tối thiểu 9-12 số)!');
      return;
    }

    // YÊU CẦU 2: BẮT BUỘC PHẢI TẢI LÊN THẺ SINH VIÊN HOẶC BẰNG CẤP
    if (!studentCardFile && !studentCardUrl) {
      toast.warning(
        contractRole === 'STUDENT'
          ? 'Vui lòng tải lên ảnh chụp Thẻ sinh viên Y Dược để tiếp tục!'
          : 'Vui lòng tải lên ảnh chụp Bằng cấp / Chứng chỉ hành nghề Y Dược để tiếp tục!',
        { duration: 2500 }
      );
      return;
    }

    toast.success('Thông tin hồ sơ hợp lệ! Bắt đầu mở camera quét sinh trắc học cử chỉ...', { duration: 1500 });
    setStep('LIVENESS');
  };

  // =========================================================
  // YÊU CẦU 3: REAL BIOMETRIC LIVENESS & GESTURE DETECTION
  // Không cho pass nếu không làm theo cử chỉ, hoặc đưa ảnh tĩnh
  // =========================================================
  useEffect(() => {
    if (step !== 'LIVENESS' || !isOpen || !cameraActive) return;

    let isRunning = true;
    let lastTime = performance.now();

    const processFrame = () => {
      if (!isRunning) return;

      const video = videoRef.current;
      if (video && video.readyState >= 2) {
        const now = performance.now();
        // Kiểm tra mỗi 90ms để tối ưu hiệu năng và độ nhạy
        if (now - lastTime >= 90) {
          lastTime = now;
          analyzeVideoFrame(video);
        }
      }

      livenessLoopRef.current = requestAnimationFrame(processFrame);
    };

    livenessLoopRef.current = requestAnimationFrame(processFrame);

    return () => {
      isRunning = false;
      if (livenessLoopRef.current) {
        cancelAnimationFrame(livenessLoopRef.current);
        livenessLoopRef.current = null;
      }
    };
  }, [step, isOpen, cameraActive, livenessStep, blinksCount]);

  const analyzeVideoFrame = (video) => {
    if (!analysisCanvasRef.current) {
      analysisCanvasRef.current = document.createElement('canvas');
      analysisCanvasRef.current.width = 240;
      analysisCanvasRef.current.height = 240;
    }
    const canvas = analysisCanvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(video, 0, 0, 240, 240);

    const imgData = ctx.getImageData(0, 0, 240, 240);
    const data = imgData.data;

    // 1. Phân tích vùng trung tâm khuôn mặt (hình tròn tâm 120, 120, bán kính 75)
    let skinPixels = 0;
    let totalLuminance = 0;
    let sumX = 0;
    let sampleCount = 0;

    const centerX = 120;
    const centerY = 120;
    const radius = 75;

    for (let y = centerY - radius; y <= centerY + radius; y += 4) {
      for (let x = centerX - radius; x <= centerX + radius; x += 4) {
        const dx = x - centerX;
        const dy = y - centerY;
        if (dx * dx + dy * dy <= radius * radius) {
          const idx = (y * 240 + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          totalLuminance += lum;
          sampleCount++;

          // Nhận diện sắc tố da (Skin Tone Heuristic theo RGB)
          if (r > 50 && g > 30 && b > 15 && r > g && r > b && (r - g >= 10) && (r - b >= 10)) {
            skinPixels++;
            sumX += x;
          }
        }
      }
    }

    const avgLuminance = sampleCount > 0 ? totalLuminance / sampleCount : 0;
    const skinRatio = sampleCount > 0 ? skinPixels / sampleCount : 0;

    // Kiểm tra có khuôn mặt thực tế trong khung hay không (Không phải màn hình tối, camera bị che hay ảnh trống)
    const isFacePresent = skinRatio >= 0.12 && avgLuminance >= 25 && avgLuminance <= 235;

    if (!isFacePresent) {
      trackerRef.current.faceDetectedFrames = 0;
      trackerRef.current.stableFrames = Math.max(0, trackerRef.current.stableFrames - 2);
      setLivenessFeedback('Vui lòng đưa khuôn mặt vào giữa khung tròn...');
      return;
    }

    trackerRef.current.faceDetectedFrames++;
    const currentCentroidX = skinPixels > 0 ? sumX / skinPixels : centerX;

    // -------------------------------------------------------------
    // THỬ THÁCH 0: LOOK_STRAIGHT (Nhìn thẳng, giữ khuôn mặt ổn định)
    // -------------------------------------------------------------
    if (livenessStep === 0) {
      trackerRef.current.stableFrames++;
      const prog = Math.min(100, Math.round((trackerRef.current.stableFrames / 18) * 100));
      setChallengeProgress(prog);
      setLivenessFeedback(`Đang giữ ổn định khuôn mặt... (${prog}%)`);

      if (prog >= 100) {
        trackerRef.current.baselineCentroidX = currentCentroidX;
        trackerRef.current.stableFrames = 0;
        setLivenessPassedSteps((prev) => [true, prev[1], prev[2]]);
        setLivenessStep(1);
        setChallengeProgress(0);
        toast.success('Đã xác nhận nhìn thẳng!');
      }
      return;
    }

    // -------------------------------------------------------------
    // THỬ THÁCH 1: TURN_LEFT (Nghiêng nhẹ đầu sang bên trái)
    // -------------------------------------------------------------
    if (livenessStep === 1) {
      const base = trackerRef.current.baselineCentroidX || centerX;
      // Do video dùng scaleX(-1) nên khi quay đầu sang trái, trọng tâm da sẽ lệch ngang
      const diffX = Math.abs(currentCentroidX - base);

      if (diffX < 7) {
        // Chưa thực hiện quay đầu -> Không tăng tiến trình!
        setLivenessFeedback('Vui lòng quay mặt sang bên trái khoảng 20 độ...');
        setChallengeProgress((prev) => Math.max(0, prev - 2));
      } else {
        // Người dùng đã quay đầu thực tế
        trackerRef.current.turnedFrames++;
        const prog = Math.min(100, Math.round((trackerRef.current.turnedFrames / 14) * 100));
        setChallengeProgress(prog);
        setLivenessFeedback(`Đã phát hiện quay đầu sang trái! Giữ thêm một chút... (${prog}%)`);

        if (prog >= 100) {
          trackerRef.current.turnedFrames = 0;
          setLivenessPassedSteps((prev) => [prev[0], true, prev[2]]);
          setLivenessStep(2);
          setChallengeProgress(0);
          toast.success('Đã xác nhận quay đầu sang trái!');
        }
      }
      return;
    }

    // -------------------------------------------------------------
    // THỬ THÁCH 2: BLINK (Chớp mắt tự nhiên 2 lần)
    // -------------------------------------------------------------
    if (livenessStep === 2) {
      // Quét dải mắt (Eye Strip: y từ 80 đến 110, x từ 65 đến 175)
      let eyeStripEnergy = 0;
      let eyeSamples = 0;

      for (let y = 80; y <= 110; y += 3) {
        for (let x = 65; x <= 175; x += 3) {
          const idx = (y * 240 + x) * 4;
          const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          eyeStripEnergy += lum;
          eyeSamples++;
        }
      }

      const currentEyeEnergy = eyeSamples > 0 ? eyeStripEnergy / eyeSamples : 0;
      const prevEye = trackerRef.current.prevEyeEnergy;
      trackerRef.current.prevEyeEnergy = currentEyeEnergy;

      if (prevEye !== null) {
        const delta = Math.abs(currentEyeEnergy - prevEye);

        if (trackerRef.current.blinkCooldown > 0) {
          trackerRef.current.blinkCooldown--;
        } else {
          // Khi mắt chớp: Đóng mi mắt -> năng lượng biến thiên mạnh đột ngột (> 5.0)
          if (delta >= 5.0 && trackerRef.current.blinkState === 'IDLE') {
            trackerRef.current.blinkState = 'PEAK';
          } else if (delta < 2.5 && trackerRef.current.blinkState === 'PEAK') {
            // Mắt mở lại hoàn tất 1 chu kỳ chớp
            trackerRef.current.blinkState = 'IDLE';
            trackerRef.current.blinkCooldown = 4; // Tránh đếm lặp trong 350ms

            const nextBlinks = blinksCount + 1;
            setBlinksCount(nextBlinks);

            if (nextBlinks === 1) {
              setChallengeProgress(50);
              setLivenessFeedback('Đã nhận diện: 1/2 lần chớp mắt. Hãy chớp thêm 1 lần...');
              toast.info('Đã ghi nhận 1 lần chớp mắt!');
            } else if (nextBlinks >= 2) {
              setChallengeProgress(100);
              setLivenessPassedSteps((prev) => [prev[0], prev[1], true]);
              setLivenessFeedback('Đã nhận diện: 2/2 lần chớp mắt! Hoàn thành cử chỉ.');
              toast.success('Sinh trắc học cử chỉ đạt chuẩn 100%!');

              // Dừng camera và chuyển sang gửi xác thực backend
              setTimeout(() => {
                handleCompleteBiometricsAndTransition();
              }, 400);
            }
          }
        }
      }

      if (blinksCount === 0) {
        setLivenessFeedback('Vui lòng chớp mắt tự nhiên 2 lần...');
      }
    }
  };

  const handleRestartLiveness = () => {
    setLivenessStep(0);
    setChallengeProgress(0);
    setBlinksCount(0);
    setLivenessPassedSteps([false, false, false]);
    trackerRef.current = {
      stableFrames: 0,
      baselineCentroidX: null,
      turnedFrames: 0,
      prevEyeEnergy: null,
      blinkState: 'IDLE',
      blinkCooldown: 0,
      faceDetectedFrames: 0,
    };
    setLivenessFeedback('Vui lòng căn chỉnh khuôn mặt vào giữa khung tròn...');
  };

  const handleCompleteBiometricsAndTransition = async () => {
    setLivenessLoading(true);
    try {
      let liveBlob = null;
      if (videoRef.current && cameraActive) {
        const canvas = document.createElement('canvas');
        canvas.width = videoRef.current.videoWidth || 640;
        canvas.height = videoRef.current.videoHeight || 480;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        liveBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
      }

      if (!liveBlob) {
        throw new Error('Chưa ghi nhận được hình ảnh trực tiếp từ camera. Vui lòng thử lại!');
      }

      const formData = new FormData();
      formData.append('liveFrame', liveBlob, 'live_face.jpg');
      formData.append('sessionId', 'SESSION_' + Date.now());

      const bioData = await api.upload('/api/ekyc/verify-biometrics', formData);

      // KIỂM TRA NGHIỆP VỤ THỰC TẾ: CHỈ CHUYỂN BƯỚC KHI KẾT QUẢ ĐẠT YÊU CẦU
      if (!bioData || !bioData.passed || bioData.faceMatchScore < 0.75) {
        const failMsg = bioData?.message || EKYC_ERROR_MESSAGES[bioData?.errorCode] || 'Xác thực sinh trắc học hoặc so khớp khuôn mặt không đạt chuẩn. Vui lòng thực hiện lại!';
        toast.error(failMsg, { duration: 2500 });
        handleRestartLiveness();
        return;
      }

      if (bioData?.facePhotoUrl) {
        setCapturedLiveFaceUrl(bioData.facePhotoUrl);
      }

      toast.success('Khuôn mặt đạt chuẩn sinh trắc học cử chỉ & So khớp 1:1 thành công! Đang mở Hợp đồng cam kết...', { duration: 2000 });
      stopCamera();

      // TỰ ĐỘNG CHUYỂN TỚI BƯỚC HỢP ĐỒNG CAM KẾT
      setTimeout(() => {
        setStep('CONTRACT');
      }, 500);
    } catch (err) {
      console.warn('Lỗi kiểm tra biometrics:', err);
      toast.error(err.response?.data?.message || err.message || 'Xác thực sinh trắc học thất bại. Vui lòng thử lại!', { duration: 2500 });
      handleRestartLiveness();
    } finally {
      setLivenessLoading(false);
    }
  };

  // =========================================================
  // YÊU CẦU 4: HỢP ĐỒNG A4 GIẤY TRẮNG & CHỮ KÝ 2 BÊN
  // =========================================================
  const clearSignatureCanvas = () => {
    if (sigCanvasRef.current) {
      const ctx = sigCanvasRef.current.getContext('2d');
      ctx.clearRect(0, 0, sigCanvasRef.current.width, sigCanvasRef.current.height);
    }
    setHasDrawnSignature(false);
  };

  const startDrawing = (e) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
    const clientY = e.clientY || (e.touches && e.touches[0]?.clientY);
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1e3a8a'; // Xanh mực bút ký chính thức
    setIsDrawing(true);
    setHasDrawnSignature(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
    const clientY = e.clientY || (e.touches && e.touches[0]?.clientY);
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const ctx = canvas.getContext('2d');
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const handleUploadSignatureFile = async (file) => {
    if (!file) return;
    setUploadedSignatureFile(file);

    // Đọc ngay DataURL cho xem trước và fallback
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      setUploadedSignaturePreview(dataUrl);
      setFinalSignatureUrl(dataUrl);
    };
    reader.readAsDataURL(file);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.upload('/api/upload', formData);
      if (res?.url) {
        setFinalSignatureUrl(res.url);
        toast.success('Đã tải lên tệp chữ ký số hợp lệ!', { duration: 1500 });
      }
    } catch (err) {
      console.warn('Lỗi tải tệp chữ ký lên máy chủ:', err);
    }
  };

  const handleSubmitContract = async () => {
    if (!agreeTerms) {
      toast.warning('Vui lòng đọc và bấm chọn đồng ý cam kết điều khoản chuyên môn!', { duration: 2000 });
      return;
    }

    // Kiểm tra đã có chữ ký hay chưa
    const hasSig = hasDrawnSignature || uploadedSignaturePreview || finalSignatureUrl;
    if (!hasSig) {
      toast.warning('Vui lòng ký tên vào khung chữ ký của Bên B (Vẽ chữ ký tay hoặc tải ảnh chữ ký số)!', { duration: 2500 });
      return;
    }

    setSubmittingContract(true);
    try {
      // 1. Xuất chữ ký nếu vẽ trên canvas
      let sigUrl = finalSignatureUrl || uploadedSignaturePreview;
      if (hasDrawnSignature && sigCanvasRef.current) {
        try {
          const dataUrl = sigCanvasRef.current.toDataURL('image/png');
          sigUrl = dataUrl;
          const blob = await (await fetch(dataUrl)).blob();
          const sigFormData = new FormData();
          sigFormData.append('file', blob, 'signature_b.png');
          const res = await api.upload('/api/upload', sigFormData);
          if (res?.url) {
            sigUrl = res.url;
          }
        } catch {
          if (sigCanvasRef.current) {
            sigUrl = sigCanvasRef.current.toDataURL('image/png');
          }
        }
      } else if (uploadedSignatureFile && (!sigUrl || sigUrl.startsWith('blob:'))) {
        try {
          const sigFormData = new FormData();
          sigFormData.append('file', uploadedSignatureFile);
          const res = await api.upload('/api/upload', sigFormData);
          if (res?.url) {
            sigUrl = res.url;
          }
        } catch (e) {
          console.warn('Lỗi tải file chữ ký:', e);
        }
      }

      // 2. Đảm bảo studentCardUrl không phải là blob
      let finalCardUrl = studentCardUrl;
      if ((!finalCardUrl || finalCardUrl.startsWith('blob:')) && studentCardFile) {
        try {
          const cardFormData = new FormData();
          cardFormData.append('file', studentCardFile);
          const res = await api.upload('/api/upload', cardFormData);
          if (res?.url) {
            finalCardUrl = res.url;
          } else if (studentCardPreview && !studentCardPreview.startsWith('blob:')) {
            finalCardUrl = studentCardPreview;
          }
        } catch {
          if (studentCardPreview && !studentCardPreview.startsWith('blob:')) {
            finalCardUrl = studentCardPreview;
          }
        }
      }

      // 3. Đảm bảo ảnh mặt trước và mặt sau CCCD lấy đúng ảnh của hộ lý hiện tại
      let finalFrontUrl = extractedData?.frontPreviewUrl || extractedData?.frontObjectKey;
      let finalBackUrl = extractedData?.backPreviewUrl || extractedData?.backObjectKey;

      if ((!finalFrontUrl || finalFrontUrl.startsWith('blob:')) && frontFile) {
        try {
          const frontFormData = new FormData();
          frontFormData.append('file', frontFile);
          const res = await api.upload('/api/upload', frontFormData);
          if (res?.url) finalFrontUrl = res.url;
        } catch (e) {
          console.warn('Lỗi tải mặt trước CCCD:', e);
        }
      }

      if ((!finalBackUrl || finalBackUrl.startsWith('blob:')) && backFile) {
        try {
          const backFormData = new FormData();
          backFormData.append('file', backFile);
          const res = await api.upload('/api/upload', backFormData);
          if (res?.url) finalBackUrl = res.url;
        } catch (e) {
          console.warn('Lỗi tải mặt sau CCCD:', e);
        }
      }

      const payload = {
        idNumber: confirmedData.idNumber || extractedData?.idNumber || user?.idCardNumber || '',
        fullName: confirmedData.fullName || extractedData?.fullName || user?.fullName || 'HỘ LÝ SINH VIÊN Y DƯỢC',
        frontUrl: finalFrontUrl || '',
        backUrl: finalBackUrl || '',
        faceUrl: (capturedLiveFaceUrl && !capturedLiveFaceUrl.startsWith('blob:')) ? capturedLiveFaceUrl : '',
        contractType: contractRole,
        studentCardUrl: finalCardUrl || '',
        signatureUrl: (sigUrl && !sigUrl.startsWith('blob:')) ? sigUrl : '',
        dob: confirmedData.dob || extractedData?.dob || '',
        gender: confirmedData.gender || 'Nam',
        residence: confirmedData.residence || extractedData?.residence || extractedData?.address || '',
        origin: confirmedData.origin || extractedData?.origin || '',
        expiryDate: confirmedData.expiryDate || extractedData?.expiryDate || '',
      };

      await api.post('/api/ekyc/confirm-caregiver-verification', payload);

      toast.success('Đã nộp Hợp đồng cam kết thành công! Hồ sơ đang chờ Ban Quản trị phê duyệt.', { duration: 2500 });
      setStep('WAITING_APPROVAL');

      if (onVerificationSuccess) {
        onVerificationSuccess({ ...extractedData, ekycStatus: 'UNVERIFIED' });
      }
    } catch (err) {
      console.error('Lỗi gửi hợp đồng cam kết:', err);
      toast.error(err.message || 'Không thể lưu hợp đồng. Vui lòng thử lại.', { duration: 2000 });
    } finally {
      setSubmittingContract(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)', zIndex: 10600 }}>
      <div className="modal-dialog modal-dialog-centered modal-lg" style={{ maxWidth: step === 'CONTRACT' ? '880px' : '780px' }}>
        <div className="modal-content bg-white text-dark rounded-4 shadow-lg border-0 overflow-hidden">
          {/* Header */}
          <div className="modal-header border-bottom bg-light px-3 px-sm-4 py-2.5 py-sm-3 d-flex align-items-start justify-content-between position-relative">
            <div className="pe-2" style={{ minWidth: 0, flex: 1 }}>
              <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                <span className="badge bg-primary-subtle text-primary fw-semibold px-2 py-0.5 rounded-pill small">
                  {contractRole === 'PROFESSIONAL' ? 'Hộ Lý Chuyên Nghiệp' : 'Sinh Viên Y Dược'}
                </span>
              </div>
              <h5 className="modal-title fw-bold text-dark mb-0 fs-6 fs-sm-5" style={{ wordBreak: 'break-word', lineHeight: 1.35 }}>
                {step === 'CARD_SCAN' && 'Bước 1: Quét CCCD Gắn Chip & Bổ Sung Hồ Sơ'}
                {step === 'LIVENESS' && 'Bước 2: Xác Thực Khuôn Mặt Liveness'}
                {step === 'CONTRACT' && 'Bước 3: Ký Hợp Đồng Hợp Tác Chăm Sóc'}
                {step === 'WAITING_APPROVAL' && 'Bước 4: Hồ Sơ Chờ Phê Duyệt'}
              </h5>
            </div>
            <button
              type="button"
              className="btn-close flex-shrink-0 mt-1"
              onClick={onClose}
              aria-label="Đóng"
              style={{ zIndex: 10 }}
            ></button>
          </div>

          <div className="modal-body p-4" style={{ maxHeight: '82vh', overflowY: 'auto' }}>
            {/* ======================================================== */}
            {/* BƯỚC 1: QUÉT CCCD 2 MẶT & HIỂN THỊ DỮ LIỆU DƯỚI KHUNG     */}
            {/* ======================================================== */}
            {step === 'CARD_SCAN' && (
              <div>
                <p className="text-muted small mb-3">
                  Tải lên ảnh 2 mặt thẻ CCCD gắn chip rõ nét để hệ thống tự động nhận diện và trích xuất thông tin.
                </p>

                {/* 2 Khung quét CCCD đồng bộ phong cách CareGiv */}
                <div className="row g-3 mb-3">
                  {/* Mặt trước */}
                  <div className="col-md-6">
                    <div
                      className="border rounded-4 p-3 text-center bg-light h-100 d-flex flex-column justify-content-between position-relative"
                      style={{ borderStyle: 'dashed', borderWidth: '2px', borderColor: frontPreviewUrl ? '#10b981' : '#cbd5e1' }}
                    >
                      <div>
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <strong className="small text-dark">
                            <i className="ti ti-id me-1 text-primary"></i> 1. Mặt trước CCCD
                          </strong>
                          {frontPreviewUrl && (
                            <span className="badge bg-success-subtle text-success small">Đã nạp ảnh</span>
                          )}
                        </div>

                        <div
                          className="ratio ratio-16x9 rounded-3 overflow-hidden bg-white border d-flex align-items-center justify-content-center mb-2"
                          style={{ minHeight: '140px' }}
                        >
                          {frontPreviewUrl ? (
                            <img src={frontPreviewUrl} alt="Mặt trước" className="w-100 h-100 object-fit-cover" />
                          ) : (
                            <div className="text-muted small p-3">
                              <i className="ti ti-camera fs-1 d-block mb-1 text-secondary opacity-50"></i>
                              <span>Chọn hoặc chụp ảnh mặt trước</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div>
                        <input
                          type="file"
                          accept="image/*"
                          id="frontUpload"
                          className="d-none"
                          onChange={(e) => handleSelectCccdFile('FRONT', e.target.files[0])}
                        />
                        <label htmlFor="frontUpload" className="btn btn-sm btn-outline-primary rounded-pill w-100 fw-semibold">
                          <i className="ti ti-upload me-1"></i> {frontPreviewUrl ? 'Đổi ảnh mặt trước' : 'Tải ảnh mặt trước'}
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Mặt sau */}
                  <div className="col-md-6">
                    <div
                      className="border rounded-4 p-3 text-center bg-light h-100 d-flex flex-column justify-content-between position-relative"
                      style={{ borderStyle: 'dashed', borderWidth: '2px', borderColor: backPreviewUrl ? '#10b981' : '#cbd5e1' }}
                    >
                      <div>
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <strong className="small text-dark">
                            <i className="ti ti-barcode me-1 text-primary"></i> 2. Mặt sau CCCD (Có mã MRZ)
                          </strong>
                          {backPreviewUrl && (
                            <span className="badge bg-success-subtle text-success small">Đã nạp ảnh</span>
                          )}
                        </div>

                        <div
                          className="ratio ratio-16x9 rounded-3 overflow-hidden bg-white border d-flex align-items-center justify-content-center mb-2"
                          style={{ minHeight: '140px' }}
                        >
                          {backPreviewUrl ? (
                            <img src={backPreviewUrl} alt="Mặt sau" className="w-100 h-100 object-fit-cover" />
                          ) : (
                            <div className="text-muted small p-3">
                              <i className="ti ti-barcode fs-1 d-block mb-1 text-secondary opacity-50"></i>
                              <span>Chứa dải ký tự IDVNM...</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div>
                        <input
                          type="file"
                          accept="image/*"
                          id="backUpload"
                          className="d-none"
                          onChange={(e) => handleSelectCccdFile('BACK', e.target.files[0])}
                        />
                        <label htmlFor="backUpload" className="btn btn-sm btn-outline-primary rounded-pill w-100 fw-semibold">
                          <i className="ti ti-upload me-1"></i> {backPreviewUrl ? 'Đổi ảnh mặt sau' : 'Tải ảnh mặt sau'}
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Nút bấm Quét & Trích xuất */}
                {!extractedData && (
                  <button
                    type="button"
                    className="btn btn-primary w-100 py-2.5 rounded-pill fw-semibold shadow-sm mb-3"
                    onClick={handleScanBothSides}
                    disabled={!frontFile || !backFile || scanningLoading}
                  >
                    {scanningLoading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Đang quét đa tầng OCR & Kiểm định hình học thẻ...
                      </>
                    ) : (
                      <>
                        <i className="ti ti-scan me-1"></i> Bắt đầu Quét &amp; Bóc Tách Dữ Liệu
                      </>
                    )}
                  </button>
                )}

                {/* YÊU CẦU 1: HIỂN THỊ DỮ LIỆU ĐỂ CONFIRM LẠI TRƯỚC KHI TIẾP TỤC */}
                {extractedData && (
                  <div
                    className="card border-0 rounded-4 shadow-sm overflow-hidden mb-4 text-start"
                    style={{
                      background: 'linear-gradient(180deg, #f0fdf9 0%, #ffffff 100%)',
                      border: '1.5px solid #a7f3d0',
                    }}
                  >
                    {/* Header bar */}
                    <div
                      className="px-4 py-3 border-bottom d-flex justify-content-between align-items-center flex-wrap gap-2"
                      style={{ backgroundColor: 'rgba(255, 255, 255, 0.8)', borderColor: '#e6f4ea' }}
                    >
                      <div className="d-flex align-items-center gap-2.5">
                        <div
                          className="rounded-circle d-flex align-items-center justify-content-center text-white shadow-xs"
                          style={{ width: '38px', height: '38px', background: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)' }}
                        >
                          <i className="ti ti-id-badge-2 fs-5"></i>
                        </div>
                        <div>
                          <div className="d-flex align-items-center gap-2">
                            <h6 className="fw-bold text-dark mb-0" style={{ fontSize: '0.98rem' }}>
                              Thông Tin Trích Xuất Từ CCCD Gắn Chip
                            </h6>
                            <span
                              className="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2.5 py-0.5 fw-semibold"
                              style={{ fontSize: '0.72rem' }}
                            >
                              <i className="ti ti-shield-check me-1"></i> Hợp Lệ
                            </span>
                          </div>
                          <small className="text-muted" style={{ fontSize: '0.78rem' }}>
                            Hệ thống bóc tách tự động đa tầng. Bạn có thể kiểm tra và chỉnh sửa nhanh nếu có sai sót.
                          </small>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1 shadow-xs fw-semibold d-flex align-items-center gap-1"
                        style={{ fontSize: '0.78rem' }}
                        onClick={() => setExtractedData(null)}
                      >
                        <i className="ti ti-refresh"></i>
                        <span>Quét lại ảnh</span>
                      </button>
                    </div>

                    {/* Body input grid */}
                    <div className="p-4">
                      <div className="row g-3 text-start">
                        {/* Họ và tên */}
                        <div className="col-md-6">
                          <label className="form-label small fw-semibold text-secondary mb-1.5 d-flex align-items-center gap-1.5">
                            <i className="ti ti-user text-success"></i>
                            <span>Họ và tên (In hoa):</span>
                          </label>
                          <input
                            type="text"
                            className="form-control rounded-3 fw-bold text-uppercase"
                            style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', padding: '9px 14px' }}
                            value={confirmedData.fullName}
                            onChange={(e) => setConfirmedData({ ...confirmedData, fullName: e.target.value })}
                            placeholder="NGUYỄN VĂN A"
                          />
                        </div>

                        {/* Số CCCD 12 số */}
                        <div className="col-md-6">
                          <label className="form-label small fw-semibold text-secondary mb-1.5 d-flex align-items-center gap-1.5">
                            <i className="ti ti-credit-card text-success"></i>
                            <span>Số Căn cước công dân (12 chữ số):</span>
                          </label>
                          <input
                            type="text"
                            className="form-control rounded-3 font-monospace text-primary fw-bold"
                            style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', padding: '9px 14px', letterSpacing: '0.5px' }}
                            value={confirmedData.idNumber}
                            onChange={(e) => setConfirmedData({ ...confirmedData, idNumber: e.target.value })}
                            placeholder="087205004104"
                          />
                        </div>

                        {/* Ngày sinh */}
                        <div className="col-md-4">
                          <label className="form-label small fw-semibold text-secondary mb-1.5 d-flex align-items-center gap-1.5">
                            <i className="ti ti-calendar text-success"></i>
                            <span>Ngày sinh:</span>
                          </label>
                          <input
                            type="text"
                            className="form-control rounded-3"
                            style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', padding: '9px 14px' }}
                            placeholder="DD/MM/YYYY"
                            value={confirmedData.dob}
                            onChange={(e) => setConfirmedData({ ...confirmedData, dob: e.target.value })}
                          />
                        </div>

                        {/* Giới tính */}
                        <div className="col-md-4">
                          <label className="form-label small fw-semibold text-secondary mb-1.5 d-flex align-items-center gap-1.5">
                            <i className="ti ti-gender-bigender text-success"></i>
                            <span>Giới tính:</span>
                          </label>
                          <select
                            className="form-select rounded-3"
                            style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', padding: '9px 14px' }}
                            value={confirmedData.gender}
                            onChange={(e) => setConfirmedData({ ...confirmedData, gender: e.target.value })}
                          >
                            <option value="Nam">Nam</option>
                            <option value="Nữ">Nữ</option>
                          </select>
                        </div>

                        {/* Có giá trị đến */}
                        <div className="col-md-4">
                          <label className="form-label small fw-semibold text-secondary mb-1.5 d-flex align-items-center gap-1.5">
                            <i className="ti ti-calendar-event text-success"></i>
                            <span>Có giá trị đến:</span>
                          </label>
                          <input
                            type="text"
                            className="form-control rounded-3 font-monospace"
                            style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', padding: '9px 14px' }}
                            placeholder="DD/MM/YYYY hoặc Không thời hạn"
                            value={confirmedData.expiryDate}
                            onChange={(e) => setConfirmedData({ ...confirmedData, expiryDate: e.target.value })}
                          />
                        </div>

                        {/* Nơi thường trú */}
                        <div className="col-12">
                          <label className="form-label small fw-semibold text-secondary mb-1.5 d-flex align-items-center gap-1.5">
                            <i className="ti ti-map-pin text-success"></i>
                            <span>Nơi thường trú:</span>
                          </label>
                          <textarea
                            rows="2"
                            className="form-control rounded-3"
                            style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', padding: '10px 14px', resize: 'vertical' }}
                            placeholder="Địa chỉ thường trú theo mặt trước CCCD / dữ liệu chip"
                            value={confirmedData.residence}
                            onChange={(e) => setConfirmedData({ ...confirmedData, residence: e.target.value })}
                          />
                        </div>
                      </div>

                      {/* Section Tải lên Giấy tờ chuyên môn */}
                      <div className="mt-4 pt-3 border-top" style={{ borderColor: '#e2e8f0' }}>
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <div className="d-flex align-items-center gap-2">
                            <i className={`ti ${contractRole === 'STUDENT' ? 'ti-school text-primary' : 'ti-certificate text-success'} fs-5`}></i>
                            <div>
                              <strong className="text-dark small d-block">
                                {contractRole === 'STUDENT' ? 'Tải lên Thẻ Sinh Viên Y Dược' : 'Tải lên Bằng Cấp / Chứng Chỉ Hành Nghề'}
                              </strong>
                              <small className="text-muted" style={{ fontSize: '0.78rem' }}>
                                {contractRole === 'STUDENT'
                                  ? 'Thẻ sinh viên còn hiệu lực của trường ĐH/CĐ Y Dược để xác thực tư cách thực tập sinh'
                                  : 'Bằng tốt nghiệp Y/Điều dưỡng hoặc Chứng chỉ hành nghề y tế hợp pháp'}
                              </small>
                            </div>
                          </div>
                          <span className="badge bg-danger-subtle text-danger border border-danger-subtle rounded-pill px-2.5 py-1 small fw-semibold">
                            Bắt buộc
                          </span>
                        </div>

                        <div
                          className="rounded-4 p-3 text-center position-relative transition-all"
                          style={{
                            backgroundColor: studentCardPreview ? '#f0fdf4' : '#f8fafc',
                            border: studentCardPreview ? '2px solid #10b981' : '2px dashed #0d9488',
                          }}
                        >
                          {studentCardPreview ? (
                            <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap flex-sm-nowrap">
                              <div className="rounded-3 overflow-hidden border shadow-xs" style={{ width: '130px', height: '85px', minWidth: '130px' }}>
                                <img src={studentCardPreview} alt="Giấy tờ chuyên môn" className="w-100 h-100 object-fit-cover" />
                              </div>
                              <div className="text-start flex-grow-1">
                                <span className="fw-bold text-success small d-flex align-items-center gap-1 mb-1">
                                  <i className="ti ti-circle-check fs-5"></i>
                                  {contractRole === 'STUDENT' ? 'Đã đính kèm Thẻ sinh viên Y Dược' : 'Đã đính kèm Bằng cấp/Chứng chỉ'}
                                </span>
                                <span className="small text-secondary d-block font-monospace" style={{ fontSize: '0.78rem' }}>
                                  {studentCardFile?.name || 'Tệp hình ảnh đã nạp sẵn'}
                                </span>
                                <small className="text-muted">Đã sẵn sàng chuyển tới Quản trị viên duyệt sau khi ký hợp đồng</small>
                              </div>
                              <div>
                                <input
                                  type="file"
                                  accept="image/*"
                                  id="studentCardReplace"
                                  className="d-none"
                                  onChange={(e) => handleCredentialUpload(e.target.files[0])}
                                />
                                <label htmlFor="studentCardReplace" className="btn btn-sm btn-outline-secondary rounded-pill px-3 shadow-xs fw-semibold">
                                  <i className="ti ti-refresh me-1"></i> Đổi ảnh
                                </label>
                              </div>
                            </div>
                          ) : (
                            <div className="py-2">
                              <div
                                className="rounded-circle d-flex align-items-center justify-content-center mx-auto mb-2"
                                style={{ width: '48px', height: '48px', backgroundColor: '#f1f5f9', color: '#64748b' }}
                              >
                                <i className="ti ti-photo-x fs-3"></i>
                              </div>
                              <span className="fw-bold text-dark small d-block mb-1">
                                Chưa có ảnh nào
                              </span>
                              <span className="text-muted small d-block mb-2" style={{ fontSize: '0.76rem' }}>
                                {contractRole === 'STUDENT'
                                  ? 'Vui lòng tải lên ảnh chụp Thẻ Sinh Viên Y Dược còn hiệu lực (JPEG, PNG)'
                                  : 'Vui lòng tải lên ảnh chụp Bằng cấp y tế / Chứng chỉ hành nghề (JPEG, PNG)'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                id="studentCardUpload"
                                className="d-none"
                                onChange={(e) => handleCredentialUpload(e.target.files[0])}
                              />
                              <label htmlFor="studentCardUpload" className="btn btn-sm btn-primary rounded-pill px-4 py-1.5 fw-semibold shadow-xs">
                                <i className="ti ti-upload me-1"></i> Chọn tệp từ máy
                              </label>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Nút bấm chuyển sang bước sinh trắc học */}
                      <div className="mt-4 pt-2">
                        <button
                          type="button"
                          className="btn w-100 py-2.5 rounded-pill text-white fw-bold shadow-sm d-flex align-items-center justify-content-center gap-2"
                          style={{ background: 'linear-gradient(135deg, #068075 0%, #059669 100%)', fontSize: '0.95rem' }}
                          onClick={handleConfirmCccdAndProceedToLiveness}
                          disabled={uploadingCredential}
                        >
                          <i className="ti ti-shield-check fs-5"></i>
                          <span>XÁC NHẬN THÔNG TIN &amp; BẮT ĐẦU QUÉT SINH TRẮC HỌC</span>
                          <i className="ti ti-arrow-right fs-5"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ======================================================== */}
            {/* BƯỚC 2: QUÉT SINH TRẮC HỌC CỬ CHỈ (LIVENESS ACTIVE)      */}
            {/* ======================================================== */}
            {step === 'LIVENESS' && (
              <div className="py-2" style={{ maxWidth: '560px', margin: '0 auto' }}>
                {/* 3 Viên thuốc tiến trình chỉ dẫn cử chỉ */}
                <div className="d-flex justify-content-center align-items-center gap-2 mb-3">
                  {LIVENESS_CHALLENGES.map((c, idx) => {
                    const isPassed = livenessPassedSteps[idx];
                    const isActive = livenessStep === idx && !isPassed;
                    return (
                      <div
                        key={c.key}
                        className={`d-flex align-items-center gap-1.5 px-3 py-1.5 rounded-pill small fw-semibold transition-all ${
                          isPassed
                            ? 'bg-success text-white shadow-sm'
                            : isActive
                            ? 'text-white shadow-sm'
                            : 'bg-light text-muted border'
                        }`}
                        style={isActive ? { backgroundColor: '#0d9488', border: '1px solid #0f766e' } : {}}
                      >
                        {isPassed ? (
                          <i className="ti ti-check fs-6 text-white"></i>
                        ) : (
                          <span
                            className="d-inline-flex align-items-center justify-content-center rounded-circle small"
                            style={{
                              width: '18px',
                              height: '18px',
                              fontSize: '0.72rem',
                              backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : '#e2e8f0',
                              color: isActive ? '#fff' : '#64748b',
                            }}
                          >
                            {idx + 1}
                          </span>
                        )}
                        <span>{c.key === 'LOOK_STRAIGHT' ? 'Nhìn thẳng' : c.key === 'TURN_LEFT' ? 'Quay mặt trái' : 'Chớp mắt (2 lần)'}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Tiêu đề & Hướng dẫn cử chỉ với chiều cao cố định chống giật màn hình */}
                <div className="text-center mb-3" style={{ minHeight: '68px' }}>
                  <h5 className="fw-bold text-dark mb-1 d-flex align-items-center justify-content-center gap-2">
                    <span className="badge rounded-circle p-1 bg-teal-subtle text-teal" style={{ backgroundColor: '#ccfbf1', color: '#0f766e' }}>
                      <i className={`ti ${livenessStep === 0 ? 'ti-face-id' : livenessStep === 1 ? 'ti-rotate-2' : 'ti-eye'} fs-5`}></i>
                    </span>
                    {LIVENESS_CHALLENGES[livenessStep].label}
                  </h5>
                  <p className="text-muted small mb-0">
                    {LIVENESS_CHALLENGES[livenessStep].hint}
                  </p>
                </div>

                {/* KHUNG QUÉT CỐ ĐỊNH HOÀN TOÀN (FIXED SCANNING VIEWPORT) */}
                {/* Khung được cố định tuyệt đối về kích thước & tọa độ, không dịch chuyển theo khuôn mặt */}
                <div
                  className="position-relative mx-auto mb-3 shadow-lg overflow-hidden"
                  style={{
                    width: '320px',
                    height: '380px',
                    borderRadius: '28px',
                    backgroundColor: '#090d16',
                    border: livenessPassedSteps[livenessStep] ? '3.5px solid #10b981' : '3.5px solid #0d9488',
                    boxShadow: livenessPassedSteps[livenessStep]
                      ? '0 16px 40px -10px rgba(16, 185, 129, 0.45)'
                      : '0 16px 40px -10px rgba(13, 148, 136, 0.35)',
                    transition: 'border-color 0.3s ease, box-shadow 0.3s ease',
                  }}
                >
                  {/* Camera Video cố định bên trong */}
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-100 h-100 object-fit-cover"
                    style={{ transform: 'scaleX(-1)' }}
                  />

                  {/* 4 Góc định vị HUD công nghệ cao (Stationary HUD Reticle Brackets) */}
                  <div
                    className="position-absolute"
                    style={{
                      top: '14px',
                      left: '14px',
                      width: '24px',
                      height: '24px',
                      borderTop: '3.5px solid #10b981',
                      borderLeft: '3.5px solid #10b981',
                      borderTopLeftRadius: '8px',
                      pointerEvents: 'none',
                    }}
                  />
                  <div
                    className="position-absolute"
                    style={{
                      top: '14px',
                      right: '14px',
                      width: '24px',
                      height: '24px',
                      borderTop: '3.5px solid #10b981',
                      borderRight: '3.5px solid #10b981',
                      borderTopRightRadius: '8px',
                      pointerEvents: 'none',
                    }}
                  />
                  <div
                    className="position-absolute"
                    style={{
                      bottom: '22px',
                      left: '14px',
                      width: '24px',
                      height: '24px',
                      borderBottom: '3.5px solid #10b981',
                      borderLeft: '3.5px solid #10b981',
                      borderBottomLeftRadius: '8px',
                      pointerEvents: 'none',
                    }}
                  />
                  <div
                    className="position-absolute"
                    style={{
                      bottom: '22px',
                      right: '14px',
                      width: '24px',
                      height: '24px',
                      borderBottom: '3.5px solid #10b981',
                      borderRight: '3.5px solid #10b981',
                      borderBottomRightRadius: '8px',
                      pointerEvents: 'none',
                    }}
                  />

                  {/* Khuôn elip sinh trắc học cố định ở giữa (Fixed Oval Guide Mask) */}
                  <div
                    className="position-absolute top-50 start-50 translate-middle pointer-events-none"
                    style={{
                      width: '205px',
                      height: '265px',
                      borderRadius: '50%',
                      border: livenessPassedSteps[livenessStep]
                        ? '2px solid rgba(16, 185, 129, 0.9)'
                        : '2px dashed rgba(255, 255, 255, 0.5)',
                      boxShadow: livenessPassedSteps[livenessStep]
                        ? '0 0 20px rgba(16, 185, 129, 0.4) inset'
                        : 'none',
                      transition: 'border 0.3s ease, box-shadow 0.3s ease',
                    }}
                  >
                    {/* Dấu định vị tâm chữ thập tinh tế */}
                    <div
                      className="position-absolute top-50 start-50 translate-middle"
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(255,255,255,0.3)',
                      }}
                    />
                  </div>

                  {/* Huy hiệu HUD cố định phía trên: Quan sát chuyển động */}
                  <div
                    className="position-absolute top-0 start-50 translate-middle-x mt-2.5 px-3 py-1 rounded-pill pointer-events-none d-flex align-items-center gap-1.5"
                    style={{
                      backgroundColor: 'rgba(15, 23, 42, 0.75)',
                      backdropFilter: 'blur(6px)',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      fontSize: '0.74rem',
                      color: '#f8fafc',
                    }}
                  >
                    <span
                      className="spinner-grow spinner-grow-sm text-success"
                      style={{ width: '7px', height: '7px' }}
                    />
                    <span>Khung cố định • Quan sát chuyển động khuôn mặt</span>
                  </div>

                  {/* Chỉ báo trạng thái cử chỉ trực tiếp theo từng bước */}
                  {livenessStep === 1 && (
                    <div
                      className="position-absolute start-50 translate-middle-x px-3 py-1 rounded-pill pointer-events-none text-white fw-bold d-flex align-items-center gap-1"
                      style={{
                        bottom: '26px',
                        backgroundColor: 'rgba(13, 148, 136, 0.85)',
                        backdropFilter: 'blur(4px)',
                        fontSize: '0.78rem',
                      }}
                    >
                      <i className="ti ti-arrow-left fs-6"></i>
                      <span>Từ từ quay mặt sang trái</span>
                    </div>
                  )}

                  {livenessStep === 2 && (
                    <div
                      className="position-absolute start-50 translate-middle-x px-3 py-1 rounded-pill pointer-events-none text-white fw-bold d-flex align-items-center gap-1"
                      style={{
                        bottom: '26px',
                        backgroundColor: 'rgba(16, 185, 129, 0.85)',
                        backdropFilter: 'blur(4px)',
                        fontSize: '0.78rem',
                      }}
                    >
                      <i className="ti ti-eye fs-6"></i>
                      <span>Đã chớp: {blinksCount}/2 lần</span>
                    </div>
                  )}

                  {/* Thanh tiến trình tích hợp nằm sát đáy khung cố định */}
                  <div
                    className="position-absolute bottom-0 start-0 end-0"
                    style={{ height: '6px', backgroundColor: 'rgba(255,255,255,0.1)' }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${challengeProgress}%`,
                        backgroundColor: '#10b981',
                        transition: 'width 0.12s linear',
                        boxShadow: '0 0 10px #10b981',
                      }}
                    />
                  </div>
                </div>

                {/* Hộp đánh giá & phản hồi trực tiếp thời gian thực */}
                <div
                  className="rounded-4 p-2.5 mx-auto mb-3 d-flex align-items-center justify-content-center text-center shadow-sm"
                  style={{
                    maxWidth: '420px',
                    minHeight: '52px',
                    background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)',
                    border: '1.5px solid #a7f3d0',
                  }}
                >
                  <div className="d-flex align-items-center gap-2">
                    <span className="spinner-grow spinner-grow-sm text-success" style={{ width: '9px', height: '9px' }}></span>
                    <span className="fw-semibold text-dark small">
                      {livenessFeedback}
                      {livenessStep === 2 && (
                        <strong className="text-success ms-1">({blinksCount}/2 lần)</strong>
                      )}
                    </span>
                  </div>
                </div>

                {/* Thanh phần trăm tiến trình cử chỉ trực quan */}
                <div className="mx-auto mb-3" style={{ maxWidth: '340px' }}>
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <small className="text-muted fw-semibold" style={{ fontSize: '0.75rem' }}>
                      Đánh giá độ chuẩn xác cử chỉ
                    </small>
                    <small className="fw-bold text-success font-monospace" style={{ fontSize: '0.8rem' }}>
                      {challengeProgress}%
                    </small>
                  </div>
                  <div className="progress rounded-pill" style={{ height: '8px', backgroundColor: '#e2e8f0' }}>
                    <div
                      className="progress-bar bg-success progress-bar-striped progress-bar-animated rounded-pill"
                      style={{ width: `${challengeProgress}%`, transition: 'width 0.15s ease' }}
                    />
                  </div>
                </div>

                {/* Nút reset quét lại nếu muốn thao tác lại */}
                <div className="d-flex justify-content-center gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1.5 shadow-sm"
                    onClick={handleRestartLiveness}
                  >
                    <i className="ti ti-refresh me-1"></i> Bắt đầu lại quét cử chỉ
                  </button>
                </div>

                {livenessLoading && (
                  <div className="text-teal small fw-semibold mt-3 p-2 rounded-3 bg-light border" style={{ color: '#0f766e' }}>
                    <span className="spinner-border spinner-border-sm me-2 text-success"></span>
                    Đang so khớp vector khuôn mặt 512 chiều với CCCD...
                  </div>
                )}
              </div>
            )}

            {/* ======================================================== */}
            {/* BƯỚC 3: HỢP ĐỒNG A4 GIẤY TRẮNG & HAI BÊN KÝ TÊN          */}
            {/* ======================================================== */}
            {step === 'CONTRACT' && (
              <div>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="text-muted small">
                    Văn bản cam kết hợp tác y tế theo phân loại:
                  </span>
                  <div className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-1.5 rounded-pill fw-bold">
                    <i className="ti ti-user-check me-1"></i>
                    {contractRole === 'PROFESSIONAL' ? 'HỘ LÝ CHUYÊN NGHIỆP' : 'SINH VIÊN Y DƯỢC THỰC TẬP'}
                  </div>
                </div>

                {/* BẢN HỢP ĐỒNG ĐỊNH DẠNG A4 GIẤY TRẮNG CHUYÊN NGHIỆP */}
                <div
                  className="bg-white p-4 p-md-5 rounded-3 border shadow-sm mb-4 mx-auto text-dark"
                  style={{
                    maxWidth: '740px',
                    fontFamily: '"Times New Roman", Times, serif',
                    lineHeight: '1.6',
                    fontSize: '0.92rem',
                    backgroundColor: '#ffffff',
                    border: '1px solid #cbd5e1',
                  }}
                >
                  {/* Quốc hiệu & Tiêu ngữ */}
                  <div className="text-center mb-3">
                    <h6 className="fw-bold mb-0 text-dark" style={{ letterSpacing: '0.5px' }}>
                      CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
                    </h6>
                    <div className="fw-semibold text-dark small">Độc lập - Tự do - Hạnh phúc</div>
                    <div className="text-muted small">-------o0o-------</div>
                  </div>

                  {/* Tiêu đề Hợp đồng */}
                  <div className="text-center mb-4">
                    <h5 className="fw-bold text-dark text-uppercase mb-1" style={{ fontSize: '1.15rem' }}>
                      HỢP ĐỒNG NGUYÊN TẮC CUNG ỨNG DỊCH VỤ CHĂM SÓC Y TẾ TẠI GIA
                    </h5>
                    <div className="fst-italic text-secondary small">
                      (V/v tuân thủ quy chuẩn y đức, an toàn chuyên môn và phân chia thù lao ca trực)
                    </div>
                    <div className="font-monospace small text-muted mt-1">
                      Số: CGV-2026/HĐ-HL/{confirmedData.idNumber ? confirmedData.idNumber.slice(-6) : 'CAREGIV'}
                    </div>
                  </div>

                  {/* Căn cứ pháp lý */}
                  <div className="mb-3 small fst-italic text-secondary">
                    <p className="mb-1">- Căn cứ Bộ luật Dân sự số 91/2015/QH13 ngày 24/11/2015 của Quốc hội;</p>
                    <p className="mb-1">- Căn cứ Luật Khám bệnh, chữa bệnh số 15/2023/QH15 của Quốc hội;</p>
                    <p className="mb-1">- Căn cứ Nghị định số 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân;</p>
                    <p className="mb-0">- Căn cứ vào năng lực và sự thỏa thuận tự nguyện của hai bên.</p>
                  </div>

                  {/* ĐẠI DIỆN HAI BÊN */}
                  <div className="mb-3">
                    <h6 className="fw-bold text-dark text-uppercase mb-1">BÊN A: ĐƠN VỊ VẬN HÀNH NỀN TẢNG (CAREGIV)</h6>
                    <div className="row g-1 small ps-2 mb-3">
                      <div className="col-12"><strong>Tên doanh nghiệp:</strong> CÔNG TY CỔ PHẦN NỀN TẢNG Y TẾ CAREGIV VIỆT NAM</div>
                      <div className="col-sm-6"><strong>Mã số doanh nghiệp:</strong> 0318992026</div>
                      <div className="col-sm-6"><strong>Đại diện:</strong> Ban Giám Đốc Điều Hành</div>
                      <div className="col-12"><strong>Trụ sở:</strong> Khu Công nghệ cao, TP. Thủ Đức, TP. Hồ Chí Minh</div>
                      <div className="col-sm-6"><strong>Tổng đài điều phối:</strong> 1900 6868</div>
                      <div className="col-sm-6"><strong>Email:</strong> caregiv.official@gmail.com</div>
                    </div>

                    <h6 className="fw-bold text-dark text-uppercase mb-1">
                      BÊN B: {contractRole === 'PROFESSIONAL' ? 'HỘ LÝ Y TẾ CHUYÊN NGHIỆP' : 'SINH VIÊN Y DƯỢC THỰC TẬP'}
                    </h6>
                    <div className="row g-1 small ps-2">
                      <div className="col-sm-6">
                        <strong>Họ và tên:</strong> <span className="text-uppercase fw-bold">{confirmedData.fullName || user?.fullName}</span>
                      </div>
                      <div className="col-sm-6">
                        <strong>Số CCCD gắn chip:</strong> <span className="font-monospace fw-bold">{confirmedData.idNumber || user?.idCardNumber}</span>
                      </div>
                      <div className="col-sm-6">
                        <strong>Ngày sinh:</strong> {confirmedData.dob || 'Theo dữ liệu CCCD'}
                      </div>
                      <div className="col-sm-6">
                        <strong>Giới tính:</strong> {confirmedData.gender}
                      </div>
                      <div className="col-12">
                        <strong>Địa chỉ thường trú:</strong> {confirmedData.residence || 'Theo dữ liệu CCCD'}
                      </div>
                      <div className="col-12">
                        <strong>Tư cách chuyên môn:</strong> {contractRole === 'PROFESSIONAL' ? 'Hộ lý / Điều dưỡng có Bằng cấp / Chứng chỉ hành nghề' : 'Sinh viên chuyên ngành Y Dược'}
                      </div>
                    </div>
                  </div>

                  {/* CÁC ĐIỀU KHOẢN PHÁP LÝ CHUYÊN SÂU */}
                  <div className="mt-4 pt-3 border-top">
                    {contractRole === 'STUDENT' ? (
                      <div>
                        <p className="mb-2">
                          <strong>Điều 1. Phạm vi thực hành của Sinh viên Y Dược:</strong> Bên B cam kết chỉ thực hiện hỗ trợ sinh hoạt thường nhật (ADLs), giám sát dinh dưỡng, đo và theo dõi sinh hiệu (Huyết áp, Mạch, SpO2, Thân nhiệt). Tuyệt đối không tự ý thực hiện thủ thuật xâm lấn hoặc tiêm truyền ngoài danh mục phân công của Điều phối viên Y tế.
                        </p>
                        <p className="mb-2">
                          <strong>Điều 2. Đảm bảo tiến độ học tập:</strong> Bên B cam đoan việc nhận ca trực tại gia không gây xung đột hoặc ảnh hưởng đến lịch học tập, thi cử tại trường Y Dược đang theo học.
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p className="mb-2">
                          <strong>Điều 1. Tư cách &amp; Kỹ thuật điều dưỡng chuyên nghiệp:</strong> Bên B cam kết sở hữu Bằng cấp hoặc Chứng chỉ hành nghề y tế hợp pháp còn hiệu lực; tuân thủ nghiêm ngặt Quy trình thao tác chuẩn (SOP) của Bộ Y tế và 12 Điều Y đức trong suốt quá trình chăm sóc bệnh nhân.
                        </p>
                        <p className="mb-2">
                          <strong>Điều 2. Trách nhiệm chuyên môn độc lập:</strong> Bên B chịu trách nhiệm pháp lý độc lập về tính chính xác và an toàn của các y lệnh, thao tác điều dưỡng thực hiện theo đơn của Bác sĩ chỉ định.
                        </p>
                      </div>
                    )}

                    <p className="mb-2">
                      <strong>Điều 3. Chế độ thù lao và Phí kết nối ca:</strong> Bên B được nhận 100% thù lao trực tiếp từ gia đình (bằng tiền mặt hoặc VietQR cá nhân) sau khi ca trực hoàn tất. Bên B nộp 10% phí kết nối ca tự động khấu trừ từ Ví Hộ lý khi nhận đơn.
                    </p>
                    <p className="mb-2">
                      <strong>Điều 4. Bảo mật hồ sơ bệnh án:</strong> Tuân thủ tuyệt đối Nghị định 13/2023/NĐ-CP; không chia sẻ hình ảnh, bệnh án hoặc đời tư của gia đình người cao tuổi lên không gian mạng.
                    </p>
                    <p className="mb-3">
                      <strong>Điều 5. Hiệu lực hợp đồng:</strong> Hợp đồng có hiệu lực kể từ thời điểm hai bên hoàn tất ký số điện tử và hồ sơ được Ban Quản trị phê duyệt chính thức.
                    </p>
                  </div>

                  {/* KHU VỰC KÝ TÊN 2 BÊN (DUAL SIGNATURES BLOCK) */}
                  <div className="mt-4 pt-3 border-top">
                    <div className="row text-center">
                      {/* BÊN A: CAREGIV (CÓ SẴN MỘC ĐỎ & CHỮ KÝ SỐ) */}
                      <div className="col-6 border-end">
                        <div className="fw-bold text-uppercase small mb-1">ĐẠI DIỆN BÊN A</div>
                        <div className="text-muted small mb-2">(Ký số &amp; đóng dấu điện tử)</div>

                        {/* Mộc đỏ tròn CareGiv và Chữ ký số */}
                        <div className="position-relative d-inline-block my-2" style={{ width: '170px', height: '110px' }}>
                          {/* Chữ ký số xanh */}
                          <div
                            className="position-absolute start-50 translate-middle-x"
                            style={{ top: '25px', zIndex: 2, fontFamily: 'cursive', fontSize: '1.4rem', color: '#1e40af', transform: 'rotate(-5deg)' }}
                          >
                            CareGiv Corp
                          </div>

                          {/* Mộc tròn đỏ vector SVG */}
                          <svg
                            viewBox="0 0 200 200"
                            width="115"
                            height="115"
                            className="position-absolute start-50 translate-middle"
                            style={{ top: '55px', zIndex: 3, opacity: 0.88, transform: 'rotate(-8deg)' }}
                          >
                            <circle cx="100" cy="100" r="92" stroke="#dc2626" strokeWidth="4" fill="none" />
                            <circle cx="100" cy="100" r="84" stroke="#dc2626" strokeWidth="1.5" fill="none" strokeDasharray="4 2" />
                            <circle cx="100" cy="100" r="54" stroke="#dc2626" strokeWidth="1.5" fill="none" />
                            {/* Ngôi sao trung tâm */}
                            <polygon points="100,68 107,84 125,84 110,95 116,112 100,101 84,112 90,95 75,84 93,84" fill="#dc2626" />
                            {/* Text cong vòng trên */}
                            <path id="circleTop" d="M 25,100 A 75,75 0 0,1 175,100" fill="none" />
                            <text fill="#dc2626" fontSize="10.5" fontWeight="bold" letterSpacing="0.8">
                              <textPath href="#circleTop" startOffset="50%" textAnchor="middle">
                                CÔNG TY CP NỀN TẢNG Y TẾ CAREGIV
                              </textPath>
                            </text>
                            {/* Text cong vòng dưới */}
                            <path id="circleBottom" d="M 175,100 A 75,75 0 0,1 25,100" fill="none" />
                            <text fill="#dc2626" fontSize="10" fontWeight="bold" letterSpacing="0.5">
                              <textPath href="#circleBottom" startOffset="50%" textAnchor="middle">
                                MST: 0318992026 • TP. HỒ CHÍ MINH
                              </textPath>
                            </text>
                          </svg>
                        </div>

                        <div className="fw-bold small text-dark mt-2">CÔNG TY CP Y TẾ CAREGIV</div>
                        <div className="small text-muted" style={{ fontSize: '0.75rem' }}>
                          Chứng thư số đã thẩm định [SHA256-OK]
                        </div>
                      </div>

                      {/* BÊN B: HỘ LÝ / SINH VIÊN KÝ TÊN */}
                      <div className="col-6">
                        <div className="fw-bold text-uppercase small mb-1">ĐẠI DIỆN BÊN B</div>
                        <div className="text-muted small mb-2">(Người cam kết ký tên)</div>

                        {/* Ô Ký tên & Lựa chọn phương thức ký */}
                        <div className="d-flex justify-content-center gap-1 mb-2">
                          <button
                            type="button"
                            className={`btn btn-xs rounded-pill px-2.5 py-0.5 ${signatureMode === 'DRAW' ? 'btn-primary text-white' : 'btn-light text-muted border'}`}
                            style={{ fontSize: '0.72rem' }}
                            onClick={() => setSignatureMode('DRAW')}
                          >
                            <i className="ti ti-pencil me-1"></i> Vẽ chữ ký
                          </button>
                          <button
                            type="button"
                            className={`btn btn-xs rounded-pill px-2.5 py-0.5 ${signatureMode === 'UPLOAD' ? 'btn-primary text-white' : 'btn-light text-muted border'}`}
                            style={{ fontSize: '0.72rem' }}
                            onClick={() => setSignatureMode('UPLOAD')}
                          >
                            <i className="ti ti-upload me-1"></i> Tải ảnh ký
                          </button>
                          {signatureMode === 'DRAW' && hasDrawnSignature && (
                            <button
                              type="button"
                              className="btn btn-xs btn-outline-danger rounded-pill px-2 py-0.5"
                              style={{ fontSize: '0.72rem' }}
                              onClick={clearSignatureCanvas}
                            >
                              Xóa
                            </button>
                          )}
                        </div>

                        {/* Khung ký tay Canvas hoặc Tải ảnh */}
                        <div
                          className="border rounded-2 bg-light mx-auto position-relative d-flex align-items-center justify-content-center overflow-hidden"
                          style={{ width: '220px', height: '100px', borderColor: (hasDrawnSignature || uploadedSignaturePreview) ? '#10b981' : '#cbd5e1' }}
                        >
                          {signatureMode === 'DRAW' ? (
                            <>
                              <canvas
                                ref={sigCanvasRef}
                                width={220}
                                height={100}
                                onMouseDown={startDrawing}
                                onMouseMove={draw}
                                onMouseUp={stopDrawing}
                                onMouseLeave={stopDrawing}
                                onTouchStart={startDrawing}
                                onTouchMove={draw}
                                onTouchEnd={stopDrawing}
                                className="cursor-crosshair w-100 h-100"
                                style={{ touchAction: 'none' }}
                              />
                              {!hasDrawnSignature && (
                                <div className="position-absolute text-muted small pointer-events-none opacity-50" style={{ fontSize: '0.75rem' }}>
                                  Ký tên trực tiếp tại đây...
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="p-2 w-100 h-100 d-flex flex-column align-items-center justify-content-center">
                              {uploadedSignaturePreview ? (
                                <img src={uploadedSignaturePreview} alt="Chữ ký đã tải" className="w-100 h-100 object-fit-contain" />
                              ) : (
                                <div>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    id="sigUploadInput"
                                    className="d-none"
                                    onChange={(e) => handleUploadSignatureFile(e.target.files[0])}
                                  />
                                  <label htmlFor="sigUploadInput" className="btn btn-xs btn-outline-primary rounded-pill" style={{ fontSize: '0.75rem' }}>
                                    <i className="ti ti-upload me-1"></i> Tải ảnh chữ ký PNG
                                  </label>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Tên người ký */}
                        <div className="fw-bold small text-uppercase text-dark mt-2">
                          {confirmedData.fullName || user?.fullName || 'NGƯỜI KÝ HỘ LÝ'}
                        </div>
                        <div className="small text-muted font-monospace" style={{ fontSize: '0.75rem' }}>
                          CCCD: {confirmedData.idNumber || user?.idCardNumber}
                        </div>
                        <div className="small text-muted" style={{ fontSize: '0.72rem' }}>
                          Ký lúc: {new Date().toLocaleString('vi-VN')}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Checkbox cam kết */}
                <div className="form-check mb-3 p-3 bg-light rounded-3 border">
                  <input
                    type="checkbox"
                    className="form-check-input ms-0 me-2"
                    id="agreeCheck"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                  />
                  <label className="form-check-label small text-dark fw-medium" htmlFor="agreeCheck">
                    Tôi đã đọc kỹ, hiểu rõ toàn bộ nội dung hợp đồng và cam kết chịu trách nhiệm pháp lý trước cơ quan thẩm quyền về tính trung thực của hồ sơ.
                  </label>
                </div>

                <button
                  type="button"
                  className="btn btn-primary w-100 py-2.5 rounded-pill fw-semibold shadow-sm"
                  onClick={handleSubmitContract}
                  disabled={!agreeTerms || submittingContract}
                >
                  {submittingContract ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Đang mã hóa chữ ký &amp; nộp hồ sơ xét duyệt...
                    </>
                  ) : (
                    <>
                      <i className="ti ti-signature me-1"></i> Ký Số Điện Tử &amp; Gửi Hồ Sơ Xét Duyệt
                    </>
                  )}
                </button>
              </div>
            )}

            {/* ======================================================== */}
            {/* BƯỚC 4: THÔNG BÁO CHỜ ADMIN XÉT DUYỆT (WAITING_APPROVAL) */}
            {/* ======================================================== */}
            {step === 'WAITING_APPROVAL' && (
              <div className="text-center py-4">
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3 bg-warning-subtle text-warning"
                  style={{ width: '70px', height: '70px' }}
                >
                  <i className="ti ti-clock-check fs-1"></i>
                </div>

                <h4 className="fw-bold text-dark mb-2">Hồ Sơ Đang Chờ Quản Trị Viên Xét Duyệt Để Bắt Đầu Nhận Ca</h4>
                <p className="text-muted small mb-4" style={{ maxWidth: '540px', margin: '0 auto' }}>
                  Cảm ơn bạn đã hoàn thành đầy đủ các bước xác minh danh tính, bổ sung giấy tờ chuyên môn và ký hợp đồng cam kết ({contractRole === 'PROFESSIONAL' ? 'Hộ lý Chuyên nghiệp' : 'Sinh viên Y Dược'}). Hồ sơ của bạn đã được chuyển tới Ban Quản trị CareGiv để xét duyệt.
                </p>

                {/* Danh mục tiến trình đã đạt */}
                <div className="bg-light p-3 rounded-4 border mb-4 text-start" style={{ maxWidth: '540px', margin: '0 auto' }}>
                  <div className="d-flex align-items-center gap-2 mb-2 text-success small">
                    <i className="ti ti-circle-check fs-5"></i>
                    <span>1. Quét &amp; Xác nhận thông tin CCCD gắn chip — <strong>Đã hoàn tất</strong></span>
                  </div>
                  <div className="d-flex align-items-center gap-2 mb-2 text-success small">
                    <i className="ti ti-circle-check fs-5"></i>
                    <span>2. Tải lên {contractRole === 'STUDENT' ? 'Thẻ sinh viên Y Dược' : 'Bằng cấp / Chứng chỉ hành nghề'} — <strong>Đã tải lên</strong></span>
                  </div>
                  <div className="d-flex align-items-center gap-2 mb-2 text-success small">
                    <i className="ti ti-circle-check fs-5"></i>
                    <span>3. Xác thực khuôn mặt — <strong>Đã đạt chuẩn</strong></span>
                  </div>
                  <div className="d-flex align-items-center gap-2 mb-2 text-success small">
                    <i className="ti ti-circle-check fs-5"></i>
                    <span>4. Hợp đồng nguyên tắc hai bên ký số — <strong>Đã hoàn tất</strong></span>
                  </div>
                  <div className="d-flex align-items-center gap-2 text-warning small fw-bold mb-2">
                    <i className="ti ti-loader fs-5"></i>
                    <span>5. Phê duyệt chính thức bởi Quản trị viên — <strong>Đang chờ xét duyệt</strong></span>
                  </div>
                  <div className="d-flex align-items-center gap-2 text-muted small">
                    <i className="ti ti-calendar-event fs-5"></i>
                    <span>6. Thiết lập Lịch rảnh nhận ca — <strong>Kích hoạt sau khi duyệt</strong></span>
                  </div>
                </div>

                <div className="alert alert-info py-2 px-3 small rounded-3 mb-4 d-inline-block text-start" style={{ maxWidth: '540px' }}>
                  <i className="ti ti-bell-ringing me-1 text-primary"></i>
                  Khi Quản trị viên duyệt hồ sơ, bạn sẽ nhận được thông báo qua chuông thông báo và email để bắt đầu cài đặt lịch rảnh và nhận ca trực.
                </div>

                <div>
                  <button
                    type="button"
                    className="btn btn-primary rounded-pill px-5 py-2.5 fw-semibold shadow-sm"
                    onClick={() => {
                      onClose();
                    }}
                  >
                    Về Dashboard &amp; Theo dõi tiến trình
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CccdDualScannerModal;
