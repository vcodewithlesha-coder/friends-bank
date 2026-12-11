import React, { useEffect, useState } from 'react';

interface Burst {
  id: number;
  x: number;
  y: number;
  light: boolean;
}

const RAYS = [
  { angle: 0, curve: 9, dist: 34 },
  { angle: 45, curve: -8, dist: 30 },
  { angle: 90, curve: 9, dist: 34 },
  { angle: 135, curve: -8, dist: 30 },
  { angle: 180, curve: 9, dist: 34 },
  { angle: 225, curve: -8, dist: 30 },
  { angle: 270, curve: 9, dist: 34 },
  { angle: 315, curve: -8, dist: 30 },
];

export const ClickSpark: React.FC = () => {
  const [bursts, setBursts] = useState<Burst[]>([]);

  useEffect(() => {
    let nextId = 1;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const isDark = Boolean(
        target?.closest('.bg-\\[\\#0B231A\\], .bg-\\[\\#0F3124\\], .bg-\\[\\#0A1F17\\]')
      );
      const id = nextId++;
      setBursts((prev) => [...prev.slice(-5), { id, x: e.clientX, y: e.clientY, light: isDark }]);
      setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 520);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      {bursts.map((burst) => {
        const strokeColor = burst.light ? '#A8D08D' : '#19694a';
        return (
          <svg
            key={burst.id}
            width="92"
            height="92"
            viewBox="-46 -46 92 92"
            className="absolute overflow-visible"
            style={{ left: burst.x - 46, top: burst.y - 46 }}
          >
            {RAYS.map((ray, i) => (
              <g key={i} transform={`rotate(${ray.angle})`}>
                <path
                  d={`M 0 -7 Q ${ray.curve} ${-ray.dist * 0.55} 0 ${-ray.dist}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  className="click-spark-arc"
                />
              </g>
            ))}
          </svg>
        );
      })}
    </div>
  );
};
