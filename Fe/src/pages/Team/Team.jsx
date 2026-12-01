// Migrated from: team.html lines 618–1008
// HTML->JSX conversion: class -> className, img self-closing, PageBanner shared component, Link for navigation
import React from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import PageBanner from '../../components/shared/PageBanner';
import { useSwiperSliders } from '../../hooks/useSwiperSliders';
import { useScrollCue } from '../../hooks/useScrollCue';

export function Team() {
  useSwiperSliders();
  useScrollCue();

  const teamMembers = [
    { name: 'BS. Nguyễn Văn An', role: 'Bác sĩ Cố vấn Lão khoa', img: '/assets/images/team1.jpg' },
    { name: 'ThS. Trần Thị Mai', role: 'Trưởng nhóm Điều dưỡng lâm sàng', img: '/assets/images/team2.jpg' },
    { name: 'BS. Lê Hoàng Nam', role: 'Giám đốc Vận hành Chuyên môn', img: '/assets/images/team3.jpg' },
    { name: 'BS.CKI Phạm Thúy Hằng', role: 'Bác sĩ Chuyên khoa Lão', img: '/assets/images/team4.jpg' },
    { name: 'ThS. Đỗ Minh Khang', role: 'Giám đốc Điều hành', img: '/assets/images/team5.jpg' },
    { name: 'DS. Vũ Thanh Tùng', role: 'Phụ trách Dược & Đơn thuốc', img: '/assets/images/team6.jpg' },
    { name: 'CN. Nguyễn Thị Hà', role: 'Điều phối Chăm sóc & Hỗ trợ', img: '/assets/images/team7.jpg' },
    { name: 'PGS.TS Huỳnh Quốc Bảo', role: 'Cố vấn Cấp cao Y Dược', img: '/assets/images/team8.jpg' },
  ];

  return (
    <>
      <PageBanner title="Đội Ngũ Chuyên Môn" bgImage="/assets/images/page-bg9.jpg" />

      {/* Start Team Area */}
      <div className="team-area ptb-120">
        <div className="container mw-1685">
          <div className="row g-4" data-cues="slideInUp" data-duration="900">
            {teamMembers.map((member, index) => (
              <div key={index} className="col-xl-3 col-sm-6">
                <div className="team-single-item">
                  <Link to={ROUTES.TEAM} className="team-img">
                    <img src={member.img} alt="team" />
                  </Link>

                  <div className="team-content">
                    <Link to={ROUTES.TEAM} className="text-decoration-none">
                      <h3>{member.name}</h3>
                    </Link>
                    <span>{member.role}</span>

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
      {/* End Team Area */}

      {/* Start Partner Area */}
      <div
        className="partner-area bg-img ptb-120"
        style={{ backgroundImage: 'url(/assets/images/testimonial-bg.png)' }}
      >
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
    </>
  );
}

export default Team;
