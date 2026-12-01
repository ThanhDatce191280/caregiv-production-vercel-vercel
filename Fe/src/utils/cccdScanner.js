import jsQR from 'jsqr';
import { createWorker } from 'tesseract.js';

/**
 * CareGiv Platform — Client-side CCCD Chip & QR Code Scanner
 * 1. Scans Vietnamese chip-based CCCD QR codes (located top-right of front card) via jsQR.
 * 2. Fallbacks to Tesseract.js OCR for full-card text extraction.
 * 3. Tối ưu phục hồi dấu tiếng Việt chính xác (Trần, Ấp, Xã, Phường, v.v.).
 */

/**
 * Loại bỏ dấu tiếng Việt để so khớp không dấu
 */
export function stripDiacritics(str) {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[Đđ]/g, (m) => (m === 'Đ' ? 'D' : 'd'));
}

/**
 * Hòa trộn họ tên mặt trước với chuỗi MRZ Dòng 3 mặt sau (ICAO Doc 9303)
 * Giúp loại bỏ hoàn toàn các từ rác phía trước như "À", "YS", "Y5"...
 */
export function mergeWithMrzName(frontName, mrzName) {
  if (!mrzName || typeof mrzName !== 'string') return frontName;
  const mrzClean = mrzName.replace(/<+/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
  const mrzWords = mrzClean.split(/\s+/).filter(Boolean);
  if (mrzWords.length < 2) return frontName;

  const frontWords = frontName.split(/\s+/).filter(Boolean);
  const firstMrzWord = stripDiacritics(mrzWords[0]);
  let matchStart = -1;

  for (let i = 0; i < frontWords.length; i++) {
    if (stripDiacritics(frontWords[i]).toUpperCase() === firstMrzWord) {
      matchStart = i;
      break;
    }
  }

  if (matchStart > 0) {
    return frontWords.slice(matchStart).join(' ').trim();
  }
  return frontName;
}

/**
 * TẦNG 2: Chuẩn hóa Họ và Tên: Triệt tiêu các tiền tố rác 'À', 'YS', nhãn phôi thẻ,
 * tự động phục hồi dấu chuẩn tiếng Việt, hỗ trợ đối chiếu chéo với MRZ Dòng 3.
 */
export function normalizeFullName(rawName, mrzName = null) {
  if (!rawName || typeof rawName !== 'string') return '';
  let str = rawName.trim();

  // 1. Loại bỏ các nhãn tiêu đề in sẵn trên phôi thẻ
  str = str.replace(/^(?:Họ\s*(?:và)?\s*tên|Họ\s*tên|Full\s*name|Citizen|Identity|Card|ID|Name|[\s:;\-\—~_=])+/gi, '');

  // 2. Loại bỏ các tiền tố rác đơn lẻ hoặc ký tự OCR nhiễu ở đầu: À, YS, Y5, v.v.
  str = str.replace(/^(?:À|YS|Y5|A|I|O|U|Y)[\s:;\-\—]+/gi, ' ');

  // 3. Xóa các ký tự đặc biệt, chuẩn hóa khoảng trắng đơn
  str = str.replace(/[^a-zA-ZÀ-ỹ\s]/gu, ' ').replace(/\s+/g, ' ').toUpperCase().trim();

  // 4. Bỏ qua các token rác ở đầu
  const words = str.split(/\s+/).filter(Boolean);
  const validWords = [];
  const junkPrefixTokens = new Set([
    'À', 'A', 'YS', 'Y5', 'ID', 'NO', 'SO', 'SỐ', 'NUM', 'HO', 'TEN', 'HỌ', 'TÊN', 'FULL', 'NAME'
  ]);

  for (const w of words) {
    const u = w.toUpperCase();
    if (validWords.length === 0 && junkPrefixTokens.has(u)) {
      continue;
    }
    if (u.length <= 1 || !/^[a-zA-ZÀ-ỹ]+$/u.test(u)) {
      continue;
    }
    validWords.push(u);
  }

  let cleaned = validWords.join(' ').trim();
  cleaned = correctVietnameseNameDiacritics(cleaned);

  if (mrzName) {
    cleaned = mergeWithMrzName(cleaned, mrzName);
  }

  return cleaned;
}

/**
 * Backward compatibility alias cho cleanOcrFullName
 */
export function cleanOcrFullName(raw, mrzName = null) {
  return normalizeFullName(raw, mrzName);
}

/**
 * Tối ưu phục hồi dấu tiếng Việt chính xác cho họ tên từ OCR / CCCD
 */
export function correctVietnameseNameDiacritics(name) {
  if (!name || typeof name !== 'string') return '';
  let clean = name.trim().toUpperCase();

  // Loại bỏ các ký tự đặc biệt còn sót
  clean = clean.replace(/[)=/\\:;_\-+=~|*!@#$%^&<>?[\]{}"'`.,]+/gu, ' ').replace(/\s+/g, ' ').trim();

  // 1. Phục hồi Họ phổ biến bị OCR nhận diện thiếu dấu
  // "TÔ": "TO " ở đầu họ tên -> "TÔ " (VD: TO XUAN NAM -> TÔ XUÂN NAM)
  clean = clean.replace(/^TO(?![\p{L}])/u, 'TÔ');

  // "TRÂN " hoặc "TRÂM " hoặc "TRAN " ở đầu họ tên -> "TRẦN " (100% người Việt mang họ Trần, không có họ Trân/Trâm)
  clean = clean.replace(/^(TRÂN|TRÂM|TRAN)(?![\p{L}])/u, 'TRẦN');

  // "NGUYÊN " hoặc "NGUYEN " ở đầu họ tên -> "NGUYỄN "
  clean = clean.replace(/^NGUYÊN(?![\p{L}])\s*(VĂN|THỊ|TIẾN|HỮU|HOÀNG|MINH|ĐỨC|QUANG|ANH|THÀNH|TUẤN|DUY|XUÂN)/u, 'NGUYỄN $1');
  clean = clean.replace(/^NGUYEN(?![\p{L}])/u, 'NGUYỄN');

  // "LÊ": "LE " ở đầu họ tên -> "LÊ "
  clean = clean.replace(/^LE(?![\p{L}])/u, 'LÊ');

  // "PHẠM": "PHAM " hoặc "PHÂM " ở đầu họ tên -> "PHẠM "
  clean = clean.replace(/^(PHAM|PHÂM)(?![\p{L}])/u, 'PHẠM');

  // "HOÀNG": "HOANG " ở đầu họ tên -> "HOÀNG "
  clean = clean.replace(/^HOANG(?![\p{L}])/u, 'HOÀNG');

  // "HUỲNH": "HUYNH " ở đầu họ tên -> "HUỲNH "
  clean = clean.replace(/^HUYNH(?![\p{L}])/u, 'HUỲNH');

  // "ĐẶNG": "ĐĂNG " hoặc "DANG " hoặc "ĐANG " ở đầu họ tên -> "ĐẶNG "
  clean = clean.replace(/^(ĐĂNG|ĐANG|DANG)(?![\p{L}])/u, 'ĐẶNG');

  // "ĐỖ": "ĐÔ " hoặc "DO " hoặc "ĐO " ở đầu họ tên -> "ĐỖ "
  clean = clean.replace(/^(ĐÔ|ĐO|DO)(?![\p{L}])/u, 'ĐỖ');

  // "VŨ": "VU " ở đầu họ tên -> "VŨ "
  clean = clean.replace(/^VU(?![\p{L}])/u, 'VŨ');

  // "VÕ": "VO " ở đầu họ tên -> "VÕ "
  clean = clean.replace(/^VO(?![\p{L}])/u, 'VÕ');

  // "BÙI": "BUI " ở đầu họ tên -> "BÙI "
  clean = clean.replace(/^BUI(?![\p{L}])/u, 'BÙI');

  // "HỒ": "HO " ở đầu họ tên -> "HỒ "
  clean = clean.replace(/^HO(?![\p{L}])/u, 'HỒ');

  // "NGÔ": "NGO " ở đầu họ tên -> "NGÔ "
  clean = clean.replace(/^NGO(?![\p{L}])/u, 'NGÔ');

  // "DƯƠNG": "DUONG " ở đầu họ tên -> "DƯƠNG "
  clean = clean.replace(/^DUONG(?![\p{L}])/u, 'DƯƠNG');

  // "LÝ": "LY " ở đầu họ tên -> "LÝ "
  clean = clean.replace(/^LY(?![\p{L}])/u, 'LÝ');

  // "ĐÀO": "DAO " hoặc "ĐAO " ở đầu họ tên -> "ĐÀO "
  clean = clean.replace(/^(DAO|ĐAO)(?![\p{L}])/u, 'ĐÀO');

  // "ĐINH": "DINH " ở đầu họ tên -> "ĐINH "
  clean = clean.replace(/^DINH(?![\p{L}])/u, 'ĐINH');

  // "ĐOÀN": "DOAN " hoặc "ĐOAN " ở đầu họ tên -> "ĐOÀN "
  clean = clean.replace(/^(DOAN|ĐOAN)(?![\p{L}])/u, 'ĐOÀN');

  // "LÂM": "LAM " ở đầu họ tên -> "LÂM "
  clean = clean.replace(/^LAM(?![\p{L}])/u, 'LÂM');

  // "PHÙNG": "PHUNG " ở đầu họ tên -> "PHÙNG "
  clean = clean.replace(/^PHUNG(?![\p{L}])/u, 'PHÙNG');

  // "TRỊNH": "TRINH " ở đầu họ tên -> "TRỊNH "
  clean = clean.replace(/^TRINH(?![\p{L}])/u, 'TRỊNH');

  // "TRƯƠNG": "TRUONG " ở đầu họ tên -> "TRƯƠNG "
  clean = clean.replace(/^TRUONG(?![\p{L}])/u, 'TRƯƠNG');

  // "VƯƠNG": "VUONG " ở đầu họ tên -> "VƯƠNG "
  clean = clean.replace(/^VUONG(?![\p{L}])/u, 'VƯƠNG');

  // 2. Phục hồi Tên đệm / Tên chính phổ biến
  // "XUAN" -> "XUÂN" (100% trong tên người Việt là XUÂN, VD: TÔ XUÂN NAM -> TÔ XUÂN NAM)
  clean = clean.replace(/(?<![\p{L}])XUAN(?![\p{L}])/gu, 'XUÂN');

  // "VAN" -> "VĂN"
  clean = clean.replace(/(?<![\p{L}])VAN(?![\p{L}])/gu, 'VĂN');

  // "THI" -> "THỊ"
  clean = clean.replace(/(?<![\p{L}])THI(?![\p{L}])/gu, 'THỊ');

  clean = clean.replace(/(?<![\p{L}])(TUÂN|TUAN)(?![\p{L}])/gu, 'TUẤN');
  clean = clean.replace(/(?<![\p{L}])(THĂNG|THANG)(?![\p{L}])/gu, 'THẮNG');
  clean = clean.replace(/(?<![\p{L}])(TIÊN|TIEN)(?![\p{L}])/gu, 'TIẾN');
  clean = clean.replace(/(?<![\p{L}])(HIÊU|HIEU)(?![\p{L}])/gu, 'HIẾU');
  clean = clean.replace(/(?<![\p{L}])(ĐƯC|ĐUC|DUC)(?![\p{L}])/gu, 'ĐỨC');
  clean = clean.replace(/(?<![\p{L}])(ĐAT|DAT)(?![\p{L}])/gu, 'ĐẠT');
  clean = clean.replace(/(?<![\p{L}])HUU(?![\p{L}])/gu, 'HỮU');
  clean = clean.replace(/(?<![\p{L}])NGOC(?![\p{L}])/gu, 'NGỌC');
  clean = clean.replace(/(?<![\p{L}])QUOC(?![\p{L}])/gu, 'QUỐC');
  clean = clean.replace(/(?<![\p{L}])CUONG(?![\p{L}])/gu, 'CƯỜNG');
  clean = clean.replace(/(?<![\p{L}])(DUNG|ĐUNG)(?![\p{L}])/gu, 'DŨNG');
  clean = clean.replace(/(?<![\p{L}])HUNG(?![\p{L}])/gu, 'HÙNG');
  clean = clean.replace(/(?<![\p{L}])KIEN(?![\p{L}])/gu, 'KIÊN');
  clean = clean.replace(/(?<![\p{L}])THANH(?![\p{L}])\s*(KHANG|ANH|ĐẠT|LONG|NAM|TRUNG|CÔNG|TÚ|PHONG|SƠN|BÌNH|TÂM)/gu, 'THÀNH $1');
  clean = clean.replace(/(?<![\p{L}])(THANH\s+KHANG)(?![\p{L}])/gu, 'THÀNH KHANG');
  clean = clean.replace(/(?<![\p{L}])PHUC(?![\p{L}])/gu, 'PHÚC');
  clean = clean.replace(/(?<![\p{L}])THINH(?![\p{L}])/gu, 'THỊNH');
  clean = clean.replace(/(?<![\p{L}])THAO(?![\p{L}])/gu, 'THẢO');
  clean = clean.replace(/(?<![\p{L}])TOAN(?![\p{L}])/gu, 'TOÀN');
  clean = clean.replace(/(?<![\p{L}])VIET(?![\p{L}])/gu, 'VIỆT');

  return clean.replace(/\s+/g, ' ').trim();
}

/**
 * Tối ưu phục hồi dấu tiếng Việt chính xác cho địa chỉ hành chính từ OCR / CCCD
 */
export function correctVietnameseAddressDiacritics(address) {
  if (!address || typeof address !== 'string') return '';
  let clean = address.trim();

  // 1. Chuẩn hóa cấp Ấp (Đơn vị hành chính cấp thôn/ấp ở miền Nam)
  // Dùng unicode lookaround (?<![\p{L}]) để bắt chính xác từ Âp / âp / Ap
  clean = clean.replace(/(?<![\p{L}])Âp(?![\p{L}])/gu, 'Ấp');
  clean = clean.replace(/(?<![\p{L}])âp(?![\p{L}])/gu, 'ấp');
  clean = clean.replace(/(?<![\p{L}])ÂP(?![\p{L}])/gu, 'ẤP');
  clean = clean.replace(/(?<![\p{L}])Ap(?![\p{L}])\s*(\d+|[A-ZÀ-Ỹ])/gu, 'Ấp $1');
  clean = clean.replace(/(?<![\p{L}])ap(?![\p{L}])\s*(\d+)/gu, 'ấp $1');

  // 2. Chuẩn hóa cấp Tổ
  clean = clean.replace(/(?<![\p{L}])(Td|Tò|Tô|To)(?![\p{L}])\s*(\d+)/giu, 'Tổ $2');

  // 3. Chuẩn hóa Xã / Phường / Thị trấn / Quận / Huyện / Thành phố
  clean = clean.replace(/(?<![\p{L}])(Xă|Xa|Xà)(?![\p{L}])\s*([A-ZÀ-Ỹ])/gu, 'Xã $2');
  clean = clean.replace(/(?<![\p{L}])(Phuờng|Phương|Phuong)(?![\p{L}])\s*(\d+|[A-ZÀ-Ỹ])/giu, 'Phường $2');
  clean = clean.replace(/(?<![\p{L}])(Thi trân|Thị trân|Thị trần|Thi tran)(?![\p{L}])/giu, 'Thị trấn');
  clean = clean.replace(/(?<![\p{L}])(Thành phô|Thành phồ|Thanh pho)(?![\p{L}])/giu, 'Thành phố');
  clean = clean.replace(/(?<![\p{L}])(Quân|Quan)(?![\p{L}])\s*(\d+|[A-ZÀ-Ỹ])/giu, 'Quận $2');
  clean = clean.replace(/(?<![\p{L}])(Huyên|Huyen)(?![\p{L}])\s*([A-ZÀ-Ỹ])/giu, 'Huyện $2');
  clean = clean.replace(/(?<![\p{L}])(Khu phô|Khu pho)(?![\p{L}])/giu, 'Khu phố');

  // 4. Chuẩn hóa địa danh hay bị OCR thiếu dấu
  clean = clean.replace(/(?<![\p{L}])(Dong Thap|Đồng Thap|Đông Tháp)(?![\p{L}])/giu, 'Đồng Tháp');
  clean = clean.replace(/(?<![\p{L}])(Cao Lanh)(?![\p{L}])/giu, 'Cao Lãnh');
  clean = clean.replace(/(?<![\p{L}])(Gáo Giôn|Gao Giông|Gao Giong)(?![\p{L}])/giu, 'Gáo Giồng');
  clean = clean.replace(/(?<![\p{L}])(Bên Tre|Ben Tre)(?![\p{L}])/giu, 'Bến Tre');
  clean = clean.replace(/(?<![\p{L}])(Hô Chi Minh|Hồ Chi Minh|Hồ Chí Mính)(?![\p{L}])/giu, 'Hồ Chí Minh');
  clean = clean.replace(/(?<![\p{L}])(Ha Nôi|Hà Nôi)(?![\p{L}])/giu, 'Hà Nội');
  clean = clean.replace(/(?<![\p{L}])(Đa Năng|Đà Năng)(?![\p{L}])/giu, 'Đà Nẵng');

  return clean.replace(/\s+/g, ' ').trim();
}

/**
 * TẦNG 2: Chuẩn hóa Địa chỉ Thường trú từ OCR:
 * - Tách hạn dùng bị dính vào địa chỉ (vd 2104/2049, 01/08/2050)
 * - Sửa lỗi viết tắt chung cư C/C (B.CIC, CIC, 0n sen...)
 * - Loại bỏ mã rác 'Eo 4 : 3', ký hiệu nhiễu «, », ~, —, *
 * - Giữ nguyên các viết tắt hành chính: P., Q., TP.HCM, Ng-Trãi, Ng-Cư Trinh
 */
export function normalizeAddress(rawAddress, origin = null) {
  if (!rawAddress || typeof rawAddress !== 'string') {
    return { address: '', expiryDate: '' };
  }

  let cleaned = rawAddress.trim();
  let extractedExpiry = '';

  // A. Tách ngày hết hạn nếu bị lọt vào chuỗi địa chỉ
  const pDateSlash = cleaned.match(/\b(\d{1,2}\/\d{1,2}\/\d{4})\b/);
  if (pDateSlash) {
    extractedExpiry = pDateSlash[1];
    cleaned = cleaned.replace(extractedExpiry, ' ');
  } else {
    const pDateGlued = cleaned.match(/\b(\d{2})(\d{2})[\/_-]?(\d{4})\b/);
    if (pDateGlued) {
      const d = pDateGlued[1];
      const m = pDateGlued[2];
      const y = pDateGlued[3];
      const mVal = parseInt(m, 10);
      const dVal = parseInt(d, 10);
      if (mVal >= 1 && mVal <= 12 && dVal >= 1 && dVal <= 31) {
        extractedExpiry = `${d}/${m}/${y}`;
        cleaned = cleaned.replace(pDateGlued[0], ' ');
      }
    }
  }

  // B. Xóa các nhãn tiêu đề ở đầu
  cleaned = cleaned.replace(/^(?:Nơi\s*(?:thường|cư)?\s*trú|Place\s*of\s*residence|Address|[\s:;\-\—~_])+/gi, '');

  // C. Xóa các mã quét thừa dạng 'Eo 4 : 3' và ký tự nhiễu sớm
  cleaned = cleaned.replace(/[«»_~—*|]+/g, ' ');
  cleaned = cleaned.replace(/\b(?:Eo|Lo|E0|Lô)\s*\d+\s*:\s*\d+\b/gi, ' ');

  // D. Loại bỏ cụm rác ở đầu chuỗi (ví dụ: 'A ——.., 4 5' hoặc số lẻ đứng trước Tổ/Ấp/Thôn)
  cleaned = cleaned.replace(/^[A-Z0-9]?\s*[—\-\.,:~_*\s]+(?:\d+[\s,;]*)* /i, '');
  cleaned = cleaned.replace(/^\s*(?:\d+\s+)+(?=(?:Tổ|Ấp|Thôn|Xóm|Lô|Khu|Đường|Phường|Xã|Thị trấn|Quận|Huyện)\b)/i, '');

  // E. Khắc phục lỗi OCR nhận dạng nhầm chữ viết tắt chung cư "C/C"
  cleaned = cleaned.replace(/\bB\.CIC\b/gi, 'B C/C');
  cleaned = cleaned.replace(/\b(CIC|C\.CIC|C\/CIC|C\\C)\b/gi, 'C/C');
  cleaned = cleaned.replace(/\b0n\s*sen\b/gi, '');

  // F. Khắc phục lỗi OCR cấp Ấp / Tổ ở nông thôn và số 1 bị đọc nhầm thành {, [, |, l, I
  cleaned = cleaned.replace(/(?<![\p{L}])(Áp|Âp|âp|ÂP|Ap)\s*[{\[\|lI1](?![\p{L}\d])/giu, 'Ấp 1');
  cleaned = cleaned.replace(/(?<![\p{L}])(Âp|âp|ÂP|Ap)\s*(\d+|[A-ZÀ-Ỹ])/giu, 'Ấp $2');
  cleaned = cleaned.replace(/(?<![\p{L}])(Td|Tò|Tô|To)\s*(\d+)/giu, 'Tổ $2');

  // Xóa mã số quét thừa dài >= 6 số dính vào địa chỉ (vd _: 999292090202) và dấu hai chấm rác đứng lẻ
  cleaned = cleaned.replace(/(?:[:;\s_]*)\b\d{6,}\b/g, ' ');
  cleaned = cleaned.replace(/[,\s]*_:\s*/g, ', ');
  cleaned = cleaned.replace(/[,\s]+[:;]+\s*/g, ', ');

  // G. Khắc phục lỗi chính tả địa danh phổ biến
  cleaned = cleaned.replace(/(?<![\p{L}])Gáo\s*Giôn(?![\p{L}])/giu, 'Gáo Giồng');
  cleaned = cleaned.replace(/(?<![\p{L}])Cao\s*Lanh(?![\p{L}])/giu, 'Cao Lãnh');
  cleaned = cleaned.replace(/(?<![\p{L}])(Dong\s*Thap|Đông\s*Tháp)(?![\p{L}])/giu, 'Đồng Tháp');
  cleaned = cleaned.replace(/(?<![\p{L}])Tận\s*Mỹ(?![\p{L}])/giu, 'Tân Mỹ');
  cleaned = cleaned.replace(/(?<![\p{L}])(TRHCM|TPHCM|TP\s*HCM)(?![\p{L}])/giu, 'TP.HCM');

  // H. Làm sạch dấu phẩy, khoảng trắng thừa
  cleaned = cleaned
    .replace(/\s+/g, ' ')
    .replace(/-,s*,/g, '-, ')
    .replace(/-\s*,/g, '-, ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/(,\s*)+/g, ', ')
    .replace(/^[\s,;\-\—~.]+/, '')
    .replace(/[\s,;\-\—~.]+$/, '')
    .trim();

  cleaned = correctVietnameseAddressDiacritics(cleaned);

  // Tự động vá lỗi OCR bằng Quê quán nếu địa chỉ chỉ có Dòng 1 (vd: "Ấp 1") và quê quán có cấp Xã, Huyện, Tỉnh
  if (origin && typeof origin === 'string' && origin.trim()) {
    const cleanOrigin = normalizeAddress(origin, null).address;
    if (cleanOrigin && !cleaned.includes(cleanOrigin)) {
      const addrTokens = cleaned.split(',');
      if (addrTokens.length <= 1) {
        cleaned = cleaned ? `${cleaned}, ${cleanOrigin}` : cleanOrigin;
      }
    }
  }

  return { address: cleaned, expiryDate: extractedExpiry };
}

/**
 * Giải mã chuỗi QR chuẩn của thẻ CCCD gắn chip Bộ Công An
 * Định dạng: Số_CCCD|Số_CMND_cũ|Họ_và_tên|Ngày_sinh(ddMMyyyy)|Giới_tính|Nơi_thường_trú|Ngày_cấp
 */
export function parseCccdQrString(rawText) {
  if (!rawText || !rawText.includes('|')) return null;
  const parts = rawText.split('|');
  if (parts.length < 5) return null;

  const cccdNumber = parts[0]?.trim() || '';
  const oldCmnd = parts[1]?.trim() || '';
  let fullName = parts[2]?.trim()?.toUpperCase() || '';
  const rawDob = parts[3]?.trim() || '';
  let sex = parts[4]?.trim()?.toUpperCase() || 'NAM';
  let address = parts[5]?.trim() || '';
  const issueDate = parts[6]?.trim() || '';

  // Áp dụng chuẩn hóa dấu tiếng Việt
  fullName = correctVietnameseNameDiacritics(fullName);
  address = correctVietnameseAddressDiacritics(address);

  let dob = rawDob;
  let birthYear = '';
  if (rawDob.length === 8 && /^\d{8}$/.test(rawDob)) {
    const d = rawDob.substring(0, 2);
    const m = rawDob.substring(2, 4);
    const y = rawDob.substring(4, 8);
    dob = `${d}/${m}/${y}`;
    birthYear = y;
  } else if (rawDob.includes('/')) {
    const dp = rawDob.split('/');
    if (dp.length === 3) birthYear = dp[2]?.trim();
  }

  if (sex.includes('NỮ') || sex.includes('NU') || sex === 'F' || sex === 'FEMALE') {
    sex = 'NỮ';
  } else {
    sex = 'NAM';
  }

  return {
    cccdNumber,
    oldCmnd,
    fullName,
    dob,
    birthYear,
    sex,
    address,
    issueDate,
    rawText,
    isQrDetected: true,
  };
}

/**
 * Quét mã QR từ file ảnh mặt trước CCCD bằng Canvas & jsQR
 * Hỗ trợ tự động xoay (0, 90, 180, 270), tự động scale và quét nhiều vùng góc trên bên phải
 */
export function scanCccdQr(fileOrBlob) {
  return new Promise((resolve) => {
    if (!fileOrBlob) {
      resolve(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'Anonymous';

    img.onload = () => {
      try {
        const origW = img.naturalWidth || img.width;
        const origH = img.naturalHeight || img.height;
        if (!origW || !origH) {
          resolve(null);
          return;
        }

        // 1. Tối ưu kích thước: Scale về kích thước tối đa 1200px để jsQR hoạt động nhạy nhất
        let targetW = origW;
        let targetH = origH;
        const MAX_DIM = 1200;
        if (targetW > MAX_DIM || targetH > MAX_DIM) {
          const ratio = Math.min(MAX_DIM / targetW, MAX_DIM / targetH);
          targetW = Math.round(targetW * ratio);
          targetH = Math.round(targetH * ratio);
        }

        const baseCanvas = document.createElement('canvas');
        baseCanvas.width = targetW;
        baseCanvas.height = targetH;
        const baseCtx = baseCanvas.getContext('2d');
        if (!baseCtx) {
          resolve(null);
          return;
        }
        baseCtx.drawImage(img, 0, 0, targetW, targetH);

        const tryDecodeCanvas = (c) => {
          try {
            const ctx = c.getContext('2d');
            if (!ctx) return null;
            const imgData = ctx.getImageData(0, 0, c.width, c.height);
            const code = jsQR(imgData.data, imgData.width, imgData.height, {
              inversionAttempts: 'attemptBoth',
            });
            if (code && (code.data || (code.binaryData && code.binaryData.length > 0))) {
              let text = code.data || '';
              if (code.binaryData && code.binaryData.length > 0) {
                try {
                  const decoded = new TextDecoder('utf-8').decode(new Uint8Array(code.binaryData));
                  if (decoded && decoded.includes('|')) {
                    text = decoded;
                  }
                } catch (e) {}
              }
              if (text && text.includes('|')) {
                return parseCccdQrString(text);
              }
            }
          } catch (e) {}
          return null;
        };

        const rotateCanvas = (srcCanvas, angleDeg) => {
          const rad = (angleDeg * Math.PI) / 180;
          const is90or270 = angleDeg === 90 || angleDeg === 270;
          const dstW = is90or270 ? srcCanvas.height : srcCanvas.width;
          const dstH = is90or270 ? srcCanvas.width : srcCanvas.height;
          const rotCanvas = document.createElement('canvas');
          rotCanvas.width = dstW;
          rotCanvas.height = dstH;
          const rotCtx = rotCanvas.getContext('2d');
          if (!rotCtx) return null;
          rotCtx.translate(dstW / 2, dstH / 2);
          rotCtx.rotate(rad);
          rotCtx.drawImage(srcCanvas, -srcCanvas.width / 2, -srcCanvas.height / 2);
          return rotCanvas;
        };

        const cropCanvas = (srcCanvas, xRatio, yRatio, wRatio, hRatio) => {
          const cropW = Math.round(srcCanvas.width * wRatio);
          const cropH = Math.round(srcCanvas.height * hRatio);
          const cropX = Math.round(srcCanvas.width * xRatio);
          const cropY = Math.round(srcCanvas.height * yRatio);
          const c = document.createElement('canvas');
          c.width = cropW;
          c.height = cropH;
          const ctx = c.getContext('2d');
          if (!ctx) return null;
          ctx.drawImage(srcCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
          return c;
        };

        // Thử xoay 4 góc (0, 90, 180, 270)
        const angles = [0, 90, 270, 180];
        for (const angle of angles) {
          const currentCanvas = angle === 0 ? baseCanvas : rotateCanvas(baseCanvas, angle);
          if (!currentCanvas) continue;

          // A. Thử quét toàn bộ ảnh
          let res = tryDecodeCanvas(currentCanvas);
          if (res) {
            resolve(res);
            return;
          }

          // B. Thử quét góc trên bên phải (vùng QR chuẩn của CCCD chip: x: 45%-100%, y: 0%-55%)
          const crop1 = cropCanvas(currentCanvas, 0.45, 0, 0.55, 0.55);
          if (crop1) {
            res = tryDecodeCanvas(crop1);
            if (res) {
              resolve(res);
              return;
            }
          }

          // C. Thử quét vùng góc trên mở rộng (x: 35%-100%, y: 0%-65%)
          const crop2 = cropCanvas(currentCanvas, 0.35, 0, 0.65, 0.65);
          if (crop2) {
            res = tryDecodeCanvas(crop2);
            if (res) {
              resolve(res);
              return;
            }
          }
        }

        resolve(null);
      } catch (err) {
        console.warn('jsQR scan error:', err);
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
    img.src = typeof fileOrBlob === 'string' ? fileOrBlob : URL.createObjectURL(fileOrBlob);
  });
}

/**
 * TẦNG 1: Helper cắt vùng ROI từ Canvas theo tỷ lệ tương đối (0.0 -> 1.0)
 */
export function cropCanvasRoi(srcCanvas, xRatio, yRatio, wRatio, hRatio) {
  if (!srcCanvas || !srcCanvas.width || !srcCanvas.height) return null;
  const cropW = Math.round(srcCanvas.width * wRatio);
  const cropH = Math.round(srcCanvas.height * hRatio);
  const cropX = Math.round(srcCanvas.width * xRatio);
  const cropY = Math.round(srcCanvas.height * yRatio);
  const c = document.createElement('canvas');
  c.width = cropW;
  c.height = cropH;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(srcCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  return c;
}

/**
 * TẦNG 3: Giải mã 3 dòng MRZ (TD1 Format) mặt sau thẻ CCCD theo chuẩn ICAO Doc 9303
 */
export function parseMrzTd1(text) {
  if (!text) return null;
  const lines = text
    .split('\n')
    .map((l) => l.replace(/[^A-Z0-9<]/gi, '').toUpperCase())
    .filter((l) => l.length >= 20);

  let l1 = null, l2 = null, l3 = null;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('IDVNM') || lines[i].startsWith('I<VNM') || lines[i].startsWith('ID')) {
      l1 = lines[i];
      l2 = lines[i + 1] || null;
      l3 = lines[i + 2] || null;
      break;
    }
  }

  if (!l1 && lines.length >= 3) {
    for (let i = 0; i <= lines.length - 3; i++) {
      if ((lines[i].match(/</g) || []).length >= 4 && (lines[i + 1].match(/</g) || []).length >= 4) {
        l1 = lines[i];
        l2 = lines[i + 1];
        l3 = lines[i + 2];
        break;
      }
    }
  }

  if (!l1) return null;

  let cccdNumber = '';
  if (l1.length >= 17) {
    cccdNumber = l1.substring(5, 17).replace(/</g, '');
  }

  let dob = '';
  let sex = 'NAM';
  let expiryDate = '';
  if (l2 && l2.length >= 14) {
    const rawDob = l2.substring(0, 6);
    if (/^\d{6}$/.test(rawDob)) {
      const yy = rawDob.substring(0, 2);
      const mm = rawDob.substring(2, 4);
      const dd = rawDob.substring(4, 6);
      const year = parseInt(yy, 10) > 40 ? `19${yy}` : `20${yy}`;
      dob = `${dd}/${mm}/${year}`;
    }
    const sexChar = l2.charAt(7);
    if (sexChar === 'F') sex = 'NỮ';

    const rawExp = l2.substring(8, 14);
    if (/^\d{6}$/.test(rawExp)) {
      const yy = rawExp.substring(0, 2);
      const mm = rawExp.substring(2, 4);
      const dd = rawExp.substring(4, 6);
      const year = `20${yy}`;
      expiryDate = `${dd}/${mm}/${year}`;
    }
  }

  let mrzFullName = '';
  if (l3) {
    mrzFullName = l3.replace(/<+/g, ' ').trim();
  }

  return {
    cccdNumber,
    dob,
    sex,
    expiryDate,
    mrzFullName,
    isMrzDetected: true,
  };
}

/**
 * Quét 3 dòng MRZ mặt sau thẻ CCCD
 */
export async function scanBackCardMrz(fileOrBlob) {
  if (!fileOrBlob) return null;
  try {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    const imgSrc = typeof fileOrBlob === 'string' ? fileOrBlob : URL.createObjectURL(fileOrBlob);
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = imgSrc;
    });

    const canvas = document.createElement('canvas');
    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    if (w <= 0 || h <= 0) return null;

    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);

    // Cắt vùng dưới cùng của mặt sau chứa 3 dòng MRZ (y: 65% - 100%, x: 0% - 100%)
    const mrzCanvas = cropCanvasRoi(canvas, 0.0, 0.65, 1.0, 0.35);
    if (!mrzCanvas) return null;

    const worker = await createWorker('eng');
    const ret = await worker.recognize(mrzCanvas);
    await worker.terminate();

    const text = ret?.data?.text || '';
    return parseMrzTd1(text);
  } catch (err) {
    console.warn('scanBackCardMrz error:', err);
    return null;
  }
}

/**
 * Bóc tách text bằng Tesseract.js (Kiến trúc 3 tầng: ROI Cropping + Hậu xử lý Regex + Đối chiếu MRZ)
 */
export async function scanCccdWithTesseract(fileOrBlob, mrzData = null) {
  try {
    let frontCanvas = null;
    try {
      const img = new Image();
      img.crossOrigin = 'Anonymous';
      const imgSrc = typeof fileOrBlob === 'string' ? fileOrBlob : URL.createObjectURL(fileOrBlob);
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = imgSrc;
      });

      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      if (w > 0 && h > 0) {
        // Chuẩn hóa kích thước ~1400px để Tesseract bóc tách rõ nhất
        const targetW = 1400;
        const targetH = Math.round((h / w) * targetW);
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, targetW, targetH);

        // Tăng độ tương phản để chữ in đen nổi bật trên nền hoa văn CCCD
        const imgData = ctx.getImageData(0, 0, targetW, targetH);
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
          const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          let enhanced = 1.35 * (gray - 128) + 128;
          enhanced = enhanced < 0 ? 0 : enhanced > 255 ? 255 : enhanced;
          data[i] = enhanced;
          data[i + 1] = enhanced;
          data[i + 2] = enhanced;
        }
        ctx.putImageData(imgData, 0, 0);
        frontCanvas = canvas;
      }
    } catch (prepErr) {
      console.warn('Image preprocess error:', prepErr);
    }

    if (!frontCanvas) return null;

    // TẦNG 1: Phân vùng cắt ảnh chuẩn (ROI Cropping theo Tỷ lệ ID-1)
    // Cắt cột thông tin công dân bên phải: x: 33% - 100%, y: 20% - 98%
    // BẰNG CÁCH NÀY, ảnh chân dung và góc trái dưới chứa "Có giá trị đến / 21/04/2043" hoàn toàn BỊ LOẠI TRỪ!
    const rightInfoCanvas = cropCanvasRoi(frontCanvas, 0.33, 0.20, 0.67, 0.80) || frontCanvas;

    const worker = await createWorker('vie+eng');
    const ret = await worker.recognize(rightInfoCanvas);
    await worker.terminate();

    const text = ret?.data?.text || '';
    if (!text) return null;

    // 1. Tìm số CCCD (12 chữ số liên tiếp)
    let cccdNumber = '';
    const directMatch = text.match(/\b(0\d{11})\b/);
    if (directMatch) {
      cccdNumber = directMatch[1];
    } else {
      const mergedDigitsText = text.replace(/(\d)\s+(\d)/g, '$1$2').replace(/(\d)\s+(\d)/g, '$1$2');
      const mergedMatch = mergedDigitsText.match(/\b(0\d{11})\b/);
      if (mergedMatch) {
        cccdNumber = mergedMatch[1];
      } else {
        const oMatch = text.match(/\b[Oo](\d{11})\b/);
        if (oMatch) {
          cccdNumber = '0' + oMatch[1];
        }
      }
    }

    // Nếu có số CCCD từ MRZ mặt sau
    if ((!cccdNumber || cccdNumber.length < 12) && mrzData?.cccdNumber) {
      cccdNumber = mrzData.cccdNumber;
    }

    // 2. Tìm ngày sinh (dd/MM/yyyy)
    let dob = '';
    let birthYear = '';
    const dobMatch = text.match(/\b(\d{1,2})\s*[\/\.-]\s*(\d{1,2})\s*[\/\.-]\s*(\d{4})\b/);
    if (dobMatch) {
      const d = dobMatch[1].padStart(2, '0');
      const m = dobMatch[2].padStart(2, '0');
      const y = dobMatch[3];
      dob = `${d}/${m}/${y}`;
      birthYear = y;
    } else if (mrzData?.dob) {
      dob = mrzData.dob;
      birthYear = dob.split('/')[2];
    }

    // 3. Tìm giới tính
    let sex = mrzData?.sex || 'NAM';
    if (/(?:giới\s*tính|sex)[^\w\n]*(?:nữ|female|nu|f)\b/i.test(text) || /\b(?:nữ|female)\b/i.test(text)) {
      sex = 'NỮ';
    }

    // 4. Tìm họ và tên (áp dụng TẦNG 2 & đối chiếu MRZ TẦNG 3)
    let rawFullName = '';
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/họ\s*(?:và)?\s*tên|full\s*name/i.test(line)) {
        const afterColon = line.split(/[:;]/)[1]?.trim();
        if (afterColon && afterColon.length > 2) {
          rawFullName = afterColon;
          break;
        }
        if (lines[i + 1] && !/ngày\s*sinh|date|giới\s*tính|sex/i.test(lines[i + 1])) {
          rawFullName = lines[i + 1];
          break;
        }
        if (lines[i + 2] && !/ngày\s*sinh|date|giới\s*tính|sex/i.test(lines[i + 2])) {
          rawFullName = lines[i + 2];
          break;
        }
      }
    }

    if (!rawFullName) {
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (/cộng\s*hòa|độc\s*lập|căn\s*cước|quốc\s*tịch|thường\s*trú|quê\s*quán|ngày\s*sinh|date|sex|giới\s*tính|có\s*giá\s*trị/i.test(line)) {
          continue;
        }
        const cleaned = normalizeFullName(line);
        const words = cleaned.split(/\s+/).filter(Boolean);
        if (words.length >= 2 && words.length <= 5 && /^[\p{L}\s]+$/u.test(cleaned)) {
          rawFullName = line;
          break;
        }
      }
    }

    let fullName = normalizeFullName(rawFullName, mrzData?.mrzFullName);
    if (!fullName && mrzData?.mrzFullName) {
      fullName = correctVietnameseNameDiacritics(mrzData.mrzFullName);
    }

    // 4.5. Tìm Quê quán / Place of origin
    let rawOrigin = '';
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/quê\s*quán|place\s*of\s*origin/i.test(line)) {
        const afterColon = line.split(/[:;]/)[1]?.trim();
        if (afterColon && afterColon.length > 2) {
          rawOrigin = afterColon;
        } else if (lines[i + 1] && !/thường\s*trú|residence|có\s*giá\s*trị/i.test(lines[i + 1])) {
          rawOrigin = lines[i + 1];
        }
        break;
      }
    }
    const cleanOrigin = rawOrigin ? normalizeAddress(rawOrigin).address : '';

    // 5. Tìm địa chỉ nơi thường trú (áp dụng TẦNG 2)
    let rawAddress = '';
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/thường\s*trú|place\s*of\s*residence/i.test(line)) {
        const addrParts = [];
        const afterColon = line.split(/[:;]/)[1]?.trim();
        if (afterColon && afterColon.length > 2) addrParts.push(afterColon);
        for (let j = i + 1; j < Math.min(i + 4, lines.length); j++) {
          const nextLine = lines[j];
          if (/có\s*giá\s*trị|date\s*of\s*expiry|quê\s*quán|hạn\s*dùng/i.test(nextLine)) {
            break;
          }
          if (nextLine && nextLine.trim().length > 1) {
            addrParts.push(nextLine.trim());
          }
        }
        rawAddress = addrParts.join(', ');
        break;
      }
    }

    const { address, expiryDate } = normalizeAddress(rawAddress, cleanOrigin);
    const finalExpiry = expiryDate || mrzData?.expiryDate || '';

    if (cccdNumber || fullName) {
      return {
        cccdNumber,
        fullName,
        dob,
        birthYear,
        sex,
        nationality: 'Việt Nam',
        origin: cleanOrigin,
        address,
        expiryDate: finalExpiry,
        isOcrDetected: true,
      };
    }
  } catch (err) {
    console.warn('Tesseract OCR error:', err);
  }
  return null;
}

/**
 * Tổng hợp quét thẻ CCCD (3 Tầng: Ưu tiên QR Code, MRZ mặt sau đối chiếu chéo, ROI OCR mặt trước)
 */
export async function extractRealCccdData(frontFile, backFile) {
  // 1. Thử quét QR code trước (chính xác 100% tiếng Việt có dấu, ngày sinh, số CCCD, địa chỉ)
  const qrRes = await scanCccdQr(frontFile);
  if (qrRes && qrRes.cccdNumber) {
    return qrRes;
  }

  // 2. Thử bóc tách MRZ 3 dòng mặt sau (TẦNG 3) nếu có ảnh mặt sau
  let mrzData = null;
  if (backFile) {
    try {
      mrzData = await scanBackCardMrz(backFile);
      if (mrzData) {
        console.log('Quét thành công MRZ mặt sau:', mrzData);
      }
    } catch (mrzErr) {
      console.warn('MRZ back scan failed:', mrzErr);
    }
  }

  // 3. Quét OCR mặt trước kết hợp ROI Cropping (TẦNG 1) và chuẩn hóa Regex (TẦNG 2)
  const ocrRes = await scanCccdWithTesseract(frontFile, mrzData);
  if (ocrRes && (ocrRes.cccdNumber || ocrRes.fullName)) {
    return ocrRes;
  }

  return null;
}

export default {
  scanCccdQr,
  scanCccdWithTesseract,
  extractRealCccdData,
  cropCanvasRoi,
  parseMrzTd1,
  scanBackCardMrz,
  normalizeFullName,
  normalizeAddress,
  cleanOcrFullName,
  correctVietnameseNameDiacritics,
  correctVietnameseAddressDiacritics,
  parseCccdQrString,
};
