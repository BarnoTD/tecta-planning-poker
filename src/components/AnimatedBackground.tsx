import { useEffect, useRef } from 'react';

const CARD_BACKS = [
  { x: 15, y: 20, delay: 0, duration: 25 },
  { x: 75, y: 15, delay: 5, duration: 30 },
  { x: 85, y: 70, delay: 2, duration: 28 },
  { x: 10, y: 75, delay: 8, duration: 32 },
  { x: 50, y: 10, delay: 3, duration: 26 },
  { x: 20, y: 50, delay: 6, duration: 35 },
];

export default function AnimatedBackground(): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number;
    let time = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      time += 0.005;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const r1 = 0.3 + 0.08 * Math.sin(time);
      const r2 = 0.35 + 0.06 * Math.cos(time * 0.7 + 1);
      const r3 = 0.4 + 0.05 * Math.sin(time * 0.5 + 2);

      const grad1 = ctx.createRadialGradient(cx, cy, 0, cx, cy, canvas.width * r1);
      grad1.addColorStop(0, 'rgba(34, 197, 94, 0.04)');
      grad1.addColorStop(1, 'transparent');
      ctx.fillStyle = grad1;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const grad2 = ctx.createRadialGradient(
        cx + Math.sin(time * 0.3) * 100,
        cy + Math.cos(time * 0.4) * 100,
        0,
        cx + Math.sin(time * 0.3) * 100,
        cy + Math.cos(time * 0.4) * 100,
        canvas.width * r2,
      );
      grad2.addColorStop(0, 'rgba(251, 191, 36, 0.03)');
      grad2.addColorStop(1, 'transparent');
      ctx.fillStyle = grad2;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const grad3 = ctx.createRadialGradient(
        cx + Math.cos(time * 0.5) * 150,
        cy + Math.sin(time * 0.6) * 150,
        0,
        cx + Math.cos(time * 0.5) * 150,
        cy + Math.sin(time * 0.6) * 150,
        canvas.width * r3,
      );
      grad3.addColorStop(0, 'rgba(167, 139, 250, 0.02)');
      grad3.addColorStop(1, 'transparent');
      ctx.fillStyle = grad3;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-0" />
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {CARD_BACKS.map((cb, i) => (
          <div
            key={i}
            className="absolute"
            style={{
              left: `${cb.x}%`,
              top: `${cb.y}%`,
              transform: `rotate(${i * 30}deg)`,
              opacity: 0.3,
            }}
          >
            <div
              className="w-16 h-24 rounded-xl border border-poker-gold/5 bg-gradient-to-br from-poker-card-back/10 to-blue-950/10 flex items-center justify-center"
              style={{ animation: `float-card ${cb.duration}s ease-in-out ${cb.delay}s infinite` }}
            >
              <span className="text-2xl opacity-20 select-none" style={{ color: '#fbbf24' }}>♠</span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
