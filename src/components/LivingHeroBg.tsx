import React, { useEffect, useRef } from 'react';
import { motion, MotionValue } from 'framer-motion';

interface LivingHeroBgProps {
  src: string;
  bgScale: MotionValue<number>;
  bgY: MotionValue<number>;
}

export const LivingHeroBg: React.FC<LivingHeroBgProps> = ({ src, bgScale, bgY }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    // Subtle sunlit bokeh motes floating gently in the warm light
    const motes = Array.from({ length: 28 }, (_, i) => ({
      x: Math.random() * 1.1,
      y: Math.random(),
      r: 1.2 + Math.random() * 2.8,
      vx: -0.00008 - Math.random() * 0.00014,
      vy: -0.00005 + (Math.random() - 0.5) * 0.0001,
      phase: i * 0.7,
      alpha: 0.14 + Math.random() * 0.28,
    }));

    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, width, height);

      // Soft diagonal warm daylight sunbeams breathing gently from upper-right
      for (let i = 0; i < 3; i++) {
        const sway = Math.sin(t * 0.35 + i * 1.9) * 32;
        const opacity = 0.045 + 0.025 * Math.sin(t * 0.5 + i * 1.4);
        const startX = width * (0.62 + i * 0.14) + sway;
        const grad = ctx.createLinearGradient(startX, 0, startX - width * 0.28, height);
        grad.addColorStop(0, `rgba(245, 240, 224, ${opacity})`);
        grad.addColorStop(0.55, `rgba(168, 208, 141, ${opacity * 0.55})`);
        grad.addColorStop(1, 'rgba(15, 49, 36, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(startX - 55, 0);
        ctx.lineTo(startX + 75, 0);
        ctx.lineTo(startX - width * 0.22 + 120, height);
        ctx.lineTo(startX - width * 0.22 - 110, height);
        ctx.closePath();
        ctx.fill();
      }

      // Floating sunlit dust / bokeh motes
      for (const m of motes) {
        m.x += m.vx;
        m.y += m.vy + Math.sin(t * 0.6 + m.phase) * 0.00006;
        if (m.x < -0.05) m.x = 1.05;
        if (m.y < -0.05) m.y = 1.05;
        if (m.y > 1.05) m.y = -0.05;

        const px = m.x * width;
        const py = m.y * height;
        const pulse = 0.6 + 0.4 * Math.sin(t * 1.1 + m.phase);
        const a = m.alpha * pulse;

        const g = ctx.createRadialGradient(px, py, 0, px, py, m.r * 3.2);
        g.addColorStop(0, `rgba(247, 244, 232, ${a})`);
        g.addColorStop(0.5, `rgba(168, 208, 141, ${a * 0.45})`);
        g.addColorStop(1, 'rgba(168, 208, 141, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, m.r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <motion.div
      style={{ scale: bgScale, y: bgY }}
      className="absolute inset-0 will-change-transform overflow-hidden"
    >
      {/* Seamless slow cinema camera pan & breathing zoom */}
      <motion.img
        src={src}
        alt="Friends Bank Animated Background"
        animate={{
          scale: [1.02, 1.09, 1.02],
          x: ['0%', '-1.6%', '0%'],
          y: ['0%', '-1%', '0%'],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="w-full h-full object-cover object-center opacity-82"
      />
      {/* Live 60fps sunlit god-rays and bokeh atmosphere */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full mix-blend-screen"
      />
    </motion.div>
  );
};
