// Migrated from: causes.html lines 618–800
// HTML->JSX conversion: class -> className, img self-closing, PageBanner shared component, Link for navigation
import React from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import PageBanner from '../../components/shared/PageBanner';
import { useScrollCue } from '../../hooks/useScrollCue';

export function Causes() {
  useScrollCue();

  const causesList = [
    { tag: 'ĐỒNG HÀNH', title: 'Trò Chơi Rèn Luyện Trí Não & Trí Nhớ', img: '/assets/images/case-study8.jpg' },
    { tag: 'VẬN ĐỘNG', title: 'Đi Dạo & Vận Động Nhẹ Nhàng Khớp Gối', img: '/assets/images/case-study9.jpg' },
    { tag: 'TÂM SỰ', title: 'Bầu Bạn, Đọc Sách Báo & Kể Chuyện Cùng Cụ', img: '/assets/images/case-study10.jpg' },
    { tag: 'DINH DƯỠNG', title: 'Hỗ Trợ Dinh Dưỡng & Chế Độ Ăn Dành Riêng', img: '/assets/images/case-study11.jpg' },
    { tag: 'SINH HIỆU', title: 'Kiểm Tra Huyết Áp & Nồng Độ Oxy Định Kỳ', img: '/assets/images/case-study12.jpg' },
    { tag: 'NHẮC THUỐC', title: 'Nhắc Uống Thuốc Chuẩn Giờ Theo Đơn', img: '/assets/images/case-study13.jpg' },
    { tag: 'VỆ SINH', title: 'Hỗ Trợ Vệ Sinh Thân Thể & Thay Bỉm Chu Đáo', img: '/assets/images/case-study14.jpg' },
    { tag: 'PHỤC HỒI', title: 'Xoa Bóp & Bài Tập Phục Hồi Chức Năng', img: '/assets/images/case-study15.jpg' },
    { tag: 'KẾT NỐI', title: 'Gọi Video Thăm Hỏi Cùng Con Cháu Đi Xa', img: '/assets/images/case-study16.jpg' },
    { tag: 'CHĂM SÓC', title: 'Xoay Trở Chống Loét Tỳ Đè Cụ Liệt Giường', img: '/assets/images/case-study17.jpg' },
    { tag: 'GIÁM SÁT', title: 'Cập Nhật Nhật Ký Live Care Log 24/7', img: '/assets/images/case-study18.jpg' },
    { tag: 'YÊU THƯƠNG', title: 'Gắn Kết & Mang Lại Tiếng Cười Tuổi Già', img: '/assets/images/case-study19.jpg' },
  ];

  return (
    <>
      <PageBanner title="Hoạt Động & Dự Án Cộng Đồng" bgImage="/assets/images/page-bg6.jpg" />

      {/* Start Case Study Area */}
      <div className="case-study-area pb-120 pt-80 pt-120">
        <div className="container mw-1685">
          <div className="row g-4">
            {causesList.map((item, index) => (
              <div key={index} className="col-xl-3 col-md-4">
                <Link to={ROUTES.CAUSES} className="case-study-single-item-three d-block position-relative z-1">
                  <img src={item.img} className="img" alt="case-study" />

                  <div className="case-study-content">
                    <span className="counseling">{item.tag}</span>
                    <h3>{item.title}</h3>
                  </div>
                  <span className="read-btn">
                    <img src="/assets/images/right.svg" alt="right" />
                  </span>
                </Link>
              </div>
            ))}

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
      {/* End Case Study Area */}
    </>
  );
}

export default Causes;
