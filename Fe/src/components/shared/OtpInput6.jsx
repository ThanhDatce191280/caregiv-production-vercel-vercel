import React, { useState, useEffect, useRef } from 'react';

export function OtpInput6({
  email,
  value = '',
  onChange,
  onResend,
  loading = false,
  error = null,
  onBackToEdit,
}) {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const inputRefs = useRef([]);

  // 5 phút (300s) đếm ngược hết hạn OTP
  const [expireSeconds, setExpireSeconds] = useState(300);
  // 60s đếm ngược cho phép bấm Gửi lại
  const [resendCooldown, setResendCooldown] = useState(60);

  useEffect(() => {
    // Expiration timer
    const expTimer = setInterval(() => {
      setExpireSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    // Resend cooldown timer
    const resendTimer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => {
      clearInterval(expTimer);
      clearInterval(resendTimer);
    };
  }, []);

  useEffect(() => {
    // Focus first input on mount
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  const handleDigitChange = (index, val) => {
    const clean = val.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      if (onChange) onChange(next.join(''));
      return;
    }

    const char = clean.slice(-1);
    const next = [...digits];
    next[index] = char;
    setDigits(next);
    if (onChange) onChange(next.join(''));

    // Move to next input
    if (index < 5 && inputRefs.current[index + 1]) {
      inputRefs.current[index + 1].focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      if (inputRefs.current[index - 1]) {
        inputRefs.current[index - 1].focus();
      }
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;

    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setDigits(next);
    if (onChange) onChange(next.join(''));

    const nextFocusIndex = Math.min(pasted.length, 5);
    if (inputRefs.current[nextFocusIndex]) {
      inputRefs.current[nextFocusIndex].focus();
    }
  };

  const handleTriggerResend = () => {
    if (resendCooldown > 0 || loading) return;
    setResendCooldown(60);
    setExpireSeconds(300);
    if (onResend) onResend();
  };

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div>
      <div className="alert alert-info py-2 px-3 small rounded-3 d-flex align-items-center gap-2 mb-3">
        <i className="ti ti-mail-check fs-4 text-primary"></i>
        <div>
          Mã xác thực 6 chữ số đã được gửi tới <strong>{email}</strong>.
        </div>
      </div>

      <div className="text-center mb-3">
        <label className="form-label fw-semibold text-secondary small d-block mb-3">
          Nhập mã OTP gồm 6 chữ số
        </label>

        {/* 6 ô Input OTP */}
        <div className="d-flex justify-content-center align-items-center gap-2 mb-2" onPaste={handlePaste}>
          {digits.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => (inputRefs.current[idx] = el)}
              type="text"
              inputMode="numeric"
              maxLength={1}
              className={`otp-digit-box ${error ? 'is-invalid' : ''}`}
              value={digit}
              onChange={(e) => handleDigitChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
            />
          ))}
        </div>

        {error && (
          <div className="text-danger small fw-semibold mt-1">
            <i className="ti ti-alert-circle me-1"></i>
            {error}
          </div>
        )}

        {/* Đếm ngược 5 phút */}
        <div className="mt-2 text-muted small" style={{ fontSize: '0.8rem' }}>
          <i className="ti ti-clock me-1 text-primary"></i>
          Mã có hiệu lực trong: <strong className="text-dark font-monospace">{formatTime(expireSeconds)}</strong>
        </div>
      </div>

      {/* Hành động: Sửa thông tin & Gửi lại mã sau 60s */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        {onBackToEdit ? (
          <button
            type="button"
            className="btn btn-link p-0 text-decoration-none small text-muted"
            onClick={onBackToEdit}
          >
            <i className="ti ti-arrow-left me-1"></i> Sửa lại thông tin
          </button>
        ) : (
          <div></div>
        )}

        <button
          type="button"
          className="btn btn-link p-0 text-decoration-none small text-primary fw-semibold"
          onClick={handleTriggerResend}
          disabled={resendCooldown > 0 || loading}
        >
          {resendCooldown > 0 ? (
            <span>Gửi lại mã sau ({resendCooldown}s)</span>
          ) : (
            <span className="text-primary fw-bold">Gửi lại mã OTP</span>
          )}
        </button>
      </div>
    </div>
  );
}

export default OtpInput6;

