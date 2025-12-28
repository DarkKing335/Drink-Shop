import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

// Fade in animation hook
export const useFadeIn = (duration = 0.6, delay = 0) => {
  const elementRef = useRef(null);

  useEffect(() => {
    if (elementRef.current) {
      gsap.fromTo(
        elementRef.current,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration, delay, ease: 'power2.out' }
      );
    }
  }, [duration, delay]);

  return elementRef;
};

// Stagger children animation hook
export const useStaggerAnimation = (staggerDelay = 0.1, duration = 0.5) => {
  const containerRef = useRef(null);

  useEffect(() => {
    if (containerRef.current) {
      const children = containerRef.current.children;
      gsap.fromTo(
        children,
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration,
          stagger: staggerDelay,
          ease: 'power2.out'
        }
      );
    }
  }, [staggerDelay, duration]);

  return containerRef;
};

// Slide in from direction hook
export const useSlideIn = (direction = 'left', duration = 0.6, delay = 0) => {
  const elementRef = useRef(null);

  useEffect(() => {
    if (elementRef.current) {
      const fromVars = {
        opacity: 0,
        x: direction === 'left' ? -50 : direction === 'right' ? 50 : 0,
        y: direction === 'top' ? -50 : direction === 'bottom' ? 50 : 0
      };

      gsap.fromTo(
        elementRef.current,
        fromVars,
        { opacity: 1, x: 0, y: 0, duration, delay, ease: 'power2.out' }
      );
    }
  }, [direction, duration, delay]);

  return elementRef;
};

// Scale up animation hook
export const useScaleIn = (duration = 0.5, delay = 0) => {
  const elementRef = useRef(null);

  useEffect(() => {
    if (elementRef.current) {
      gsap.fromTo(
        elementRef.current,
        { opacity: 0, scale: 0.8 },
        { opacity: 1, scale: 1, duration, delay, ease: 'back.out(1.2)' }
      );
    }
  }, [duration, delay]);

  return elementRef;
};
