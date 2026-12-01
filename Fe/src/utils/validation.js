/**
 * CareGiv Platform — Centralized Frontend Validation Module
 *
 * STRICT ARCHITECTURAL RULE:
 * "validation FE trong utils/validation.js tuyệt đối không validation ở Component"
 * Components MUST NOT perform inline validation logic.
 * Components must invoke functions from this file and render the resulting validation state.
 */

// REGEX CONSTANTS
export const REGEX = {
  // Vietnamese mobile phone: 10 digits starting with 03, 05, 07, 08, 09
  VIETNAM_PHONE: /^(0[35789])[0-9]{8}$/,
  // Standard email format
  EMAIL: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  // Password: minimum 8 characters, at least 1 letter and 1 number
  PASSWORD: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&^_-]{8,}$/,
  // Vietnamese Citizen ID (CCCD): 12 numeric digits
  CCCD_12_DIGITS: /^[0-9]{12}$/,
  // OTP: 6 numeric digits
  OTP_6_DIGITS: /^[0-9]{6}$/,
  // Time format: HH:mm
  TIME_HH_MM: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/,
  // Date format: YYYY-MM-DD
  DATE_YYYY_MM_DD: /^\d{4}-\d{2}-\d{2}$/,
  // Bank account: 6-20 alphanumeric characters
  BANK_ACCOUNT: /^[0-9A-Za-z]{6,20}$/,
};

// ==========================================
// 1. AUTH & USER VALIDATIONS
// ==========================================

export function validatePhoneNumber(phone) {
  if (!phone || !phone.trim()) {
    return { isValid: false, message: "Nhập số điện thoại." };
  }
  const cleanPhone = phone.trim().replace(/\s+/g, "");
  if (!REGEX.VIETNAM_PHONE.test(cleanPhone)) {
    return {
      isValid: false,
      message: "SĐT không hợp lệ.",
    };
  }
  return { isValid: true, message: "" };
}

export function validateEmail(email) {
  if (!email || !email.trim()) {
    return { isValid: false, message: "Nhập địa chỉ email." };
  }
  if (!REGEX.EMAIL.test(email.trim())) {
    return {
      isValid: false,
      message: "Email không hợp lệ.",
    };
  }
  return { isValid: true, message: "" };
}

export function validateEmailNotTaken(isTaken) {
  if (isTaken) {
    return {
      isValid: false,
      message: "Email đã được sử dụng.",
    };
  }
  return { isValid: true, message: "" };
}

export function validatePhoneNotTaken(isTaken) {
  if (isTaken) {
    return {
      isValid: false,
      message: "SĐT đã được sử dụng.",
    };
  }
  return { isValid: true, message: "" };
}

export function validateEmailField(email, isTaken = false) {
  const formatRes = validateEmail(email);
  if (!formatRes.isValid) return formatRes;
  if (isTaken) return validateEmailNotTaken(true);
  return { isValid: true, message: "" };
}

export function validatePhoneField(phone, isTaken = false) {
  const formatRes = validatePhoneNumber(phone);
  if (!formatRes.isValid) return formatRes;
  if (isTaken) return validatePhoneNotTaken(true);
  return { isValid: true, message: "" };
}

export function validatePassword(password) {
  if (!password) {
    return { isValid: false, message: "Vui lòng nhập mật khẩu." };
  }

  if (password.length < 8 || password.length > 20) {
    return {
      isValid: false,
      message: "Mật khẩu phải từ 8 đến 20 ký tự.",
    };
  }

  if (/\s/.test(password)) {
    return {
      isValid: false,
      message: "Mật khẩu không được chứa khoảng trắng.",
    };
  }

  if (!/[a-z]/.test(password)) {
    return {
      isValid: false,
      message: "Mật khẩu phải có ít nhất 1 chữ thường (a-z).",
    };
  }

  if (!/[A-Z]/.test(password)) {
    return {
      isValid: false,
      message: "Mật khẩu phải có ít nhất 1 chữ hoa (A-Z).",
    };
  }

  if (!/[0-9]/.test(password)) {
    return {
      isValid: false,
      message: "Mật khẩu phải có ít nhất 1 chữ số (0-9).",
    };
  }

  if (!/[!@#$%^&*(),.?":{}|<>_\-+=\\[\]/;'`~]/.test(password)) {
    return {
      isValid: false,
      message: "Mật khẩu phải có ít nhất 1 ký tự đặc biệt.",
    };
  }

  return { isValid: true, message: "" };
}

export function validateRegisterForm({
  fullName,
  phone,
  email,
  password,
  confirmPassword,
  role,
  isEmailTaken = false,
  isPhoneTaken = false,
}) {
  const errors = {};

  if (!fullName || !fullName.trim()) {
    errors.fullName = "Nhập họ và tên.";
  } else if (fullName.trim().length < 2) {
    errors.fullName = "Tối thiểu 2 ký tự.";
  }

  const phoneRes = validatePhoneField(phone, isPhoneTaken);
  if (!phoneRes.isValid) errors.phone = phoneRes.message;

  const emailRes = validateEmailField(email, isEmailTaken);
  if (!emailRes.isValid) errors.email = emailRes.message;

  const passRes = validatePassword(password);
  if (!passRes.isValid) errors.password = passRes.message;

  if (password !== confirmPassword) {
    errors.confirmPassword = "Mật khẩu không khớp.";
  }

  if (role && !["CUSTOMER", "CAREGIVER"].includes(role)) {
    errors.role = "Vai trò không hợp lệ.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateCustomerRegisterStep1({
  fullName,
  phone,
  email,
  password,
  confirmPassword,
  isEmailTaken = false,
  isPhoneTaken = false,
}) {
  const errors = {};
  if (!fullName || !fullName.trim()) {
    errors.fullName = "Nhập họ và tên.";
  } else if (fullName.trim().length < 2) {
    errors.fullName = "Tối thiểu 2 ký tự.";
  }

  const phoneRes = validatePhoneField(phone, isPhoneTaken);
  if (!phoneRes.isValid) errors.phone = phoneRes.message;

  const emailRes = validateEmailField(email, isEmailTaken);
  if (!emailRes.isValid) errors.email = emailRes.message;

  const passRes = validatePassword(password);
  if (!passRes.isValid) errors.password = passRes.message;

  if (password !== confirmPassword) {
    errors.confirmPassword = "Mật khẩu không khớp.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateImageFile(file, fieldName = "ảnh") {
  if (!file) {
    return { isValid: false, message: `Vui lòng tải lên ${fieldName}.` };
  }
  const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
  const ALLOWED_EXTS = [".jpg", ".jpeg", ".png", ".webp"];
  const fileName = (file.name || "").toLowerCase();
  const hasValidExt = ALLOWED_EXTS.some((ext) => fileName.endsWith(ext));
  const hasValidType = file.type
    ? ALLOWED_TYPES.includes(file.type.toLowerCase())
    : hasValidExt;

  if (!hasValidType && !hasValidExt) {
    return {
      isValid: false,
      message: `Định dạng ${fieldName} không hợp lệ! Hệ thống chỉ chấp nhận ảnh định dạng PNG, JPG, JPEG hoặc WEBP.`,
    };
  }

  const MAX_SIZE = 10 * 1024 * 1024; // 10MB
  if (file.size && file.size > MAX_SIZE) {
    return {
      isValid: false,
      message: `Dung lượng ${fieldName} vượt quá 10MB. Vui lòng chọn ảnh nhỏ hơn.`,
    };
  }

  return { isValid: true, message: "" };
}

export function validateCaregiverRegisterPhase1({
  fullName,
  phone,
  email,
  password,
  confirmPassword,
  isEmailTaken = false,
  isPhoneTaken = false,
}) {
  return validateCustomerRegisterStep1({
    fullName,
    phone,
    email,
    password,
    confirmPassword,
    isEmailTaken,
    isPhoneTaken,
  });
}

export function validateCaregiverEkycStep1({ cccdFront, cccdBack }) {
  const errors = {};
  const frontRes = validateImageFile(cccdFront, "ảnh mặt trước CCCD");
  if (!frontRes.isValid) {
    errors.cccdFront = frontRes.message;
  }
  const backRes = validateImageFile(cccdBack, "ảnh mặt sau CCCD");
  if (!backRes.isValid) {
    errors.cccdBack = backRes.message;
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateCaregiverEkycStep2({
  fullName,
  cccdNumber,
  birthYear,
  address,
  phone,
  email,
  university,
  major,
  isEmailTaken = false,
  isPhoneTaken = false,
}) {
  const errors = {};
  if (!fullName || !fullName.trim()) {
    errors.fullName = "Họ tên không được để trống.";
  }
  if (!cccdNumber || !REGEX.CCCD_12_DIGITS.test(String(cccdNumber).trim())) {
    errors.cccdNumber = "Số CCCD phải gồm đúng 12 chữ số.";
  }
  const year = parseInt(birthYear, 10);
  const currentYear = new Date().getFullYear();
  if (!year || year < 1950 || currentYear - year < 18) {
    errors.birthYear = "Hộ lý/sinh viên phải từ 18 tuổi trở lên.";
  }
  if (!address || address.trim().length < 5) {
    errors.address = "Địa chỉ thường trú không hợp lệ.";
  }
  const phoneRes = validatePhoneField(phone, isPhoneTaken);
  if (!phoneRes.isValid) errors.phone = phoneRes.message;

  const emailRes = validateEmailField(email, isEmailTaken);
  if (!emailRes.isValid) errors.email = emailRes.message;

  if (!major || !major.trim()) {
    errors.major = "Vui lòng chọn chuyên ngành đào tạo y tế.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateCaregiverCredentials({
  groupType, // 'STUDENT' | 'PROFESSIONAL'
  studentCardFile,
  studentYear,
  licenseFile,
  licenseType, // 'GPHN' (Luật 2023) | 'CCHN' (mẫu cũ)
  licenseNumber,
  licenseScope,
  licenseAuthority,
  licenseExpiry,
  birthYear,
}) {
  const errors = {};

  if (groupType === "STUDENT") {
    if (!studentCardFile) {
      errors.studentCard =
        "Vui lòng tải ảnh Thẻ sinh viên hoặc Giấy xác nhận trường.";
    }
    if (!studentYear) {
      errors.studentYear = "Vui lòng chọn năm học hiện tại của sinh viên.";
    }
  } else if (groupType === "PROFESSIONAL") {
    if (!licenseFile) {
      errors.license =
        "Vui lòng tải ảnh Giấy phép hành nghề (GPHN) hoặc Chứng chỉ hành nghề (CCHN).";
    }
    if (!licenseNumber || licenseNumber.trim().length < 5) {
      errors.licenseNumber =
        "Số Giấy phép / CCHN không hợp lệ (tối thiểu 5 ký tự).";
    }
    if (!licenseAuthority || !licenseAuthority.trim()) {
      errors.licenseAuthority =
        "Vui lòng chọn hoặc nhập cơ quan cấp phép (Bộ Y tế / Sở Y tế / Cục Quân Y).";
    }
    if (!licenseScope || !licenseScope.trim()) {
      errors.licenseScope = "Vui lòng chọn phạm vi hoạt động chuyên môn.";
    } else {
      const scope = licenseScope.toLowerCase();
      const whitelisted = [
        "điều dưỡng",
        "y sĩ",
        "hộ sinh",
        "phục hồi chức năng",
        "vật lý trị liệu",
      ];
      const isWhitelisted = whitelisted.some((kw) => scope.includes(kw));
      if (!isWhitelisted) {
        errors.licenseScope =
          "Phạm vi chuyên môn không phù hợp với mô hình Senior Care (chỉ chấp nhận Điều dưỡng, Y sĩ, Hộ sinh, KTV Phục hồi chức năng).";
      }
    }

    if (licenseType === "GPHN") {
      if (!licenseExpiry) {
        errors.licenseExpiry =
          "Vui lòng nhập ngày hết hạn của Giấy phép hành nghề (thời hạn 5 năm).";
      } else {
        const expiryDate = new Date(licenseExpiry);
        const today = new Date();
        const diffDays = Math.ceil(
          (expiryDate - today) / (1000 * 60 * 60 * 24),
        );
        if (isNaN(diffDays) || diffDays < 30) {
          errors.licenseExpiry =
            "GPHN đã hết hạn hoặc còn dưới 30 ngày hiệu lực, không đủ điều kiện hành nghề.";
        }
      }
    }

    if (birthYear) {
      const age = new Date().getFullYear() - parseInt(birthYear, 10);
      if (age < 18 || age > 60) {
        errors.age =
          "Độ tuổi nhân viên y tế thực địa phải từ 18 đến 60 tuổi để đảm bảo thể lực hỗ trợ cụ.";
      }
    }
  } else {
    errors.groupType =
      "Vui lòng chọn nhóm phân loại (Sinh viên Y Dược hoặc Nhân viên Y tế).";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateCaregiverEkycStep3({ livenessPassed }) {
  const errors = {};
  if (!livenessPassed) {
    errors.liveness =
      "Cần hoàn thành xác thực khuôn mặt động (Liveness check) để tiếp tục.";
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateCaregiverEkycStep4({ password, confirmPassword }) {
  const errors = {};
  const passRes = validatePassword(password);
  if (!passRes.isValid) errors.password = passRes.message;

  if (password !== confirmPassword) {
    errors.confirmPassword = "Mật khẩu xác nhận không trùng khớp.";
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateCustomerEkycStep2({
  fullName,
  cccdNumber,
  phone,
  email,
  isEmailTaken = false,
  isPhoneTaken = false,
}) {
  const errors = {};
  if (!fullName || !fullName.trim()) {
    errors.fullName = "Họ tên không được để trống.";
  }
  if (!cccdNumber || !REGEX.CCCD_12_DIGITS.test(String(cccdNumber).trim())) {
    errors.cccdNumber = "Số CCCD phải gồm đúng 12 chữ số.";
  }
  const phoneRes = validatePhoneField(phone, isPhoneTaken);
  if (!phoneRes.isValid) errors.phone = phoneRes.message;

  const emailRes = validateEmailField(email, isEmailTaken);
  if (!emailRes.isValid) errors.email = emailRes.message;

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateLoginForm({ username, password }) {
  const errors = {};
  if (!username || !username.trim()) {
    errors.username = "Nhập Email hoặc SĐT.";
  }
  if (!password) {
    errors.password = "Nhập mật khẩu.";
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateForgotPasswordForm({ email }) {
  const emailRes = validateEmail(email);
  return {
    isValid: emailRes.isValid,
    errors: emailRes.isValid ? {} : { email: emailRes.message },
  };
}

export function validateOtpForm({ otp }) {
  if (!otp || !otp.trim()) {
    return {
      isValid: false,
      errors: { otp: "Nhập mã OTP." },
    };
  }
  if (!REGEX.OTP_6_DIGITS.test(otp.trim())) {
    return {
      isValid: false,
      errors: { otp: "OTP gồm 6 chữ số." },
    };
  }
  return { isValid: true, errors: {} };
}

export function validateResetPasswordForm({ newPassword, confirmPassword }) {
  const errors = {};
  const passRes = validatePassword(newPassword);
  if (!passRes.isValid) errors.newPassword = passRes.message;

  if (newPassword !== confirmPassword) {
    errors.confirmPassword = "Mật khẩu không khớp.";
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateChangePasswordForm({
  currentPassword,
  newPassword,
  confirmPassword,
}) {
  const errors = {};
  if (!currentPassword) {
    errors.currentPassword = "Nhập mật khẩu hiện tại.";
  }
  const passRes = validatePassword(newPassword);
  if (!passRes.isValid) {
    errors.newPassword = passRes.message;
  } else if (newPassword === currentPassword) {
    errors.newPassword = "Không trùng MK cũ.";
  }

  if (newPassword !== confirmPassword) {
    errors.confirmPassword = "Mật khẩu không khớp.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

// ==========================================
// 2. SENIOR & MEDICAL VAULT VALIDATIONS
// ==========================================

export function validateSeniorProfile(data) {
  const errors = {};

  if (!data.fullName || !data.fullName.trim()) {
    errors.fullName = "Họ và tên người cao tuổi không được để trống.";
  }

  const currentYear = new Date().getFullYear();
  if (!data.birthYear) {
    errors.birthYear = "Năm sinh không được để trống.";
  } else {
    const year = parseInt(data.birthYear, 10);
    if (isNaN(year) || year < 1900 || year > currentYear - 50) {
      errors.birthYear = `Năm sinh phải từ 1900 đến ${currentYear - 50} (người cao tuổi từ 50 tuổi trở lên).`;
    }
  }

  if (!data.gender || !["MALE", "FEMALE", "OTHER"].includes(data.gender)) {
    errors.gender = "Vui lòng chọn giới tính.";
  }

  if (!data.address || !data.address.trim()) {
    errors.address = "Địa chỉ nơi ở của người cao tuổi không được để trống.";
  }

  if (
    data.weightKg !== undefined &&
    data.weightKg !== null &&
    data.weightKg !== ""
  ) {
    const weight = parseFloat(data.weightKg);
    if (isNaN(weight) || weight < 20 || weight > 200) {
      errors.weightKg = "Cân nặng phải trong khoảng từ 20kg đến 200kg.";
    }
  }

  if (
    data.heightCm !== undefined &&
    data.heightCm !== null &&
    data.heightCm !== ""
  ) {
    const height = parseFloat(data.heightCm);
    if (isNaN(height) || height < 100 || height > 220) {
      errors.heightCm = "Chiều cao phải trong khoảng từ 100cm đến 220cm.";
    }
  }

  if (
    data.latitude !== undefined &&
    data.latitude !== null &&
    data.latitude !== ""
  ) {
    const lat = parseFloat(data.latitude);
    if (isNaN(lat) || lat < -90 || lat > 90) {
      errors.latitude = "Vĩ độ không hợp lệ (-90 đến 90).";
    }
  }

  if (
    data.longitude !== undefined &&
    data.longitude !== null &&
    data.longitude !== ""
  ) {
    const lng = parseFloat(data.longitude);
    if (isNaN(lng) || lng < -180 || lng > 180) {
      errors.longitude = "Kinh độ không hợp lệ (-180 đến 180).";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateMedicationSchedule(data) {
  const errors = {};

  if (!data.medicineName || !data.medicineName.trim()) {
    errors.medicineName = "Tên thuốc không được để trống.";
  }

  if (!data.dosage || !data.dosage.trim()) {
    errors.dosage = "Liều lượng không được để trống (ví dụ: 1 viên, 5ml).";
  }

  if (
    !data.timeSlots ||
    !Array.isArray(data.timeSlots) ||
    data.timeSlots.length === 0
  ) {
    errors.timeSlots = "Vui lòng chọn ít nhất một khung giờ uống thuốc.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateSeniorPreference(data) {
  const errors = {};

  if (!data.mobilityLevel) {
    errors.mobilityLevel = "Vui lòng chọn mức độ vận động của người cao tuổi.";
  }

  if (!data.regionAccent) {
    errors.regionAccent = "Vui lòng chọn vùng miền / giọng nói ưu tiên.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateFamilyPermission(data) {
  const errors = {};
  const emailRes = validateEmail(data.memberEmail);
  if (!emailRes.isValid) errors.memberEmail = emailRes.message;

  if (
    !data.permissionRole ||
    !["OWNER", "VIEWER"].includes(data.permissionRole)
  ) {
    errors.permissionRole =
      "Vui lòng chọn quyền hạn (Chủ hộ hoặc Người quan sát).";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

// ==========================================
// 3. CAREGIVER eKYC & QUIZ VALIDATIONS
// ==========================================

export function validateCaregiverEkyc(data) {
  const errors = {};

  if (!data.idCardNumber || !data.idCardNumber.trim()) {
    errors.idCardNumber = "Số CCCD không được để trống.";
  } else if (!REGEX.CCCD_12_DIGITS.test(data.idCardNumber.trim())) {
    errors.idCardNumber =
      "Số CCCD phải gồm đúng 12 chữ số theo chuẩn Bộ Công An.";
  }

  if (!data.majorId) {
    errors.majorId = "Vui lòng chọn chuyên ngành đào tạo.";
  }

  if (!data.academicYear) {
    errors.academicYear =
      "Vui lòng chọn năm học hiện tại (Năm 1, 2, 3, 4 hoặc Đã tốt nghiệp).";
  }

  if (!data.bio || data.bio.trim().length < 20) {
    errors.bio = "Giới thiệu bản thân và kinh nghiệm tối thiểu 20 ký tự.";
  }

  // File requirement checks
  if (!data.isEkycAlreadyVerified && !data.hasCccdFront) {
    errors.cccdFront = "Bắt buộc tải lên ảnh mặt trước CCCD.";
  }
  if (!data.isEkycAlreadyVerified && !data.hasCccdBack) {
    errors.cccdBack = "Bắt buộc tải lên ảnh mặt sau CCCD.";
  }
  if (!data.hasStudentCard) {
    errors.studentCard =
      "Bắt buộc tải lên ảnh thẻ sinh viên hoặc chứng chỉ hành nghề y tế.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateSopTestSubmission(answers, questionsCount = 5) {
  const answeredCount = Object.keys(answers).length;
  if (answeredCount < questionsCount) {
    return {
      isValid: false,
      message: `Bạn cần hoàn thành toàn bộ ${questionsCount} câu hỏi tiêu chuẩn SOP trước khi nộp bài.`,
    };
  }
  return { isValid: true, message: "" };
}

// ==========================================
// 4. BOOKING & QUOTE VALIDATIONS
// ==========================================

export function validateBookingForm(data) {
  const errors = {};

  if (!data.seniorId) {
    errors.seniorId = "Vui lòng chọn người cao tuổi thụ hưởng dịch vụ.";
  }

  if (!data.serviceCategoryId) {
    errors.serviceCategoryId = "Vui lòng chọn gói dịch vụ chăm sóc.";
  }

  if (!data.sessionDate) {
    errors.sessionDate = "Vui lòng chọn ngày chăm sóc.";
  } else {
    const today = new Date().toISOString().split("T")[0];
    if (data.sessionDate < today) {
      errors.sessionDate = "Ngày thực hiện ca trực không thể trong quá khứ.";
    }
  }

  if (!data.startTime) {
    errors.startTime = "Vui lòng chọn giờ bắt đầu ca trực.";
  }

  if (!data.endTime) {
    errors.endTime = "Vui lòng chọn giờ kết thúc ca trực.";
  }

  if (data.startTime && data.endTime) {
    const [startH, startM] = data.startTime.split(":").map(Number);
    const [endH, endM] = data.endTime.split(":").map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;

    if (endMinutes <= startMinutes) {
      errors.endTime = "Giờ kết thúc phải sau giờ bắt đầu.";
    } else if (endMinutes - startMinutes < 240) {
      errors.endTime =
        "Thời lượng ca trực tối thiểu là 4 giờ (240 phút) theo quy chuẩn chăm sóc y tế.";
    } else if (endMinutes - startMinutes > 720) {
      errors.endTime = "Thời lượng ca trực tối đa không quá 12 giờ một ngày.";
    }

    // Check at least 2 hours in advance
    if (data.sessionDate && data.startTime) {
      const startDateTime = new Date(
        `${data.sessionDate}T${data.startTime}:00`,
      );
      const now = new Date();
      const diffHours =
        (startDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);
      if (diffHours < 1.95) {
        errors.startTime =
          "Thời gian bắt đầu ca trực phải cách thời điểm đặt ca tối thiểu 2 giờ.";
      }
    }
  }

  if (!data.address || !data.address.trim()) {
    errors.address = "Địa chỉ thực hiện dịch vụ không được để trống.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

// ==========================================
// 5. VITALS & IN-SESSION VALIDATIONS
// ==========================================

export function validateVitalSigns(vitals) {
  const errors = {};
  const abnormalWarnings = [];

  // 1. Blood Pressure: Systolic (Tâm thu: 60 - 250)
  if (vitals.systolicBp !== undefined && vitals.systolicBp !== "") {
    const sys = Number(vitals.systolicBp);
    if (isNaN(sys) || sys < 60 || sys > 250) {
      errors.systolicBp =
        "Huyết áp tâm thu không hợp lệ (phạm vi từ 60 đến 250 mmHg).";
    } else if (sys > 140) {
      abnormalWarnings.push(`Huyết áp tâm thu cao: ${sys} mmHg (>140)`);
    } else if (sys < 90) {
      abnormalWarnings.push(`Huyết áp tâm thu thấp: ${sys} mmHg (<90)`);
    }
  }

  // 2. Blood Pressure: Diastolic (Tâm trương: 40 - 150)
  if (vitals.diastolicBp !== undefined && vitals.diastolicBp !== "") {
    const dia = Number(vitals.diastolicBp);
    if (isNaN(dia) || dia < 40 || dia > 150) {
      errors.diastolicBp =
        "Huyết áp tâm trương không hợp lệ (phạm vi từ 40 đến 150 mmHg).";
    } else if (dia > 90) {
      abnormalWarnings.push(`Huyết áp tâm trương cao: ${dia} mmHg (>90)`);
    } else if (dia < 60) {
      abnormalWarnings.push(`Huyết áp tâm trương thấp: ${dia} mmHg (<60)`);
    }
  }

  // 3. Heart Rate: 40 - 200 bpm
  if (vitals.heartRateBpm !== undefined && vitals.heartRateBpm !== "") {
    const hr = Number(vitals.heartRateBpm);
    if (isNaN(hr) || hr < 40 || hr > 200) {
      errors.heartRateBpm = "Nhịp tim không hợp lệ (từ 40 đến 200 nhịp/phút).";
    } else if (hr > 100) {
      abnormalWarnings.push(
        `Nhịp tim nhanh bất thường: ${hr} nhịp/phút (>100)`,
      );
    } else if (hr < 55) {
      abnormalWarnings.push(`Nhịp tim chậm: ${hr} nhịp/phút (<55)`);
    }
  }

  // 4. SpO2: 70 - 100%
  if (vitals.spo2Percent !== undefined && vitals.spo2Percent !== "") {
    const spo2 = Number(vitals.spo2Percent);
    if (isNaN(spo2) || spo2 < 70 || spo2 > 100) {
      errors.spo2Percent = "Nồng độ oxy SpO2 không hợp lệ (từ 70% đến 100%).";
    } else if (spo2 < 95) {
      abnormalWarnings.push(
        `Nồng độ SpO2 cảnh báo giảm oxy máu: ${spo2}% (<95%)`,
      );
    }
  }

  // 5. Blood Glucose: 40 - 500 mg/dL
  if (vitals.bloodGlucoseMgDl !== undefined && vitals.bloodGlucoseMgDl !== "") {
    const bg = Number(vitals.bloodGlucoseMgDl);
    if (isNaN(bg) || bg < 40 || bg > 500) {
      errors.bloodGlucoseMgDl =
        "Chỉ số đường huyết không hợp lệ (từ 40 đến 500 mg/dL).";
    } else if (bg > 180) {
      abnormalWarnings.push(`Đường huyết tăng cao: ${bg} mg/dL (>180)`);
    } else if (bg < 70) {
      abnormalWarnings.push(`Hạ đường huyết nguy hiểm: ${bg} mg/dL (<70)`);
    }
  }

  // 6. Body Temperature: 34 - 43 °C
  if (vitals.bodyTempCelsius !== undefined && vitals.bodyTempCelsius !== "") {
    const temp = Number(vitals.bodyTempCelsius);
    if (isNaN(temp) || temp < 34.0 || temp > 43.0) {
      errors.bodyTempCelsius =
        "Thân nhiệt không hợp lệ (từ 34.0°C đến 43.0°C).";
    } else if (temp >= 37.8) {
      abnormalWarnings.push(`Thân nhiệt sốt: ${temp}°C (≥37.8°C)`);
    } else if (temp < 36.0) {
      abnormalWarnings.push(`Hạ thân nhiệt: ${temp}°C (<36.0°C)`);
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    isAbnormal: abnormalWarnings.length > 0,
    abnormalWarnings,
  };
}

export function validateCheckInLocation({
  distanceMeters,
  maxAllowedMeters = 150,
}) {
  if (distanceMeters === null || distanceMeters === undefined) {
    return {
      isValid: false,
      message: "Không lấy được vị trí GPS định vị từ thiết bị.",
    };
  }
  if (distanceMeters > maxAllowedMeters) {
    return {
      isValid: false,
      message: `Vị trí check-in cách nhà cụ ${Math.round(distanceMeters)}m, vượt quá bán kính cho phép ${maxAllowedMeters}m. Vui lòng đến gần cửa nhà trước khi check-in.`,
    };
  }
  return { isValid: true, message: "" };
}

export function validateMealAntiCheat({
  beforeTime,
  afterTime,
  minDiffMinutes = 20,
}) {
  if (!beforeTime) {
    return {
      isValid: false,
      message: "Chưa có ảnh chụp mâm cơm trước khi ăn.",
    };
  }
  if (!afterTime) {
    return {
      isValid: false,
      message: "Vui lòng chụp ảnh khay cơm sau khi cụ ăn xong.",
    };
  }

  const diffMs = new Date(afterTime).getTime() - new Date(beforeTime).getTime();
  const diffMinutes = diffMs / (1000 * 60);

  if (diffMinutes < minDiffMinutes) {
    return {
      isValid: false,
      message: `Thời gian giữa 2 ảnh mâm cơm mới được ${Math.round(diffMinutes)} phút (yêu cầu tối thiểu ${minDiffMinutes} phút để đảm bảo cụ dùng bữa đúng chuẩn).`,
    };
  }
  return { isValid: true, message: "" };
}

// ==========================================
// 6. WALLET & DISPUTE VALIDATIONS
// ==========================================

export function validateWalletTopUp({ amount }) {
  const num = Number(amount);
  if (isNaN(num) || num < 10000) {
    return {
      isValid: false,
      message: "Số tiền nạp tối thiểu là 10.000 VNĐ.",
    };
  }
  if (num > 50000000) {
    return {
      isValid: false,
      message: "Số tiền nạp tối đa một lần là 50.000.000 VNĐ.",
    };
  }
  return { isValid: true, message: "" };
}

export function validateWithdrawalRequest({
  amount,
  bankName,
  accountNumber,
  accountHolderName,
  availableBalance,
}) {
  const errors = {};

  const num = Number(amount);
  if (isNaN(num) || num < 50000) {
    errors.amount = "Số tiền rút tối thiểu là 50.000 VNĐ.";
  } else if (availableBalance !== undefined && num > availableBalance) {
    errors.amount = `Số dư khả dụng không đủ (Hiện có: ${Number(availableBalance).toLocaleString("vi-VN")} đ).`;
  }

  if (!bankName || !bankName.trim()) {
    errors.bankName = "Vui lòng chọn ngân hàng thụ hưởng.";
  }

  if (!accountNumber || !accountNumber.trim()) {
    errors.accountNumber = "Số tài khoản ngân hàng không được để trống.";
  } else if (!REGEX.BANK_ACCOUNT.test(accountNumber.trim())) {
    errors.accountNumber = "Số tài khoản không hợp lệ (6-20 ký tự số/chữ).";
  }

  if (!accountHolderName || !accountHolderName.trim()) {
    errors.accountHolderName = "Tên chủ tài khoản không được để trống.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateDisputeForm({ reason, description, hasEvidenceFile }) {
  const errors = {};

  if (!reason || !reason.trim()) {
    errors.reason = "Vui lòng chọn hoặc nhập lý do khiếu nại.";
  }

  if (!description || description.trim().length < 20) {
    errors.description =
      "Mô tả chi tiết sự việc tối thiểu 20 ký tự để Admin xác minh.";
  }

  if (!hasEvidenceFile) {
    errors.evidence = "Vui lòng tải lên tập tin/hình ảnh minh chứng khiếu nại.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateReviewForm({ rating, comment }) {
  const errors = {};

  if (!rating || rating < 1 || rating > 5) {
    errors.rating = "Vui lòng chọn số sao đánh giá (1 đến 5 sao).";
  }

  if (!comment || comment.trim().length < 10) {
    errors.comment = "Nhận xét chi tiết tối thiểu 10 ký tự.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateVoucherForm(data) {
  const errors = {};

  if (!data.code || !data.code.trim()) {
    errors.code = "Mã Voucher không được để trống.";
  } else if (data.code.trim().length < 3 || data.code.trim().length > 30) {
    errors.code = "Mã Voucher phải có từ 3 đến 30 ký tự.";
  }

  if (
    !data.discountType ||
    !["PERCENTAGE", "FIXED_AMOUNT"].includes(data.discountType)
  ) {
    errors.discountType =
      "Vui lòng chọn loại giảm giá (Phần trăm hoặc Số tiền cố định).";
  }

  const val = Number(data.discountValue);
  if (isNaN(val) || val <= 0) {
    errors.discountValue = "Giá trị giảm giá phải lớn hơn 0.";
  } else if (data.discountType === "PERCENTAGE" && (val < 1 || val > 100)) {
    errors.discountValue = "Tỷ lệ giảm giá phần trăm phải từ 1% đến 100%.";
  }

  if (data.discountType === "PERCENTAGE") {
    const maxVal = Number(data.maxDiscountValue ?? data.maxDiscountAmount);
    if (!maxVal || isNaN(maxVal) || maxVal <= 0) {
      errors.maxDiscountValue =
        "Vui lòng nhập mức giảm tối đa hợp lệ (> 0 đ) cho voucher phần trăm.";
    }
  }

  const today = new Date().toISOString().split("T")[0];
  if (data.validFrom && data.validFrom < today) {
    errors.validFrom = "Ngày bắt đầu hiệu lực không được nằm trong quá khứ.";
  }

  if (data.validFrom && data.validTo && data.validTo < data.validFrom) {
    errors.validTo = "Ngày kết thúc hiệu lực phải sau hoặc bằng ngày bắt đầu.";
  }

  if (
    data.usageLimit !== undefined &&
    data.usageLimit !== null &&
    data.usageLimit !== ""
  ) {
    const limit = Number(data.usageLimit);
    if (isNaN(limit) || limit < 1) {
      errors.usageLimit = "Lượt dùng tối đa phải từ 1 trở lên.";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
