import { useEffect } from 'react';

export function useLiquidHover() {
  useEffect(() => {
    const cards = document.querySelectorAll('.services-single-item');
    let activeCard = null;

    const cleanupFns = [];

    cards.forEach((card) => {
      let liquid = card.querySelector('.liquid');
      if (!liquid) {
        liquid = document.createElement('span');
        liquid.classList.add('liquid');
        liquid.style.pointerEvents = 'none';
        card.appendChild(liquid);
      } else {
        liquid.style.pointerEvents = 'none';
      }

      const handleMouseEnter = (e) => {
        if (activeCard && activeCard !== card) {
          activeCard.classList.remove('active');
          const prevLiquid = activeCard.querySelector('.liquid');
          if (prevLiquid) {
            prevLiquid.style.transform = 'scale(0)';
            prevLiquid.style.opacity = '0';
          }
        }

        activeCard = card;
        card.classList.add('active');

        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        liquid.style.left = `${x}px`;
        liquid.style.top = `${y}px`;
        liquid.style.transform = 'scale(80)';
        liquid.style.opacity = '1';
      };

      const handleMouseLeave = () => {
        card.classList.remove('active');
        if (liquid) {
          liquid.style.transform = 'scale(0)';
          liquid.style.opacity = '0';
        }
        if (activeCard === card) {
          activeCard = null;
        }
      };

      card.addEventListener('mouseenter', handleMouseEnter);
      card.addEventListener('mouseleave', handleMouseLeave);
      cleanupFns.push(() => {
        card.removeEventListener('mouseenter', handleMouseEnter);
        card.removeEventListener('mouseleave', handleMouseLeave);
      });
    });

    return () => {
      cleanupFns.forEach((fn) => fn());
    };
  }, []);
}

export default useLiquidHover;
