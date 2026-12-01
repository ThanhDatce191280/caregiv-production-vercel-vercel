import React from "react";

// 1. Icon Facebook chuẩn (Nền tròn xanh #1877F2, chữ "f" trắng lệch phải)
export const FacebookIcon = ({ size = 24, className = "" }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ display: "inline-block", verticalAlign: "middle" }}
  >
    <circle cx="24" cy="24" r="24" fill="#1877F2" />
    <path
      d="M29.5 24.8h-4.2V41h-6.7V24.8H14.5v-5.7h4.1v-3.7c0-3.4 1.6-8.7 8.7-8.7l6.4.03v5.5h-4.6c-.8 0-1.9.4-1.9 2.1v4.8h6.5l-1.2 5.7z"
      fill="#FFFFFF"
    />
  </svg>
);

// 2. Icon Zalo chuẩn (Nền tròn xanh chuẩn thương hiệu #0068FF, chữ "Zalo" trắng rõ nét, độ tương phản cao)
export const ZaloIcon = ({ size = 24, className = "" }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ display: "inline-block", verticalAlign: "middle" }}
  >
    <circle cx="24" cy="24" r="24" fill="#0068FF" />
    <path
      d="M12.49 10.2722v-.4496h1.3467v6.3218h-.7704a.576.576 0 01-.5763-.5729l-.0006.0005a3.273 3.273 0 01-1.9372.6321c-1.8138 0-3.2844-1.4697-3.2844-3.2823 0-1.8125 1.4706-3.2822 3.2844-3.2822a3.273 3.273 0 011.9372.6321l.0006.0005zM6.9188 7.7896v.205c0 .3823-.051.6944-.2995 1.0605l-.03.0343c-.0542.0615-.1815.206-.2421.2843L2.024 14.8h4.8948v.7682a.5764.5764 0 01-.5767.5761H0v-.3622c0-.4436.1102-.6414.2495-.8476L4.8582 9.23H.1922V7.7896h6.7266zm8.5513 8.3548a.4805.4805 0 01-.4803-.4798v-7.875h1.4416v8.3548H15.47zM20.6934 9.6C22.52 9.6 24 11.0807 24 12.9044c0 1.8252-1.4801 3.306-3.3066 3.306-1.8264 0-3.3066-1.4808-3.3066-3.306 0-1.8237 1.4802-3.3044 3.3066-3.3044zm-10.1412 5.253c1.0675 0 1.9324-.8645 1.9324-1.9312 0-1.065-.865-1.9295-1.9324-1.9295s-1.9324.8644-1.9324 1.9295c0 1.0667.865 1.9312 1.9324 1.9312zm10.1412-.0033c1.0737 0 1.945-.8707 1.945-1.9453 0-1.073-.8713-1.9436-1.945-1.9436-1.0753 0-1.945.8706-1.945 1.9453 0 1.0746.8697 1.9453 1.945 1.9453z"
      fill="#FFFFFF"
      transform="translate(6, 6) scale(1.5)"
    />
  </svg>
);

// 3. Icon Instagram chuẩn (Nền tròn Gradient cam - hồng - tím, máy ảnh trắng sắc nét)
export const InstagramIcon = ({ size = 24, className = "" }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ display: "inline-block", verticalAlign: "middle" }}
  >
    <defs>
      <linearGradient
        id="ig-grad"
        x1="5"
        y1="45"
        x2="43"
        y2="3"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FED576" />
        <stop offset="25%" stopColor="#F47133" />
        <stop offset="60%" stopColor="#BC3081" />
        <stop offset="100%" stopColor="#4C63D2" />
      </linearGradient>
    </defs>
    <circle cx="24" cy="24" r="24" fill="url(#ig-grad)" />
    <rect
      x="12"
      y="12"
      width="24"
      height="24"
      rx="7"
      stroke="#FFFFFF"
      strokeWidth="2.5"
      fill="none"
    />
    <circle
      cx="24"
      cy="24"
      r="5.8"
      stroke="#FFFFFF"
      strokeWidth="2.5"
      fill="none"
    />
    <circle cx="31.5" cy="16.5" r="1.4" fill="#FFFFFF" />
  </svg>
);
