import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Flag, Heart, Flame, Sparkles, ChevronLeft, RefreshCw, Check, Trophy, RotateCcw, ChevronRight, Gauge, Timer } from 'lucide-react';
import { cards, phaseInfo, Phase, Card } from './data/cards';

type Screen = 'home' | 'racing' | 'pitstop' | 'finish';

const PHASE_ICON: Record<Phase, typeof Flame> = {
  warmup: Flame,
  main: Heart,
  cooldown: Sparkles,
};

const TRACK_POINTS = [
  { x: 20, y: 15 }, { x: 50, y: 10 }, { x: 80, y: 15 },
  { x: 88, y: 30 }, { x: 85, y: 50 }, { x: 80, y: 65 },
  { x: 60, y: 75 }, { x: 40, y: 78 }, { x: 20, y: 70 },
  { x: 12, y: 50 }, { x: 15, y: 30 },
];

function getTrackPosition(progress: number) {
  const total = TRACK_POINTS.length;
  const idx = progress * total;
  const i = Math.floor(idx) % total;
  const next = (i + 1) % total;
  const t = idx - Math.floor(idx);
  return {
    x: TRACK_POINTS[i].x + (TRACK_POINTS[next].x - TRACK_POINTS[i].x) * t,
    y: TRACK_POINTS[i].y + (TRACK_POINTS[next].y - TRACK_POINTS[i].y) * t,
  };
}

function getTrackPath() {
  const pts = TRACK_POINTS;
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i <= pts.length; i++) {
    const curr = pts[i % pts.length];
    const prev = pts[(i - 1) % pts.length];
    const cp1x = prev.x + (curr.x - pts[(i - 2 + pts.length) % pts.length].x) * 0.2;
    const cp1y = prev.y + (curr.y - pts[(i - 2 + pts.length) % pts.length].y) * 0.2;
    const cp2x = curr.x - (pts[(i + 1) % pts.length].x - prev.x) * 0.2;
    const cp2y = curr.y - (pts[(i + 1) % pts.length].y - prev.y) * 0.2;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${curr.x} ${curr.y}`;
  }
  return d;
}

const TOTAL_LAPS = 5;
const LAP_DURATION = 8000;
const PITSTOP_TRIGGER = 0.72;

function pickPhaseForLap(lap: number): Phase {
  if (lap <= 1) return 'warmup';
  if (lap >= TOTAL_LAPS) return 'cooldown';
  return 'main';
}

function getPitDuration(phase: Phase): number {
  if (phase === 'warmup') return 30;
  if (phase === 'main') return 45;
  return 30;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [lap, setLap] = useState(1);
  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [tireWear, setTireWear] = useState(100);
  const [pitstopCard, setPitstopCard] = useState<Card | null>(null);
  const [pitstopTimer, setPitstopTimer] = useState(0);
  const [pitstopDuration, setPitstopDuration] = useState(0);
  const [usedIds, setUsedIds] = useState<Set<string>>(new Set());
  const [completedChallenges, setCompletedChallenges] = useState(0);
  const [isPitStopping, setIsPitStopping] = useState(false);
  const animRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lapRef = useRef(1);
  const isPitStoppingRef = useRef(false);
  const usedIdsRef = useRef<Set<string>>(new Set());
  const pitTriggeredRef = useRef(false);

  // Keep refs in sync
  useEffect(() => { lapRef.current = lap; }, [lap]);
  useEffect(() => { isPitStoppingRef.current = isPitStopping; }, [isPitStopping]);

  const drawCard = (phase: Phase): Card => {
    const used = usedIdsRef.current;
    const available = cards.filter((c) => c.phase === phase && !used.has(c.id));
    let card: Card;
    if (available.length === 0) {
      const all = cards.filter((c) => c.phase === phase);
      card = all[Math.floor(Math.random() * all.length)];
    } else {
      card = available[Math.floor(Math.random() * available.length)];
      usedIdsRef.current = new Set(used).add(card.id);
      setUsedIds(usedIdsRef.current);
    }
    return card;
  };

  const triggerPitstop = () => {
    const phase = pickPhaseForLap(lapRef.current);
    const card = drawCard(phase);
    const duration = getPitDuration(phase);
    setPitstopCard(card);
    setPitstopDuration(duration);
    setPitstopTimer(duration);
    setIsPitStopping(true);
    isPitStoppingRef.current = true;
    setScreen('pitstop');
  };

  // Racing loop - only depends on screen
  useEffect(() => {
    if (screen !== 'racing') return;

    pitTriggeredRef.current = false;
    lastTimeRef.current = 0;

    const animate = (time: number) => {
      if (lastTimeRef.current === 0) {
        lastTimeRef.current = time;
        animRef.current = requestAnimationFrame(animate);
        return;
      }

      const delta = time - lastTimeRef.current;
      lastTimeRef.current = time;

      setProgress((prev) => {
        const newProgress = prev + delta / LAP_DURATION;

        if (prev < PITSTOP_TRIGGER && newProgress >= PITSTOP_TRIGGER && !isPitStoppingRef.current && !pitTriggeredRef.current) {
          pitTriggeredRef.current = true;
          triggerPitstop();
          return PITSTOP_TRIGGER;
        }

        if (newProgress >= 1) {
          if (lapRef.current >= TOTAL_LAPS) {
            setScreen('finish');
            return 1;
          }
          setLap((l) => l + 1);
          setTireWear(100);
          pitTriggeredRef.current = false;
          return 0;
        }

        return newProgress;
      });

      setSpeed(Math.floor(220 + Math.sin(time / 400) * 60 + Math.random() * 20));
      setTireWear((prev) => Math.max(0, prev - delta / LAP_DURATION * 100));
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [screen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pitstop countdown
  useEffect(() => {
    if (screen !== 'pitstop') return;
    timerRef.current = setInterval(() => {
      setPitstopTimer((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [screen]);

  const completePitstop = () => {
    setCompletedChallenges((c) => c + 1);
    setIsPitStopping(false);
    isPitStoppingRef.current = false;
    setTireWear(100);
    if (lapRef.current >= TOTAL_LAPS) { setScreen('finish'); }
    else {
      const nextLap = lapRef.current + 1;
      setLap(nextLap);
      lapRef.current = nextLap;
      setProgress(0);
      setScreen('racing');
    }
  };

  const skipPitstop = () => {
    setIsPitStopping(false);
    isPitStoppingRef.current = false;
    setTireWear(100);
    if (lapRef.current >= TOTAL_LAPS) { setScreen('finish'); }
    else {
      const nextLap = lapRef.current + 1;
      setLap(nextLap);
      lapRef.current = nextLap;
      setProgress(0);
      setScreen('racing');
    }
  };

  const startRace = () => {
    setLap(1); setProgress(0); setSpeed(0); setTireWear(100);
    setUsedIds(new Set()); setCompletedChallenges(0); setIsPitStopping(false);
    lapRef.current = 1;
    isPitStoppingRef.current = false;
    usedIdsRef.current = new Set();
    pitTriggeredRef.current = false;
    setScreen('racing');
  };

  // === HOME ===
  if (screen === 'home') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="min-h-dvh flex flex-col items-center justify-center carbon-bg"
        style={{ padding: '0 24px' }}
      >
        {/* Start lights */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '40px' }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <motion.div
              key={i}
              animate={{ opacity: [0.2, 1, 0.2] }}
              transition={{ duration: 1.5, delay: i * 0.2, repeat: Infinity }}
              style={{
                width: '12px', height: '12px', borderRadius: '50%',
                background: '#e10600',
                boxShadow: '0 0 10px rgba(225, 6, 0, 0.5)',
              }}
            />
          ))}
        </div>

        <p style={{
          fontSize: '10px', fontWeight: 700, textTransform: 'uppercase',
          letterSpacing: '6px', color: '#e10600', marginBottom: '10px',
        }}>
          Private
        </p>

        <h1 style={{
          fontFamily: "'DM Sans', sans-serif", fontSize: '42px', fontWeight: 800,
          color: '#fff', letterSpacing: '-1px', marginBottom: '8px',
        }}>
          PIT STOP
        </h1>

        <p style={{ fontSize: '12px', color: '#555', textAlign: 'center', lineHeight: 1.6, marginBottom: '12px' }}>
          {TOTAL_LAPS} kol. Každé kolo jeden pit stop.
        </p>
        <p style={{ fontSize: '11px', color: '#444', textAlign: 'center', marginBottom: '56px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          Počas pit stopu plníš výzvy <Heart size={12} strokeWidth={1.5} color="#e10600" />
        </p>

        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={startRace}
          className="glow-red"
          style={{
            width: '100%', maxWidth: '300px', height: '56px', borderRadius: '14px',
            border: 'none', background: '#e10600', color: '#fff',
            fontSize: '15px', fontWeight: 700, cursor: 'pointer',
            textTransform: 'uppercase', letterSpacing: '2px',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
          }}
        >
          <Flag size={16} strokeWidth={2} />
          Štart
        </motion.button>

        <div style={{ position: 'absolute', bottom: '36px', textAlign: 'center' }}>
          <p style={{
            fontFamily: "'Pinyon Script', cursive", fontSize: '15px',
            color: '#e10600', opacity: 0.6,
          }}>
            S láskou, tvoja škriatkyňa
          </p>
        </div>
      </motion.div>
    );
  }

  // === RACING ===
  if (screen === 'racing') {
    const carPos = getTrackPosition(progress);

    return (
      <div className="min-h-dvh flex flex-col" style={{ background: '#0a0a0a', padding: '0 20px' }}>
        {/* Top HUD */}
        <div style={{
          paddingTop: 'max(16px, env(safe-area-inset-top, 16px))',
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
          marginBottom: '16px',
        }}>
          <div>
            <div style={{ fontSize: '9px', color: '#555', fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <RotateCcw size={9} strokeWidth={2} /> Kolo
            </div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#fff', lineHeight: 1 }}>
              {lap}<span style={{ color: '#333', fontSize: '16px' }}>/{TOTAL_LAPS}</span>
            </div>
          </div>

          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '9px', color: '#555', fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '4px', justifyContent: 'center' }}>
              <Gauge size={9} strokeWidth={2} /> Speed
            </div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#fff', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
              {speed}<span style={{ color: '#444', fontSize: '11px', marginLeft: '2px' }}>km/h</span>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '9px', color: '#555', fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase' }}>
              Position
            </div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#e10600', lineHeight: 1 }}>
              P1
            </div>
          </div>
        </div>

        {/* Track */}
        <div className="flex-1 flex items-center justify-center" style={{ position: 'relative' }}>
          <svg viewBox="0 0 100 90" style={{ width: '100%', maxWidth: '360px' }}>
            <path d={getTrackPath()} fill="none" stroke="#1a1a1a" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            <path d={getTrackPath()} fill="none" stroke="#111" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            <path d={getTrackPath()} fill="none" stroke="#222" strokeWidth="0.5" strokeLinecap="round" strokeDasharray="2 2" />

            {/* Pit lane marker */}
            <circle cx={TRACK_POINTS[8].x} cy={TRACK_POINTS[8].y} r="2" fill="#e10600" opacity="0.3" />
            <text x={TRACK_POINTS[8].x} y={TRACK_POINTS[8].y - 5} textAnchor="middle" fontSize="3" fill="#e10600" fontWeight="700" opacity="0.5">
              PIT
            </text>

            {/* Start line */}
            <line x1={TRACK_POINTS[0].x - 3} y1={TRACK_POINTS[0].y - 4} x2={TRACK_POINTS[0].x - 3} y2={TRACK_POINTS[0].y + 4} stroke="#333" strokeWidth="0.8" />
            <line x1={TRACK_POINTS[0].x - 2} y1={TRACK_POINTS[0].y - 4} x2={TRACK_POINTS[0].x - 2} y2={TRACK_POINTS[0].y + 4} stroke="#222" strokeWidth="0.8" />

            {/* Car */}
            <motion.g animate={{ x: carPos.x, y: carPos.y }} transition={{ duration: 0.1, ease: 'linear' }}>
              <circle r="3" fill="#e10600" />
              <circle r="2" fill="#ff2800" />
              <circle r="4" fill="none" stroke="#e10600" strokeWidth="0.3" opacity="0.4" />
            </motion.g>
          </svg>
        </div>

        {/* Bottom HUD */}
        <div style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom, 24px))' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '9px', color: '#555', fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Timer size={9} strokeWidth={2} /> Tire Wear
            </span>
            <span style={{
              fontSize: '12px', fontWeight: 700, fontVariantNumeric: 'tabular-nums',
              color: tireWear < 30 ? '#e10600' : tireWear < 60 ? '#ff6b35' : '#00d2be',
            }}>
              {Math.round(tireWear)}%
            </span>
          </div>
          <div style={{ width: '100%', height: '4px', borderRadius: '2px', background: '#1a1a1a', overflow: 'hidden' }}>
            <motion.div
              style={{
                height: '100%', borderRadius: '2px',
                background: tireWear < 30 ? '#e10600' : tireWear < 60 ? '#ff6b35' : '#00d2be',
                width: `${tireWear}%`,
              }}
              transition={{ duration: 0.3 }}
            />
          </div>

          {/* Lap dots */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginTop: '16px' }}>
            {Array.from({ length: TOTAL_LAPS }, (_, i) => (
              <div key={i} style={{
                width: '8px', height: '8px', borderRadius: '50%',
                background: i < lap - 1 ? '#e10600' : i === lap - 1 ? '#ff2800' : '#1a1a1a',
                boxShadow: i === lap - 1 ? '0 0 8px rgba(225, 6, 0, 0.5)' : 'none',
                transition: 'all 0.3s',
              }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // === PIT STOP ===
  if (screen === 'pitstop' && pitstopCard) {
    const phase = pitstopCard.phase;
    const info = phaseInfo[phase];
    const timerPercent = pitstopDuration > 0 ? (pitstopTimer / pitstopDuration) * 100 : 0;
    const isTimerDone = pitstopTimer <= 0;
    const PhaseIcon = PHASE_ICON[phase];

    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="min-h-dvh flex flex-col items-center justify-center"
        style={{ background: '#0a0a0a', padding: '0 24px' }}
      >
        {/* Header */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.3 }}
          style={{ textAlign: 'center', marginBottom: '8px' }}
        >
          <div style={{
            fontSize: '10px', fontWeight: 700, letterSpacing: '4px',
            color: info.color, textTransform: 'uppercase', marginBottom: '4px',
          }}>
            Kolo {lap}/{TOTAL_LAPS}
          </div>
          <h2 style={{ fontSize: '32px', fontWeight: 800, color: '#fff', letterSpacing: '-0.5px' }}>
            PIT STOP
          </h2>
        </motion.div>

        {/* Timer circle */}
        <div style={{ position: 'relative', marginBottom: '28px', marginTop: '20px' }}>
          <svg width="120" height="120" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" fill="none" stroke="#1a1a1a" strokeWidth="4" />
            <circle
              cx="60" cy="60" r="52"
              fill="none"
              stroke={isTimerDone ? '#00d2be' : info.color}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 52}`}
              strokeDashoffset={`${2 * Math.PI * 52 * (1 - timerPercent / 100)}`}
              transform="rotate(-90 60 60)"
              style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.3s' }}
            />
          </svg>
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
          }}>
            {isTimerDone ? (
              <Check size={32} strokeWidth={2.5} color="#00d2be" />
            ) : (
              <>
                <span style={{
                  fontSize: '32px', fontWeight: 800, color: '#fff',
                  fontVariantNumeric: 'tabular-nums', lineHeight: 1,
                }}>
                  {pitstopTimer}
                </span>
                <span style={{ fontSize: '9px', color: '#555', marginTop: '2px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                  sekúnd
                </span>
              </>
            )}
          </div>
        </div>

        {/* Challenge card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className={info.glowClass}
          style={{
            width: '100%', maxWidth: '320px', padding: '32px 24px',
            borderRadius: '20px', background: '#111',
            border: `1px solid ${info.color}18`, textAlign: 'center',
            marginBottom: '36px', position: 'relative',
          }}
        >
          {/* Top accent */}
          <div style={{
            position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)',
            width: '50px', height: '2px',
            background: `linear-gradient(90deg, transparent, ${info.color}, transparent)`,
          }} />

          <PhaseIcon size={24} strokeWidth={1.5} color={info.color} style={{ margin: '0 auto 16px' }} />

          <p style={{
            fontFamily: "'Cormorant Garamond', serif", fontSize: '21px',
            fontWeight: 600, color: '#f0f0f0', lineHeight: 1.5,
          }}>
            {pitstopCard.text}
          </p>

          <div style={{
            marginTop: '20px', fontSize: '9px', color: '#444', fontWeight: 600,
            textTransform: 'uppercase', letterSpacing: '2px',
          }}>
            {info.name}
          </div>
        </motion.div>

        {/* Actions */}
        <div style={{ width: '100%', maxWidth: '320px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={completePitstop}
            style={{
              width: '100%', height: '52px', borderRadius: '14px', border: 'none',
              background: isTimerDone ? '#00d2be' : info.color,
              color: '#fff', fontSize: '14px', fontWeight: 700, cursor: 'pointer',
              textTransform: 'uppercase', letterSpacing: '1px',
              transition: 'background 0.3s',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
            }}
          >
            {isTimerDone ? (
              <><Flag size={15} strokeWidth={2} /> Pokračuj</>
            ) : (
              <><Heart size={15} strokeWidth={2} /> Splnené</>
            )}
          </motion.button>

          <div style={{ display: 'flex', gap: '10px' }}>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                const p = pickPhaseForLap(lap);
                const card = drawCard(p);
                setPitstopCard(card);
                setPitstopTimer(getPitDuration(p));
                setPitstopDuration(getPitDuration(p));
              }}
              style={{
                flex: 1, padding: '14px', borderRadius: '14px',
                border: '1px solid #1a1a1a', background: '#111',
                fontSize: '12px', color: '#666', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
              }}
            >
              <RefreshCw size={13} strokeWidth={1.5} /> Iná výzva
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={skipPitstop}
              style={{
                flex: 1, padding: '14px', borderRadius: '14px',
                border: 'none', background: 'transparent',
                fontSize: '12px', color: '#333', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
              }}
            >
              <ChevronRight size={13} strokeWidth={1.5} /> Preskočiť
            </motion.button>
          </div>
        </div>

        <div style={{ height: 'max(24px, env(safe-area-inset-bottom, 24px))' }} />
      </motion.div>
    );
  }

  // === FINISH ===
  if (screen === 'finish') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="min-h-dvh flex flex-col items-center justify-center checkered"
        style={{ background: '#0a0a0a', padding: '0 24px' }}
      >
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          style={{ textAlign: 'center' }}
        >
          <Trophy size={48} strokeWidth={1.5} color="#e10600" style={{ margin: '0 auto 20px' }} />

          <h2 style={{ fontSize: '28px', fontWeight: 800, color: '#fff', marginBottom: '8px' }}>
            Cieľ!
          </h2>
          <p style={{ fontSize: '13px', color: '#666', marginBottom: '8px' }}>
            Preteky dokončené
          </p>

          <div style={{
            display: 'flex', gap: '24px', justifyContent: 'center',
            marginTop: '24px', marginBottom: '48px',
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#e10600' }}>{TOTAL_LAPS}</div>
              <div style={{ fontSize: '9px', color: '#555', textTransform: 'uppercase', letterSpacing: '1px', marginTop: '2px' }}>Kôl</div>
            </div>
            <div style={{ width: '1px', background: '#1a1a1a' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#00d2be' }}>{completedChallenges}</div>
              <div style={{ fontSize: '9px', color: '#555', textTransform: 'uppercase', letterSpacing: '1px', marginTop: '2px' }}>Výziev</div>
            </div>
            <div style={{ width: '1px', background: '#1a1a1a' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#ff6b35' }}>P1</div>
              <div style={{ fontSize: '9px', color: '#555', textTransform: 'uppercase', letterSpacing: '1px', marginTop: '2px' }}>Pozícia</div>
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={startRace}
            className="glow-red"
            style={{
              width: '100%', maxWidth: '280px', height: '52px', borderRadius: '14px',
              border: 'none', background: '#e10600', color: '#fff',
              fontSize: '14px', fontWeight: 700, cursor: 'pointer',
              textTransform: 'uppercase', letterSpacing: '1px',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
            }}
          >
            <RotateCcw size={15} strokeWidth={2} /> Nový pretek
          </motion.button>

          <div style={{ marginTop: '48px' }}>
            <p style={{
              fontFamily: "'Pinyon Script', cursive", fontSize: '16px',
              color: '#e10600', opacity: 0.6,
            }}>
              S láskou, tvoja škriatkyňa
            </p>
          </div>
        </motion.div>
      </motion.div>
    );
  }

  return null;
}
