import React from 'react';

/**
 * True Vector SVG Badge Icon Component
 * Renders high-quality, crisp scalable vector graphics (SVG) for skill badges & certifications
 * instead of raster PNG images.
 */
export function BadgeSvgIcon({ code = '', size = 24, className = '', color }) {
  const normCode = (code || '').toUpperCase().trim();

  // 1. SOP & ETHICS (Shield with checkmark and balanced integrity)
  if (normCode.includes('SOP') || normCode.includes('ETHIC') || normCode === 'SOP_ETHICS') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color || 'currentColor'}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`badge-svg-icon ${className}`}
        aria-label="SOP Ethics Badge"
      >
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill={color ? `${color}15` : '#0d6efd15'} />
        <path d="M9 12l2 2 4-4" stroke={color || '#0d6efd'} strokeWidth="2.2" />
        <circle cx="12" cy="12" r="9" strokeOpacity="0.2" />
      </svg>
    );
  }

  // 2. COMPANIONSHIP (Empathetic hands holding heart / companion care)
  if (normCode.includes('COMPANION') || normCode.includes('DONG_HANH') || normCode === 'COMPANIONSHIP') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color || 'currentColor'}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`badge-svg-icon ${className}`}
        aria-label="Companionship Badge"
      >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" fill={color ? `${color}18` : '#0dcaf018'} stroke={color || '#087990'} />
        <path d="M12 11a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" stroke={color || '#087990'} />
        <path d="M8 18c0-2 2-3.5 4-3.5s4 1.5 4 3.5" stroke={color || '#087990'} />
      </svg>
    );
  }

  // 3. BEDRIDDEN CARE / ADLs (Clinical bed & mobility turning support)
  if (normCode.includes('BED') || normCode.includes('LIET') || normCode === 'BEDRIDDEN_CARE') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color || 'currentColor'}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`badge-svg-icon ${className}`}
        aria-label="Bedridden Care Badge"
      >
        <path d="M2 4v16" stroke={color || '#dc3545'} />
        <path d="M2 8h18a2 2 0 0 1 2 2v10" stroke={color || '#dc3545'} />
        <path d="M2 17h20" stroke={color || '#dc3545'} />
        <circle cx="6" cy="11" r="2" fill={color ? `${color}25` : '#dc354525'} stroke={color || '#dc3545'} />
        <path d="M10 13h9a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1h-8a2 2 0 0 0-2 2v2z" fill={color ? `${color}15` : '#dc354515'} stroke={color || '#dc3545'} />
      </svg>
    );
  }

  // 4. CPR & FIRST AID (Heartbeat pulse, medical cross & lifesaving)
  if (normCode.includes('CPR') || normCode.includes('FIRST_AID') || normCode.includes('SO_CUU') || normCode === 'CPR_FIRSTAID') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color || 'currentColor'}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`badge-svg-icon ${className}`}
        aria-label="CPR First Aid Badge"
      >
        <path d="M12 2v20M2 12h20" stroke={color || '#198754'} strokeWidth="1.2" strokeDasharray="2 2" strokeOpacity="0.4" />
        <rect x="8" y="3" width="8" height="18" rx="2" fill={color ? `${color}15` : '#19875415'} stroke={color || '#198754'} strokeWidth="1.8" />
        <rect x="3" y="8" width="18" height="8" rx="2" fill={color ? `${color}15` : '#19875415'} stroke={color || '#198754'} strokeWidth="1.8" />
        <path d="M6 12h3l1.5-2.5L12 15l1.5-3.5 1.5 2H18" stroke={color || '#198754'} strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }

  // 5. BASIC ADL / MOBILITY (Walking & daily activities)
  if (normCode.includes('ADL') || normCode.includes('SINH_HOAT') || normCode === 'BASIC_ADL') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color || 'currentColor'}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`badge-svg-icon ${className}`}
        aria-label="Basic ADL Badge"
      >
        <circle cx="12" cy="5" r="2.5" fill={color ? `${color}20` : '#fd7e1420'} stroke={color || '#fd7e14'} />
        <path d="M9 20l3-7 3 2v5" stroke={color || '#fd7e14'} />
        <path d="M6 12l4-2 3 3 4-2" stroke={color || '#fd7e14'} />
      </svg>
    );
  }

  // 6. VITAL SIGNS (Stethoscope / Pulse & Blood pressure monitoring)
  if (normCode.includes('VITAL') || normCode.includes('SINH_HIEU') || normCode === 'VITAL_SIGNS_PRO') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color || 'currentColor'}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`badge-svg-icon ${className}`}
        aria-label="Vital Signs Pro Badge"
      >
        <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" fill={color ? `${color}20` : '#06807520'} stroke={color || '#068075'} />
        <path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" stroke={color || '#068075'} />
        <path d="M9 12H4s.5-1 1-2c1.5-3 5-5 8-5" stroke={color || '#068075'} strokeDasharray="2 2" />
      </svg>
    );
  }

  // 7. DEFAULT / GENERAL CARE (Medal & Ribbon of Excellence)
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color || 'currentColor'}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`badge-svg-icon ${className}`}
      aria-label="Skill Certification Badge"
    >
      <circle cx="12" cy="9" r="6" fill={color ? `${color}15` : '#ffc10715'} stroke={color || '#ffc107'} />
      <path d="M8.21 13.89L7 22l5-3 5 3-1.21-8.11" fill={color ? `${color}10` : '#ffc10710'} stroke={color || '#ffc107'} />
      <polygon points="12 6.5 13.09 8.7 15.5 9.06 13.75 10.76 14.16 13.16 12 12.02 9.84 13.16 10.25 10.76 8.5 9.06 10.91 8.7 12 6.5" fill={color || '#ffc107'} stroke="none" />
    </svg>
  );
}

export const BADGE_OPTIONS = [
  { code: 'SOP_ETHICS', label: 'Huy hiệu Chuẩn Đạo Đức & SOP Quy trình CareGiv' },
  { code: 'COMPANIONSHIP', label: 'Huy hiệu Đồng Hành (Tâm lý, Bầu bạn, Dạo bộ)' },
  { code: 'BASIC_ADL', label: 'Huy hiệu Chăm Sóc Sinh Hoạt Hàng Ngày (ADLs)' },
  { code: 'BEDRIDDEN_CARE', label: 'Huy hiệu Liệt Giường (Xoay trở, Chống loét, Thay bỉm)' },
  { code: 'CPR_FIRSTAID', label: 'Huy hiệu Sơ Cấp Cứu CPR & Cấp cứu khẩn cấp' },
  { code: 'VITAL_SIGNS_PRO', label: 'Huy hiệu Theo Dõi Dấu Hiệu Sinh Tồn Lâm Sàng' },
  { code: 'GENERAL_CARE', label: 'Huy hiệu Chuyên Môn Y Tế Chung' },
];

export default BadgeSvgIcon;
