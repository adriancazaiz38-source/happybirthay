/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, Mail, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { AmbientBackground } from './components/AmbientBackground';
import { FloralSprig } from './components/FloralDecor';
import { RealisticEnvelope } from './components/RealisticEnvelope';
import { LetterWrapSequence } from './components/LetterWrapSequence';
import { BloomingRose3D } from './components/BloomingRose3D';
import {
  romanticMusic,
  type MusicPlayerState,
} from './utils/romanticMusic';

// EXACT PERSONAL BIRTHDAY MESSAGE — DO NOT MODIFY A SINGLE CHARACTER
const PERSONAL_MESSAGE_PARAGRAPHS: readonly string[] = [
  'So hello, mylove! Hahaha Happy birthday po! Sorry na agad kasi hindi kita mapupuntahan sa birthday mo. Bawi ako soon lovelove. ❤️',
  'Gusto ko lang sabihin na happy happy birthday, mylove! I wish you all the best. Sana maging masaya ka sa birthday mo and enjoy every moment of your special day. Deserve mo magpahinga, maging masaya, and i treat ang sarili mo.',
  'Wish ko para sayo na sana lagi kang healthy, happy, and safe. At sana wala ka nang masyadong makaaway HAHAHAHAHA.',
  'I love youuu so much, mylove! Happy birthday ulit! Wish you all the best. 😘😘😘😘',
];

type LetterStage =
  | 'sealed'
  | 'opening'
  | 'typing'
  | 'complete'
  | 'heartPulse'
  | 'finale';

interface BurstHeart {
  id: number;
  dx: number;
  dy: number;
  scale: number;
  rotation: number;
  color: string;
}

/**
 * Splits a string into user-perceived grapheme clusters so multi-byte emojis
 * like ❤️ and 😘 never split mid-character during the typewriter animation.
 */
function splitIntoGraphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  // Fallback combining variation selector-16 (\uFE0F) with its base character
  const chars = Array.from(text);
  const clusters: string[] = [];
  for (const ch of chars) {
    if (ch === '\uFE0F' && clusters.length > 0) {
      clusters[clusters.length - 1] += ch;
    } else {
      clusters.push(ch);
    }
  }
  return clusters;
}

export default function App() {
  const [stage, setStage] = useState<LetterStage>('sealed');
  const [showOrigamiWrap, setShowOrigamiWrap] = useState<boolean>(false);
  const [showRoseCanvas, setShowRoseCanvas] = useState<boolean>(false);
  const [typedCount, setTypedCount] = useState<number>(0);
  const [heartBursts, setHeartBursts] = useState<BurstHeart[]>([]);
  const [musicState, setMusicState] = useState<MusicPlayerState>(() =>
    romanticMusic.getState()
  );

  const letterEndRef = useRef<HTMLDivElement | null>(null);
  const burstIdCounter = useRef<number>(1);
  const hasAutoStartedMusic = useRef<boolean>(false);

  // Preload Ngiti Instrumental and attempt smooth fade-in autoplay on load;
  // unlocks cleanly on first tap/interaction anywhere if browser suspended autoplay.
  useEffect(() => {
    romanticMusic.init();
    const unsubscribe = romanticMusic.subscribe(setMusicState);
    romanticMusic.play();

    const startOnFirstGesture = () => {
      if (!hasAutoStartedMusic.current) {
        hasAutoStartedMusic.current = true;
        romanticMusic.play();
      }
    };

    window.addEventListener('pointerdown', startOnFirstGesture, { once: true, passive: true });
    window.addEventListener('keydown', startOnFirstGesture, { once: true });
    return () => {
      unsubscribe();
      window.removeEventListener('pointerdown', startOnFirstGesture);
      window.removeEventListener('keydown', startOnFirstGesture);
    };
  }, []);

  const handleToggleMusic = (e: React.MouseEvent) => {
    e.stopPropagation();
    hasAutoStartedMusic.current = true;
    romanticMusic.togglePlay();
  };

  // Precompute grapheme clusters per paragraph and total count
  const paragraphGraphemes = useMemo(
    () => PERSONAL_MESSAGE_PARAGRAPHS.map((p) => splitIntoGraphemes(p)),
    []
  );

  const totalGraphemes = useMemo(
    () => paragraphGraphemes.reduce((acc, curr) => acc + curr.length, 0),
    [paragraphGraphemes]
  );

  // Phase 1: Tapping the glowing heart pulses softly, fires pink & purple ripples,
  // slows ambient drift, and smoothly leads into Phase 2 (3D letter wrapping)
  const handleHeartWrapAndBloom = useCallback(() => {
    if (stage !== 'complete') return;
    romanticMusic.playHeartSparkle();
    const palette = ['#f43f5e', '#ec4899', '#d946ef', '#c084fc', '#e6c665', '#fb7185'];
    const newParticles: BurstHeart[] = Array.from({ length: 14 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 14 + (Math.random() * 0.25 - 0.125);
      const distance = 60 + Math.random() * 72;
      return {
        id: burstIdCounter.current++,
        dx: Math.cos(angle) * distance,
        dy: Math.sin(angle) * distance - 36,
        scale: 0.72 + Math.random() * 0.55,
        rotation: (Math.random() - 0.5) * 45,
        color: palette[i % palette.length],
      };
    });

    setHeartBursts(newParticles);
    setStage('heartPulse');
  }, [stage]);

  // Handle clicking "READ MY LETTER ♡" — synchronously starts YouTube OST playback from 0:00 intro
  const handleOpenLetter = () => {
    if (stage !== 'sealed') return;
    hasAutoStartedMusic.current = true;
    if (!musicState.isPlaying) {
      romanticMusic.play();
    }
    setTypedCount(0);
    setStage('opening');
  };

  // Transition from multi-stage 3D envelope opening choreography into typewriter reveal
  useEffect(() => {
    if (stage !== 'opening') return;
    const timer = window.setTimeout(() => {
      setStage('typing');
    }, 1450);
    return () => window.clearTimeout(timer);
  }, [stage]);

  // Phase 1 -> Phase 2: After 1-second heart pulse & pink-purple ripples (~920ms),
  // seamlessly begin the 4-edge origami wrap right where the letter sits.
  useEffect(() => {
    if (stage !== 'heartPulse') return;
    const timer = window.setTimeout(() => {
      setShowOrigamiWrap(true);
      setShowRoseCanvas(false);
      setStage('finale');
    }, 920);
    return () => window.clearTimeout(timer);
  }, [stage]);

  // Phase 2 -> Phase 3 Continuous Overlap:
  // Right as the 4-edge origami packet condenses into a dainty center spark (2.18s – 2.58s),
  // mount the 3D tightly closed rosebud cleanly at that exact center with zero blank cut!
  useEffect(() => {
    if (stage !== 'finale') {
      setShowOrigamiWrap(false);
      setShowRoseCanvas(false);
      return;
    }
    const startRoseTimer = window.setTimeout(() => {
      setShowRoseCanvas(true);
    }, 2180);
    const finishWrapTimer = window.setTimeout(() => {
      setShowOrigamiWrap(false);
    }, 2620);
    return () => {
      window.clearTimeout(startRoseTimer);
      window.clearTimeout(finishWrapTimer);
    };
  }, [stage]);

  // Progressive typewriter animation
  useEffect(() => {
    if (stage !== 'typing') return;

    if (typedCount >= totalGraphemes) {
      setStage('complete');
      return;
    }

    // Determine current character for natural pacing (slight pause on punctuation / paragraph end)
    let remaining = typedCount;
    let currentChar = '';
    let isEndOfParagraph = false;

    for (const para of paragraphGraphemes) {
      if (remaining < para.length) {
        currentChar = para[remaining];
        isEndOfParagraph = remaining === para.length - 1;
        break;
      }
      remaining -= para.length;
    }

    let delay = 32;
    if (isEndOfParagraph) {
      delay = 340;
    } else if (currentChar === '.' || currentChar === '!' || currentChar === '?') {
      delay = 150;
    } else if (currentChar === ',') {
      delay = 85;
    }

    const timer = window.setTimeout(() => {
      setTypedCount((prev) => prev + 1);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [stage, typedCount, totalGraphemes, paragraphGraphemes]);

  // Replay typewriter from the start without closing the envelope
  const handleReplayTypewriter = () => {
    setTypedCount(0);
    setStage('typing');
  };

  // Re-seal the letter back inside the blush-pink envelope
  const handleResealEnvelope = () => {
    setTypedCount(0);
    setHeartBursts([]);
    setStage('sealed');
  };

  // Return from the blooming rose directly back to the full readable birthday letter
  const handleReadLetterAgain = () => {
    setHeartBursts([]);
    setTypedCount(totalGraphemes);
    setStage('complete');
  };

  // Compute how many graphemes of each paragraph should be visible right now
  const visibleParagraphs = useMemo(() => {
    let remaining = stage === 'typing' ? typedCount : totalGraphemes;
    return paragraphGraphemes.map((graphemes, index) => {
      const countForPara = Math.max(0, Math.min(remaining, graphemes.length));
      remaining = Math.max(0, remaining - graphemes.length);
      const isCurrentlyTypingHere =
        stage === 'typing' && countForPara > 0 && countForPara < graphemes.length;
      const isWaitingStart =
        stage === 'typing' && index === 0 && typedCount === 0;
      return {
        text: graphemes.slice(0, countForPara).join(''),
        isStarted: countForPara > 0,
        showCaret: isCurrentlyTypingHere || isWaitingStart,
      };
    });
  }, [paragraphGraphemes, typedCount, stage, totalGraphemes]);

  const isLetterVisible = stage === 'typing' || stage === 'complete' || stage === 'heartPulse';
  const isAmbientBright = isLetterVisible || stage === 'finale';
  const isAmbientSlowed = stage === 'heartPulse' || stage === 'finale';

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between overflow-x-hidden px-4 py-6 sm:px-6 sm:py-10">
      {/* Soft Pink & Purple Lighting, Flower Petals, and Floating Hearts */}
      <AmbientBackground isLetterOpen={isAmbientBright} isSlowed={isAmbientSlowed} />

      {/* Clean Minimal Top Controls */}
      <header className="relative z-10 w-full max-w-4xl mx-auto flex flex-wrap items-center justify-end gap-2 pt-1 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {/* Play / Pause Button */}
          <button
            type="button"
            onClick={handleToggleMusic}
            aria-label={musicState.isPlaying ? 'Pause Ngiti instrumental' : 'Play Ngiti instrumental'}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/18 border border-pink-200/25 text-pink-100 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {musicState.isPlaying ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-pink-300" />
                <span>Playing: Ngiti</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-pink-300/70" />
                <span>Play Ngiti</span>
              </>
            )}
          </button>

          {isLetterVisible && (
            <button
              type="button"
              onClick={handleReplayTypewriter}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/8 hover:bg-white/15 border border-pink-200/20 text-pink-100 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 text-pink-300" />
              <span>Replay</span>
            </button>
          )}

          {(isLetterVisible || stage === 'finale') && (
            <button
              type="button"
              onClick={handleResealEnvelope}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/8 hover:bg-white/15 border border-pink-200/20 text-pink-100 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Mail className="w-3.5 h-3.5 text-pink-300" />
              <span>Seal</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Center Stage */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center w-full max-w-3xl mx-auto my-auto py-4">
        <AnimatePresence mode="wait">
          {/* STAGE 1 & 2: SEALED OR OPENING BLUSH-PINK ENVELOPE */}
          {(stage === 'sealed' || stage === 'opening') && (
            <motion.section
              key="envelope-stage"
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 36, scale: 0.95 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="w-full flex flex-col items-center"
            >
              {/* Title Kicker above Envelope */}
              <div className="text-center mb-7 sm:mb-9">
                <p className="text-xs sm:text-sm text-pink-200/75 tracking-widest uppercase mb-2">
                  For Your Special Day
                </p>
                <h1
                  className="font-editorial text-3xl sm:text-5xl font-medium text-pink-50 tracking-tight"
                  style={{ textWrap: 'balance' }}
                >
                  Happy birthday lovelove
                </h1>
              </div>

              {/* Realistic Matte Blush Cotton Envelope with Silk Lining & Molten Gold Seal */}
              <RealisticEnvelope stage={stage} onOpen={handleOpenLetter} />

              {/* Primary CTA Button: "READ MY LETTER ♡" */}
              <div className="mt-8 sm:mt-10 flex flex-col items-center">
                <motion.button
                  type="button"
                  onClick={handleOpenLetter}
                  disabled={stage === 'opening'}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="min-h-[52px] px-8 py-3.5 rounded-2xl font-ui font-semibold text-sm sm:text-base tracking-wide text-[#2a101d] shadow-[0_12px_35px_-6px_rgba(244,114,182,0.55),inset_0_1px_1px_rgba(255,255,255,0.85)] cursor-pointer transition-all whitespace-nowrap shrink-0"
                  style={{
                    background:
                      'linear-gradient(135deg, #fde2eb 0%, #f9b8cd 48%, #f4dc9b 100%)',
                  }}
                >
                  READ MY LETTER ♡
                </motion.button>
                <p className="mt-3 text-xs text-pink-200/60">
                  Tap the wax seal or button to open your birthday letter
                </p>
              </div>
            </motion.section>
          )}

          {/* STAGE 3 & PHASE 1: OPENED LETTER WITH TYPEWRITER REVEAL & PROMINENT GLOWING HEART */}
          {isLetterVisible && (
            <motion.section
              key="letter-stage"
              initial={{ opacity: 0, y: 38, scale: 0.96 }}
              animate={
                stage === 'heartPulse'
                  ? { opacity: 1, y: 0, scale: 0.992 }
                  : { opacity: 1, y: 0, scale: 1 }
              }
              exit={{ opacity: 0, transition: { duration: 0.08 } }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-2xl mx-auto my-2"
            >
              {/* Soft Pink & Purple Backlight Behind the Letter Sheet */}
              <div
                className="absolute -inset-3 sm:-inset-5 rounded-[32px] blur-2xl opacity-60 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(244,114,182,0.32) 0%, rgba(192,132,252,0.28) 50%, rgba(251,113,133,0.3) 100%)',
                }}
              />

              {/* Subtle Floating Hearts Specifically Framing the Opened Letter */}
              <div
                className="absolute -inset-4 sm:-inset-8 pointer-events-none overflow-visible z-20"
                aria-hidden="true"
              >
                {[
                  { left: '-2%', top: '10%', size: 18, delay: 0 },
                  { left: '98%', top: '16%', size: 16, delay: 1.1 },
                  { left: '-3%', top: '54%', size: 15, delay: 2.2 },
                  { left: '99%', top: '65%', size: 19, delay: 0.6 },
                  { left: '6%', top: '92%', size: 16, delay: 1.7 },
                  { left: '92%', top: '88%', size: 17, delay: 2.6 },
                ].map((h, idx) => (
                  <motion.div
                    key={idx}
                    animate={{
                      y: [0, -14, 0],
                      scale: [0.92, 1.1, 0.92],
                      opacity: [0.38, 0.78, 0.38],
                    }}
                    transition={{
                      duration: 4.2 + idx * 0.4,
                      delay: h.delay,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    style={{
                      left: h.left,
                      top: h.top,
                      width: h.size,
                      height: h.size,
                    }}
                    className="absolute text-pink-300 drop-shadow-[0_0_10px_rgba(244,114,182,0.65)]"
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                  </motion.div>
                ))}
              </div>

              {/* Physical Letter Stationery Card */}
              <article className="relative z-10 rounded-2xl sm:rounded-3xl paper-texture text-[#2e1522] shadow-[0_30px_80px_-15px_rgba(0,0,0,0.75),0_0_1px_1px_rgba(244,114,182,0.35)] border border-pink-200/80 px-6 py-8 sm:px-12 sm:py-12 overflow-hidden">
                {/* Inner Champagne-Gold Hairline Frame */}
                <div className="absolute inset-2.5 sm:inset-3.5 rounded-xl sm:rounded-2xl border border-[#e5c378]/45 pointer-events-none" />

                {/* Corner Floral Botanical Accents */}
                <FloralSprig className="w-24 sm:w-32 absolute -top-2 -right-2 opacity-75 pointer-events-none" flip />
                <FloralSprig className="w-24 sm:w-32 absolute -bottom-2 -left-2 opacity-65 pointer-events-none" />

                {/* Letter Header Ornament */}
                <div className="relative flex flex-col items-center text-center mb-6 sm:mb-8 pb-4 border-b border-pink-200/70">
                  <div className="flex items-center gap-2 text-xs tracking-widest uppercase text-rose-800/65 mb-1">
                    <span>Happy Birthday, Mylove</span>
                  </div>
                  <div className="w-10 h-0.5 rounded-full bg-gradient-to-r from-transparent via-[#d4af37]/60 to-transparent mt-1" />
                </div>

                {/* Exact 4-Paragraph Handwritten Message with Progressive Typewriter Reveal */}
                <div
                  className="relative font-handwritten text-[1.45rem] sm:text-[1.72rem] leading-[1.68] sm:leading-[1.74] text-[#351624] space-y-6 sm:space-y-7 tracking-[0.01em]"
                  aria-live="polite"
                >
                  {visibleParagraphs.map((para, index) => (
                    <p
                      key={index}
                      className={`whitespace-pre-wrap break-words transition-opacity duration-300 ${
                        para.isStarted || index === 0 ? 'opacity-100' : 'opacity-0 h-0 overflow-hidden m-0'
                      }`}
                    >
                      <span>{para.text}</span>
                      {para.showCaret && (
                        <span
                          className="inline-block w-[2px] h-[1.15em] align-middle ml-1 bg-rose-500 animate-pulse"
                          aria-hidden="true"
                        />
                      )}
                    </p>
                  ))}
                </div>

                {/* Prominent Glowing Heart Finale underneath the message once typewriter finishes */}
                <div
                  ref={letterEndRef}
                  className="relative mt-8 sm:mt-10 pt-5 flex flex-col items-center justify-center min-h-[124px]"
                >
                  <AnimatePresence>
                    {(stage === 'complete' || stage === 'heartPulse') && (
                      <motion.div
                        key="glowing-heart-container"
                        initial={{ opacity: 0, scale: 0.55, y: 14 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                        className="relative flex flex-col items-center"
                      >
                        {/* Phase 1 Pink & Purple Glowing Ripple Waves on Heart Click */}
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <AnimatePresence>
                            {stage === 'heartPulse' && (
                              <>
                                <motion.span
                                  key="ripple-pink"
                                  initial={{ scale: 0.45, opacity: 0.85 }}
                                  animate={{ scale: 3.4, opacity: 0 }}
                                  exit={{ opacity: 0 }}
                                  transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                                  className="absolute w-20 h-20 rounded-full border-2 border-pink-400/80 shadow-[0_0_24px_rgba(244,114,182,0.65)]"
                                />
                                <motion.span
                                  key="ripple-purple"
                                  initial={{ scale: 0.45, opacity: 0.8 }}
                                  animate={{ scale: 4.1, opacity: 0 }}
                                  exit={{ opacity: 0 }}
                                  transition={{
                                    duration: 0.85,
                                    delay: 0.1,
                                    ease: [0.16, 1, 0.3, 1],
                                  }}
                                  className="absolute w-20 h-20 rounded-full border-2 border-purple-400/75 shadow-[0_0_28px_rgba(192,132,252,0.6)]"
                                />
                              </>
                            )}
                          </AnimatePresence>

                          {/* Interactive Sparkle Hearts on Click */}
                          <AnimatePresence>
                            {heartBursts.map((burst) => (
                              <motion.span
                                key={burst.id}
                                initial={{ x: 0, y: 0, opacity: 1, scale: 0.4, rotate: 0 }}
                                animate={{
                                  x: burst.dx,
                                  y: burst.dy,
                                  opacity: 0,
                                  scale: burst.scale,
                                  rotate: burst.rotation,
                                }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.95, ease: 'easeOut' }}
                                style={{ color: burst.color }}
                                className="absolute"
                              >
                                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                                </svg>
                              </motion.span>
                            ))}
                          </AnimatePresence>
                        </div>

                        {/* Unmistakable Prominent Glowing Heart Trigger */}
                        <motion.button
                          type="button"
                          onClick={handleHeartWrapAndBloom}
                          disabled={stage === 'heartPulse'}
                          whileHover={{ scale: 1.07 }}
                          whileTap={{ scale: 0.93 }}
                          animate={
                            stage === 'heartPulse'
                              ? { scale: [1, 0.91, 1.16, 1.02] }
                              : { scale: 1 }
                          }
                          transition={
                            stage === 'heartPulse'
                              ? { duration: 0.85, ease: [0.22, 1, 0.36, 1] }
                              : { duration: 0.2 }
                          }
                          aria-label="Tap the glowing heart to reveal your blooming birthday flower"
                          className="group relative flex flex-col items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 rounded-2xl px-6 py-3"
                        >
                          {/* Enlarged Heart Orb with Concentric Pulsing Rose & Lavender Rings */}
                          <span className="relative flex items-center justify-center w-[76px] h-[76px] sm:w-[84px] sm:h-[84px]">
                            {/* Expanding Outer Pulse Ring 1 (Rose Pink) */}
                            <motion.span
                              aria-hidden="true"
                              animate={{
                                scale: [0.85, 1.48],
                                opacity: [0.65, 0],
                              }}
                              transition={{
                                duration: 2.1,
                                repeat: Infinity,
                                ease: 'easeOut',
                              }}
                              className="absolute inset-0 rounded-full border-2 border-rose-400/70"
                            />
                            {/* Expanding Outer Pulse Ring 2 (Soft Purple) */}
                            <motion.span
                              aria-hidden="true"
                              animate={{
                                scale: [0.85, 1.55],
                                opacity: [0.55, 0],
                              }}
                              transition={{
                                duration: 2.1,
                                delay: 0.75,
                                repeat: Infinity,
                                ease: 'easeOut',
                              }}
                              className="absolute inset-0 rounded-full border-2 border-purple-400/65"
                            />
                            {/* Soft Glowing Halo Core */}
                            <span
                              aria-hidden="true"
                              className="absolute inset-1.5 rounded-full blur-md"
                              style={{
                                background:
                                  'radial-gradient(circle, rgba(244,63,94,0.42) 0%, rgba(192,132,252,0.3) 65%, transparent 100%)',
                              }}
                            />
                            {/* Tactile Frosted Rose Disc */}
                            <span
                              aria-hidden="true"
                              className="absolute inset-2 rounded-full bg-gradient-to-br from-rose-100 via-pink-100 to-purple-100 border border-rose-300/75 shadow-[0_8px_24px_-4px_rgba(244,63,94,0.45)]"
                            />
                            {/* Large Pulsing Ruby-Rose Glowing Heart */}
                            <motion.svg
                              viewBox="0 0 24 24"
                              fill="currentColor"
                              animate={{
                                scale: [1, 1.15, 1],
                                filter: [
                                  'drop-shadow(0 0 8px rgba(244,63,94,0.65))',
                                  'drop-shadow(0 0 20px rgba(236,72,153,0.95))',
                                  'drop-shadow(0 0 8px rgba(244,63,94,0.65))',
                                ],
                              }}
                              transition={{
                                duration: 1.85,
                                repeat: Infinity,
                                ease: 'easeInOut',
                              }}
                              className="relative w-10 h-10 sm:w-11 sm:h-11 text-rose-500"
                            >
                              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                            </motion.svg>
                          </span>

                          {/* High-Contrast Unmistakable Label */}
                          <span className="mt-3 text-sm sm:text-base font-ui font-semibold tracking-wide text-rose-900 group-hover:text-rose-700 transition-colors whitespace-nowrap">
                            Tap the glowing heart ♡
                          </span>
                          <span
                            aria-hidden="true"
                            className="mt-1 h-[2px] w-24 rounded-full bg-gradient-to-r from-transparent via-rose-400/75 to-transparent"
                          />
                        </motion.button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Option to finish typing immediately while typewriter is running */}
                  {stage === 'typing' && (
                    <button
                      type="button"
                      onClick={() => {
                        setTypedCount(totalGraphemes);
                        setStage('complete');
                      }}
                      className="min-h-[40px] px-3 py-1 text-xs font-ui text-rose-800/70 hover:text-rose-900 transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Show full message</span>
                    </button>
                  )}
                </div>
              </article>
            </motion.section>
          )}

          {/* CONTINUOUS PHASE 2, 3 & 4: 4-EDGE ORIGAMI WRAP OVERLAPPING SEAMLESSLY INTO 3D ROSEBUD BLOOM */}
          {stage === 'finale' && (
            <motion.section
              key="continuous-finale-stage"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.4 } }}
              className="relative w-full max-w-2xl mx-auto flex flex-col items-center justify-center min-h-[480px] sm:min-h-[560px]"
            >
              {/* Underlying Real-Time 3D Rose Canvas — begins emerging right inside the shrinking origami core */}
              {showRoseCanvas && (
                <div className="relative z-10 w-full flex flex-col items-center justify-center">
                  <BloomingRose3D
                    onReadLetterAgain={handleReadLetterAgain}
                    onSparkle={() => romanticMusic.playHeartSparkle()}
                  />
                </div>
              )}

              {/* Foreground 4-Edge 3D Origami Letter Wrap — stays locked at exact center with zero layout shift */}
              {showOrigamiWrap && (
                <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                  <LetterWrapSequence paragraphs={PERSONAL_MESSAGE_PARAGRAPHS} />
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 w-full max-w-4xl mx-auto text-center py-3 text-xs text-pink-200/45">
        <span>Made with love for your birthday ♡</span>
      </footer>
    </div>
  );
}
