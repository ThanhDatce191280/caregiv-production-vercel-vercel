// Migrated from: contact-us.html lines 618–716
// HTML->JSX conversion: class -> className, img/input/iframe self-closing, PageBanner shared component, Link for navigation
import React from 'react';
import PageBanner from '../../components/shared/PageBanner';
import { useScrollCue } from '../../hooks/useScrollCue';

export function Contact() {
  useScrollCue();

  return (
    <>
      <PageBanner title="Liên Hệ & Hỗ Trợ" bgImage="/assets/images/page-bg17.jpg" />

      {/* Start Contact Us Area */}
      <div className="contact-us-area ptb-120">
        <div className="container mw-1685">
          <div className="row g-4 align-items-center" data-cues="slideInUp" data-duration="900">
            <div className="col-lg-6">
              <div className="contact-us-form bg-img border p-4 p-lg-5 rounded-4">
                <h3 className="mt-0">Gửi Yêu Cầu Tư Vấn & Hỗ Trợ</h3>
                <p>Quy trình đặt lịch đơn giản, bảo mật thông tin gia đình và hỗ trợ 24/7</p>

                <form onSubmit={(e) => e.preventDefault()}>
                  <div className="row g-4">
                    <div className="col-lg-6">
                      <input type="text" className="form-control" placeholder="Họ và tên của bạn" />
                    </div>
                    <div className="col-lg-6">
                      <input type="email" className="form-control" placeholder="Địa chỉ email" />
                    </div>
                    <div className="col-lg-6">
                      <input type="tel" className="form-control" placeholder="Số điện thoại liên hệ" />
                    </div>
                    <div className="col-lg-6">
                      <input type="text" className="form-control" placeholder="Chủ đề cần tư vấn (Ca trực / Hộ lý)" />
                    </div>
                    <div className="col-lg-12">
                      <textarea rows="5" className="form-control" placeholder="Mô tả nhu cầu chăm sóc cụ thể..."></textarea>
                    </div>
                    <div className="col-lg-12">
                      <button type="submit" className="default-btn">
                        <span className="d-flex gap-10 align-items-center justify-content-center">
                          <span>Gửi Tin Nhắn</span>
                          <img src="/assets/images/right-white.svg" alt="right-white" />
                        </span>
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="contact-us-content position-relative">
                <span className="top-title mb-2 mt-0">LIÊN HỆ VỚI CHÚNG TÔI</span>
                <h2 className="main-title">
                  Đồng Hành Chăm Sóc <span className="word-mark">Tận Tâm</span> Cho Người Thân Tại Gia
                </h2>
                <p>
                  Dịch vụ Hộ lý chuyên nghiệp và Sinh viên Y Dược CareGiv hỗ trợ sinh hoạt, đo sinh hiệu và bầu bạn trực tiếp tại gia đình người cao tuổi. Chúng tôi mang đến sự an tâm tuyệt đối cho gia đình với quy trình giám sát minh bạch và ký quỹ Escrow an toàn.
                </p>

                <h3>Thời Gian Hoạt Động</h3>

                <ul className="p-0 m-0 list-unstyled">
                  <li>Thứ 2 - Thứ 6: 08:00 - 20:00</li>
                  <li>Thứ 7 - Chủ Nhật & Ngày Lễ: 24/7 (Trực cấp cứu & Hỗ trợ ca)</li>
                  <li className="d-flex align-items-center gap-10 social-link">
                    <span>Mạng xã hội:</span>
                    <a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                      <i className="ti ti-brand-facebook-filled"></i>
                    </a>
                    <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                      <i className="ti ti-brand-instagram"></i>
                    </a>
                    <a href="https://www.twitter.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                      <i className="ti ti-brand-x"></i>
                    </a>
                    <a href="https://www.linkedin.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                      <i className="ti ti-brand-linkedin"></i>
                    </a>
                  </li>
                </ul>

                <img
                  src="/assets/images/star3.png"
                  className="position-absolute bottom-0 end-0 d-none d-lg-inline-block"
                  alt="star3"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* End Contact Us Area */}

      <div className="map-area pb-120">
        <div className="container mw-1685">
          <iframe
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d50449.57493873455!2d-122.46184076624591!3d37.7877328771311!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x808f7fd73b007971%3A0xa19fec8def119326!2sGrowth%20Street%20Partners!5e0!3m2!1sen!2sbd!4v1761036495339!5m2!1sen!2sbd"
            style={{ border: 0, width: '100%', height: '550px', borderRadius: '20px', display: 'block' }}
            allowFullScreen=""
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title="Location Map"
          ></iframe>
        </div>
      </div>
    </>
  );
}

export default Contact;
