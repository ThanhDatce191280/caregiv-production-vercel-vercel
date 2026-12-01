// Migrated from: pricing.html lines 618–767
// HTML->JSX conversion: class -> className, img self-closing, PageBanner shared component, Link for navigation
import React from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import PageBanner from '../../components/shared/PageBanner';
import { useScrollCue } from '../../hooks/useScrollCue';

export function Pricing() {
  useScrollCue();

  return (
    <>
      <PageBanner title="Bảng Giá Dịch Vụ" bgImage="/assets/images/page-bg7.jpg" />

      {/* Start Pricing Area */}
      <div className="pricing-area ptb-120">
        <div className="container mw-1685">
          <div className="mb-70 text-center mt-0" data-cues="slideInUp" data-duration="900">
            <span className="top-title mb-3">BẢNG GIÁ MINH BẠCH</span>
            <h2 className="main-title mw-690 mx-auto">
              Chi Phí Hợp Lý Cho Dịch Vụ Chăm Sóc <span className="word-mark">Người Cao Tuổi</span> Tại Gia
            </h2>
          </div>

          <div className="row g-4 justify-content-center">
            {/* Gói 1: Bầu Bạn & Chăm Sóc Cơ Bản */}
            <div className="col-xl-5 col-md-6">
              <div className="pricing-single-item h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h4>Bầu Bạn & Chăm Sóc Cơ Bản</h4>
                  <span className="save">70.000 đ/h</span>
                </div>
                <h2>
                  280.000 đ/<sub>Ca 4 giờ</sub>
                </h2>
                <p className="text-muted">
                  Dành cho người cao tuổi còn tự chủ, đi lại được hoặc yếu nhẹ. Nhân sự phục vụ: <strong>Sinh viên Y Dược & Hộ lý</strong>.
                </p>
                <Link
                  to={`${ROUTES.CUSTOMER_BOOKING}?package=SERVICE_BASIC_COMPANION`}
                  state={{ preselectedPackage: 'Bầu Bạn & Chăm Sóc Cơ Bản' }}
                  className="default-btn active w-100 mb-4"
                >
                  <div className="d-flex align-items-center gap-10 justify-content-center">
                    <span>Đặt Ca Ngay</span>
                    <img src="/assets/images/right.svg" alt="right" />
                  </div>
                </Link>
                <h5>Dịch vụ bao gồm:</h5>
                <ul className="p-0 m-0 list-unstyled">
                  <li className="d-flex justify-content-between align-items-center mb-2">
                    <span>Trò chuyện, tâm sự & đọc sách báo cùng cụ</span>
                    <i className="ti ti-circle-check-filled text-success"></i>
                  </li>
                  <li className="d-flex justify-content-between align-items-center mb-2">
                    <span>Nhắc nhở uống thuốc đúng cữ & đúng đơn bác sĩ</span>
                    <i className="ti ti-circle-check-filled text-success"></i>
                  </li>
                  <li className="d-flex justify-content-between align-items-center mb-2">
                    <span>Hỗ trợ chuẩn bị bữa ăn & cho cụ dùng bữa kiên nhẫn</span>
                    <i className="ti ti-circle-check-filled text-success"></i>
                  </li>
                  <li className="d-flex justify-content-between align-items-center mb-2">
                    <span>Dìu cụ đi dạo nhẹ nhàng trong sân & vận động khớp</span>
                    <i className="ti ti-circle-check-filled text-success"></i>
                  </li>
                  <li className="d-flex justify-content-between align-items-center mb-2">
                    <span>Đo huyết áp, nhịp tim & chỉ số sinh hiệu cơ bản</span>
                    <i className="ti ti-circle-check-filled text-success"></i>
                  </li>
                </ul>
              </div>
            </div>

            {/* Gói 2: Chăm Sóc Toàn Diện */}
            <div className="col-xl-5 col-md-6">
              <div className="pricing-single-item active h-100 border-primary">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h4 className="text-primary">Chăm Sóc Toàn Diện</h4>
                  <span className="save bg-primary text-white">120.000 đ/h</span>
                </div>
                <h2>
                  480.000 đ/<sub>Ca 4 giờ</sub>
                </h2>
                <p className="text-muted">
                  Dành cho cụ tai biến, liệt giường, ăn sonde, mở khí quản, loét tỳ đè. Nhân sự: <strong>CHỈ Hộ Lý Có Bằng / CCHN</strong> (Cấp 5+).
                </p>
                <Link
                  to={`${ROUTES.CUSTOMER_BOOKING}?package=SERVICE_COMPREHENSIVE_CARE`}
                  state={{ preselectedPackage: 'Chăm Sóc Toàn Diện' }}
                  className="default-btn w-100 mb-4"
                >
                  <div className="d-flex align-items-center gap-10 justify-content-center">
                    <span>Đặt Ca Toàn Diện</span>
                    <img src="/assets/images/right-white.svg" alt="right-white" />
                  </div>
                </Link>
                <h5>Kỹ thuật y tế & Điều dưỡng chuyên sâu:</h5>
                <ul className="p-0 m-0 list-unstyled">
                  <li className="d-flex justify-content-between align-items-center mb-2">
                    <span>Vệ sinh thân thể, tắm gội tại giường cho cụ liệt</span>
                    <i className="ti ti-circle-check-filled text-success"></i>
                  </li>
                  <li className="d-flex justify-content-between align-items-center mb-2">
                    <span>Thay băng, rửa vết thương loét tỳ đè đúng vô khuẩn</span>
                    <i className="ti ti-circle-check-filled text-success"></i>
                  </li>
                  <li className="d-flex justify-content-between align-items-center mb-2">
                    <span>Chăm sóc ống thông sonde dạ dày / mở khí quản</span>
                    <i className="ti ti-circle-check-filled text-success"></i>
                  </li>
                  <li className="d-flex justify-content-between align-items-center mb-2">
                    <span>Tập vật lý trị liệu phục hồi chức năng sau phẫu thuật</span>
                    <i className="ti ti-circle-check-filled text-success"></i>
                  </li>
                  <li className="d-flex justify-content-between align-items-center mb-2">
                    <span>Theo dõi sát sinh hiệu lâm sàng & xử lý SOP khẩn cấp</span>
                    <i className="ti ti-circle-check-filled text-success"></i>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* End Pricing Area */}
    </>
  );
}

export default Pricing;
