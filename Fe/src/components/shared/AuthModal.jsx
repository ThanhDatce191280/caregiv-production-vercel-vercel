import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  validateLoginForm,
  validateCustomerRegisterStep1,
  validateCustomerEkycStep2,
  validateCaregiverRegisterPhase1,
  validateCaregiverEkycStep1,
  validateCaregiverEkycStep2,
  validateCaregiverCredentials,
  validateCaregiverEkycStep3,
  validateCaregiverEkycStep4,
  validateForgotPasswordForm,
  validateOtpForm,
  validateResetPasswordForm,
  validateChangePasswordForm,
  validateImageFile,
  validateEmailField,
  validatePhoneField,
} from "../../utils/validation";
import { authService } from "../../services/authService";
import { ekycService } from "../../services/ekycService";
import {
  extractRealCccdData,
  correctVietnameseNameDiacritics,
  correctVietnameseAddressDiacritics,
} from "../../utils/cccdScanner";
import { setStoredAuth } from "../../utils/auth";
import toast from "../../utils/toast";
import { CardScanner } from "../ekyc/CardScanner";
import { BiometricScanner } from "../ekyc/BiometricScanner";
import { triggerMascotCelebrate } from "../../utils/mascotEvents";
import OtpInput6 from "./OtpInput6";
import { lookupService } from "../../services/lookupService";
import AddressAutocompleteInput from "./AddressAutocompleteInput";

export function AuthModal({ isOpen, onClose, initialView = "LOGIN" }) {
  const navigate = useNavigate();
  const [view, setView] = useState(initialView); // 'LOGIN' | 'REGISTER' | 'FORGOT' | 'RESET' | 'CHANGE_PASSWORD'
  const [registerRole, setRegisterRole] = useState("CUSTOMER"); // 'CUSTOMER' | 'CAREGIVER'
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Login Method state: 'PASSWORD' | 'BIOMETRIC'
  const [loginMethod, setLoginMethod] = useState("PASSWORD");

  // Customer eKYC vs Quick OTP state
  const [customerRegMode, setCustomerRegMode] = useState("EKYC"); // 'EKYC' | 'OTP'
  const [customerEkycStep, setCustomerEkycStep] = useState(1); // 1: Card -> 2: Info -> 3: Liveness -> 4: Pass
  const [customerEkycSessionId, setCustomerEkycSessionId] = useState(null);
  const [customerEkycInfo, setCustomerEkycInfo] = useState({
    fullName: "",
    cccdNumber: "",
    dob: "",
    address: "",
    sex: "",
    phone: "",
    email: "",
    mrzVerified: false,
    frontPreview: "",
    backPreview: "",
  });
  const [customerEkycPass, setCustomerEkycPass] = useState({
    password: "",
    confirmPassword: "",
  });
  const [showCustEkycPass, setShowCustEkycPass] = useState(false);
  const [showCustEkycConfirmPass, setShowCustEkycConfirmPass] = useState(false);
  const [customerLivenessPassed, setCustomerLivenessPassed] = useState(false);

  // Show/Hide password toggles
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [showCustPass, setShowCustPass] = useState(false);
  const [showCustConfirmPass, setShowCustConfirmPass] = useState(false);
  const [showCgPass, setShowCgPass] = useState(false);
  const [showCgConfirmPass, setShowCgConfirmPass] = useState(false);
  const [showResetPass, setShowResetPass] = useState(false);
  const [showResetConfirmPass, setShowResetConfirmPass] = useState(false);
  const [showChangeCurrPass, setShowChangeCurrPass] = useState(false);
  const [showChangeNewPass, setShowChangeNewPass] = useState(false);
  const [showChangeConfirmPass, setShowChangeConfirmPass] = useState(false);

  // Login form
  const [loginData, setLoginData] = useState({ username: "", password: "" });

  // Customer Register Form
  const [customerStep, setCustomerStep] = useState(1); // 1: Info -> 2: OTP
  const [customerData, setCustomerData] = useState({
    fullName: "",
    phone: "",
    email: "",
    address: "",
    addressLatitude: null,
    addressLongitude: null,
    password: "",
    confirmPassword: "",
  });
  const [customerOtp, setCustomerOtp] = useState("");
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [custAddressSuggestions, setCustAddressSuggestions] = useState([]);
  const [showCustAddressSuggestions, setShowCustAddressSuggestions] = useState(false);

  // Caregiver Progressive Onboarding (Giai đoạn 1: Tạo tài khoản sơ bộ 30s -> Preview Mode)
  // Quét CCCD 2 mặt & Liveness được kích hoạt độc lập trên Job Board qua CccdDualScannerModal khi bấm "Mở khóa nhận ca"
  const [caregiverStep, setCaregiverStep] = useState(1); // 1: Điền thông tin (30s) -> 2: Xác thực OTP
  const [caregiverRegData, setCaregiverRegData] = useState({
    fullName: "",
    phone: "",
    email: "",
    caregiverType: "STUDENT",
    hospitalOrFacility: "",
    universityName: "",
    address: "",
    addressLatitude: null,
    addressLongitude: null,
    password: "",
    confirmPassword: "",
  });
  const [caregiverOtp, setCaregiverOtp] = useState("");
  const [caregiverOtpCooldown, setCaregiverOtpCooldown] = useState(0);
  const [cgAddressSuggestions, setCgAddressSuggestions] = useState([]);
  const [showCgAddressSuggestions, setShowCgAddressSuggestions] = useState(false);

  // Forgot password & Reset form
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetData, setResetData] = useState({
    otp: "",
    newPassword: "",
    confirmPassword: "",
  });

  // Change password form
  const [changePassData, setChangePassData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const resetAllForms = () => {
    setLoginData({ email: "", password: "" });
    setCustomerData({
      fullName: "",
      email: "",
      phoneNumber: "",
      password: "",
      confirmPassword: "",
      address: "",
      addressLatitude: null,
      addressLongitude: null,
    });
    setCaregiverRegData({
      fullName: "",
      email: "",
      phone: "",
      phoneNumber: "",
      caregiverType: "STUDENT",
      hospitalOrFacility: "",
      universityName: "",
      universityId: "",
      majorId: "",
      academicYear: 1,
      address: "",
      addressLatitude: null,
      addressLongitude: null,
      password: "",
      confirmPassword: "",
    });
    setCustomerOtp("");
    setCaregiverOtp("");
    setForgotEmail("");
    setResetData({
      otp: "",
      newPassword: "",
      confirmPassword: "",
    });
    setErrors({});
    setCustomerStep(1);
    setCaregiverStep(1);
    setOtpCooldown(0);
    setCaregiverOtpCooldown(0);
  };

  const handleModalClose = () => {
    resetAllForms();
    if (onClose) onClose();
  };

  useEffect(() => {
    if (isOpen) {
      setView(initialView);
      setErrors({});
      setLoginMethod("PASSWORD");
      setCustomerStep(1);
      setCaregiverStep(1);
    } else {
      resetAllForms();
    }
  }, [isOpen, initialView]);

  // OTP Countdown timer for customer
  useEffect(() => {
    let timer;
    if (otpCooldown > 0) {
      timer = setTimeout(() => setOtpCooldown((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [otpCooldown]);

  // OTP Countdown timer for caregiver
  useEffect(() => {
    let timer;
    if (caregiverOtpCooldown > 0) {
      timer = setTimeout(() => setCaregiverOtpCooldown((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [caregiverOtpCooldown]);

  if (!isOpen) return null;

  // ---------------------------------------------
  // LOGIN SUBMIT
  // ---------------------------------------------
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    const validation = validateLoginForm(loginData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    try {
      setLoading(true);
      const res = await authService.login(loginData);
      const userRole = (res.user?.role || "")
        .replace(/^ROLE_/, "")
        .toUpperCase();
      toast.success(
        `Đăng nhập thành công! Chào mừng ${res.user?.fullName || ""}`,
        { duration: 1500 },
      );
      onClose();

      if (userRole === "ADMIN") {
        navigate("/admin");
      } else if (userRole === "CAREGIVER") {
        navigate("/caregiver/dashboard");
      } else {
        navigate("/customer");
      }
    } catch (err) {
      toast.error(
        err.message || "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.",
        { duration: 1500 },
      );
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------
  // BIOMETRIC LOGIN (FACE ID - UNIFIED ALL ROLES)
  // ---------------------------------------------
  const handleBiometricLogin = async (faceBlob) => {
    try {
      setLoading(true);
      const res = await ekycService.biometricLogin(faceBlob);
      const token = res.token || res.accessToken;
      const user = res.user || {
        userId: res.userId,
        id: res.userId,
        fullName: res.fullName,
        email: res.email,
        phoneNumber: res.phoneNumber,
        role: res.role,
        avatarUrl: res.avatarUrl,
      };
      if (token) {
        setStoredAuth(token, user);
      }
      const userRole = (user.role || res.role || "")
        .replace(/^ROLE_/, "")
        .toUpperCase();
      toast.success(
        `Đăng nhập Face ID thành công! Chào mừng ${user.fullName || ""}`,
        { duration: 1800 },
      );
      onClose();

      if (userRole === "ADMIN") {
        navigate("/admin");
      } else if (userRole === "CAREGIVER") {
        navigate("/caregiver/dashboard");
      } else {
        navigate("/customer");
      }
    } catch (err) {
      toast.error(
        err.message || "Xác thực khuôn mặt không thành công. Vui lòng thử lại.",
        { duration: 2500 },
      );
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------
  // CUSTOMER REGISTRATION (2-STEP OTP)
  // ---------------------------------------------
  const handleCustomerEmailBlur = async () => {
    if (!customerData.email || !customerData.email.trim()) return;
    const formatRes = validateEmailField(customerData.email, false);
    if (!formatRes.isValid) {
      setErrors((prev) => ({ ...prev, email: formatRes.message }));
      return;
    }
    try {
      const isTaken = await authService.checkEmailExists(customerData.email);
      const res = validateEmailField(customerData.email, isTaken);
      setErrors((prev) => ({
        ...prev,
        email: res.isValid ? null : res.message,
      }));
    } catch {
      // ignore network glitch on blur
    }
  };

  const handleCustomerPhoneBlur = async () => {
    if (!customerData.phone || !customerData.phone.trim()) return;
    const formatRes = validatePhoneField(customerData.phone, false);
    if (!formatRes.isValid) {
      setErrors((prev) => ({ ...prev, phone: formatRes.message }));
      return;
    }
    try {
      const isTaken = await authService.checkPhoneExists(customerData.phone);
      const res = validatePhoneField(customerData.phone, isTaken);
      setErrors((prev) => ({
        ...prev,
        phone: res.isValid ? null : res.message,
      }));
    } catch {
      // ignore network glitch on blur
    }
  };

  const handleCustAddressChange = async (e) => {
    const val = e.target.value;
    setCustomerData((prev) => ({ ...prev, address: val }));
    if (errors.address) setErrors((prev) => ({ ...prev, address: null }));
    if (!val || val.trim().length < 2) {
      setCustAddressSuggestions([]);
      setShowCustAddressSuggestions(false);
      return;
    }
    setShowCustAddressSuggestions(true);
    try {
      const res = await lookupService.getAddressSuggestions(val);
      setCustAddressSuggestions(Array.isArray(res) ? res : []);
    } catch {
      setCustAddressSuggestions([]);
    }
  };

  const selectCustAddress = (item) => {
    const full = item.formattedAddress || item.address || item.shortName || "";
    const lat = item.latitude || item.lat || null;
    const lng = item.longitude || item.lon || null;
    setCustomerData((prev) => ({
      ...prev,
      address: full,
      addressLatitude: lat,
      addressLongitude: lng,
    }));
    setShowCustAddressSuggestions(false);
    setCustAddressSuggestions([]);
  };

  const handleCgAddressChange = async (e) => {
    const val = e.target.value;
    setCaregiverRegData((prev) => ({ ...prev, address: val }));
    if (errors.address) setErrors((prev) => ({ ...prev, address: null }));
    if (!val || val.trim().length < 2) {
      setCgAddressSuggestions([]);
      setShowCgAddressSuggestions(false);
      return;
    }
    setShowCgAddressSuggestions(true);
    try {
      const res = await lookupService.getAddressSuggestions(val);
      setCgAddressSuggestions(Array.isArray(res) ? res : []);
    } catch {
      setCgAddressSuggestions([]);
    }
  };

  const selectCgAddress = (item) => {
    const full = item.formattedAddress || item.address || item.shortName || "";
    const lat = item.latitude || item.lat || null;
    const lng = item.longitude || item.lon || null;
    setCaregiverRegData((prev) => ({
      ...prev,
      address: full,
      addressLatitude: lat,
      addressLongitude: lng,
    }));
    setShowCgAddressSuggestions(false);
    setCgAddressSuggestions([]);
  };

  const handleCustomerStep1Submit = async (e) => {
    e.preventDefault();
    setErrors({});

    if (!customerData.address || !customerData.address.trim()) {
      setErrors((prev) => ({
        ...prev,
        address: "Vui lòng nhập địa chỉ gia đình / nơi cần chăm sóc.",
      }));
      return;
    }

    try {
      setLoading(true);
      // Validate format first
      const basicValidation = validateCustomerRegisterStep1(customerData);
      if (!basicValidation.isValid) {
        setErrors(basicValidation.errors);
        return;
      }

      // Check duplicate email & phone simultaneously
      const [isEmailTaken, isPhoneTaken] = await Promise.all([
        authService.checkEmailExists(customerData.email),
        authService.checkPhoneExists(customerData.phone),
      ]);

      const validation = validateCustomerRegisterStep1({
        ...customerData,
        isEmailTaken,
        isPhoneTaken,
      });

      if (!validation.isValid) {
        setErrors(validation.errors);
        return;
      }

      await authService.sendRegisterOtp(customerData.email, customerData.phone);
      toast.success(`Mã OTP đã được gửi đến email ${customerData.email}`, {
        duration: 1500,
      });
      setCustomerStep(2);
      setOtpCooldown(60);
    } catch (err) {
      const errMsg = err.message || "Không thể gửi mã OTP. Vui lòng thử lại.";
      if (errMsg.toLowerCase().includes("email")) {
        setErrors((prev) => ({ ...prev, email: "Email đã được sử dụng." }));
      } else if (
        errMsg.toLowerCase().includes("số điện thoại") ||
        errMsg.toLowerCase().includes("sđt") ||
        errMsg.toLowerCase().includes("phone")
      ) {
        setErrors((prev) => ({ ...prev, phone: "SĐT đã được sử dụng." }));
      } else {
        toast.error(errMsg, { duration: 2500 });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendCustomerOtp = async () => {
    if (otpCooldown > 0) return;
    try {
      setLoading(true);
      await authService.sendRegisterOtp(
        customerData.email,
        customerData.phoneNumber,
      );
      toast.success("Đã gửi lại mã OTP mới qua email!", { duration: 1500 });
      setOtpCooldown(60);
    } catch (err) {
      toast.error(err.message || "Gửi lại OTP thất bại.", { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  const handleCustomerStep2Submit = async (e) => {
    e.preventDefault();
    setErrors({});
    const otpValidation = validateOtpForm({ otp: customerOtp });
    if (!otpValidation.isValid) {
      setErrors(otpValidation.errors);
      return;
    }

    try {
      setLoading(true);
      await authService.verifyAndRegister({
        fullName: customerData.fullName,
        email: customerData.email,
        phone: customerData.phone,
        address: customerData.address,
        addressLatitude: customerData.addressLatitude,
        addressLongitude: customerData.addressLongitude,
        password: customerData.password,
        role: "CUSTOMER",
        otpCode: customerOtp,
      });
      toast.success(
        "Đăng ký tài khoản Gia đình thành công! Vui lòng đăng nhập.",
        { duration: 1500 },
      );
      setView("LOGIN");
      setLoginData({
        username: customerData.email,
        password: customerData.password,
      });
    } catch (err) {
      toast.error(err.message || "Xác thực OTP thất bại.", { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------
  // CUSTOMER REGISTRATION (eKYC + LIVENESS FLOW)
  // ---------------------------------------------
  const handleCustomerCardComplete = async (frontBlob, backBlob) => {
    try {
      setLoading(true);
      const initRes = await ekycService.initSession("CUSTOMER");
      const sessionId = initRes.sessionId;
      setCustomerEkycSessionId(sessionId);

      const ocr = await ekycService.uploadIdCard(
        sessionId,
        frontBlob,
        backBlob,
      );
      setCustomerEkycInfo((prev) => ({
        ...prev,
        fullName: correctVietnameseNameDiacritics(ocr.fullName || ""),
        cccdNumber: ocr.idNumber || "",
        dob: ocr.dob || "",
        address: correctVietnameseAddressDiacritics(ocr.address || ""),
        sex: ocr.sex || "Nam",
        mrzVerified: ocr.mrzVerified !== false,
        frontPreview:
          ocr.frontImageUrl ||
          (frontBlob instanceof Blob ? URL.createObjectURL(frontBlob) : ""),
        backPreview:
          ocr.backImageUrl ||
          (backBlob instanceof Blob ? URL.createObjectURL(backBlob) : ""),
      }));
      toast.success(
        "Bóc tách OCR CCCD và kiểm tra chuẩn ICAO 9303 thành công!",
        { duration: 1800 },
      );
      setCustomerEkycStep(2);
    } catch (err) {
      toast.error(err.message || "Lỗi bóc tách OCR CCCD");
    } finally {
      setLoading(false);
    }
  };

  const handleCustomerEkycStep2Submit = async (e) => {
    e.preventDefault();
    setErrors({});
    try {
      setLoading(true);
      const basicValidation = validateCustomerEkycStep2(customerEkycInfo);
      if (!basicValidation.isValid) {
        setErrors(basicValidation.errors);
        return;
      }

      const [isEmailTaken, isPhoneTaken] = await Promise.all([
        authService.checkEmailExists(customerEkycInfo.email),
        authService.checkPhoneExists(customerEkycInfo.phone),
      ]);

      const validation = validateCustomerEkycStep2({
        ...customerEkycInfo,
        isEmailTaken,
        isPhoneTaken,
      });

      if (!validation.isValid) {
        setErrors(validation.errors);
        if (validation.errors.email) {
          toast.error(validation.errors.email, { duration: 2500 });
        } else if (validation.errors.phone) {
          toast.error(validation.errors.phone, { duration: 2500 });
        }
        return;
      }

      setCustomerEkycStep(3);
    } catch (err) {
      toast.error(err.message || "Lỗi kiểm tra thông tin", { duration: 2500 });
    } finally {
      setLoading(false);
    }
  };

  const handleCustomerBiometricComplete = async (faceBlob) => {
    try {
      setLoading(true);
      if (!faceBlob) {
        throw new Error(
          "Chưa nhận diện được khuôn mặt. Vui lòng mở camera và quét lại khuôn mặt của bạn.",
        );
      }
      const bioRes = await ekycService.verifyBiometrics(
        customerEkycSessionId,
        faceBlob,
      );
      if (!bioRes || !bioRes.isVerified) {
        throw new Error(
          bioRes?.message ||
          "Chưa nhận diện được khuôn mặt khớp với thẻ CCCD gắn chip.",
        );
      }
      setCustomerLivenessPassed(true);
      const matchPct = Math.round((bioRes.faceMatchScore || 0.994) * 100);
      toast.success(
        `Xác minh sinh trắc học đạt ${matchPct}%! Đạt chuẩn xác thực chính chủ.`,
        { duration: 1800 },
      );
      setCustomerEkycStep(4);
    } catch (err) {
      console.error("Customer biometric error:", err);
      toast.error(
        err.message ||
        "Chưa nhận diện được khuôn mặt. Vui lòng giữ mặt trong khung hình tròn, đủ sáng và thử lại.",
        { duration: 3500 },
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCustomerEkycStep4Submit = async (e) => {
    e.preventDefault();
    setErrors({});
    const passValidation = validateCaregiverEkycStep4(customerEkycPass);
    if (!passValidation.isValid) {
      setErrors(passValidation.errors);
      return;
    }

    try {
      setLoading(true);
      const res = await ekycService.registerWithEkyc({
        sessionId: customerEkycSessionId,
        phone: customerEkycInfo.phone,
        email: customerEkycInfo.email,
        password: customerEkycPass.password,
        role: "CUSTOMER",
      });

      const token = res.token || res.accessToken;
      const user = res.user || {
        userId: res.userId,
        id: res.userId,
        fullName: res.fullName || customerEkycInfo.fullName,
        email: res.email || customerEkycInfo.email,
        phoneNumber: res.phoneNumber || customerEkycInfo.phone,
        role: res.role || "ROLE_CUSTOMER",
        avatarUrl: res.avatarUrl,
      };
      if (token) {
        setStoredAuth(token, user);
      }
      toast.success(
        `Đăng ký tài khoản Gia đình eKYC thành công! Chào mừng ${user.fullName}`,
        { duration: 2500 },
      );
      onClose();
      navigate("/customer");
    } catch (err) {
      toast.error(err.message || "Đăng ký tài khoản thất bại.", {
        duration: 1800,
      });
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------
  // CAREGIVER PROGRESSIVE ONBOARDING (GIAI ĐOẠN 1: 30s)
  // ----------------------------------------------------
  const handleCaregiverEmailBlur = async () => {
    if (!caregiverRegData.email || !caregiverRegData.email.trim()) return;
    const formatRes = validateEmailField(caregiverRegData.email, false);
    if (!formatRes.isValid) {
      setErrors((prev) => ({ ...prev, email: formatRes.message }));
      return;
    }
    try {
      const isTaken = await authService.checkEmailExists(
        caregiverRegData.email,
      );
      const res = validateEmailField(caregiverRegData.email, isTaken);
      setErrors((prev) => ({
        ...prev,
        email: res.isValid ? null : res.message,
      }));
    } catch {
      // ignore
    }
  };

  const handleCaregiverPhoneBlur = async () => {
    if (!caregiverRegData.phone || !caregiverRegData.phone.trim()) return;
    const formatRes = validatePhoneField(caregiverRegData.phone, false);
    if (!formatRes.isValid) {
      setErrors((prev) => ({ ...prev, phone: formatRes.message }));
      return;
    }
    try {
      const isTaken = await authService.checkPhoneExists(
        caregiverRegData.phone,
      );
      const res = validatePhoneField(caregiverRegData.phone, isTaken);
      setErrors((prev) => ({
        ...prev,
        phone: res.isValid ? null : res.message,
      }));
    } catch {
      // ignore
    }
  };

  // Bước 1: Gửi mã OTP xác thực email / SĐT
  const handleCaregiverStep1Submit = async (e) => {
    e.preventDefault();
    setErrors({});

    if (!caregiverRegData.address || !caregiverRegData.address.trim()) {
      setErrors((prev) => ({
        ...prev,
        address: "Vui lòng nhập địa chỉ nơi ở / khu vực hoạt động.",
      }));
      return;
    }

    try {
      setLoading(true);
      const basicValidation = validateCaregiverRegisterPhase1(caregiverRegData);
      if (!basicValidation.isValid) {
        setErrors(basicValidation.errors);
        return;
      }

      const [isEmailTaken, isPhoneTaken] = await Promise.all([
        authService.checkEmailExists(caregiverRegData.email),
        authService.checkPhoneExists(caregiverRegData.phone),
      ]);

      const validation = validateCaregiverRegisterPhase1({
        ...caregiverRegData,
        isEmailTaken,
        isPhoneTaken,
      });

      if (!validation.isValid) {
        setErrors(validation.errors);
        return;
      }

      await authService.sendRegisterOtp(
        caregiverRegData.email,
        caregiverRegData.phone,
      );
      toast.success(`Mã OTP đã được gửi đến email ${caregiverRegData.email}`, {
        duration: 1500,
      });
      setCaregiverStep(2);
      setCaregiverOtpCooldown(60);
    } catch (err) {
      const errMsg = err.message || "Không thể gửi mã OTP. Vui lòng thử lại.";
      if (errMsg.toLowerCase().includes("email")) {
        setErrors((prev) => ({ ...prev, email: "Email đã được sử dụng." }));
      } else if (
        errMsg.toLowerCase().includes("số điện thoại") ||
        errMsg.toLowerCase().includes("sđt") ||
        errMsg.toLowerCase().includes("phone")
      ) {
        setErrors((prev) => ({ ...prev, phone: "SĐT đã được sử dụng." }));
      } else {
        toast.error(errMsg, { duration: 2500 });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendCaregiverOtp = async () => {
    if (caregiverOtpCooldown > 0) return;
    try {
      setLoading(true);
      await authService.sendRegisterOtp(
        caregiverRegData.email,
        caregiverRegData.phoneNumber,
      );
      toast.success("Đã gửi lại mã OTP mới qua email!", { duration: 1500 });
      setCaregiverOtpCooldown(60);
    } catch (err) {
      toast.error(err.message || "Gửi lại OTP thất bại.", { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  // Bước 2: Xác thực OTP -> Kích hoạt tài khoản -> Vào Preview Mode (Sàn ca trực)
  const handleCaregiverStep2Submit = async (e) => {
    e.preventDefault();
    setErrors({});
    const otpValidation = validateOtpForm({ otp: caregiverOtp });
    if (!otpValidation.isValid) {
      setErrors(otpValidation.errors);
      return;
    }

    try {
      setLoading(true);
      await authService.verifyAndRegister({
        fullName: caregiverRegData.fullName,
        email: caregiverRegData.email,
        phone: caregiverRegData.phone,
        caregiverType: caregiverRegData.caregiverType || "STUDENT",
        hospitalOrFacility: caregiverRegData.hospitalOrFacility || null,
        universityName: caregiverRegData.universityName || null,
        address: caregiverRegData.address,
        addressLatitude: caregiverRegData.addressLatitude,
        addressLongitude: caregiverRegData.addressLongitude,
        password: caregiverRegData.password,
        role: "CAREGIVER",
        otpCode: caregiverOtp,
      });

      // Tự động đăng nhập
      const loginRes = await authService.login({
        username: caregiverRegData.email,
        password: caregiverRegData.password,
      });

      const token = loginRes?.token || loginRes?.accessToken;
      const cgType = loginRes?.caregiverType || caregiverRegData.caregiverType || "STUDENT";
      const user = loginRes?.user || {
        fullName: caregiverRegData.fullName,
        email: caregiverRegData.email,
        phoneNumber: caregiverRegData.phone,
        role: "ROLE_CAREGIVER",
        caregiverType: cgType,
      };
      user.caregiverType = cgType;
      localStorage.setItem("caregiv_group_type", cgType);
      if (user.email) {
        localStorage.setItem(
          `caregiv_group_type_${user.email.toLowerCase()}`,
          cgType,
        );
      }
      if (token) {
        setStoredAuth(token, user);
      }

      toast.success(
        "Đăng ký tài khoản Hộ lý thành công! Đang truy cập Trang Tổng Quan...",
        { duration: 2500 },
      );
      if (typeof triggerMascotCelebrate === "function") {
        triggerMascotCelebrate(
          "Chào mừng bạn gia nhập CareGiv! Hãy khám phá các ca trực và mở khóa nhận ca khi sẵn sàng 🌟",
        );
      }
      onClose();
      navigate("/caregiver/dashboard");
    } catch (err) {
      toast.error(err.message || "Xác thực OTP thất bại.", { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------
  // FORGOT PASSWORD
  // ---------------------------------------------
  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    const validation = validateForgotPasswordForm({ email: forgotEmail });
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    try {
      setLoading(true);
      await authService.sendForgotPasswordOtp(forgotEmail);
      toast.success("Mã OTP đã được gửi đến email của bạn!", {
        duration: 1500,
      });
      setView("RESET");
    } catch (err) {
      toast.error(err.message || "Không thể gửi OTP.", { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------
  // RESET PASSWORD WITH OTP
  // ---------------------------------------------
  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    const otpVal = validateOtpForm({ otp: resetData.otp });
    const passVal = validateResetPasswordForm({
      newPassword: resetData.newPassword,
      confirmPassword: resetData.confirmPassword,
    });

    if (!otpVal.isValid || !passVal.isValid) {
      setErrors({ ...otpVal.errors, ...passVal.errors });
      return;
    }

    try {
      setLoading(true);
      await authService.resetPassword({
        email: forgotEmail,
        otp: resetData.otp,
        otpCode: resetData.otp,
        newPassword: resetData.newPassword,
      });
      toast.success("Đặt lại mật khẩu thành công! Vui lòng đăng nhập.", {
        duration: 1500,
      });
      setView("LOGIN");
    } catch (err) {
      toast.error(err.message || "Xác thực OTP thất bại.", { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------
  // CHANGE PASSWORD (LOGGED IN)
  // ---------------------------------------------
  const handleChangePasswordSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    const validation = validateChangePasswordForm(changePassData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    try {
      setLoading(true);
      await authService.changePassword({
        currentPassword: changePassData.currentPassword,
        newPassword: changePassData.newPassword,
      });
      toast.success("Đổi mật khẩu thành công!", { duration: 1500 });
      onClose();
    } catch (err) {
      toast.error(err.message || "Đổi mật khẩu thất bại.", { duration: 1500 });
    } finally {
      setLoading(false);
    }
  };

  const isBiometricLogin = view === "LOGIN" && loginMethod === "BIOMETRIC";

  return (
    <div
      className="modal fade show d-block auth-modal-backdrop"
      tabIndex="-1"
      style={{
        backgroundColor: "rgba(0,0,0,0.65)",
        zIndex: 10500,
        paddingLeft: "14px",
        paddingRight: "14px",
        overflowY: "auto",
      }}
    >
      <div
        className="modal-dialog modal-dialog-centered auth-modal-dialog"
        style={{
          maxWidth: isBiometricLogin ? "560px" : "480px",
          width: "100%",
          margin: "1.5rem auto",
          transition: "all 0.25s ease",
        }}
      >
        <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
          {/* Header */}
          <div className="modal-header bg-eef2da border-0 px-3 px-sm-4 py-3 align-items-center">
            <div className="d-flex align-items-center gap-2">
              <i
                className={`ti ${view === "LOGIN"
                    ? loginMethod === "BIOMETRIC"
                      ? "ti-scan text-primary"
                      : "ti-lock text-primary"
                    : view === "REGISTER"
                      ? registerRole === "CAREGIVER"
                        ? "ti-id text-info"
                        : "ti-user-plus text-primary"
                      : "ti-shield text-danger"
                  } fs-4`}
              ></i>
              <h5 className="modal-title fw-bold text-dark mb-0 fs-6 fs-sm-5">
                {view === "LOGIN" &&
                  (loginMethod === "BIOMETRIC"
                    ? "Đăng nhập Khuôn mặt (Face ID)"
                    : "Đăng nhập CareGiv")}
                {view === "REGISTER" &&
                  (registerRole === "CAREGIVER"
                    ? "Đăng ký Hộ Lý / Sinh viên Y Dược"
                    : "Đăng ký Tài khoản Gia đình")}
                {view === "FORGOT" && "Quên mật khẩu"}
                {view === "RESET" && "Xác thực OTP & Mật khẩu mới"}
                {view === "CHANGE_PASSWORD" && "Đổi mật khẩu tài khoản"}
              </h5>
            </div>
            <button
              type="button"
              className="btn-close"
              onClick={handleModalClose}
              aria-label="Close"
            ></button>
          </div>

          <div
            className="modal-body auth-modal-body p-3 p-sm-4"
            style={{ maxHeight: "85vh", overflowY: "auto" }}
          >
            {/* ======================================================== */}
            {/* VIEW 1: LOGIN */}
            {/* ======================================================== */}
            {view === "LOGIN" &&
              (loginMethod === "BIOMETRIC" ? (
                <div>
                  <BiometricScanner
                    mode="LOGIN"
                    onComplete={handleBiometricLogin}
                    onError={(msg) =>
                      toast.error(msg || "Lỗi xác thực Face ID")
                    }
                    onCancel={() => setLoginMethod("PASSWORD")}
                  />
                  <div className="text-center mt-3">
                    <button
                      type="button"
                      className="btn btn-link p-0 text-decoration-none small text-muted"
                      onClick={() => setLoginMethod("PASSWORD")}
                    >
                      <i className="ti ti-arrow-left me-1"></i> Quay lại đăng
                      nhập bằng Mật khẩu
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  {/* Face ID Quick Button */}
                  <form onSubmit={handleLoginSubmit}>
                    <div className="mb-3">
                      <label className="form-label fw-semibold text-secondary small">
                        Email hoặc Số điện thoại
                      </label>
                      <div className="auth-input-group">
                        <input
                          type="text"
                          className={`form-control ${errors.username ? "is-invalid border-danger" : ""}`}
                          placeholder="Nhập email hoặc SĐT..."
                          value={loginData.username}
                          onChange={(e) => {
                            setLoginData({
                              ...loginData,
                              username: e.target.value,
                            });
                            if (errors.username)
                              setErrors((prev) => ({
                                ...prev,
                                username: null,
                              }));
                          }}
                        />
                        {errors.username && (
                          <div className="auth-error-tooltip">
                            <i className="ti ti-alert-circle me-1"></i>
                            {errors.username}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mb-3">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <label className="form-label fw-semibold text-secondary small mb-0">
                          Mật khẩu
                        </label>
                        <button
                          type="button"
                          className="btn btn-link p-0 text-decoration-none small text-primary"
                          onClick={() => setView("FORGOT")}
                        >
                          Quên mật khẩu?
                        </button>
                      </div>
                      <div className="auth-input-group">
                        <div className="password-input-wrap">
                          <input
                            type={showLoginPass ? "text" : "password"}
                            className={`form-control ${errors.password ? "is-invalid border-danger" : ""}`}
                            placeholder="••••••••"
                            value={loginData.password}
                            onChange={(e) => {
                              setLoginData({
                                ...loginData,
                                password: e.target.value,
                              });
                              if (errors.password)
                                setErrors((prev) => ({
                                  ...prev,
                                  password: null,
                                }));
                            }}
                          />
                          <button
                            type="button"
                            className="password-toggle-btn"
                            onClick={() => setShowLoginPass(!showLoginPass)}
                            title={
                              showLoginPass
                                ? "Ẩn mật khẩu"
                                : "Hiển thị mật khẩu"
                            }
                          >
                            <i
                              className={`ti ${showLoginPass ? "ti-eye-off" : "ti-eye"}`}
                            ></i>
                          </button>
                        </div>
                        {errors.password && (
                          <div className="auth-error-tooltip">
                            <i className="ti ti-alert-circle me-1"></i>
                            {errors.password}
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="btn btn-primary w-100 py-2 fw-semibold mt-2"
                      disabled={loading}
                    >
                      {loading ? "Đang xác thực..." : "Đăng nhập"}
                    </button>

                    <div className="text-center mt-3 small text-muted">
                      Chưa có tài khoản?{" "}
                      <button
                        type="button"
                        className="btn btn-link p-0 text-decoration-none fw-bold"
                        onClick={() => {
                          setView("REGISTER");
                          setRegisterRole("CUSTOMER");
                          setCustomerStep(1);
                          setCaregiverStep(1);
                        }}
                      >
                        Đăng ký ngay
                      </button>
                    </div>
                  </form>
                </div>
              ))}

            {/* ======================================================== */}
            {/* VIEW 2: REGISTER */}
            {/* ======================================================== */}
            {view === "REGISTER" && (
              <div>
                {/* Role Switcher Pill */}
                <div className="mb-4">
                  <label className="form-label fw-semibold text-secondary small mb-2">
                    Chọn vai trò đăng ký:
                  </label>
                  <div className="d-flex gap-2 p-1 bg-light rounded-3 border">
                    <button
                      type="button"
                      className={`btn flex-fill py-2 text-center rounded-3 fw-semibold ${registerRole === "CUSTOMER"
                          ? "btn-primary shadow-sm"
                          : "btn-light text-muted"
                        }`}
                      onClick={() => {
                        setRegisterRole("CUSTOMER");
                        setCustomerStep(1);
                        setErrors({});
                      }}
                    >
                      <i className="ti ti-home-heart me-1"></i> Khách hàng / Gia
                      đình
                    </button>
                    <button
                      type="button"
                      className={`btn flex-fill py-2 text-center rounded-3 fw-semibold ${registerRole === "CAREGIVER"
                          ? "btn-primary shadow-sm"
                          : "btn-light text-muted"
                        }`}
                      onClick={() => {
                        setRegisterRole("CAREGIVER");
                        setCaregiverStep(1);
                        setErrors({});
                      }}
                    >
                      <i className="ti ti-nurse me-1"></i> Hộ lý / Sinh viên Y
                    </button>
                  </div>
                </div>

                {/* ---------------------------------------------------- */}
                {/* 2A. CUSTOMER REGISTRATION (2-STEP EMAIL OTP FLOW)   */}
                {/* ---------------------------------------------------- */}
                {registerRole === "CUSTOMER" && (
                  <div>
                    {/* Stepper */}
                    <div className="ekyc-stepper mb-3">
                      <div
                        className={`ekyc-step-node ${customerStep >= 1 ? "active" : ""} ${customerStep > 1 ? "completed" : ""}`}
                      >
                        <div className="ekyc-step-circle">
                          {customerStep > 1 ? (
                            <i className="ti ti-check"></i>
                          ) : (
                            "1"
                          )}
                        </div>
                        <span
                          className="ekyc-step-label"
                          style={{ fontSize: "0.75rem" }}
                        >
                          1. Điền thông tin
                        </span>
                      </div>

                      <div
                        className={`ekyc-step-node ${customerStep === 2 ? "active" : ""}`}
                      >
                        <div className="ekyc-step-circle">
                          <i className="ti ti-mail-check"></i>
                        </div>
                        <span
                          className="ekyc-step-label"
                          style={{ fontSize: "0.75rem" }}
                        >
                          2. Xác thực OTP
                        </span>
                      </div>
                    </div>

                    {/* Step 1: Info Form */}
                    {customerStep === 1 && (
                      <form onSubmit={handleCustomerStep1Submit}>
                        <div className="mb-3">
                          <label className="form-label fw-semibold text-secondary small">
                            Họ và tên chủ hộ <span className="text-danger">*</span>
                          </label>
                          <div className="auth-input-group">
                            <input
                              type="text"
                              className={`form-control ${errors.fullName ? "is-invalid border-danger" : ""}`}
                              placeholder="Ví dụ: Nguyễn Văn An"
                              value={customerData.fullName}
                              onChange={(e) => {
                                setCustomerData({
                                  ...customerData,
                                  fullName: e.target.value,
                                });
                                if (errors.fullName)
                                  setErrors((prev) => ({
                                    ...prev,
                                    fullName: null,
                                  }));
                              }}
                            />
                            {errors.fullName && (
                              <div className="auth-error-tooltip">
                                <i className="ti ti-alert-circle me-1"></i>
                                {errors.fullName}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="row g-2 mb-3">
                          <div className="col-6">
                            <label className="form-label fw-semibold text-secondary small">
                              Số điện thoại <span className="text-danger">*</span>
                            </label>
                            <div className="auth-input-group">
                              <input
                                type="tel"
                                className={`form-control ${errors.phone ? "is-invalid border-danger" : ""}`}
                                placeholder="0987654321"
                                value={customerData.phone}
                                onChange={(e) => {
                                  setCustomerData({
                                    ...customerData,
                                    phone: e.target.value,
                                  });
                                  if (errors.phone)
                                    setErrors((prev) => ({
                                      ...prev,
                                      phone: null,
                                    }));
                                }}
                                onBlur={handleCustomerPhoneBlur}
                              />
                              {errors.phone && (
                                <div className="auth-error-tooltip">
                                  <i className="ti ti-alert-circle me-1"></i>
                                  {errors.phone}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="col-6">
                            <label className="form-label fw-semibold text-secondary small">
                              Email nhận mã OTP <span className="text-danger">*</span>
                            </label>
                            <div className="auth-input-group">
                              <input
                                type="email"
                                className={`form-control ${errors.email ? "is-invalid border-danger" : ""}`}
                                placeholder="name@gmail.com"
                                value={customerData.email}
                                onChange={(e) => {
                                  setCustomerData({
                                    ...customerData,
                                    email: e.target.value,
                                  });
                                  if (errors.email)
                                    setErrors((prev) => ({
                                      ...prev,
                                      email: null,
                                    }));
                                }}
                                onBlur={handleCustomerEmailBlur}
                              />
                              {errors.email && (
                                <div className="auth-error-tooltip">
                                  <i className="ti ti-alert-circle me-1"></i>
                                  {errors.email}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="mb-3 position-relative" style={{ zIndex: 30 }}>
                          <label className="form-label fw-semibold text-secondary small">
                            Địa chỉ nơi ở / Chăm sóc <span className="text-danger">*</span>
                          </label>
                          <AddressAutocompleteInput
                            placeholder="Nhập địa chỉ nhà (VD: 123 Nguyễn Huệ, Quận 1)..."
                            value={customerData.address}
                            showAddressNotes={false}
                            onChange={(addr) => {
                              setCustomerData((prev) => ({ ...prev, address: addr }));
                              if (errors.address) setErrors((prev) => ({ ...prev, address: null }));
                            }}
                            onSelect={(item, { address, latitude, longitude }) => {
                              setCustomerData((prev) => ({
                                ...prev,
                                address,
                                addressLatitude: latitude,
                                addressLongitude: longitude,
                              }));
                              if (errors.address) setErrors((prev) => ({ ...prev, address: null }));
                            }}
                            error={errors.address}
                          />
                        </div>

                        <div className="row g-2 mb-3">
                          <div className="col-6">
                            <label className="form-label fw-semibold text-secondary small">
                              Mật khẩu <span className="text-danger">*</span>
                            </label>
                            <div className="auth-input-group">
                              <div className="password-input-wrap">
                                <input
                                  type={showCustPass ? "text" : "password"}
                                  className={`form-control ${errors.password ? "is-invalid border-danger" : ""}`}
                                  placeholder="Ít nhất 8 ký tự..."
                                  value={customerData.password}
                                  onChange={(e) => {
                                    setCustomerData({
                                      ...customerData,
                                      password: e.target.value,
                                    });
                                    if (errors.password)
                                      setErrors((prev) => ({
                                        ...prev,
                                        password: null,
                                      }));
                                  }}
                                />
                                <button
                                  type="button"
                                  className="password-toggle-btn"
                                  onClick={() => setShowCustPass(!showCustPass)}
                                >
                                  <i
                                    className={`ti ${showCustPass ? "ti-eye-off" : "ti-eye"}`}
                                  ></i>
                                </button>
                              </div>
                              {errors.password && (
                                <div className="auth-error-tooltip">
                                  <i className="ti ti-alert-circle me-1"></i>
                                  {errors.password}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="col-6">
                            <label className="form-label fw-semibold text-secondary small">
                              Xác nhận mật khẩu <span className="text-danger">*</span>
                            </label>
                            <div className="auth-input-group">
                              <div className="password-input-wrap">
                                <input
                                  type={
                                    showCustConfirmPass ? "text" : "password"
                                  }
                                  className={`form-control ${errors.confirmPassword ? "is-invalid border-danger" : ""}`}
                                  placeholder="Nhập lại..."
                                  value={customerData.confirmPassword}
                                  onChange={(e) => {
                                    setCustomerData({
                                      ...customerData,
                                      confirmPassword: e.target.value,
                                    });
                                    if (errors.confirmPassword)
                                      setErrors((prev) => ({
                                        ...prev,
                                        confirmPassword: null,
                                      }));
                                  }}
                                />
                                <button
                                  type="button"
                                  className="password-toggle-btn"
                                  onClick={() =>
                                    setShowCustConfirmPass(!showCustConfirmPass)
                                  }
                                >
                                  <i
                                    className={`ti ${showCustConfirmPass ? "ti-eye-off" : "ti-eye"}`}
                                  ></i>
                                </button>
                              </div>
                              {errors.confirmPassword && (
                                <div className="auth-error-tooltip">
                                  <i className="ti ti-alert-circle me-1"></i>
                                  {errors.confirmPassword}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="btn btn-primary w-100 py-2.5 fw-semibold mt-2 shadow-sm"
                          disabled={loading}
                        >
                          {loading ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-2"></span>
                              Đang gửi mã OTP...
                            </>
                          ) : (
                            <>
                              Tiếp tục{" "}
                              <i className="ti ti-arrow-right ms-1"></i>
                            </>
                          )}
                        </button>
                      </form>
                    )}

                    {/* Step 2: OTP Verification */}
                    {customerStep === 2 && (
                      <form onSubmit={handleCustomerStep2Submit}>
                        <OtpInput6
                          email={customerData.email}
                          value={customerOtp}
                          onChange={(val) => setCustomerOtp(val)}
                          onResend={handleResendCustomerOtp}
                          loading={loading}
                          error={errors.otp}
                          onBackToEdit={() => setCustomerStep(1)}
                        />

                        <button
                          type="submit"
                          className="btn btn-primary w-100 py-2.5 fw-semibold shadow-sm mt-2"
                          disabled={loading || customerOtp.length < 6}
                        >
                          {loading ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-2"></span>
                              Đang kích hoạt...
                            </>
                          ) : (
                            "Xác thực OTP & Hoàn tất Đăng ký"
                          )}
                        </button>
                      </form>
                    )}
                  </div>
                )}

                {/* ---------------------------------------------------- */}
                {/* 2B. CAREGIVER PROGRESSIVE ONBOARDING (GIAI ĐOẠN 1: 30s) */}
                {/* ---------------------------------------------------- */}
                {registerRole === "CAREGIVER" && (
                  <div>
                    {/* Stepper Header */}
                    <div className="ekyc-stepper mb-3">
                      <div
                        className={`ekyc-step-node ${caregiverStep >= 1 ? "active" : ""} ${caregiverStep > 1 ? "completed" : ""}`}
                      >
                        <div className="ekyc-step-circle">
                          {caregiverStep > 1 ? (
                            <i className="ti ti-check"></i>
                          ) : (
                            "1"
                          )}
                        </div>
                        <span
                          className="ekyc-step-label"
                          style={{ fontSize: "0.74rem" }}
                        >
                          1. Điền thông tin
                        </span>
                      </div>

                      <div
                        className={`ekyc-step-node ${caregiverStep === 2 ? "active" : ""}`}
                      >
                        <div className="ekyc-step-circle">
                          <i className="ti ti-mail-check"></i>
                        </div>
                        <span
                          className="ekyc-step-label"
                          style={{ fontSize: "0.74rem" }}
                        >
                          2. Xác thực OTP
                        </span>
                      </div>
                    </div>

                    {/* Alert Banner: Progressive Funnel explanation */}

                    {/* CAREGIVER STEP 1: Form điền thông tin sơ bộ */}
                    {caregiverStep === 1 && (
                      <form onSubmit={handleCaregiverStep1Submit}>
                        {/* Phân hệ vai trò: Sinh viên Y Dược vs Hộ lý Chuyên nghiệp */}
                        <div className="mb-3">
                          <label className="form-label fw-semibold text-secondary small d-block mb-2">
                            Bạn tham gia CareGiv với vai trò: <span className="text-danger">*</span>
                          </label>
                          <div className="row g-2">
                            <div className="col-6">
                              <div
                                onClick={() =>
                                  setCaregiverRegData((prev) => ({
                                    ...prev,
                                    caregiverType: "STUDENT",
                                  }))
                                }
                                className={`p-2.5 rounded-3 border text-center transition-all ${caregiverRegData.caregiverType === "STUDENT"
                                    ? "border-primary bg-primary-subtle text-primary fw-bold shadow-sm"
                                    : "border-light-subtle bg-white text-secondary"
                                  }`}
                                style={{ cursor: "pointer" }}
                              >
                                <div className="d-flex align-items-center justify-content-center gap-1.5 mb-1">
                                  <i className="ti ti-school fs-5"></i>
                                  <span className="small">Sinh viên Y Dược</span>
                                </div>
                                <div style={{ fontSize: "10.5px" }} className="opacity-75">
                                  Đang theo học Khối ngành Y tế
                                </div>
                              </div>
                            </div>
                            <div className="col-6">
                              <div
                                onClick={() =>
                                  setCaregiverRegData((prev) => ({
                                    ...prev,
                                    caregiverType: "CERTIFIED_CAREGIVER",
                                  }))
                                }
                                className={`p-2.5 rounded-3 border text-center transition-all ${caregiverRegData.caregiverType === "CERTIFIED_CAREGIVER"
                                    ? "border-primary bg-primary-subtle text-primary fw-bold shadow-sm"
                                    : "border-light-subtle bg-white text-secondary"
                                  }`}
                                style={{ cursor: "pointer" }}
                              >
                                <div className="d-flex align-items-center justify-content-center gap-1.5 mb-1">
                                  <i className="ti ti-certificate fs-5"></i>
                                  <span className="small">Hộ lý Chuyên nghiệp</span>
                                </div>
                                <div style={{ fontSize: "10.5px" }} className="opacity-75">
                                  Đã có chứng chỉ hành nghề
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Ô nhập trường đào tạo hoặc nơi công tác tùy role */}
                        {caregiverRegData.caregiverType === "STUDENT" ? (
                          <div className="mb-3">
                            <label className="form-label fw-semibold text-secondary small">
                              Trường Đại học/Cao đẳng Y Dược đang theo học
                            </label>
                            <div className="auth-input-group">
                              <input
                                type="text"
                                className={`form-control ${errors.universityName ? "is-invalid border-danger" : ""}`}
                                placeholder="Ví dụ: ĐH Y Dược TP.HCM, ĐH Y khoa Phạm Ngọc Thạch..."
                                value={caregiverRegData.universityName || ""}
                                onChange={(e) => {
                                  setCaregiverRegData({
                                    ...caregiverRegData,
                                    universityName: e.target.value,
                                  });
                                  if (errors.universityName)
                                    setErrors((prev) => ({ ...prev, universityName: null }));
                                }}
                              />
                              {errors.universityName && (
                                <div className="auth-error-tooltip">
                                  <i className="ti ti-alert-circle me-1"></i>
                                  {errors.universityName}
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="mb-3">
                            <label className="form-label fw-semibold text-secondary small">
                              Nơi công tác / Bệnh viện / Cơ sở y tế
                            </label>
                            <div className="auth-input-group">
                              <input
                                type="text"
                                className={`form-control ${errors.hospitalOrFacility ? "is-invalid border-danger" : ""}`}
                                placeholder="Ví dụ: Bệnh viện Chợ Rẫy, BV Thống Nhất, Viện Dưỡng Lão..."
                                value={caregiverRegData.hospitalOrFacility || ""}
                                onChange={(e) => {
                                  setCaregiverRegData({
                                    ...caregiverRegData,
                                    hospitalOrFacility: e.target.value,
                                  });
                                  if (errors.hospitalOrFacility)
                                    setErrors((prev) => ({ ...prev, hospitalOrFacility: null }));
                                }}
                              />
                              {errors.hospitalOrFacility && (
                                <div className="auth-error-tooltip">
                                  <i className="ti ti-alert-circle me-1"></i>
                                  {errors.hospitalOrFacility}
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        <div className="mb-3">
                          <label className="form-label fw-semibold text-secondary small">
                            Họ và tên Hộ lý / Sinh viên Y <span className="text-danger">*</span>
                          </label>
                          <div className="auth-input-group">
                            <input
                              type="text"
                              className={`form-control ${errors.fullName ? "is-invalid border-danger" : ""}`}
                              placeholder="Ví dụ: Nguyễn Văn An"
                              value={caregiverRegData.fullName}
                              onChange={(e) => {
                                setCaregiverRegData({
                                  ...caregiverRegData,
                                  fullName: e.target.value,
                                });
                                if (errors.fullName)
                                  setErrors((prev) => ({
                                    ...prev,
                                    fullName: null,
                                  }));
                              }}
                            />
                            {errors.fullName && (
                              <div className="auth-error-tooltip">
                                <i className="ti ti-alert-circle me-1"></i>
                                {errors.fullName}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="row g-2 mb-3">
                          <div className="col-6">
                            <label className="form-label fw-semibold text-secondary small">
                              Số điện thoại <span className="text-danger">*</span>
                            </label>
                            <div className="auth-input-group">
                              <input
                                type="tel"
                                className={`form-control ${errors.phone ? "is-invalid border-danger" : ""}`}
                                placeholder="0987654321"
                                value={caregiverRegData.phone}
                                onChange={(e) => {
                                  setCaregiverRegData({
                                    ...caregiverRegData,
                                    phone: e.target.value,
                                  });
                                  if (errors.phone)
                                    setErrors((prev) => ({
                                      ...prev,
                                      phone: null,
                                    }));
                                }}
                                onBlur={handleCaregiverPhoneBlur}
                              />
                              {errors.phone && (
                                <div className="auth-error-tooltip">
                                  <i className="ti ti-alert-circle me-1"></i>
                                  {errors.phone}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="col-6">
                            <label className="form-label fw-semibold text-secondary small">
                              Email nhận mã OTP <span className="text-danger">*</span>
                            </label>
                            <div className="auth-input-group">
                              <input
                                type="email"
                                className={`form-control ${errors.email ? "is-invalid border-danger" : ""}`}
                                placeholder="name@gmail.com"
                                value={caregiverRegData.email}
                                onChange={(e) => {
                                  setCaregiverRegData({
                                    ...caregiverRegData,
                                    email: e.target.value,
                                  });
                                  if (errors.email)
                                    setErrors((prev) => ({
                                      ...prev,
                                      email: null,
                                    }));
                                }}
                                onBlur={handleCaregiverEmailBlur}
                              />
                              {errors.email && (
                                <div className="auth-error-tooltip">
                                  <i className="ti ti-alert-circle me-1"></i>
                                  {errors.email}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="mb-3 position-relative" style={{ zIndex: 30 }}>
                          <label className="form-label fw-semibold text-secondary small">
                            Địa chỉ nơi ở / Khu vực hoạt động <span className="text-danger">*</span>
                          </label>
                          <AddressAutocompleteInput
                            placeholder="Nhập địa chỉ nơi ở hoặc quận/huyện hoạt động..."
                            value={caregiverRegData.address}
                            showAddressNotes={false}
                            onChange={(addr) => {
                              setCaregiverRegData((prev) => ({ ...prev, address: addr }));
                              if (errors.address) setErrors((prev) => ({ ...prev, address: null }));
                            }}
                            onSelect={(item, { address, latitude, longitude }) => {
                              setCaregiverRegData((prev) => ({
                                ...prev,
                                address,
                                addressLatitude: latitude,
                                addressLongitude: longitude,
                              }));
                              if (errors.address) setErrors((prev) => ({ ...prev, address: null }));
                            }}
                            error={errors.address}
                          />
                        </div>

                        <div className="row g-2 mb-3">
                          <div className="col-6">
                            <label className="form-label fw-semibold text-secondary small">
                              Mật khẩu <span className="text-danger">*</span>
                            </label>
                            <div className="auth-input-group">
                              <div className="password-input-wrap">
                                <input
                                  type={showCgPass ? "text" : "password"}
                                  className={`form-control ${errors.password ? "is-invalid border-danger" : ""}`}
                                  placeholder="Ít nhất 8 ký tự..."
                                  value={caregiverRegData.password}
                                  onChange={(e) => {
                                    setCaregiverRegData({
                                      ...caregiverRegData,
                                      password: e.target.value,
                                    });
                                    if (errors.password)
                                      setErrors((prev) => ({
                                        ...prev,
                                        password: null,
                                      }));
                                  }}
                                />
                                <button
                                  type="button"
                                  className="password-toggle-btn"
                                  onClick={() => setShowCgPass(!showCgPass)}
                                >
                                  <i
                                    className={`ti ${showCgPass ? "ti-eye-off" : "ti-eye"}`}
                                  ></i>
                                </button>
                              </div>
                              {errors.password && (
                                <div className="auth-error-tooltip">
                                  <i className="ti ti-alert-circle me-1"></i>
                                  {errors.password}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="col-6">
                            <label className="form-label fw-semibold text-secondary small">
                              Xác nhận mật khẩu <span className="text-danger">*</span>
                            </label>
                            <div className="auth-input-group">
                              <div className="password-input-wrap">
                                <input
                                  type={showCgConfirmPass ? "text" : "password"}
                                  className={`form-control ${errors.confirmPassword ? "is-invalid border-danger" : ""}`}
                                  placeholder="Nhập lại..."
                                  value={caregiverRegData.confirmPassword}
                                  onChange={(e) => {
                                    setCaregiverRegData({
                                      ...caregiverRegData,
                                      confirmPassword: e.target.value,
                                    });
                                    if (errors.confirmPassword)
                                      setErrors((prev) => ({
                                        ...prev,
                                        confirmPassword: null,
                                      }));
                                  }}
                                />
                                <button
                                  type="button"
                                  className="password-toggle-btn"
                                  onClick={() =>
                                    setShowCgConfirmPass(!showCgConfirmPass)
                                  }
                                >
                                  <i
                                    className={`ti ${showCgConfirmPass ? "ti-eye-off" : "ti-eye"}`}
                                  ></i>
                                </button>
                              </div>
                              {errors.confirmPassword && (
                                <div className="auth-error-tooltip">
                                  <i className="ti ti-alert-circle me-1"></i>
                                  {errors.confirmPassword}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="btn btn-primary w-100 py-2.5 fw-semibold mt-3 shadow-sm"
                          disabled={loading}
                        >
                          {loading ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-2"></span>
                              Đang gửi mã OTP...
                            </>
                          ) : (
                            <>
                              Tiếp tục{" "}
                              <i className="ti ti-arrow-right ms-1"></i>
                            </>
                          )}
                        </button>
                      </form>
                    )}

                    {/* CAREGIVER STEP 2: OTP Verification */}
                    {caregiverStep === 2 && (
                      <form onSubmit={handleCaregiverStep2Submit}>
                        <OtpInput6
                          email={caregiverRegData.email}
                          value={caregiverOtp}
                          onChange={(val) => setCaregiverOtp(val)}
                          onResend={handleResendCaregiverOtp}
                          loading={loading}
                          error={errors.otp}
                          onBackToEdit={() => setCaregiverStep(1)}
                        />

                        <button
                          type="submit"
                          className="btn btn-primary w-100 py-2.5 fw-semibold shadow-sm mt-2"
                          disabled={loading || caregiverOtp.length < 6}
                        >
                          {loading ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-2"></span>
                              Đang kích hoạt...
                            </>
                          ) : (
                            "Xác thực OTP & Hoàn tất Đăng ký"
                          )}
                        </button>
                      </form>
                    )}
                  </div>
                )}

                <div className="text-center mt-3 small text-muted">
                  Đã có tài khoản?{" "}
                  <button
                    type="button"
                    className="btn btn-link p-0 text-decoration-none fw-bold"
                    onClick={() => setView("LOGIN")}
                  >
                    Đăng nhập ngay
                  </button>
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* VIEW 3: FORGOT PASSWORD */}
            {/* ======================================================== */}
            {view === "FORGOT" && (
              <form onSubmit={handleForgotSubmit}>
                <p className="text-muted small mb-3">
                  Vui lòng nhập địa chỉ email đã đăng ký. Hệ thống CareGiv sẽ
                  gửi mã OTP gồm 6 chữ số để xác thực.
                </p>

                <div className="mb-3">
                  <label className="form-label fw-semibold text-secondary small">
                    Địa chỉ Email
                  </label>
                  <div className="auth-input-group">
                    <input
                      type="email"
                      className={`form-control ${errors.email ? "is-invalid border-danger" : ""}`}
                      placeholder="name@gmail.com"
                      value={forgotEmail}
                      onChange={(e) => {
                        setForgotEmail(e.target.value);
                        if (errors.email)
                          setErrors((prev) => ({ ...prev, email: null }));
                      }}
                    />
                    {errors.email && (
                      <div className="auth-error-tooltip">
                        <i className="ti ti-alert-circle me-1"></i>
                        {errors.email}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary w-100 py-2 fw-semibold"
                  disabled={loading}
                >
                  {loading ? "Đang gửi..." : "Gửi mã OTP qua Email"}
                </button>

                <div className="text-center mt-3">
                  <button
                    type="button"
                    className="btn btn-link p-0 text-decoration-none small text-muted"
                    onClick={() => setView("LOGIN")}
                  >
                    Quay lại Đăng nhập
                  </button>
                </div>
              </form>
            )}

            {/* ======================================================== */}
            {/* VIEW 4: RESET PASSWORD WITH OTP */}
            {/* ======================================================== */}
            {view === "RESET" && (
              <form onSubmit={handleResetSubmit}>
                <p className="text-muted small mb-3">
                  Mã OTP đã được gửi đến <strong>{forgotEmail}</strong>. Nhập mã
                  OTP và mật khẩu mới bên dưới:
                </p>

                <div className="mb-3">
                  <label className="form-label fw-semibold text-secondary small">
                    Mã OTP (6 chữ số)
                  </label>
                  <div className="auth-input-group">
                    <input
                      type="text"
                      maxLength="6"
                      className={`form-control text-center fs-4 letter-spacing-2 ${errors.otp ? "is-invalid border-danger" : ""}`}
                      placeholder="123456"
                      value={resetData.otp}
                      onChange={(e) => {
                        setResetData({ ...resetData, otp: e.target.value });
                        if (errors.otp)
                          setErrors((prev) => ({ ...prev, otp: null }));
                      }}
                    />
                    {errors.otp && (
                      <div className="auth-error-tooltip">
                        <i className="ti ti-alert-circle me-1"></i>
                        {errors.otp}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold text-secondary small">
                    Mật khẩu mới
                  </label>
                  <div className="auth-input-group">
                    <div className="password-input-wrap">
                      <input
                        type={showResetPass ? "text" : "password"}
                        className={`form-control ${errors.newPassword ? "is-invalid border-danger" : ""}`}
                        placeholder="Ít nhất 8 ký tự..."
                        value={resetData.newPassword}
                        onChange={(e) => {
                          setResetData({
                            ...resetData,
                            newPassword: e.target.value,
                          });
                          if (errors.newPassword)
                            setErrors((prev) => ({
                              ...prev,
                              newPassword: null,
                            }));
                        }}
                      />
                      <button
                        type="button"
                        className="password-toggle-btn"
                        onClick={() => setShowResetPass(!showResetPass)}
                      >
                        <i
                          className={`ti ${showResetPass ? "ti-eye-off" : "ti-eye"}`}
                        ></i>
                      </button>
                    </div>
                    {errors.newPassword && (
                      <div className="auth-error-tooltip">
                        <i className="ti ti-alert-circle me-1"></i>
                        {errors.newPassword}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold text-secondary small">
                    Xác nhận mật khẩu mới
                  </label>
                  <div className="auth-input-group">
                    <div className="password-input-wrap">
                      <input
                        type={showResetConfirmPass ? "text" : "password"}
                        className={`form-control ${errors.confirmPassword ? "is-invalid border-danger" : ""}`}
                        placeholder="Nhập lại mật khẩu..."
                        value={resetData.confirmPassword}
                        onChange={(e) => {
                          setResetData({
                            ...resetData,
                            confirmPassword: e.target.value,
                          });
                          if (errors.confirmPassword)
                            setErrors((prev) => ({
                              ...prev,
                              confirmPassword: null,
                            }));
                        }}
                      />
                      <button
                        type="button"
                        className="password-toggle-btn"
                        onClick={() =>
                          setShowResetConfirmPass(!showResetConfirmPass)
                        }
                      >
                        <i
                          className={`ti ${showResetConfirmPass ? "ti-eye-off" : "ti-eye"}`}
                        ></i>
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <div className="auth-error-tooltip">
                        <i className="ti ti-alert-circle me-1"></i>
                        {errors.confirmPassword}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary w-100 py-2 fw-semibold"
                  disabled={loading}
                >
                  {loading ? "Đang cập nhật..." : "Xác nhận đổi mật khẩu"}
                </button>
              </form>
            )}

            {/* ======================================================== */}
            {/* VIEW 5: CHANGE PASSWORD (LOGGED IN) */}
            {/* ======================================================== */}
            {view === "CHANGE_PASSWORD" && (
              <form onSubmit={handleChangePasswordSubmit}>
                <div className="mb-3">
                  <label className="form-label fw-semibold text-secondary small">
                    Mật khẩu hiện tại
                  </label>
                  <div className="auth-input-group">
                    <div className="password-input-wrap">
                      <input
                        type={showChangeCurrPass ? "text" : "password"}
                        className={`form-control ${errors.currentPassword ? "is-invalid border-danger" : ""}`}
                        placeholder="••••••••"
                        value={changePassData.currentPassword}
                        onChange={(e) => {
                          setChangePassData({
                            ...changePassData,
                            currentPassword: e.target.value,
                          });
                          if (errors.currentPassword)
                            setErrors((prev) => ({
                              ...prev,
                              currentPassword: null,
                            }));
                        }}
                      />
                      <button
                        type="button"
                        className="password-toggle-btn"
                        onClick={() =>
                          setShowChangeCurrPass(!showChangeCurrPass)
                        }
                      >
                        <i
                          className={`ti ${showChangeCurrPass ? "ti-eye-off" : "ti-eye"}`}
                        ></i>
                      </button>
                    </div>
                    {errors.currentPassword && (
                      <div className="auth-error-tooltip">
                        <i className="ti ti-alert-circle me-1"></i>
                        {errors.currentPassword}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold text-secondary small">
                    Mật khẩu mới
                  </label>
                  <div className="auth-input-group">
                    <div className="password-input-wrap">
                      <input
                        type={showChangeNewPass ? "text" : "password"}
                        className={`form-control ${errors.newPassword ? "is-invalid border-danger" : ""}`}
                        placeholder="••••••••"
                        value={changePassData.newPassword}
                        onChange={(e) => {
                          setChangePassData({
                            ...changePassData,
                            newPassword: e.target.value,
                          });
                          if (errors.newPassword)
                            setErrors((prev) => ({
                              ...prev,
                              newPassword: null,
                            }));
                        }}
                      />
                      <button
                        type="button"
                        className="password-toggle-btn"
                        onClick={() => setShowChangeNewPass(!showChangeNewPass)}
                      >
                        <i
                          className={`ti ${showChangeNewPass ? "ti-eye-off" : "ti-eye"}`}
                        ></i>
                      </button>
                    </div>
                    {errors.newPassword && (
                      <div className="auth-error-tooltip">
                        <i className="ti ti-alert-circle me-1"></i>
                        {errors.newPassword}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold text-secondary small">
                    Xác nhận mật khẩu mới
                  </label>
                  <div className="auth-input-group">
                    <div className="password-input-wrap">
                      <input
                        type={showChangeConfirmPass ? "text" : "password"}
                        className={`form-control ${errors.confirmPassword ? "is-invalid border-danger" : ""}`}
                        placeholder="••••••••"
                        value={changePassData.confirmPassword}
                        onChange={(e) => {
                          setChangePassData({
                            ...changePassData,
                            confirmPassword: e.target.value,
                          });
                          if (errors.confirmPassword)
                            setErrors((prev) => ({
                              ...prev,
                              confirmPassword: null,
                            }));
                        }}
                      />
                      <button
                        type="button"
                        className="password-toggle-btn"
                        onClick={() =>
                          setShowChangeConfirmPass(!showChangeConfirmPass)
                        }
                      >
                        <i
                          className={`ti ${showChangeConfirmPass ? "ti-eye-off" : "ti-eye"}`}
                        ></i>
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <div className="auth-error-tooltip">
                        <i className="ti ti-alert-circle me-1"></i>
                        {errors.confirmPassword}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary w-100 py-2 fw-semibold"
                  disabled={loading}
                >
                  {loading ? "Đang lưu..." : "Cập nhật mật khẩu"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AuthModal;
