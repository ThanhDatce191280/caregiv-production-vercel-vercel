// Migrated from: about-us.html lines 618–1225
// HTML->JSX conversion: class -> className, img self-closing, PageBanner shared component, Link for navigation
import React from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import PageBanner from '../../components/shared/PageBanner';
import { useSwiperSliders } from '../../hooks/useSwiperSliders';
import { useScrollCue } from '../../hooks/useScrollCue';

export function About() {
  useSwiperSliders();
  useScrollCue();

  return (
    <>
      <PageBanner title="Về Chúng Tôi" bgImage="/assets/images/page-bg1.jpg" />

      {/* Start About Us Area */}
      <div className="about-us-area ptb-120">
        <div className="container mw-1685">
          <div className="row gy-2" data-cues="slideInUp" data-duration="900">
            <div className="col-lg-4">
              <span className="top-title">VỀ CHÚNG TÔI</span>
            </div>
            <div className="col-lg-8">
              <div className="mb-60">
                <h2 className="main-title ms-auto mw-975">
                  Dịch Vụ Hộ Lý Đồng Hành & Chăm Sóc Tại Tư Gia Cho <span className="word-mark">Người Cao Tuổi</span>
                </h2>
              </div>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-xl-4" data-cues="slideInUp" data-duration="900">
              <div className="about-us-img">
                <img src="/assets/images/about.jpg" className="ukiyo" alt="about" />
              </div>
            </div>

            <div className="col-xl-8">
              <div className="about-content" data-cues="slideInUp" data-duration="900">
                <p>
                  CareGiv kết nối đội ngũ Hộ lý chuyên nghiệp và Sinh viên các trường Đại học Y Dược uy tín đến chăm sóc sinh hoạt, đo sinh hiệu và bầu bạn trực tiếp tại gia đình người cao tuổi — bảo đảm an toàn, chu đáo và minh bạch qua hợp đồng điện tử và tiêu chuẩn chuyên môn y tế.
                </p>

                <div className="row g-4 align-items-end">
                  <div className="col-lg-8">
                    <div className="d-sm-flex align-items-center maintaining">
                      <div className="flex-shrink-0 mb-3 mb-sm-0">
                        <div className="icon d-flex justify-content-center align-items-center">
                          <img src="/assets/images/icon/about.png" alt="about" />
                        </div>
                      </div>
                      <div className="flex-grow-1">
                        <h3>Duy Trì Sự Độc Lập & Tinh Thần Lạc Quan</h3>
                        <p>Hỗ trợ người cao tuổi sinh hoạt thoải mái ngay trong chính ngôi nhà thân quen, không làm gián đoạn nhịp sống gia đình.</p>
                      </div>
                    </div>

                    <ul className="p-0 list-unstyled about-list">
                      <li className="d-flex align-items-center gap-12">
                        <img src="/assets/images/check.png" alt="check" />
                        <span>100% Hộ lý & SV Y Dược xác thực eKYC CCCD & Thẻ SV</span>
                      </li>
                      <li className="d-flex align-items-center gap-12">
                        <img src="/assets/images/check.png" alt="check" />
                        <span>Đo sinh hiệu lâm sàng & Lập Care Log ảnh mâm cơm, video</span>
                      </li>
                      <li className="d-flex align-items-center gap-12">
                        <img src="/assets/images/check.png" alt="check" />
                        <span>Nhắc thuốc đúng giờ theo đơn bác sĩ số hóa OCR</span>
                      </li>
                    </ul>

                    <div className="about-btn d-flex flex-wrap align-items-center">
                      <Link to={ROUTES.SERVICES} className="default-btn">
                        <div className="d-flex align-items-center gap-10">
                          <span>Dịch Vụ Của Chúng Tôi</span>
                          <img src="/assets/images/right-white.svg" alt="right-white" />
                        </div>
                      </Link>
                      <a href="mailto:hotro@caregiv.vn" className="d-flex align-items-center mail-us text-decoration-none">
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
                        <span className="text-start">Chuyên gia & Hộ lý tâm huyết</span>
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

      {/* Start Partner Area */}
      <div className="partner-area pb-120">
        <div className="container mw-1685">
          <div className="text-center" data-cues="slideInUp" data-duration="900">
            <span className="top-title mb-80">ĐỐI TÁC Y TẾ & ĐÀO TẠO UY TÍN</span>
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

      {/* Start How We Work Area */}
      <div
        className="how-we-work-area-three ptb-120 bg-img"
        style={{ backgroundImage: 'url(/assets/images/testimonial-bg.png)' }}
      >
        <div className="container mw-1685">
          <div className="row gy-2 mb-70" data-cues="slideInUp" data-duration="900">
            <div className="col-lg-4">
              <span className="top-title">TẦM NHÌN & SỨ MỆNH</span>
            </div>
            <div className="col-lg-8">
              <h2 className="main-title ms-auto mw-975">
                Tận Tâm Nâng Tầm Chất Lượng Chăm Sóc Người Cao Tuổi Bằng Sự <span className="word-mark">Tôn Trọng</span> & Thấu Hiểu
              </h2>
            </div>
          </div>
          <div className="row g-4 justify-content-center" data-cues="slideInUp" data-duration="900">
            <div className="col-xl-4 col-md-6">
              <div className="work-single-item p-0 border-0 p-4 rounded-4 h-auto mw-100">
                <img src="/assets/images/work2.jpg" className="rounded-3 mb-4 mb-lg-5" alt="work" />

                <div className="d-flex align-items-center mb-30 mt-0">
                  <div className="flex-shrink-0">
                    <div className="icon d-flex justify-content-center align-items-center border-primary">
                      <img src="/assets/images/icon/work4.png" alt="work" />
                    </div>
                  </div>
                  <div className="flex-grow-1">
                    <h3>Sứ Mệnh Của Chúng Tôi</h3>
                  </div>
                </div>
                <p>
                  Mang đến dịch vụ hộ lý và bầu bạn chất lượng cao ngay tại tư gia, giúp người cao tuổi sống vui khỏe, an yên và gắn kết trọn vẹn cùng gia đình.
                </p>
              </div>
            </div>
            <div className="col-xl-4 col-md-6">
              <div className="work-single-item p-0 border-0 p-4 rounded-4 h-auto mw-100">
                <img src="/assets/images/work3.jpg" className="rounded-3 mb-4 mb-lg-5" alt="work" />

                <div className="d-flex align-items-center mb-30 mt-0">
                  <div className="flex-shrink-0">
                    <div className="icon d-flex justify-content-center align-items-center border-primary">
                      <img src="/assets/images/icon/work7.png" alt="work" />
                    </div>
                  </div>
                  <div className="flex-grow-1">
                    <h3>Tầm Nhìn Chiến Lược</h3>
                  </div>
                </div>
                <p>
                  Trở thành nền tảng y tế số hàng đầu tại Việt Nam trong lĩnh vực chăm sóc người cao tuổi, kết nối tri thức sinh viên Y Dược với cộng đồng.
                </p>
              </div>
            </div>
            <div className="col-xl-4 col-md-6">
              <div className="work-single-item p-0 border-0 p-4 rounded-4 h-auto mw-100">
                <img src="/assets/images/work4.jpg" className="rounded-3 mb-4 mb-lg-5" alt="work" />

                <div className="d-flex align-items-center mb-30 mt-0">
                  <div className="flex-shrink-0">
                    <div className="icon d-flex justify-content-center align-items-center border-primary">
                      <img src="/assets/images/icon/work6.png" alt="work" />
                    </div>
                  </div>
                  <div className="flex-grow-1">
                    <h3>Giá Trị Cốt Lõi</h3>
                  </div>
                </div>
                <p>
                  Lấy sự an tâm của gia đình và nụ cười của người cao tuổi làm kim chỉ nam. Minh bạch quy trình, chuẩn hóa chuyên môn và trọn vẹn trách nhiệm.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* End How We Work Area */}

      {/* Start Why Choose Us Area */}
      <div className="why-choose-us-area ptb-120">
        <div className="container mw-1685">
          <div className="row gy-2 mb-70" data-cues="slideInUp" data-duration="900">
            <div className="col-lg-4">
              <span className="top-title">TẠI SAO CHỌN CHÚNG TÔI</span>
            </div>
            <div className="col-lg-8">
              <h2 className="main-title ms-auto mw-975">
                Chào Mừng Đến Với CareGiv. Sứ Mệnh Vì Cuộc Sống <span className="word-mark">Tốt Đẹp Hơn</span>
              </h2>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-lg-4" data-cues="slideInUp" data-duration="900">
              <div className="why-choose-us-img">
                <img src="/assets/images/why-choose-us-img.jpg" className="ukiyo" alt="why-choose-us-img" />
              </div>
            </div>

            <div className="col-lg-8">
              <div className="why-choose-us-content" data-cues="slideInUp" data-duration="900">
                <p className="dec">
                  CareGiv cam kết mang đến môi trường chăm sóc an toàn, tận tâm và thấu hiểu. Giúp người cao tuổi tận hưởng tuổi vàng viên mãn, khỏe mạnh và an yên bên con cháu.
                </p>

                <div className="row g-4">
                  <div className="col-md-6">
                    <div className="why-choose-us-single-item">
                      <div className="icon d-flex justify-content-center align-items-center">
                        <img src="/assets/images/icon/why-choose1.png" alt="why-choose" />
                      </div>
                      <h3>Kiểm Tra Sinh Hiệu Miễn Phí</h3>
                      <p>Đội ngũ hộ lý và sinh viên Y Dược được đào tạo bài bản, hỗ trợ đo huyết áp, nhịp tim và chăm sóc tận tình.</p>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="why-choose-us-single-item ms-md-auto left-border">
                      <div className="icon d-flex justify-content-center align-items-center">
                        <img src="/assets/images/icon/why-choose2.png" alt="why-choose" />
                      </div>
                      <h3>Chi Phí Hợp Lý, Minh Bạch</h3>
                      <p>Đa dạng các gói bầu bạn và chăm sóc theo giờ hoặc ca trực linh hoạt, tối ưu chi phí cho mọi gia đình.</p>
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
        style={{ backgroundImage: 'url(/assets/images/testimonial-bg.png)' }}
      >
        <div className="container mw-1685">
          <div className="row g-4">
            <div className="col-xl-4">
              <div className="testimonial-content" data-cues="slideInUp" data-duration="900">
                <span className="top-title mb-3">ĐÁNH GIÁ TỪ GIA ĐÌNH</span>
                <h2 className="main-title mb-3">
                  Khách Hàng Nói Gì Về <span className="word-mark">CareGiv</span>
                </h2>

                <p>
                  Sự an tâm của gia đình và niềm vui của các cụ là thước đo giá trị cao nhất tại CareGiv. Mỗi ca trực hộ lý sinh viên Y Dược đều được giám sát qua Live Care Log, minh bạch lịch trình và được khách hàng đánh giá hài lòng trên 4.8 sao.
                </p>

                <Link to={ROUTES.TESTIMONIALS} className="default-btn mt-4 mt-xl-5">
                  <div className="d-flex align-items-center gap-10">
                    <span>Xem Tất Cả Đánh Giá</span>
                    <img src="/assets/images/right-white.svg" alt="right-white" />
                  </div>
                </Link>
              </div>
            </div>
            <div className="col-xl-8">
              <div className="testimonial-item-wrap position-relative" data-cues="slideInUp" data-duration="900">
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
                            <h3 className="mb-0">Chăm sóc chu đáo như người thân</h3>
                          </div>
                          <p>
                            "Tìm được hộ lý sinh viên Y Dược đồng hành cùng mẹ là quyết định tuyệt vời nhất của gia đình tôi. Các bạn rất kiên nhẫn, lễ phép và biết cách lắng nghe tâm sự của người già. Báo cáo sinh hiệu mỗi ngày giúp tôi rất an tâm khi đi làm xa."
                          </p>

                          <div className="d-flex align-items-center info">
                            <div className="flex-shrink-0">
                              <img src="/assets/images/user4.jpg" className="rounded-circle" alt="user" />
                            </div>
                            <div className="flex-grow-1">
                              <h4>Chị Mai Phương</h4>
                              <span>Gia đình Khách hàng (Quận 7, TP.HCM)</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex-shrink-0 position-relative">
                          <img src="/assets/images/testimonial1.jpg" alt="testimonial" />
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
                            <h3 className="mb-0">Dịch vụ tận tâm và an tâm tuyệt đối</h3>
                          </div>
                          <p>
                            "Bố tôi rất khó tính nhưng từ khi có bạn hộ lý CareGiv đến bầu bạn, nhắc uống thuốc và cùng tập thể dục dưỡng sinh, tinh thần của ông vui vẻ hơn hẳn. Ứng dụng xem nhật ký chăm sóc trực quan, minh bạch."
                          </p>

                          <div className="d-flex align-items-center info">
                            <div className="flex-shrink-0">
                              <img src="/assets/images/user3.jpg" className="rounded-circle" alt="user" />
                            </div>
                            <div className="flex-grow-1">
                              <h4>Anh Hoàng Nam</h4>
                              <span>Gia đình Khách hàng (Bình Thạnh, TP.HCM)</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex-shrink-0 position-relative">
                          <img src="/assets/images/testimonial2.jpg" alt="testimonial" />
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

      {/* Start Team Area */}
      <div className="team-area pt-120">
        <div className="container mw-1685">
          <div className="mb-60 text-center" data-cues="slideInUp" data-duration="900">
            <span className="top-title mb-3">ĐỘI NGŨ CHUYÊN MÔN</span>
            <h2 className="main-title mx-auto">
              Đội Ngũ Chuyên Gia & <span className="word-mark two">Bác Sĩ Cố Vấn</span> Y Tế Tận Tâm
            </h2>
          </div>

          <div className="row g-4" data-cues="slideInUp" data-duration="900">
            <div className="col-xl-3 col-sm-6">
              <div className="team-single-item">
                <Link to={ROUTES.TEAM} className="team-img">
                  <img src="/assets/images/team1.jpg" alt="team" />
                </Link>

                <div className="team-content">
                  <Link to={ROUTES.TEAM} className="text-decoration-none">
                    <h3>BS. Nguyễn Văn An</h3>
                  </Link>
                  <span>Bác sĩ Cố vấn Lão khoa</span>

                  <ul className="p-0 mb-0 list-unstyled d-flex">
                    <li>
                      <a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                        <i className="ti ti-brand-facebook-filled"></i>
                      </a>
                    </li>
                    <li>
                      <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                        <i className="ti ti-brand-instagram"></i>
                      </a>
                    </li>
                    <li>
                      <a href="https://www.x.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                        <i className="ti ti-brand-x"></i>
                      </a>
                    </li>
                    <li>
                      <a href="https://www.linkedin.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                        <i className="ti ti-brand-linkedin"></i>
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
            <div className="col-xl-3 col-sm-6">
              <div className="team-single-item">
                <Link to={ROUTES.TEAM} className="team-img">
                  <img src="/assets/images/team2.jpg" alt="team" />
                </Link>

                <div className="team-content">
                  <Link to={ROUTES.TEAM} className="text-decoration-none">
                    <h3>ThS. Trần Thị Mai</h3>
                  </Link>
                  <span>Trưởng nhóm Điều dưỡng lâm sàng</span>

                  <ul className="p-0 mb-0 list-unstyled d-flex">
                    <li>
                      <a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                        <i className="ti ti-brand-facebook-filled"></i>
                      </a>
                    </li>
                    <li>
                      <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                        <i className="ti ti-brand-instagram"></i>
                      </a>
                    </li>
                    <li>
                      <a href="https://www.x.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                        <i className="ti ti-brand-x"></i>
                      </a>
                    </li>
                    <li>
                      <a href="https://www.linkedin.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                        <i className="ti ti-brand-linkedin"></i>
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
            <div className="col-xl-3 col-sm-6">
              <div className="team-single-item">
                <Link to={ROUTES.TEAM} className="team-img">
                  <img src="/assets/images/team3.jpg" alt="team" />
                </Link>

                <div className="team-content">
                  <Link to={ROUTES.TEAM} className="text-decoration-none">
                    <h3>BS. Lê Hoàng Nam</h3>
                  </Link>
                  <span>Giám đốc Vận hành Chuyên môn</span>

                  <ul className="p-0 mb-0 list-unstyled d-flex">
                    <li>
                      <a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                        <i className="ti ti-brand-facebook-filled"></i>
                      </a>
                    </li>
                    <li>
                      <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                        <i className="ti ti-brand-instagram"></i>
                      </a>
                    </li>
                    <li>
                      <a href="https://www.x.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                        <i className="ti ti-brand-x"></i>
                      </a>
                    </li>
                    <li>
                      <a href="https://www.linkedin.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                        <i className="ti ti-brand-linkedin"></i>
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
            <div className="col-xl-3 col-sm-6">
              <div className="team-single-item">
                <Link to={ROUTES.TEAM} className="team-img">
                  <img src="/assets/images/team4.jpg" alt="team" />
                </Link>

                <div className="team-content">
                  <Link to={ROUTES.TEAM} className="text-decoration-none">
                    <h3>BS.CKI Phạm Thúy Hằng</h3>
                  </Link>
                  <span>Bác sĩ Chuyên khoa Lão</span>

                  <ul className="p-0 mb-0 list-unstyled d-flex">
                    <li>
                      <a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                        <i className="ti ti-brand-facebook-filled"></i>
                      </a>
                    </li>
                    <li>
                      <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                        <i className="ti ti-brand-instagram"></i>
                      </a>
                    </li>
                    <li>
                      <a href="https://www.x.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                        <i className="ti ti-brand-x"></i>
                      </a>
                    </li>
                    <li>
                      <a href="https://www.linkedin.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                        <i className="ti ti-brand-linkedin"></i>
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* End Team Area */}

      {/* Start Marquee Area */}
      <div className="marquee-wrapper monogram-wrap ptb-120">
        <div className="marquee speed-300">
          <span className="monogram">Lịch trực linh hoạt</span>
          <span className="monogram">
            <img src="/assets/images/marquee2.jpg" alt="monogram" />
          </span>
          <span className="monogram">Theo dõi sinh hiệu liên tục</span>
          <span className="monogram">
            <img src="/assets/images/marquee1.jpg" alt="monogram" />
          </span>
          <span className="monogram">Chăm sóc tận tâm tại gia</span>
          <span className="monogram">
            <img src="/assets/images/marquee2.jpg" alt="monogram" />
          </span>
          <span className="monogram">Lịch trực linh hoạt</span>
          <span className="monogram">
            <img src="/assets/images/marquee1.jpg" alt="monogram" />
          </span>
          <span className="monogram">Theo dõi sinh hiệu liên tục</span>
          <span className="monogram">
            <img src="/assets/images/marquee2.jpg" alt="monogram" />
          </span>
          <span className="monogram">Chăm sóc tận tâm tại gia</span>
          <span className="monogram">
            <img src="/assets/images/marquee1.jpg" alt="monogram" />
          </span>
          <span className="monogram">Lịch trực linh hoạt</span>
          <span className="monogram">
            <img src="/assets/images/marquee2.jpg" alt="monogram" />
          </span>
          <span className="monogram">Theo dõi sinh hiệu liên tục</span>
          <span className="monogram">
            <img src="/assets/images/marquee1.jpg" alt="monogram" />
          </span>
          <span className="monogram">Chăm sóc tận tâm tại gia</span>
          <span className="monogram">
            <img src="/assets/images/marquee2.jpg" alt="monogram" />
          </span>
          <span className="monogram">Lịch trực linh hoạt</span>
          <span className="monogram">
            <img src="/assets/images/marquee1.jpg" alt="monogram" />
          </span>
          <span className="monogram">Theo dõi sinh hiệu liên tục</span>
          <span className="monogram">
            <img src="/assets/images/marquee2.jpg" alt="monogram" />
          </span>
          <span className="monogram">Chăm sóc tận tâm tại gia</span>
        </div>
      </div>
      {/* End Marquee Area */}
    </>
  );
}

export default About;
