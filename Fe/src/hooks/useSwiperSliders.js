// Migrated from: custom.js, lines 135–262
import { useEffect } from 'react';
import Swiper from 'swiper';
import { Autoplay, Pagination, EffectFade } from 'swiper/modules';

export function useSwiperSliders(dependency = []) {
  useEffect(() => {
    const swiperInstances = [];

    // Partner Slide
    const partnerEl = document.querySelector('.partner-slide');
    if (partnerEl) {
      const partnerSwiper = new Swiper('.partner-slide', {
        modules: [Autoplay, Pagination],
        slidesPerView: 1,
        spaceBetween: 30,
        centeredSlides: false,
        preventClicks: true,
        loop: false,
        autoHeight: true,
        autoplay: {
          delay: 5000,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        },
        pagination: {
          clickable: true,
        },
        breakpoints: {
          0: { slidesPerView: 2 },
          475: { slidesPerView: 3 },
          768: { slidesPerView: 4 },
          992: { slidesPerView: 5 },
          1200: { slidesPerView: 5 },
          1600: { slidesPerView: 6 },
        },
      });
      swiperInstances.push(partnerSwiper);
    }

    // Testimonial Slide
    const testimonialEl = document.querySelector('.testimonial-slide');
    if (testimonialEl) {
      const testimonialSwiper = new Swiper('.testimonial-slide', {
        modules: [Autoplay, Pagination],
        slidesPerView: 1,
        spaceBetween: 0,
        centeredSlides: false,
        preventClicks: true,
        loop: false,
        autoHeight: true,
        autoplay: {
          delay: 5000,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        },
        pagination: {
          el: '.swiper-pagination-testimonial',
          clickable: true,
        },
      });
      swiperInstances.push(testimonialSwiper);
    }

    // Banner Slide
    const bannerEl = document.querySelector('.banner-slide');
    if (bannerEl) {
      const bannerSwiper = new Swiper('.banner-slide', {
        modules: [Autoplay, Pagination, EffectFade],
        slidesPerView: 1,
        spaceBetween: 0,
        centeredSlides: false,
        preventClicks: true,
        loop: false,
        autoHeight: true,
        effect: 'fade',
        speed: 1000,
        autoplay: {
          delay: 5000,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        },
        pagination: {
          el: '.swiper-pagination-banner',
          clickable: true,
        },
      });
      swiperInstances.push(bannerSwiper);
    }

    // Case Study Slide
    const caseStudyEl = document.querySelector('.case-study-slide');
    if (caseStudyEl) {
      const caseStudySwiper = new Swiper('.case-study-slide', {
        modules: [Autoplay, Pagination],
        slidesPerView: 1,
        spaceBetween: 30,
        centeredSlides: false,
        preventClicks: true,
        loop: false,
        autoHeight: true,
        autoplay: {
          delay: 5000,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        },
        pagination: {
          clickable: true,
          el: '.swiper-pagination-case-study',
        },
        breakpoints: {
          0: { slidesPerView: 1 },
          576: { slidesPerView: 1 },
          768: { slidesPerView: 2 },
          992: { slidesPerView: 3 },
          1200: { slidesPerView: 4 },
        },
      });
      swiperInstances.push(caseStudySwiper);
    }

    return () => {
      swiperInstances.forEach((instance) => {
        if (instance && instance.destroy) {
          instance.destroy(true, true);
        }
      });
    };
  }, dependency);
}
