import React, { useEffect, useRef, useCallback } from 'react';
import gsap from 'gsap';

const Toast = ({ message, type = 'success', index = 0, onClose, onAnimationComplete }) => {
  const toastRef = useRef(null);
  const timelineRef = useRef(null);
  const autoCloseTimerRef = useRef(null);

  const bgColor = type === 'success' ? 'bg-green-600' : type === 'error' ? 'bg-red-600' : 'bg-blue-600';
  const icon = type === 'success' ? 'check_circle' : type === 'error' ? 'error' : 'info';
  
  // Calculate vertical position based on index
  const topPosition = 24 + (index * 80); // 24px base + 80px per notification

  const handleExit = useCallback(() => {
    if (!toastRef.current) return;

    // Clear auto-close timer
    if (autoCloseTimerRef.current) {
      autoCloseTimerRef.current.kill();
    }

    // Exit animation: scale + fade + slide to right
    gsap.to(toastRef.current, {
      x: 100,
      opacity: 0,
      scale: 0.8,
      duration: 0.3,
      ease: 'power2.in',
      onComplete: () => {
        if (onAnimationComplete) {
          onAnimationComplete();
        }
        onClose();
      },
    });
  }, [onClose, onAnimationComplete]);

  // Entrance animation - runs on mount
  useEffect(() => {
    if (!toastRef.current) return;

    // Kill any existing animations
    gsap.killTweensOf(toastRef.current);
    if (timelineRef.current) {
      timelineRef.current.kill();
    }

    // Set initial state
    gsap.set(toastRef.current, {
      x: 100,
      opacity: 0,
      scale: 0.8,
      top: topPosition,
    });

    // Create GSAP timeline for entrance animation
    timelineRef.current = gsap.timeline();

    // Entrance animation: scale + fade + slide from right
    timelineRef.current.to(toastRef.current, {
      x: 0,
      opacity: 1,
      scale: 1,
      duration: 0.4,
      ease: 'back.out(1.7)',
      onComplete: () => {
        // Auto-dismiss after 3 seconds
        autoCloseTimerRef.current = gsap.delayedCall(3, handleExit);
      }
    });

    return () => {
      if (timelineRef.current) {
        timelineRef.current.kill();
      }
      if (autoCloseTimerRef.current) {
        autoCloseTimerRef.current.kill();
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Position animation - runs when index changes
  useEffect(() => {
    if (!toastRef.current) return;

    gsap.to(toastRef.current, {
      top: topPosition,
      duration: 0.3,
      ease: 'power2.out',
    });
  }, [topPosition]);

  return (
    <div
      ref={toastRef}
      className={`fixed right-6 z-50 flex items-center gap-3 ${bgColor} text-white px-6 py-3 rounded-lg shadow-lg max-w-md`}
    >
      <span className="material-symbols-outlined">{icon}</span>
      <p className="text-sm font-medium">{message}</p>
      <button
        onClick={handleExit}
        className="ml-auto hover:bg-white/20 rounded p-1 transition-colors"
      >
        <span className="material-symbols-outlined text-sm">close</span>
      </button>
    </div>
  );
};

export default Toast;
