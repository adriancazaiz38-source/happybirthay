import React, { useMemo, useRef, useEffect } from 'react';
import { motion } from 'motion/react';

interface Petal {
  id: number;
  left: string;
  size: number;
  duration: number;
  delay: number;
  sway: number;
  rotation: number;
  hue: 'pink' | 'lavender' | 'blush';
}

interface FloatingHeart {
  id: number;
  left: string;
  top: string;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
}

interface AmbientBackgroundProps {
  isLetterOpen: boolean;
  isSlowed?: boolean;
}

export const AmbientBackground: React.FC<AmbientBackgroundProps> = ({
  isLetterOpen,
  isSlowed = false,
}) => {
  const particleLayerRef = useRef<HTMLDivElement | null>(null);
  const currentRateRef = useRef<number>(1);

  // Smoothly decelerate/accelerate all background petals & hearts in-place via Web Animations API
  // (zero jumps, zero restarts, silky cinema slow-motion when the heart is tapped)
  useEffect(() => {
    const container = particleLayerRef.current;
    if (!container || typeof container.getAnimations !== 'function') return;

    const targetRate = isSlowed ? 0.36 : 1.0;
    const startRate = currentRateRef.current;
    const startTime = performance.now();
    const durationMs = 900;
    let rafId = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const nextRate = startRate + (targetRate - startRate) * eased;
      currentRateRef.current = nextRate;

      try {
        const anims = container.getAnimations({ subtree: true });
        for (const anim of anims) {
          anim.playbackRate = nextRate;
        }
      } catch {
        // Gracefully ignore if browser restricts playbackRate
      }

      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isSlowed]);

  const petals = useMemo<Petal[]>(() => {
    const hues: Array<'pink' | 'lavender' | 'blush'> = ['pink', 'lavender', 'blush'];
    return Array.from({ length: 22 }, (_, i) => ({
      id: i,
      left: `${(i * 4.7 + 3) % 96}%`,
      size: 11 + (i % 5) * 3,
      duration: 13 + (i % 7) * 2.5,
      delay: -((i * 1.45) % 14),
      sway: (i % 2 === 0 ? 1 : -1) * (24 + (i % 4) * 10),
      rotation: (i * 45) % 360,
      hue: hues[i % hues.length],
    }));
  }, []);

  const ambientHearts = useMemo<FloatingHeart[]>(() => {
    return Array.from({ length: 14 }, (_, i) => ({
      id: i,
      left: `${6 + ((i * 7.1) % 88)}%`,
      top: `${12 + ((i * 13.3) % 76)}%`,
      size: 13 + (i % 4) * 4,
      duration: 5.5 + (i % 5) * 1.4,
      delay: -((i * 0.75) % 5),
      opacity: 0.22 + (i % 3) * 0.1,
    }));
  }, []);

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Deep evening background with soft pink and purple lighting */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#140c1c] via-[#1c1026] to-[#120919]" />

      {/* Soft Pink Ambient Light Halo */}
      <motion.div
        animate={{
          scale: isLetterOpen ? [1, 1.08, 1] : [0.95, 1.03, 0.95],
          opacity: isLetterOpen ? [0.42, 0.52, 0.42] : [0.32, 0.4, 0.32],
        }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-24 left-1/2 -translate-x-1/2 w-[560px] sm:w-[760px] h-[520px] rounded-full blur-[130px]"
        style={{
          background:
            'radial-gradient(circle, rgba(244,114,182,0.45) 0%, rgba(217,70,239,0.22) 55%, transparent 75%)',
        }}
      />

      {/* Soft Purple Ambient Light Halo */}
      <motion.div
        animate={{
          scale: [1, 1.1, 1],
          opacity: isLetterOpen ? [0.35, 0.46, 0.35] : [0.26, 0.34, 0.26],
        }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
        className="absolute bottom-[-120px] left-1/3 -translate-x-1/2 w-[520px] sm:w-[680px] h-[480px] rounded-full blur-[140px]"
        style={{
          background:
            'radial-gradient(circle, rgba(192,132,252,0.42) 0%, rgba(236,72,153,0.18) 60%, transparent 80%)',
        }}
      />

      {/* Warm Rose Rim Glow on Right */}
      <motion.div
        animate={{
          opacity: isLetterOpen ? [0.28, 0.38, 0.28] : [0.18, 0.26, 0.18],
        }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut', delay: 3 }}
        className="absolute top-1/3 right-[-100px] w-[420px] h-[420px] rounded-full blur-[125px]"
        style={{
          background:
            'radial-gradient(circle, rgba(251,113,133,0.34) 0%, rgba(168,85,247,0.18) 65%, transparent 85%)',
        }}
      />

      {/* Decelerating Particle Layer (Drifting Petals + Floating Hearts) */}
      <div
        ref={particleLayerRef}
        className="absolute inset-0 transition-opacity duration-1000"
        style={{ opacity: isSlowed ? 0.72 : 1 }}
      >
        {/* Delicate Flower Petals drifting in the background */}
        {petals.map((petal) => {
          const fillMap = {
            pink: '#fbcfe8',
            lavender: '#e9d5ff',
            blush: '#fecdd3',
          };
          return (
            <div
              key={`petal-${petal.id}`}
              style={
                {
                  left: petal.left,
                  width: petal.size,
                  height: petal.size * 1.35,
                  '--petal-sway': `${petal.sway}px`,
                  '--petal-rot': `${petal.rotation}deg`,
                  animation: `ambientPetalFall ${petal.duration}s linear ${petal.delay}s infinite`,
                } as React.CSSProperties
              }
              className="absolute top-0 will-change-transform"
            >
              <svg
                viewBox="0 0 24 32"
                fill="none"
                className="w-full h-full drop-shadow-[0_2px_6px_rgba(244,114,182,0.25)]"
              >
                <path
                  d="M12 1C6.5 6.5 2 13.5 2 20.5C2 26.8 6.5 31 12 31C17.5 31 22 26.8 22 20.5C22 13.5 17.5 6.5 12 1Z"
                  fill={fillMap[petal.hue]}
                  fillOpacity="0.68"
                />
                <path
                  d="M12 6C12 13 12 21 12 28"
                  stroke="#ffffff"
                  strokeOpacity="0.35"
                  strokeWidth="0.8"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          );
        })}

        {/* Subtle Floating Hearts around the scene */}
        {ambientHearts.map((heart) => (
          <div
            key={`heart-${heart.id}`}
            style={
              {
                left: heart.left,
                top: heart.top,
                width: heart.size,
                height: heart.size,
                '--heart-drift-x': `${heart.id % 2 === 0 ? 8 : -8}px`,
                '--heart-opacity': isLetterOpen
                  ? Math.min(0.65, heart.opacity * 1.35)
                  : heart.opacity,
                animation: `ambientHeartFloat ${heart.duration}s ease-in-out ${heart.delay}s infinite`,
              } as React.CSSProperties
            }
            className="absolute will-change-transform"
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-full h-full text-pink-300/80 drop-shadow-[0_0_8px_rgba(244,114,182,0.45)]"
            >
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </div>
        ))}
      </div>
    </div>
  );
};
