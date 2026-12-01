// Migrated from: services.html lines 618–797
// HTML->JSX conversion: class -> className, img self-closing, PageBanner shared component, Link for navigation
import React from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import PageBanner from '../../components/shared/PageBanner';
import { useLiquidHover } from '../../hooks/useLiquidHover';
import { useScrollCue } from '../../hooks/useScrollCue';

export function Services() {
  useLiquidHover();
  useScrollCue();

  return (
    <>
      <PageBanner title="Dịch Vụ Chăm Sóc Tại Tư Gia" bgImage="/assets/images/page-bg2.jpg" />

      {/* Start Services Area */}
      <div className="services-area ptb-120">
        <div className="container mw-1685">
          <div className="row g-4" data-cues="slideInUp" data-duration="900">
            <div className="col-xl-6">
              <Link to={ROUTES.SERVICES} className="d-sm-flex d-block services-single-item text-decoration-none style-two border">
                <div className="flex-shrink-0 mb-3 mb-sm-0">
                  <div className="icon rounded-circle d-flex justify-content-center align-items-center">
                    <img src="/assets/images/icon/service3.png" alt="service" />
                  </div>
                </div>
                <div className="flex-grow-1">
                  <h3>Chăm Sóc Đồng Hành / Bầu Bạn Tại Nhà (4h)</h3>
                  <p>
                    Dành cho người cao tuổi còn khỏe hoặc tự sinh hoạt được. Trọng tâm vào trò chuyện tâm sự, đọc sách báo,
                    dìu dạo mát, nhắc nhở uống nước và vận động nhẹ, quan sát trông chừng tránh té ngã hoặc đi lạc.
                  </p>
                  <span className="read-more d-flex align-items-center">
                    Xem Chi Tiết
                    <img src="/assets/images/right.svg" alt="right" />
                  </span>
                </div>
              </Link>
            </div>
            <div className="col-xl-6">
              <Link to={ROUTES.SERVICES} className="d-sm-flex d-block services-single-item text-decoration-none style-two border">
                <div className="flex-shrink-0 mb-3 mb-sm-0">
                  <div className="icon rounded-circle d-flex justify-content-center align-items-center">
                    <img src="/assets/images/icon/service1.png" alt="service" />
                  </div>
                </div>
                <div className="flex-grow-1">
                  <h3>Chăm Sóc Sinh Hoạt Toàn Diện & ADLs (4h)</h3>
                  <p>
                    Dành cho cụ già yếu hoặc nằm liệt giường. Bao gồm đo huyết áp sinh hiệu, hỗ trợ vệ sinh thân thể, thay bỉm tã,
                    hỗ trợ ăn uống phòng chống sặc sụa và xoay trở chống loét tỳ đè định kỳ.
                  </p>
                  <span className="read-more d-flex align-items-center">
                    Xem Chi Tiết
                    <img src="/assets/images/right.svg" alt="right" />
                  </span>
                </div>
              </Link>
            </div>
            <div className="col-xl-6">
              <Link to={ROUTES.SERVICES} className="d-sm-flex d-block services-single-item text-decoration-none style-two border">
                <div className="flex-shrink-0 mb-3 mb-sm-0">
                  <div className="icon rounded-circle d-flex justify-content-center align-items-center">
                    <img src="/assets/images/icon/service2.png" alt="service" />
                  </div>
                </div>
                <div className="flex-grow-1">
                  <h3>Số Hóa Đơn Thuốc & Nhắc Thuốc OCR</h3>
                  <p>
                    Hệ thống AI OCR tự động trích xuất thông tin toa thuốc và đồng bộ lịch trình nhắc nhở uống thuốc vào
                    danh sách việc cần làm của hộ lý trong mỗi ca trực.
                  </p>
                  <span className="read-more d-flex align-items-center">
                    Xem Chi Tiết
                    <img src="/assets/images/right.svg" alt="right" />
                  </span>
                </div>
              </Link>
            </div>
            <div className="col-xl-6">
              <Link to={ROUTES.SERVICES} className="d-sm-flex d-block services-single-item text-decoration-none style-two border">
                <div className="flex-shrink-0 mb-3 mb-sm-0">
                  <div className="icon rounded-circle d-flex justify-content-center align-items-center">
                    <img src="/assets/images/icon/service4.png" alt="service" />
                  </div>
                </div>
                <div className="flex-grow-1">
                  <h3>Ghép Đôi Hộ Lý Y Dược (Vibe-Matching)</h3>
                  <p>
                    Thuật toán gợi ý hộ lý sinh viên Y Dược phù hợp nhất dựa trên chuyên ngành đào tạo, giọng nói vùng miền
                    (Bắc - Trung - Nam) và đặc điểm tâm lý, tính cách của cụ.
                  </p>
                  <span className="read-more d-flex align-items-center">
                    Xem Chi Tiết
                    <img src="/assets/images/right.svg" alt="right" />
                  </span>
                </div>
              </Link>
            </div>
            <div className="col-xl-6">
              <Link to={ROUTES.SERVICES} className="d-sm-flex d-block services-single-item text-decoration-none style-two border">
                <div className="flex-shrink-0 mb-3 mb-sm-0">
                  <div className="icon rounded-circle d-flex justify-content-center align-items-center">
                    <img src="/assets/images/icon/service5.png" alt="service" />
                  </div>
                </div>
                <div className="flex-grow-1">
                  <h3>Dịch Vụ Minh Bạch & Nghiệm Thu Trực Tiếp</h3>
                  <p>
                    Gia đình trực tiếp nghiệm thu chất lượng sau khi ca trực kết thúc và thanh toán 100% thù lao trực tiếp cho Hộ lý bằng tiền mặt hoặc quét mã VietQR cá nhân. Hộ lý được xác thực sinh trắc học và cam kết chuẩn y đức.
                  </p>
                  <span className="read-more d-flex align-items-center">
                    Xem Chi Tiết
                    <img src="/assets/images/right.svg" alt="right" />
                  </span>
                </div>
              </Link>
            </div>
            <div className="col-xl-6">
              <Link to={ROUTES.SERVICES} className="d-sm-flex d-block services-single-item text-decoration-none style-two border">
                <div className="flex-shrink-0 mb-3 mb-sm-0">
                  <div className="icon rounded-circle d-flex justify-content-center align-items-center">
                    <img src="/assets/images/icon/service6.png" alt="service" />
                  </div>
                </div>
                <div className="flex-grow-1">
                  <h3>Theo Dõi Sinh Hiệu & Cảnh Báo Lâm Sàng</h3>
                  <p>
                    Đo huyết áp, nhịp tim, đường huyết mao mạch, SpO2 và đồng bộ nhật ký y khoa theo thời gian thực.
                    Cảnh báo tức thời cho gia đình khi có dấu hiệu bất thường.
                  </p>
                  <span className="read-more d-flex align-items-center">
                    Xem Chi Tiết
                    <img src="/assets/images/right.svg" alt="right" />
                  </span>
                </div>
              </Link>
            </div>
            <div className="col-xl-6">
              <Link to={ROUTES.SERVICES} className="d-sm-flex d-block services-single-item text-decoration-none style-two border">
                <div className="flex-shrink-0 mb-3 mb-sm-0">
                  <div className="icon rounded-circle d-flex justify-content-center align-items-center">
                    <img src="/assets/images/icon/service7.png" alt="service" />
                  </div>
                </div>
                <div className="flex-grow-1">
                  <h3>Hỗ Trợ Bữa Ăn & Chống Gian Lận Mâm Cơm</h3>
                  <p>
                    Hỗ trợ cụ ăn uống thong thả, an toàn. Quy trình nghiệm thu mâm cơm nghiêm ngặt với ảnh trước và sau bữa ăn
                    cách nhau tối thiểu 20 phút đảm bảo cụ được chăm sóc chu đáo.
                  </p>
                  <span className="read-more d-flex align-items-center">
                    Xem Chi Tiết
                    <img src="/assets/images/right.svg" alt="right" />
                  </span>
                </div>
              </Link>
            </div>
            <div className="col-xl-6">
              <Link to={ROUTES.SERVICES} className="d-sm-flex d-block services-single-item text-decoration-none style-two border">
                <div className="flex-shrink-0 mb-3 mb-sm-0">
                  <div className="icon rounded-circle d-flex justify-content-center align-items-center">
                    <img src="/assets/images/icon/service8.png" alt="service" />
                  </div>
                </div>
                <div className="flex-grow-1">
                  <h3>Đồng Hành Bầu Bạn & Trị Liệu Tinh Thần</h3>
                  <p>
                    Lắng nghe, chia sẻ ký ức xưa, cùng cụ nghe đài, xem tivi, đọc sách báo giúp cụ giải tỏa căng thẳng,
                    ngăn ngừa cảm giác cô đơn và tăng cường sức khỏe tâm lý.
                  </p>
                  <span className="read-more d-flex align-items-center">
                    Xem Chi Tiết
                    <img src="/assets/images/right.svg" alt="right" />
                  </span>
                </div>
              </Link>
            </div>

            <div className="col-lg-12">
              <div className="pagination-area mt-md-3 mt-lg-4 pt-lg-3 d-flex align-items-center justify-content-center">
                <button className="next page-numbers border-0" type="button" aria-label="Previous page">
                  <i className="ti ti-chevron-left"></i>
                </button>

                <span className="page-numbers border-0 current" aria-current="page">
                  1
                </span>
                <button className="page-numbers border-0" type="button">
                  2
                </button>
                <button className="page-numbers border-0" type="button">
                  3
                </button>

                <button className="next page-numbers border-0" type="button" aria-label="Next page">
                  <i className="ti ti-chevron-right"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* End Services Area */}
    </>
  );
}

export default Services;
