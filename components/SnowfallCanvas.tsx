"use client";

import { useEffect, useRef } from "react";

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmplitude: number;
  driftPhase: number;
  driftSpeed: number;
  opacity: number;
  depth: number;
  warmTint: boolean;
}

export function SnowfallCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let animationId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let pointerWind = 0;
    let targetWind = 0;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const flakeCount = width < 768 ? 48 : 88;
    const flakes: Snowflake[] = Array.from({ length: flakeCount }, (_, idx) => {
      const depth = (idx % 3) + 1; // 1 = far, 2 = mid, 3 = near
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius:
          depth === 1
            ? 1.1 + Math.random() * 0.9
            : depth === 2
              ? 1.8 + Math.random() * 1.2
              : 2.6 + Math.random() * 1.6,
        speedY:
          depth === 1
            ? 0.25 + Math.random() * 0.25
            : depth === 2
              ? 0.45 + Math.random() * 0.35
              : 0.75 + Math.random() * 0.5,
        driftAmplitude: 0.2 + Math.random() * 0.45,
        driftPhase: Math.random() * Math.PI * 2,
        driftSpeed: 0.006 + Math.random() * 0.01,
        opacity:
          depth === 1
            ? 0.22 + Math.random() * 0.18
            : depth === 2
              ? 0.35 + Math.random() * 0.25
              : 0.48 + Math.random() * 0.28,
        depth,
        warmTint: idx % 7 === 0,
      };
    });

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = flake.warmTint
          ? `rgba(239, 208, 147, ${flake.opacity})`
          : `rgba(248, 242, 230, ${flake.opacity})`;
        ctx.fill();
      }
    };

    if (prefersReducedMotion) {
      drawStatic();
      window.addEventListener("resize", resize);
      return () => {
        window.removeEventListener("resize", resize);
      };
    }

    const handlePointerMove = (event: PointerEvent) => {
      const normalizedX = (event.clientX / Math.max(width, 1)) * 2 - 1;
      targetWind = normalizedX * 0.45;
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      pointerWind += (targetWind - pointerWind) * 0.03;

      for (const flake of flakes) {
        flake.driftPhase += flake.driftSpeed;
        flake.y += flake.speedY;
        flake.x +=
          Math.sin(flake.driftPhase) * flake.driftAmplitude +
          pointerWind * (flake.depth * 0.42);

        if (flake.y > height + 8) {
          flake.y = -8;
          flake.x = Math.random() * width;
        }
        if (flake.x > width + 8) {
          flake.x = -8;
        } else if (flake.x < -8) {
          flake.x = width + 8;
        }

        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = flake.warmTint
          ? `rgba(239, 208, 147, ${flake.opacity})`
          : `rgba(248, 242, 230, ${flake.opacity})`;
        ctx.fill();
      }

      animationId = window.requestAnimationFrame(tick);
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    animationId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
