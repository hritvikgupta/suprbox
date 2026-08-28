'use client';

import React, { useEffect, useRef, useState } from 'react';
import { TimelineContext, clamp } from './animations';

export default function ScrollStage({
  width = 1920,
  height = 1080,
  duration = 5,
  background = '#111110',
  scrollHeight = '320vh',
  children,
}: {
  width?: number;
  height?: number;
  duration?: number;
  background?: string;
  scrollHeight?: string;
  children: React.ReactNode;
}) {
  const [time, setTime] = useState(0);
  const [scale, setScale] = useState(1);
  const containerRef = useRef<HTMLElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const measure = () => {
      const sticky = stickyRef.current;
      const cw = sticky ? sticky.clientWidth : window.innerWidth;
      const ch = sticky ? sticky.clientHeight : window.innerHeight;
      setScale(Math.min(cw / width, ch / height));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (stickyRef.current) ro.observe(stickyRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [width, height]);

  useEffect(() => {
    const onScroll = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const progress = total > 0 ? clamp(-rect.top / total, 0, 1) : 0;
      setTime(progress * duration);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [duration]);

  return (
    <section
      ref={containerRef}
      style={{
        position: 'relative',
        height: scrollHeight,
        background,
        width: '100%',
        maxWidth: '100%',
      }}
    >
      <div
        ref={stickyRef}
        style={{
          position: 'sticky',
          top: 0,
          height: '100vh',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background,
        }}
      >
        <div
          style={{
            width,
            height,
            position: 'relative',
            transform: `scale(${scale})`,
            transformOrigin: 'center',
            background,
            flexShrink: 0,
          }}
        >
          <TimelineContext.Provider value={{ time, duration, playing: false }}>
            {children}
          </TimelineContext.Provider>
        </div>
      </div>
    </section>
  );
}
