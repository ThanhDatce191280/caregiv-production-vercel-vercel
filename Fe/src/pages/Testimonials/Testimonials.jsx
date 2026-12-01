// Migrated from: testimonials.html lines 618–847
// HTML->JSX conversion: class -> className, img self-closing, PageBanner shared component
import React from 'react';
import PageBanner from '../../components/shared/PageBanner';
import { useScrollCue } from '../../hooks/useScrollCue';

export function Testimonials() {
  useScrollCue();

  const testimonialsList = [
    {
      title: '"Mẹ tôi vui vẻ và hoạt bát hơn rất nhiều."',
      text: '"Mẹ tôi 78 tuổi, ở nhà một mình cả ngày rất buồn. Từ ngày đặt ca bầu bạn 4 tiếng buổi chiều của CareGiv, có bạn sinh viên Y Dược đến trò chuyện, dìu mẹ đi dạo và đo huyết áp, mẹ tươi vui và khỏe khoắn hẳn lên."',
      name: 'Chị Thu Thủy',
      role: 'Khách hàng (Quận 3, TP.HCM)',
      avatar: '/assets/images/user4.jpg',
    },
    {
      title: '"Cực kỳ an tâm với tính năng giám sát trực tuyến."',
      text: '"Tính năng đo sinh hiệu và chụp ảnh mâm cơm trước/sau chuẩn 20 phút rất minh bạch. Dù đang bận họp ở công ty tôi vẫn mở app theo dõi được từng bước chăm sóc bố của bạn hộ lý."',
      name: 'Anh Quốc Dũng',
      role: 'Khách hàng (Quận Bình Thạnh)',
      avatar: '/assets/images/user3.jpg',
    },
    {
      title: '"Kỹ năng điều dưỡng chuyên nghiệp và tận tụy."',
      text: '"Cụ nhà tôi nằm một chỗ sau đợt tai biến cũ. Nhờ bạn điều dưỡng Y Khoa có kỹ thuật xoay trở và vệ sinh chuyên nghiệp, cụ không còn bị loét tỳ đè nữa. Cả nhà rất biết ơn CareGiv!"',
      name: 'Chị Mai Anh',
      role: 'Khách hàng (Quận 7, TP.HCM)',
      avatar: '/assets/images/user4.jpg',
    },
    {
      title: '"Cơ chế ký quỹ Escrow minh bạch và an toàn."',
      text: '"Cơ chế ký quỹ Escrow bảo vệ quyền lợi gia đình rất tốt. Sau khi ca trực kết thúc mình có trọn vẹn 12 giờ để kiểm tra và nghiệm thu hài lòng rồi mới giải ngân thù lao. Rất văn minh!"',
      name: 'Anh Tuấn Kiệt',
      role: 'Khách hàng (Quận 5, TP.HCM)',
      avatar: '/assets/images/user5.jpg',
    },
    {
      title: '"Các cháu hộ lý lễ phép và ấm áp như con cháu."',
      text: '"Các cháu sinh viên Y Dược rất lễ phép, nhẹ nhàng. Cháu đo huyết áp cẩn thận, nhắc bà uống thuốc rồi cùng bà nghe đài, tâm sự chuyện xưa như con cháu ruột thịt trong nhà."',
      name: 'Cụ Bà Nguyễn Thị Mai',
      role: 'Người cao tuổi thụ hưởng (76 tuổi)',
      avatar: '/assets/images/user6.jpg',
    },
    {
      title: '"Giải pháp đồng hành lý tưởng cho người cao tuổi."',
      text: '"Mô hình sinh viên Y Dược đồng hành tại tư gia vừa giúp các em rèn luyện y đức và chuyên môn thực tế, vừa mang lại sự an tâm tuyệt đối cho các gia đình bận rộn."',
      name: 'ThS. BS Trần Minh Đức',
      role: 'Cố vấn Chuyên môn Y tế',
      avatar: '/assets/images/user7.jpg',
    },
  ];

  return (
    <>
      <PageBanner title="Cảm Nhận Gia Đình & Khách Hàng" bgImage="/assets/images/page-bg4.jpg" />

      {/* Start Testimonial Area */}
      <div className="testimonial-area ptb-120">
        <div className="container mw-1685">
          <div className="row g-4" data-cues="slideInUp" data-duration="900">
            {testimonialsList.map((item, index) => (
              <div key={index} className="col-xl-6">
                <div className="testimonial-single-item style-three border">
                  <div className="flex-grow-1 mb-4 mb-lg-0">
                    <div className="d-flex flex-wrap align-items-center star-title">
                      <div className="d-flex gap-6">
                        <i className="ti ti-star-filled"></i>
                        <i className="ti ti-star-filled"></i>
                        <i className="ti ti-star-filled"></i>
                        <i className="ti ti-star-filled"></i>
                        <i className="ti ti-star-filled"></i>
                      </div>
                      <h3 className="mb-0">{item.title}</h3>
                    </div>
                    <p>{item.text}</p>

                    <div className="d-flex justify-content-between align-items-end">
                      <div className="d-flex align-items-center info">
                        <div className="flex-shrink-0">
                          <img src={item.avatar} className="rounded-circle" alt="user" />
                        </div>
                        <div className="flex-grow-1">
                          <h4>{item.name}</h4>
                          <span>{item.role}</span>
                        </div>
                      </div>

                      <img src="/assets/images/quote2.svg" className="rounded-0" alt="quote2" />
                    </div>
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
      {/* End Testimonial Area */}
    </>
  );
}

export default Testimonials;
