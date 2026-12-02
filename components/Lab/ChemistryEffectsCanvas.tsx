"use client";

import { useEffect, useRef } from "react";

interface ChemistryEffectsCanvasProps {
  bubbles: boolean;
  steam: boolean;
  intensity: number;
}

interface Particle {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  opacity: number;
  kind: "bubble" | "steam";
}

export function ChemistryEffectsCanvas({
  bubbles,
  steam,
  intensity,
}: ChemistryEffectsCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || (!bubbles && !steam)) return;

    let frameId = 0;
    let width = 0;
    let height = 0;
    const particles: Particle[] = [];

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = bounds.width;
      height = bounds.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const addParticle = (kind: Particle["kind"]) => {
      particles.push({
        x: width * (0.44 + Math.random() * 0.12),
        y: height * 0.55,
        radius: kind === "bubble" ? 1.5 + Math.random() * 4 : 5 + Math.random() * 12,
        speed: kind === "bubble" ? 0.7 + Math.random() * 1.4 : 0.25 + Math.random() * 0.45,
        drift: (Math.random() - 0.5) * (kind === "bubble" ? 0.5 : 1.2),
        opacity: 0.35 + Math.random() * 0.5,
        kind,
      });
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      const spawnChance = Math.min(0.9, 0.12 + intensity * 0.012);
      if (bubbles && Math.random() < spawnChance) addParticle("bubble");
      if (steam && Math.random() < 0.2) addParticle("steam");

      for (let index = particles.length - 1; index >= 0; index -= 1) {
        const particle = particles[index];
        particle.y -= particle.speed;
        particle.x += Math.sin(particle.y / 17) * particle.drift;
        const fade = Math.max(0, 1 - (height * 0.48 - particle.y) / (height * 0.35));
        context.beginPath();
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        if (particle.kind === "bubble") {
          context.fillStyle = `rgba(220, 247, 255, ${particle.opacity * fade})`;
          context.fill();
          context.strokeStyle = `rgba(255,255,255,${particle.opacity * fade})`;
          context.stroke();
        } else {
          context.fillStyle = `rgba(226, 238, 245, ${particle.opacity * fade * 0.35})`;
          context.fill();
        }

        if (fade <= 0 || particle.y < height * 0.1) particles.splice(index, 1);
      }

      frameId = window.requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize);
    frameId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
    };
  }, [bubbles, intensity, steam]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />;
}
