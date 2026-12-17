import { useEffect, useRef } from "react";

interface Snowflake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  driftX: number;
  phase: number;
  opacity: number;
}

export function Snowfall({ enabled }: { enabled: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = document.documentElement.clientWidth || window.innerWidth;
    let height = document.documentElement.clientHeight || window.innerHeight;

    const flakes: Snowflake[] = Array.from({ length: 55 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.2 + Math.random() * 2.4,
      speedY: 0.35 + Math.random() * 0.75,
      driftX: 0.25 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.22 + Math.random() * 0.45,
    }));

    const resize = () => {
      width = document.documentElement.clientWidth || window.innerWidth;
      height = document.documentElement.clientHeight || window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      for (const f of flakes) {
        if (f.x > width) f.x = Math.random() * width;
        if (f.y > height) f.y = Math.random() * height;
      }
    };
    resize();
    window.addEventListener("resize", resize);
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", resize);

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.y += f.speedY;
        f.phase += 0.012;
        f.x += Math.sin(f.phase) * f.driftX;

        if (f.y > height + 6) {
          f.y = -6;
          f.x = Math.random() * width;
        }
        if (f.x > width + 6) f.x = -6;
        if (f.x < -6) f.x = width + 6;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(248, 245, 236, ${f.opacity})`;
        ctx.fill();
      }
      animId = window.requestAnimationFrame(tick);
    };

    animId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      viewport?.removeEventListener("resize", resize);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ transform: "translateZ(0)", willChange: "transform" }}
      className="pointer-events-none select-none fixed inset-0 z-50 block h-full w-full"
    />
  );
}
