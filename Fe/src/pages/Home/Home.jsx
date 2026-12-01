// Migrated from: index.html lines 620–1662
// HTML->JSX conversion: class -> className, img/input self-closing, style strings to objects, interactive state
import React, { useState, useEffect } from "react";
import { Link, Navigate } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import { getUserRole } from "../../utils/auth";
import { useSwiperSliders } from "../../hooks/useSwiperSliders";
import { useLiquidHover } from "../../hooks/useLiquidHover";
import { useScrollCue } from "../../hooks/useScrollCue";
import { blogService } from "../../services/blogService";

export function Home() {
  const role = getUserRole();

  // Tắt trang Home khách hàng đối với Hộ lý / Quản trị viên (Chuyển hướng vào không gian làm việc chuyên biệt)
  if (role === "CAREGIVER") {
    return <Navigate to={ROUTES.CAREGIVER_DASHBOARD} replace />;
  }
  if (role === "ADMIN") {
    return <Navigate to={ROUTES.ADMIN_DASHBOARD} replace />;
  }

  useSwiperSliders();
  useLiquidHover();
  useScrollCue();

  // Accordion state for FAQ 1 and FAQ 2
  const [openFaq1, setOpenFaq1] = useState(0);
  const [openFaq2, setOpenFaq2] = useState(0);

  // Home dynamic blogs
  const [homeBlogs, setHomeBlogs] = useState([]);

  useEffect(() => {
    blogService
      .getPublicBlogs(0, 4)
      .then((res) => {
        const list = res?.content || (Array.isArray(res) ? res : []);
        if (list.length > 0) setHomeBlogs(list);
      })
      .catch(() => { });
  }, []);

  return (
    <>
      {/* Start Banner Area */}
      <div className="banner-area">
        {/* Dải sóng tự nhiên ôm sát chân Hero section */}
        <div className="hero-decor-bottom-waves" aria-hidden="true">
          <img
            src="/assets/images/hero-waves-bottom.png"
            alt=""
            className="hero-bottom-waves-img"
          />
        </div>

        <div className="container mw-1685">
          <div className="row align-items-end">
            <div className="col-xl-6">
              <div className="banner-content">
                <span className="top-title hero-top-badge d-inline-flex align-items-center gap-2">
                  <span className="hero-badge-dot"></span>
                  NỀN TẢNG CAREGIV VIỆT NAM
                </span>
                <h1>
                  Hộ Lý & Sinh Viên Y Dược Đồng Hành Cùng{" "}
                  <span className="word-mark hero-word-mark">
                    Người Thân
                    <svg
                      className="hero-word-mark-oval"
                      viewBox="0 0 230 76"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      preserveAspectRatio="none"
                    >
                      <path
                        d="M14,40 C14,18 60,8 118,8 C176,8 218,18 216,40 C214,62 168,70 110,69 C52,68 10,58 16,36 C20,20 62,11 122,10"
                        stroke="#e07a38"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                      />
                    </svg>
                  </span>{" "}
                  Tại Gia
                </h1>
                <p>
                  Dịch vụ chăm sóc bầu bạn và hỗ trợ sinh hoạt toàn diện cho
                  người cao tuổi: Trọn vẹn an tâm với đội ngũ hộ lý chuẩn chuyên
                  môn và minh bạch quy trình.
                </p>

                <div className="d-flex align-items-center flex-wrap banner-btn gap-4">
                  <Link
                    to={ROUTES.CUSTOMER_BOOKING}
                    className="hero-primary-btn"
                  >
                    <span>Đặt Ca Trực Ngay</span>
                    <i className="ti ti-arrow-up-right ms-2 fs-5"></i>
                  </Link>
                  <a
                    href="tel:0907966022"
                    className="d-flex align-items-center gap-3 call-us hero-call-us text-decoration-none"
                  >
                    <div className="hero-hotline-icon">
                      <i className="ti ti-phone"></i>
                    </div>
                    <div>
                      <span className="d-block small text-muted">
                        Hotline 24/7
                      </span>
                      <span className="d-block fw-bold number text-dark">
                        090 796 6022
                      </span>
                    </div>
                  </a>
                </div>
              </div>
            </div>
            <div className="col-xl-6">
              <div className="banner-img">
                {/* 1. Làn sóng lụa xanh ngọc uốn lượn sau nhân vật */}
                <img
                  src="/assets/images/hero-waves-cyan.png"
                  alt=""
                  className="hero-cyan-waves-decor"
                  aria-hidden="true"
                />

                {/* 2. Khung viền tròn hoa lá & vầng sáng ấm áp ôm trọn phía sau Hộ lý & Cụ */}
                <div className="hero-circle-backdrop">
                  <div className="hero-circle-glow"></div>
                  <img
                    src="/assets/images/hero-foliage-frame.png"
                    alt="Khung tròn lá nghệ thuật CareGiv"
                    className="hero-foliage-frame"
                  />
                </div>

                {/* 3. Lá cây và ánh sao vàng/xanh bay tự nhiên */}
                <img
                  src="/assets/images/hero-leaves-sparkles.png"
                  alt=""
                  className="hero-leaves-sparkles-decor"
                  aria-hidden="true"
                />

                {/* 4. Ảnh nhân vật chính Hộ lý và Người cao tuổi */}
                <img
                  src="/assets/images/banner-img.png"
                  alt="Hộ lý và Người cao tuổi CareGiv"
                  className="banner-main-img"
                />

                {/* 5. Khối trích dẫn cam kết từ Đội ngũ sáng lập CareGiv */}
                <div className="d-flex align-items-center info">
                  <div className="flex-shrink-0">
                    <img
                      src="/assets/images/banner-img2.jpg"
                      alt="banner-img"
                    />
                  </div>
                  <div className="flex-grow-1">
                    <p>
                      “Chúng tôi cam kết mang đến dịch vụ chăm sóc tận tâm và
                      chất lượng nhất.”
                    </p>
                    <span>
                      Đội Ngũ Sáng Lập <span>- CareGiv</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* End Banner Area */}

      {/* Start Work Area */}
      <div className="work-area pt-120">
        <div className="container mw-1685">
          <div className="row gy-2" data-cues="slideInUp" data-duration="900">
            <div className="col-lg-4">
              <span className="top-title">QUY TRÌNH HOẠT ĐỘNG</span>
            </div>
            <div className="col-lg-8">
              <h2 className="main-title mb-70 ms-auto mw-975">
                Chăm Sóc Toàn Diện Tôn Trọng Nếp Sống Của{" "}
                <span className="word-mark">Từng Cụ</span>
              </h2>
              <div className=""></div>
            </div>
          </div>
          <div className="row g-4">
            <div className="col-lg-4">
              <div
                className="work-content"
                data-cues="slideInUp"
                data-duration="900"
              >
                <h3>
                  Chúng tôi hướng tới việc duy trì sự tự lập, sức khỏe và niềm
                  vui sống cho người cao tuổi.
                </h3>

                <div className="text-center">
                  <img src="/assets/images/work.png" alt="work" />
                </div>
              </div>
            </div>
            <div className="col-lg-8">
              <div className="work-content-wrap">
                <div
                  className="row g-0"
                  data-cues="slideInUp"
                  data-duration="900"
                >
                  <div className="col-md-6">
                    <div className="work-single-item">
                      <div className="d-flex align-items-center mb-30">
                        <div className="flex-shrink-0">
                          <div className="icon d-flex justify-content-center align-items-center">
                            <img
                              src="/assets/images/icon/work1.png"
                              alt="work"
                            />
                          </div>
                        </div>
                        <div className="flex-grow-1">
                          <h3>Chăm Sóc Tại Tư Gia</h3>
                        </div>
                      </div>
                      <p className="text_limit">
                        Dịch vụ chăm sóc tại nhà mang lại sự tiện nghi, an tâm
                        tuyệt đối ngay tại không gian sống quen thuộc.
                      </p>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="work-single-item">
                      <div className="d-flex align-items-center mb-30">
                        <div className="flex-shrink-0">
                          <div className="icon d-flex justify-content-center align-items-center">
                            <img
                              src="/assets/images/icon/work2.png"
                              alt="work"
                            />
                          </div>
                        </div>
                        <div className="flex-grow-1">
                          <h3>Chăm Sóc Cá Nhân Hóa</h3>
                        </div>
                      </div>
                      <p className="text_limit">
                        Mỗi người cao tuổi đều có thói quen, tâm lý và tiền sử y
                        tế riêng, kế hoạch chăm sóc được thiết kế phù hợp nhất.
                      </p>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="work-single-item">
                      <div className="d-flex align-items-center mb-30">
                        <div className="flex-shrink-0">
                          <div className="icon d-flex justify-content-center align-items-center">
                            <img
                              src="/assets/images/icon/work3.png"
                              alt="work"
                            />
                          </div>
                        </div>
                        <div className="flex-grow-1">
                          <h3>Chi Phí Hợp Lý & Minh Bạch</h3>
                        </div>
                      </div>
                      <p className="text_limit">
                        Mức giá hợp lý, công khai và minh bạch tuyệt đối qua hệ
                        thống ký quỹ bảo vệ quyền lợi gia đình.
                      </p>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="work-single-item">
                      <div className="d-flex align-items-center mb-30">
                        <div className="flex-shrink-0">
                          <div className="icon d-flex justify-content-center align-items-center">
                            <img
                              src="/assets/images/icon/work4.png"
                              alt="work"
                            />
                          </div>
                        </div>
                        <div className="flex-grow-1">
                          <h3>Hỗ Trợ Y Tế Chuyên Môn</h3>
                        </div>
                      </div>
                      <p className="text_limit">
                        Đội ngũ sinh viên Y Dược và Hộ lý đo sinh hiệu, nhắc
                        thuốc chuẩn xác theo y lệnh bác sĩ.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* End Work Area */}

      {/* Start Marquee Area */}
      <div className="marquee-wrapper monogram-wrap ptb-120">
        <div className="marquee speed-300">
          <span className="monogram">Lịch Trực Linh Hoạt</span>
          <span className="monogram">
            <img src="/assets/images/star.png" alt="monogram" />
          </span>
          <span className="monogram">Theo Dõi Sinh Hiệu Chuẩn Y Khoa</span>
          <span className="monogram">
            <img src="/assets/images/star.png" alt="monogram" />
          </span>
          <span className="monogram">Gần Gũi & Thân Thuộc Tại Gia Đình</span>
          <span className="monogram">
            <img src="/assets/images/star.png" alt="monogram" />
          </span>
          <span className="monogram">Lịch Trực Linh Hoạt</span>
          <span className="monogram">
            <img src="/assets/images/star.png" alt="monogram" />
          </span>
          <span className="monogram">Theo Dõi Sinh Hiệu Chuẩn Y Khoa</span>
          <span className="monogram">
            <img src="/assets/images/star.png" alt="monogram" />
          </span>
          <span className="monogram">Gần Gũi & Thân Thuộc Tại Gia Đình</span>
          <span className="monogram">
            <img src="/assets/images/star.png" alt="monogram" />
          </span>
          <span className="monogram">Lịch Trực Linh Hoạt</span>
          <span className="monogram">
            <img src="/assets/images/star.png" alt="monogram" />
          </span>
          <span className="monogram">Theo Dõi Sinh Hiệu Chuẩn Y Khoa</span>
          <span className="monogram">
            <img src="/assets/images/star.png" alt="monogram" />
          </span>
          <span className="monogram">Gần Gũi & Thân Thuộc Tại Gia Đình</span>
          <span className="monogram">
            <img src="/assets/images/star.png" alt="monogram" />
          </span>
          <span className="monogram">Lịch Trực Linh Hoạt</span>
          <span className="monogram">
            <img src="/assets/images/star.png" alt="monogram" />
          </span>
          <span className="monogram">Theo Dõi Sinh Hiệu Chuẩn Y Khoa</span>
          <span className="monogram">
            <img src="/assets/images/star.png" alt="monogram" />
          </span>
          <span className="monogram">Gần Gũi & Thân Thuộc Tại Gia Đình</span>
        </div>
      </div>
      {/* End Marquee Area */}

      {/* Start Services Area */}
      <div
        className="services-area bg-img ptb-120"
        style={{ backgroundImage: "url(/assets/images/services-bg.png)" }}
      >
        <div className="container mw-1685">
          <div
            className="row gy-2 mb-80"
            data-cues="slideInUp"
            data-duration="900"
          >
            <div className="col-lg-4">
              <span className="top-title">DỊCH VỤ CỦA CHÚNG TÔI</span>
            </div>
            <div className="col-lg-8">
              <h2 className="main-title mb-70 ms-auto mw-975">
                Tận Tâm Chăm Sóc Người Cao Tuổi Bằng Cả Sự Thấu Hiểu &{" "}
                <span className="word-mark">Kính Trọng</span>
              </h2>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-xl-4" data-cues="slideInUp" data-duration="900">
              <Link
                to={ROUTES.SERVICES}
                className="d-flex align-items-center services-single-item text-decoration-none"
              >
                <div className="flex-shrink-0">
                  <div className="icon rounded-circle d-flex justify-content-center align-items-center">
                    <img src="/assets/images/icon/service1.png" alt="service" />
                  </div>
                </div>
                <div className="flex-grow-1">
                  <h3>Vận Động Phục Hồi Chức Năng</h3>
                </div>
              </Link>
              <Link
                to={ROUTES.SERVICES}
                className="d-flex align-items-center services-single-item text-decoration-none"
              >
                <div className="flex-shrink-0">
                  <div className="icon rounded-circle d-flex justify-content-center align-items-center">
                    <img src="/assets/images/icon/service2.png" alt="service" />
                  </div>
                </div>
                <div className="flex-grow-1">
                  <h3>Đánh Giá An Toàn & Phòng Ngừa Té Ngã</h3>
                </div>
              </Link>
              <Link
                to={ROUTES.SERVICES}
                className="d-flex align-items-center services-single-item text-decoration-none"
              >
                <div className="flex-shrink-0">
                  <div className="icon rounded-circle d-flex justify-content-center align-items-center">
                    <img src="/assets/images/icon/service3.png" alt="service" />
                  </div>
                </div>
                <div className="flex-grow-1">
                  <h3>Đồng Hành & Hỗ Trợ Di Chuyển</h3>
                </div>
              </Link>
            </div>
            <div className="col-xl-8">
              <div
                className="row align-items-center align-items-xxl-center g-4"
                data-cues="slideInUp"
                data-duration="900"
              >
                <div className="col-lg-7">
                  <div className="services-img h-100">
                    <img
                      src="/assets/images/service-img.jpg"
                      className="h-100 ukiyo"
                      alt="service-img"
                    />
                  </div>
                </div>
                <div className="col-lg-5">
                  <div className="services-content">
                    <h3>Phương pháp chăm sóc tận tình, chu đáo cho từng cụ</h3>
                    <p>
                      Kế hoạch chăm sóc được xây dựng dựa trên thể trạng, thói
                      quen sinh hoạt và chỉ định của bác sĩ chuyên khoa.
                    </p>

                    <ul className="p-0 list-unstyled services-list">
                      <li className="d-flex gap-12 align-items-center">
                        <img src="/assets/images/check.png" alt="check" />
                        <span className="text-secondary">
                          Hỗ trợ ăn uống theo chế độ dinh dưỡng lành mạnh
                        </span>
                      </li>
                      <li className="d-flex gap-12 align-items-center">
                        <img src="/assets/images/check.png" alt="check" />
                        <span className="text-secondary">
                          Trò chuyện, tâm sự, chơi cờ & kích thích trí não
                        </span>
                      </li>
                      <li className="d-flex gap-12 align-items-center">
                        <img src="/assets/images/check.png" alt="check" />
                        <span className="text-secondary">
                          Dìu đỡ đi lại, dạo bộ tắm nắng và hỗ trợ tái khám
                        </span>
                      </li>
                    </ul>

                    <Link to={ROUTES.SERVICES} className="default-btn">
                      <div className="d-flex align-items-center gap-10">
                        <span>Tìm hiểu thêm</span>
                        <img
                          src="/assets/images/right-white.svg"
                          alt="right-white"
                        />
                      </div>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* End Services Area */}

      {/* Start Fun Fact Area */}
      <div className="fun-fact-area ptb-120">
        <div className="container mw-1685">
          <div className="row g-4" data-cues="slideInUp" data-duration="900">
            <div className="col-lg-3 col-sm-6">
              <div className="fun-fact-single-item d-flex justify-content-center align-items-center">
                <div>
                  <img src="/assets/images/icon/fun-fact1.png" alt="fun-fact" />
                  <h2>
                    <span className="counter">24</span>/7
                  </h2>
                  <p>Hỗ Trợ Khách Hàng 24/7</p>
                </div>
              </div>
            </div>
            <div className="col-lg-3 col-sm-6">
              <div className="fun-fact-single-item d-flex justify-content-center align-items-center">
                <div>
                  <img src="/assets/images/icon/fun-fact2.png" alt="fun-fact" />
                  <h2>
                    <span className="counter">30</span>+
                  </h2>
                  <p>Đối Tác Cơ Sở Y Tế</p>
                </div>
              </div>
            </div>
            <div className="col-lg-3 col-sm-6">
              <div className="fun-fact-single-item d-flex justify-content-center align-items-center">
                <div>
                  <img src="/assets/images/icon/fun-fact3.png" alt="fun-fact" />
                  <h2>
                    <span className="counter">98</span>%
                  </h2>
                  <p>Đánh Giá Hài Lòng</p>
                </div>
              </div>
            </div>
            <div className="col-lg-3 col-sm-6">
              <div className="fun-fact-single-item d-flex justify-content-center align-items-center">
                <div>
                  <img src="/assets/images/icon/fun-fact4.png" alt="fun-fact" />
                  <h2>
                    <span className="counter">15</span>k+
                  </h2>
                  <p>Gia Đình Tin Chọn</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* End Fun Fact Area */}

      {/* Start About Us Area */}
      <div className="about-us-area pb-120">
        <div className="container mw-1685">
          <div className="row gy-2" data-cues="slideInUp" data-duration="900">
            <div className="col-lg-4">
              <span className="top-title">VỀ CHÚNG TÔI</span>
            </div>
            <div className="col-lg-8">
              <div className="mb-60">
                <h2 className="main-title ms-auto mw-975">
                  Dịch Vụ Hộ Lý Đồng Hành & Chăm Sóc Tại Tư Gia Cho{" "}
                  <span className="word-mark">Người Cao Tuổi</span>
                </h2>
              </div>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-xl-4" data-cues="slideInUp" data-duration="900">
              <div className="about-us-img">
                <img
                  src="/assets/images/about.jpg"
                  className="ukiyo"
                  alt="about"
                />
              </div>
            </div>

            <div className="col-xl-8">
              <div
                className="about-content"
                data-cues="slideInUp"
                data-duration="900"
              >
                <p>
                  CareGiv kết nối đội ngũ Hộ lý chuyên nghiệp và Sinh viên các
                  trường Đại học Y Dược uy tín đến chăm sóc sinh hoạt, đo sinh
                  hiệu và bầu bạn trực tiếp tại gia đình người cao tuổi — bảo
                  đảm an toàn, chu đáo và minh bạch tuyệt đối qua ký quỹ Escrow.
                </p>

                <div className="row g-4 align-items-end">
                  <div className="col-lg-8">
                    <div className="d-sm-flex align-items-center maintaining">
                      <div className="flex-shrink-0 mb-3 mb-sm-0">
                        <div className="icon d-flex justify-content-center align-items-center">
                          <img
                            src="/assets/images/icon/about.png"
                            alt="about"
                          />
                        </div>
                      </div>
                      <div className="flex-grow-1">
                        <h3>Duy Trì Sự Độc Lập & Tinh Thần Lạc Quan</h3>
                        <p>
                          Hỗ trợ người cao tuổi sinh hoạt thoải mái ngay trong
                          chính ngôi nhà thân quen, không làm gián đoạn nhịp
                          sống gia đình.
                        </p>
                      </div>
                    </div>

                    <ul className="p-0 list-unstyled about-list">
                      <li className="d-flex align-items-center gap-12">
                        <img src="/assets/images/check.png" alt="check" />
                        <span>
                          100% Hộ lý & SV Y Dược xác thực eKYC CCCD & Thẻ SV
                        </span>
                      </li>
                      <li className="d-flex align-items-center gap-12">
                        <img src="/assets/images/check.png" alt="check" />
                        <span>
                          Đo sinh hiệu lâm sàng & Lập Care Log ảnh mâm cơm,
                          video
                        </span>
                      </li>
                      <li className="d-flex align-items-center gap-12">
                        <img src="/assets/images/check.png" alt="check" />
                        <span>
                          Nhắc thuốc đúng giờ theo đơn bác sĩ số hóa OCR
                        </span>
                      </li>
                    </ul>

                    <div className="about-btn d-flex flex-wrap align-items-center">
                      <Link to={ROUTES.ABOUT} className="default-btn">
                        <div className="d-flex align-items-center gap-10">
                          <span>Xem Chi Tiết</span>
                          <img
                            src="/assets/images/right-white.svg"
                            alt="right-white"
                          />
                        </div>
                      </Link>
                      <a
                        href="mailto:hotro@caregiv.vn"
                        className="d-flex align-items-center mail-us text-decoration-none"
                      >
                        <div className="flex-shrink-0">
                          <i className="ti ti-mail-opened"></i>
                        </div>
                        <div className="flex-grow-1">
                          <span className="d-block">Email Hỗ Trợ</span>
                          <span className="mail">hotro@caregiv.vn</span>
                        </div>
                      </a>
                    </div>
                  </div>
                  <div className="col-lg-4">
                    <div className="team-member text-center">
                      <div className="d-flex align-items-center justify-content-center gap-30 mw-230">
                        <h2 className="mb-0">
                          <span className="counter">40</span>+
                        </h2>
                        <span>Chuyên Gia & Hộ Lý Y Tế</span>
                      </div>
                      <img src="/assets/images/about2.jpg" alt="about" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* End About Us Area */}

      {/* Start Oldero Information Area */}
      <div
        className="oldero-information-area bg-img ptb-100"
        style={{ backgroundImage: "url(/assets/images/information-bg.jpg)" }}
      >
        <div className="container mw-1685">
          <div
            className="row align-items-center g-4"
            data-cues="slideInUp"
            data-duration="900"
          >
            <div className="col-lg-8">
              <div className="d-flex flex-wrap align-items-center oldero-information-content">
                <div className="flex-shrink-0">
                  <img src="/assets/images/logo.png" alt="logo" />
                </div>
                <div className="flex-grow-1">
                  <h3>
                    Hãy Để CareGiv Đồng Hành Chăm Sóc Người Thân Cùng Bạn!
                  </h3>
                </div>
              </div>
            </div>
            <div className="col-lg-4">
              <div className="d-flex flex-wrap oldero-information-content justify-content-lg-end">
                <a
                  href="tel:19006868"
                  className="d-flex align-items-center text-decoration-none call"
                >
                  <i className="ti ti-headphones"></i>
                  <span>1900 6868</span>
                </a>
                <Link to={ROUTES.CONTACT} className="default-btn active">
                  <div className="d-flex align-items-center gap-10">
                    <span>Bắt Đầu Ngay</span>
                    <img src="/assets/images/right.svg" alt="right" />
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* End Oldero Information Area */}

      {/* Start Case Study Area */}
      <div
        className="case-study-area bg-img ptb-120"
        style={{ backgroundImage: "url(/assets/images/case-study-bg.png)" }}
      >
        <div className="container mw-1685">
          <div
            className="row gy-2 mb-70"
            data-cues="slideInUp"
            data-duration="900"
          >
            <div className="col-lg-4">
              <span className="top-title">CÂU CHUYỆN THỰC TẾ</span>
            </div>
            <div className="col-lg-8">
              <h2 className="main-title ms-auto mw-975">
                Lý Do Hàng Ngàn Gia Đình Tin Tưởng Dịch Vụ Của{" "}
                <span className="word-mark">CareGiv</span>
              </h2>
            </div>
          </div>
          <div data-cues="slideInUp" data-duration="900">
            <Link
              to={ROUTES.CAUSES}
              className="case-study-single-item d-flex flex-wrap gap-20 justify-content-between align-items-center text-decoration-none"
            >
              <div className="d-sm-flex align-items-center gap-25">
                <div className="flex-shrink-0 mb-2 mb-sm-0">
                  <span className="count">01</span>
                </div>
                <div className="flex-grow-1">
                  <h3>Nâng Cao Chất Lượng Cuộc Sống Bằng Tình Yêu Thương</h3>
                </div>
              </div>
              <p>
                Chăm sóc chu đáo, tạo sự thoải mái, hỗ trợ các cụ vui khỏe và
                duy trì sự tự lập mỗi ngày.
              </p>
              <div className="case-study-img">
                <img
                  src="/assets/images/case-study1.jpg"
                  className="img"
                  alt="case-study"
                />
                <span className="read">
                  <img src="/assets/images/right-white.svg" alt="right-white" />
                </span>
              </div>
            </Link>
            <Link
              to={ROUTES.CAUSES}
              className="case-study-single-item d-flex flex-wrap gap-20 justify-content-between align-items-center text-decoration-none"
            >
              <div className="d-sm-flex align-items-center gap-25">
                <div className="flex-shrink-0 mb-2 mb-sm-0">
                  <span className="count">02</span>
                </div>
                <div className="flex-grow-1">
                  <h3>Bài Tập Trí Não & Kích Thích Trí Nhớ</h3>
                </div>
              </div>
              <div className="case-study-img">
                <img
                  src="/assets/images/case-study2.jpg"
                  className="img"
                  alt="case-study"
                />
                <span className="read">
                  <img src="/assets/images/right-white.svg" alt="right-white" />
                </span>
              </div>
              <p>
                Giúp các cụ rèn luyện trí nhớ, giải tỏa căng thẳng và duy trì
                tinh thần minh mẫn qua các trò chơi tương tác bổ ích.
              </p>
            </Link>
            <Link
              to={ROUTES.CAUSES}
              className="case-study-single-item d-flex flex-wrap gap-20 justify-content-between align-items-center text-decoration-none"
            >
              <div className="d-sm-flex align-items-center gap-25">
                <div className="flex-shrink-0 mb-2 mb-sm-0">
                  <span className="count">03</span>
                </div>
                <div className="flex-grow-1">
                  <h3>Dạo Bộ Thư Giãn & Hít Thở Không Khí Trong Lành</h3>
                </div>
              </div>
              <p>
                Hộ lý đồng hành dìu dắt các cụ dạo bộ buổi sáng, tập thể dục nhẹ
                nhàng giúp cơ thể dẻo dai và ngủ sâu giấc hơn.
              </p>
              <div className="case-study-img">
                <img
                  src="/assets/images/case-study3.jpg"
                  className="img"
                  alt="case-study"
                />
                <span className="read">
                  <img src="/assets/images/right-white.svg" alt="right-white" />
                </span>
              </div>
            </Link>
          </div>
        </div>
      </div>
      {/* End Case Study Area */}

      {/* Start Partner Area */}
      <div className="partner-area ptb-120">
        <div className="container mw-1685">
          <div
            className="text-center"
            data-cues="slideInUp"
            data-duration="900"
          >
            <span className="top-title mb-80">
              ĐƯỢC TIN CHỌN BỞI HƠN 100+ ĐỐI TÁC VÀ BỆNH VIỆN Y DƯỢC
            </span>
          </div>

          <div className="swiper partner-slide text-center">
            <div className="swiper-wrapper align-items-center">
              <div className="swiper-slide">
                <img src="/assets/images/partner1.png" alt="partner" />
              </div>
              <div className="swiper-slide">
                <img src="/assets/images/partner2.png" alt="partner" />
              </div>
              <div className="swiper-slide">
                <img src="/assets/images/partner3.png" alt="partner" />
              </div>
              <div className="swiper-slide">
                <img src="/assets/images/partner4.png" alt="partner" />
              </div>
              <div className="swiper-slide">
                <img src="/assets/images/partner5.png" alt="partner" />
              </div>
              <div className="swiper-slide">
                <img src="/assets/images/partner6.png" alt="partner" />
              </div>
              <div className="swiper-slide">
                <img src="/assets/images/partner1.png" alt="partner" />
              </div>
              <div className="swiper-slide">
                <img src="/assets/images/partner2.png" alt="partner" />
              </div>
              <div className="swiper-slide">
                <img src="/assets/images/partner3.png" alt="partner" />
              </div>
              <div className="swiper-slide">
                <img src="/assets/images/partner4.png" alt="partner" />
              </div>
              <div className="swiper-slide">
                <img src="/assets/images/partner5.png" alt="partner" />
              </div>
              <div className="swiper-slide">
                <img src="/assets/images/partner6.png" alt="partner" />
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* End Partner Area */}

      {/* Start Why Choose Us Area */}
      <div className="why-choose-us-area pb-120">
        <div className="container mw-1685">
          <div
            className="row gy-2 mb-70"
            data-cues="slideInUp"
            data-duration="900"
          >
            <div className="col-lg-4">
              <span className="top-title">TẠI SAO CHỌN CHÚNG TÔI</span>
            </div>
            <div className="col-lg-8">
              <h2 className="main-title ms-auto mw-975">
                Chào Mừng Đến Với CareGiv. Sứ Mệnh Vì Cuộc Sống{" "}
                <span className="word-mark">Tốt Đẹp Hơn</span>
              </h2>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-lg-4" data-cues="slideInUp" data-duration="900">
              <div className="why-choose-us-img">
                <img
                  src="/assets/images/why-choose-us-img.jpg"
                  className="ukiyo"
                  alt="why-choose-us-img"
                />
              </div>
            </div>

            <div className="col-lg-8">
              <div
                className="why-choose-us-content"
                data-cues="slideInUp"
                data-duration="900"
              >
                <p className="dec">
                  Chúng tôi cam kết xây dựng môi trường chăm sóc an toàn, tận
                  tâm và chu đáo, giúp người cao tuổi tận hưởng tuổi vàng an vui
                  bên con cháu.
                </p>

                <div className="row g-4">
                  <div className="col-md-6">
                    <div className="why-choose-us-single-item">
                      <div className="icon d-flex justify-content-center align-items-center">
                        <img
                          src="/assets/images/icon/why-choose1.png"
                          alt="why-choose"
                        />
                      </div>
                      <h3>Kiểm Tra Sinh Hiệu Định Kỳ Miễn Phí</h3>
                      <p>
                        Đo huyết áp, nhịp tim, nồng độ SpO2 và đường huyết mỗi
                        ca trực để chủ động theo dõi sức khỏe.
                      </p>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="why-choose-us-single-item ms-md-auto left-border">
                      <div className="icon d-flex justify-content-center align-items-center">
                        <img
                          src="/assets/images/icon/why-choose2.png"
                          alt="why-choose"
                        />
                      </div>
                      <h3>Gói Dịch Vụ Linh Hoạt, Tiết Kiệm</h3>
                      <p>
                        Lựa chọn ca trực theo giờ, theo ngày hoặc dài hạn với
                        chi phí tối ưu, không phí ẩn.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="d-flex align-items-center flex-wrap why-choose-us-btn">
                  <Link to={ROUTES.CONTACT} className="default-btn active">
                    <div className="d-flex align-items-center gap-10">
                      <span>Liên Hệ Tư Vấn</span>
                      <img src="/assets/images/right.svg" alt="right" />
                    </div>
                  </Link>
                  <div className="d-flex align-items-center text-decoration-none ratings">
                    <div className="icon d-flex justify-content-center align-items-center">
                      <img src="/assets/images/icon/google.png" alt="google" />
                    </div>
                    <div>
                      <p className="mb-0">4.8/5.0</p>
                      <span>Đánh Giá Google</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* End Why Choose Us Area */}

      {/* Start Testimonial Area */}
      <div
        className="testimonial-area bg-img ptb-120"
        style={{ backgroundImage: "url(/assets/images/testimonial-bg.png)" }}
      >
        <div className="container mw-1685">
          <div className="row g-4">
            <div className="col-xl-4">
              <div
                className="testimonial-content"
                data-cues="slideInUp"
                data-duration="900"
              >
                <span className="top-title mb-3">ĐÁNH GIÁ TỪ GIA ĐÌNH</span>
                <h2 className="main-title mb-3">
                  Khách Hàng Nói Gì Về{" "}
                  <span className="word-mark">CareGiv</span>
                </h2>

                <p>
                  Sự an tâm của gia đình và niềm vui của các cụ là thước đo giá
                  trị cao nhất tại CareGiv. Mỗi ca trực hộ lý sinh viên Y Dược
                  đều được giám sát qua Live Care Log, minh bạch lịch trình và
                  được khách hàng đánh giá hài lòng trên 4.8 sao.
                </p>

                <Link
                  to={ROUTES.TESTIMONIALS}
                  className="default-btn mt-4 mt-xl-5"
                >
                  <div className="d-flex align-items-center gap-10">
                    <span>Xem Tất Cả Đánh Giá</span>
                    <img
                      src="/assets/images/right-white.svg"
                      alt="right-white"
                    />
                  </div>
                </Link>
              </div>
            </div>
            <div className="col-xl-8">
              <div
                className="testimonial-item-wrap position-relative"
                data-cues="slideInUp"
                data-duration="900"
              >
                <div className="swiper testimonial-slide">
                  <div className="swiper-wrapper">
                    <div className="swiper-slide w-100">
                      <div className="d-lg-flex align-items-center testimonial-single-item">
                        <div className="flex-grow-1 mb-4 mb-lg-0">
                          <div className="d-flex flex-wrap align-items-center star-title">
                            <div className="d-flex gap-6">
                              <i className="ti ti-star-filled"></i>
                              <i className="ti ti-star-filled"></i>
                              <i className="ti ti-star-filled"></i>
                              <i className="ti ti-star-filled"></i>
                              <i className="ti ti-star-filled"></i>
                            </div>
                            <h3 className="mb-0">
                              Tận tâm chăm sóc như chính người thân trong gia
                              đình
                            </h3>
                          </div>
                          <p>
                            "Thuê hộ lý sinh viên Y khoa CareGiv chăm sóc bà là
                            quyết định đúng đắn nhất của gia đình. Các bạn rất
                            lễ phép, kiên nhẫn, đo huyết áp và lập nhật ký cẩn
                            thận. Bà vui vẻ và khỏe khoắn hơn rất nhiều."
                          </p>

                          <div className="d-flex align-items-center info">
                            <div className="flex-shrink-0">
                              <img
                                src="/assets/images/user4.jpg"
                                className="rounded-circle"
                                alt="user"
                              />
                            </div>
                            <div className="flex-grow-1">
                              <h4>Chị Nguyễn Minh Thư</h4>
                              <span>Gia đình Khách hàng (Quận 1, TP.HCM)</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex-shrink-0 position-relative">
                          <img
                            src="/assets/images/testimonial1.jpg"
                            alt="testimonial"
                          />
                          <img
                            src="/assets/images/quote.png"
                            className="rounded-0 position-absolute end-0 bottom-0 p-4"
                            alt="quote"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="swiper-slide w-100">
                      <div className="d-lg-flex align-items-center testimonial-single-item">
                        <div className="flex-grow-1 mb-4 mb-lg-0">
                          <div className="d-flex flex-wrap align-items-center star-title">
                            <div className="d-flex gap-6">
                              <i className="ti ti-star-filled"></i>
                              <i className="ti ti-star-filled"></i>
                              <i className="ti ti-star-filled"></i>
                              <i className="ti ti-star-filled"></i>
                              <i className="ti ti-star-filled"></i>
                            </div>
                            <h3 className="mb-0">
                              Dịch vụ chuyên nghiệp và rất chu đáo
                            </h3>
                          </div>
                          <p>
                            "Hộ lý đến đúng giờ, tác phong y tế chuẩn mực và báo
                            cáo Live Care Log rất chi tiết. Ứng dụng theo dõi
                            trực quan, thanh toán an toàn minh bạch qua Escrow.
                            Rất đáng tin cậy!"
                          </p>

                          <div className="d-flex align-items-center info">
                            <div className="flex-shrink-0">
                              <img
                                src="/assets/images/user3.jpg"
                                className="rounded-circle"
                                alt="user"
                              />
                            </div>
                            <div className="flex-grow-1">
                              <h4>Anh Trần Hoàng Nam</h4>
                              <span>
                                Gia đình Khách hàng (Bình Thạnh, TP.HCM)
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex-shrink-0 position-relative">
                          <img
                            src="/assets/images/testimonial2.jpg"
                            alt="testimonial"
                          />
                          <img
                            src="/assets/images/quote.png"
                            className="rounded-0 position-absolute end-0 bottom-0 p-4"
                            alt="quote"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="testimonial-pagination">
                  <div className="swiper-pagination-testimonial justify-content-center d-flex"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* End Testimonial Area */}

      {/* Start Blog Area */}
      <div className="blog-area ptb-120">
        <div className="container mw-1685">
          <div
            className="row gy-2 mb-70"
            data-cues="slideInUp"
            data-duration="900"
          >
            <div className="col-lg-4">
              <span className="top-title">TIN TỨC & KIẾN THỨC Y KHOA</span>
            </div>
            <div className="col-lg-8">
              <h2 className="main-title ms-auto mw-975">
                Cập Nhật Kiến Thức Hữu Ích Cho Người Cao Tuổi Từ{" "}
                <span className="word-mark">Chuyên Gia</span>
              </h2>
            </div>
          </div>

          <div className="row g-4">
            {homeBlogs.length > 0 ? (
              <>
                <div
                  className="col-lg-6"
                  data-cues="slideInUp"
                  data-duration="900"
                >
                  <Link
                    to={`${ROUTES.SINGLE_BLOG}?slug=${homeBlogs[0].slug || homeBlogs[0].id}`}
                    className="blog-single-item text-decoration-none h-100 d-flex flex-column"
                  >
                    <img
                      src={
                        homeBlogs[0].thumbnailUrl || "/assets/images/blog1.jpg"
                      }
                      alt={homeBlogs[0].title}
                      className="w-100 object-fit-cover rounded-4"
                      style={{ maxHeight: "320px" }}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = "/assets/images/blog1.jpg";
                      }}
                    />
                    <div className="blog-content mt-3 flex-grow-1">
                      <div className="d-flex info mb-2">
                        <div className="d-flex align-items-center gap-10">
                          <i className="ti ti-calendar-week text-primary"></i>
                          <span className="fs-15">
                            {homeBlogs[0].createdAt
                              ? new Date(
                                homeBlogs[0].createdAt,
                              ).toLocaleDateString("vi-VN")
                              : "Mới cập nhật"}
                          </span>
                        </div>
                        {homeBlogs[0].category && (
                          <div className="d-flex align-items-center gap-10">
                            <span className="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1">
                              {homeBlogs[0].category}
                            </span>
                          </div>
                        )}
                      </div>
                      <h3>{homeBlogs[0].title}</h3>
                      <p>
                        {homeBlogs[0].summary ||
                          (homeBlogs[0].content
                            ? homeBlogs[0].content.substring(0, 140) + "..."
                            : "")}
                      </p>
                    </div>
                  </Link>
                </div>
                <div
                  className="col-lg-6"
                  data-cues="slideInUp"
                  data-duration="900"
                >
                  {homeBlogs.slice(1, 4).map((post) => (
                    <Link
                      key={post.id || post.slug}
                      to={`${ROUTES.SINGLE_BLOG}?slug=${post.slug || post.id}`}
                      className="blog-single-item text-decoration-none d-sm-flex align-items-center border-bottom pb-3 mb-3"
                    >
                      <div className="flex-shrink-0 mb-3 mb-sm-0 me-3">
                        <img
                          src={post.thumbnailUrl || "/assets/images/blog2.jpg"}
                          alt={post.title}
                          className="rounded-3 object-fit-cover"
                          style={{ width: "130px", height: "95px" }}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = "/assets/images/blog2.jpg";
                          }}
                        />
                      </div>
                      <div className="flex-grow-1">
                        <div className="d-flex info mb-1">
                          <div className="d-flex align-items-center gap-10">
                            <i className="ti ti-calendar-week text-primary"></i>
                            <span className="fs-15">
                              {post.createdAt
                                ? new Date(post.createdAt).toLocaleDateString(
                                  "vi-VN",
                                )
                                : "Gần đây"}
                            </span>
                          </div>
                        </div>
                        <h4 className="fs-18 fw-bold mb-0 text-dark line-clamp-2">
                          {post.title}
                        </h4>
                      </div>
                    </Link>
                  ))}
                  <div className="pt-2 text-end">
                    <Link
                      to={ROUTES.BLOG}
                      className="btn btn-outline-primary rounded-pill px-4"
                    >
                      Xem tất cả bài viết{" "}
                      <i className="ti ti-arrow-right ms-1"></i>
                    </Link>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div
                  className="col-lg-6"
                  data-cues="slideInUp"
                  data-duration="900"
                >
                  <Link
                    to={ROUTES.BLOG}
                    className="blog-single-item text-decoration-none"
                  >
                    <img src="/assets/images/blog1.jpg" alt="blog" />
                    <div className="blog-content">
                      <div className="d-flex info">
                        <div className="d-flex align-items-center gap-10">
                          <i className="ti ti-calendar-week text-primary"></i>
                          <span className="fs-15">Gần đây</span>
                        </div>
                      </div>
                      <h3>
                        5 Dấu Hiệu Sớm Của Bệnh Sa Sút Trí Tuệ Ở Người Cao Tuổi
                      </h3>
                      <p>
                        Nhận biết sớm các triệu chứng hay quên, thay đổi tâm
                        trạng và mất định hướng không gian để can thiệp kịp
                        thời.
                      </p>
                    </div>
                  </Link>
                </div>
                <div
                  className="col-lg-6"
                  data-cues="slideInUp"
                  data-duration="900"
                >
                  <Link
                    to={ROUTES.BLOG}
                    className="blog-single-item text-decoration-none d-sm-flex align-items-center border-bottom pb-3 mb-3"
                  >
                    <div className="flex-shrink-0 mb-3 mb-sm-0 me-3">
                      <img
                        src="/assets/images/blog2.jpg"
                        alt="blog"
                        style={{ width: "130px", height: "95px" }}
                      />
                    </div>
                    <div className="flex-grow-1">
                      <h4 className="fs-18 fw-bold mb-0 text-dark">
                        Chế Độ Dinh Dưỡng Khoa Học Cho Người Cao Tuổi
                      </h4>
                    </div>
                  </Link>
                  <Link
                    to={ROUTES.BLOG}
                    className="blog-single-item text-decoration-none d-sm-flex align-items-center border-bottom pb-3 mb-3"
                  >
                    <div className="flex-shrink-0 mb-3 mb-sm-0 me-3">
                      <img
                        src="/assets/images/blog3.jpg"
                        alt="blog"
                        style={{ width: "130px", height: "95px" }}
                      />
                    </div>
                    <div className="flex-grow-1">
                      <h4 className="fs-18 fw-bold mb-0 text-dark">
                        Kỹ Thuật Phòng Tránh Té Ngã Tại Nhà Cho Người Già
                      </h4>
                    </div>
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      {/* End Blog Area */}

      {/* Start FAQ Area */}
      <div className="faq-area-four pb-120" id="faq">
        <div className="container mw-1685">
          <div
            className="mb-70 mt-0 text-center"
            data-cues="slideInUp"
            data-duration="900"
          >
            <span className="top-title mb-3">CÂU HỎI THƯỜNG GẶP</span>
            <h2 className="main-title mw-975 mx-auto">
              Trung Tâm Hỗ Trợ: Giải Đáp Thắc Mắc Cho{" "}
              <span className="word-mark">Gia Đình</span>
            </h2>
          </div>
          <div className="row g-4">
            <div className="col-lg-6">
              <div
                className="accordion faq-wrapper style-two"
                id="accordionExample"
                data-cues="slideInUp"
                data-duration="900"
              >
                <div className="accordion-item">
                  <h2 className="accordion-header">
                    <button
                      className={`accordion-button ${openFaq1 !== 0 ? "collapsed" : ""}`}
                      type="button"
                      onClick={() => setOpenFaq1(openFaq1 === 0 ? null : 0)}
                    >
                      CareGiv cung cấp những dịch vụ chăm sóc người cao tuổi
                      nào?
                    </button>
                  </h2>
                  <div
                    className={`accordion-collapse collapse ${openFaq1 === 0 ? "show" : ""}`}
                  >
                    <div className="accordion-body">
                      <p>
                        CareGiv kết nối hộ lý và sinh viên Y Dược chăm sóc sinh
                        hoạt tại tư gia (ADLs), đo huyết áp và sinh hiệu, hỗ trợ
                        ăn uống an toàn, nhắc thuốc chuẩn y khoa, bầu bạn tâm sự
                        và đưa đón tái khám.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="accordion-item">
                  <h2 className="accordion-header">
                    <button
                      className={`accordion-button ${openFaq1 !== 1 ? "collapsed" : ""}`}
                      type="button"
                      onClick={() => setOpenFaq1(openFaq1 === 1 ? null : 1)}
                    >
                      Hộ lý có thực hiện các thao tác chuyên môn y tế không?
                    </button>
                  </h2>
                  <div
                    className={`accordion-collapse collapse ${openFaq1 === 1 ? "show" : ""}`}
                  >
                    <div className="accordion-body">
                      <p>
                        Nhân viên CareGiv là hộ lý và sinh viên Y Dược đã qua
                        đào tạo, chuyên trách đo sinh hiệu lâm sàng (huyết áp,
                        SpO2, mạch, đường huyết), hỗ trợ vận động vật lý trị
                        liệu nhẹ nhàng và sơ cấp cứu. Các thủ thuật xâm lấn phức
                        tạp sẽ được tư vấn chuyển tuyến cơ sở y tế theo quy
                        định.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="accordion-item">
                  <h2 className="accordion-header">
                    <button
                      className={`accordion-button ${openFaq1 !== 2 ? "collapsed" : ""}`}
                      type="button"
                      onClick={() => setOpenFaq1(openFaq1 === 2 ? null : 2)}
                    >
                      Khi nào gia đình nên đặt dịch vụ chăm sóc người cao tuổi?
                    </button>
                  </h2>
                  <div
                    className={`accordion-collapse collapse ${openFaq1 === 2 ? "show" : ""}`}
                  >
                    <div className="accordion-body">
                      <p>
                        Khi người thân lớn tuổi bắt đầu suy giảm thể lực, hay
                        quên uống thuốc, khó khăn trong đi lại, cần người trông
                        nom trong giờ làm việc của con cháu, hoặc sau đợt xuất
                        viện cần người có chuyên môn y tế đồng hành phục hồi.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="accordion-item">
                  <h2 className="accordion-header">
                    <button
                      className={`accordion-button ${openFaq1 !== 3 ? "collapsed" : ""}`}
                      type="button"
                      onClick={() => setOpenFaq1(openFaq1 === 3 ? null : 3)}
                    >
                      Gia đình có thể lựa chọn Hộ lý phù hợp với tính cách của
                      cụ không?
                    </button>
                  </h2>
                  <div
                    className={`accordion-collapse collapse ${openFaq1 === 3 ? "show" : ""}`}
                  >
                    <div className="accordion-body">
                      <p>
                        Có. Hệ thống CareGiv hỗ trợ thuật toán Vibe-Matching,
                        giúp đối chiếu tính cách, vùng miền giọng nói (Bắc,
                        Trung, Nam, Tây) và thói quen sinh hoạt của cụ để ghép
                        hộ lý ăn ý nhất.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="col-lg-6">
              <div
                className="accordion faq-wrapper style-two"
                id="accordionExample2"
                data-cues="slideInUp"
                data-duration="900"
              >
                <div className="accordion-item">
                  <h2 className="accordion-header">
                    <button
                      className={`accordion-button ${openFaq2 !== 0 ? "collapsed" : ""}`}
                      type="button"
                      onClick={() => setOpenFaq2(openFaq2 === 0 ? null : 0)}
                    >
                      Quy trình đặt ca trực tại CareGiv diễn ra như thế nào?
                    </button>
                  </h2>
                  <div
                    className={`accordion-collapse collapse ${openFaq2 === 0 ? "show" : ""}`}
                  >
                    <div className="accordion-body">
                      <p>
                        Chỉ mất 2 phút: 1. Tạo hồ sơ người thân (tiền sử bệnh,
                        địa chỉ); 2. Chọn khung giờ ca trực mong muốn; 3. Hệ
                        thống ghép hộ lý Y Dược phù hợp; 4. Theo dõi ca trực
                        trực tiếp qua Live Care Log trên điện thoại.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="accordion-item">
                  <h2 className="accordion-header">
                    <button
                      className={`accordion-button ${openFaq2 !== 1 ? "collapsed" : ""}`}
                      type="button"
                      onClick={() => setOpenFaq2(openFaq2 === 1 ? null : 1)}
                    >
                      Chi phí dịch vụ tính như thế nào? Có phát sinh không?
                    </button>
                  </h2>
                  <div
                    className={`accordion-collapse collapse ${openFaq2 === 1 ? "show" : ""}`}
                  >
                    <div className="accordion-body">
                      <p>
                        Chi phí được tính minh bạch theo giờ hoặc theo ca trực,
                        hiển thị rõ ràng trước khi xác nhận đặt ca. Toàn bộ tiền
                        được bảo vệ qua ký quỹ Escrow, hộ lý chỉ nhận thanh toán
                        khi ca trực hoàn tất thành công và được gia đình xác
                        nhận.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="accordion-item">
                  <h2 className="accordion-header">
                    <button
                      className={`accordion-button ${openFaq2 !== 2 ? "collapsed" : ""}`}
                      type="button"
                      onClick={() => setOpenFaq2(openFaq2 === 2 ? null : 2)}
                    >
                      Hộ lý có hỗ trợ chế độ ăn kiêng theo bệnh lý không?
                    </button>
                  </h2>
                  <div
                    className={`accordion-collapse collapse ${openFaq2 === 2 ? "show" : ""}`}
                  >
                    <div className="accordion-body">
                      <p>
                        Có. Hộ lý được đào tạo kiến thức dinh dưỡng lâm sàng cơ
                        bản cho người đái tháo đường, cao huyết áp, suy thận, hỗ
                        trợ xay nhuyễn thức ăn và cho ăn an toàn tránh sặc thức
                        ăn.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="accordion-item">
                  <h2 className="accordion-header">
                    <button
                      className={`accordion-button ${openFaq2 !== 3 ? "collapsed" : ""}`}
                      type="button"
                      onClick={() => setOpenFaq2(openFaq2 === 3 ? null : 3)}
                    >
                      Hộ lý làm những hoạt động gì cùng người cao tuổi trong ca
                      trực?
                    </button>
                  </h2>
                  <div
                    className={`accordion-collapse collapse ${openFaq2 === 3 ? "show" : ""}`}
                  >
                    <div className="accordion-body">
                      <p>
                        Hộ lý đo sinh hiệu, nhắc uống thuốc, hỗ trợ vệ sinh/tắm
                        rửa, chuẩn bị bữa ăn, dạo bộ tập thể dục nhẹ nhàng, trò
                        chuyện tâm sự, chơi cờ, đọc báo và cập nhật hình ảnh
                        nhật ký theo thời gian thực cho gia đình.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="accordion-item">
                  <h2 className="accordion-header">
                    <button
                      className={`accordion-button ${openFaq2 !== 4 ? "collapsed" : ""}`}
                      type="button"
                      onClick={() => setOpenFaq2(openFaq2 === 4 ? null : 4)}
                    >
                      Gia đình có thể theo dõi ca trực từ xa như thế nào?
                    </button>
                  </h2>
                  <div
                    className={`accordion-collapse collapse ${openFaq2 === 4 ? "show" : ""}`}
                  >
                    <div className="accordion-body">
                      <p>
                        Gia đình theo dõi vị trí check-in GPS, xem ảnh và video
                        cập nhật hoạt động thời gian thực (Live Care Log), và có
                        thể gọi điện trực tiếp cho hộ lý bất kỳ lúc nào qua ứng
                        dụng.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* End FAQ Area */}

      {/* Start Contact Us Area */}
      <div
        className="contact-us-area bg-img ptb-120"
        style={{ backgroundImage: "url(/assets/images/contact-us-bg.png)" }}
      >
        <div className="container mw-1685">
          <div
            className="row gy-2 mb-70"
            data-cues="slideInUp"
            data-duration="900"
          >
            <div className="col-lg-4">
              <span className="top-title">LIÊN HỆ VỚI CHÚNG TÔI</span>
            </div>
            <div className="col-lg-8">
              <h2 className="main-title ms-auto mw-975">
                Đồng Hành Cùng Bạn Chăm Sóc Người Thân Tận Tâm &{" "}
                <span className="word-mark">Chu Đáo​</span>
              </h2>
            </div>
          </div>

          <div className="row g-4" data-cues="slideInUp" data-duration="900">
            <div className="col-lg-8">
              <div className="contact-us-form">
                <form onSubmit={(e) => e.preventDefault()}>
                  <div className="row g-4">
                    <div className="col-lg-6">
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Họ và tên của bạn"
                      />
                    </div>
                    <div className="col-lg-6">
                      <input
                        type="email"
                        className="form-control"
                        placeholder="Địa chỉ Email"
                      />
                    </div>
                    <div className="col-lg-6">
                      <input
                        type="tel"
                        className="form-control"
                        placeholder="Số điện thoại liên hệ"
                      />
                    </div>
                    <div className="col-lg-6">
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Chủ đề cần tư vấn"
                      />
                    </div>
                    <div className="col-lg-12">
                      <textarea
                        rows="7"
                        className="form-control"
                        placeholder="Nội dung tin nhắn / Yêu cầu chăm sóc người thân..."
                      ></textarea>
                    </div>
                    <div className="col-lg-12">
                      <button type="submit" className="default-btn w-100">
                        <span className="d-flex gap-10 align-items-center justify-content-center">
                          <span>Gửi Tin Nhắn Cho CareGiv</span>
                          <img
                            src="/assets/images/right-white.svg"
                            alt="right-white"
                          />
                        </span>
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
            <div className="col-lg-4">
              <div className="contact-us-img h-100">
                <img
                  src="/assets/images/contact-us.jpg"
                  className="h-100 object-fit-cover ukiyo"
                  alt="contact-us"
                />

                <div className="position-absolute top-50 start-50 translate-middle">
                  <div className="bg-color">
                    <a
                      href="https://youtu.be/78GehqOuq-A?si=WSjyu8eJ-TPiQ5QP"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="video-btn"
                    >
                      <i className="ti ti-player-play-filled"></i>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* End Contact Us Area */}
    </>
  );
}

export default Home;
