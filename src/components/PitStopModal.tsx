import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, RefreshCw, SkipForward } from 'lucide-react';
import {
  ACTIONS_BY_TIRE,
  BODY_PARTS_BY_PHASE,
  ChallengePhaseId,
  F1Team,
  FourWheelCombo,
  PHASE_CONFIGS,
  STYLES_BY_PHASE,
  TIRE_COMPOUNDS,
  TIRE_ORDER,
  TireCompoundId,
  getTirePoolForPhase,
  pickRandomFrom,
  rollAllWheels,
} from '../data/challenges';
import { raceAudio } from '../utils/raceAudio';
import { F1Logo } from './F1Logo';

interface PitStopModalProps {
  team: F1Team;
  lap: number;
  phase: ChallengePhaseId;
  onComplete: (combo: FourWheelCombo) => void;
  onSkip: (combo: FourWheelCombo) => void;
}

type WheelKey = keyof FourWheelCombo;

interface WheelCornerMeta {
  key: WheelKey;
  roleLabel: string;
  side: 'left' | 'right';
}

const WHEEL_CORNERS: WheelCornerMeta[] = [
  { key: 'tire', roleLabel: 'Pneumatika', side: 'left' },
  { key: 'action', roleLabel: 'Čo', side: 'right' },
  { key: 'bodyPart', roleLabel: 'Miesto', side: 'left' },
  { key: 'style', roleLabel: 'Štýl', side: 'right' },
];

/** Clean F1 Tire Ring Badge (S / M / H / W) matching Pirelli markings */
const F1TireBadge: React.FC<{ compound: TireCompoundId; size?: 'sm' | 'md' }> = ({
  compound,
  size = 'md',
}) => {
  const meta = TIRE_COMPOUNDS[compound];
  const dim = size === 'sm' ? 'w-5 h-5 text-[10px]' : 'w-6 h-6 text-[11px]';
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-mono-tabular font-extrabold leading-none shrink-0 bg-[#0b0b0e] ${dim}`}
      style={{
        border: `2px solid ${meta.color}`,
        color: meta.color,
      }}
    >
      {meta.code}
    </span>
  );
};

/** Spacious Minimalist Top-Down F1 Silhouette with authentic tire compound markings on all 4 wheels */
const MinimalF1Blueprint: React.FC<{
  carBody: string;
  carTrim: string;
  tireCompound: TireCompoundId;
  spinning: Record<WheelKey, boolean>;
}> = ({ carBody, carTrim, tireCompound, spinning }) => {
  const compoundMeta = TIRE_COMPOUNDS[tireCompound];
  const isWet = tireCompound === 'wet';

  const renderCarWheel = (
    x: number,
    y: number,
    w: number,
    h: number,
    isSpinning: boolean,
  ) => {
    const cx = x + w / 2;
    const cy = y + h / 2;
    return (
      <g>
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={5}
          fill="#0c0c0f"
          stroke={compoundMeta.color}
          strokeWidth={isSpinning ? 2 : 1.5}
          strokeOpacity={isSpinning ? 1 : 0.9}
        />
        {/* Wet tread grooves when Wet compound is fitted */}
        {isWet && (
          <g stroke={compoundMeta.color} strokeWidth={0.9} strokeOpacity={0.35}>
            <line x1={x + 3} y1={y + 6} x2={x + w - 3} y2={y + 9} />
            <line x1={x + 3} y1={y + h - 9} x2={x + w - 3} y2={y + h - 6} />
          </g>
        )}
        {/* Tire compound code badge right on each tire */}
        <circle
          cx={cx}
          cy={cy}
          r={6.2}
          fill="#050506"
          stroke={compoundMeta.color}
          strokeWidth={1.3}
        />
        <text
          x={cx}
          y={cy + 3.2}
          textAnchor="middle"
          fill={compoundMeta.color}
          fontSize="8.5"
          fontWeight="800"
          fontFamily='"JetBrains Mono", monospace'
        >
          {compoundMeta.code}
        </text>
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 130 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full"
      aria-hidden="true"
    >
      {/* Clean Front Wing Blade */}
      <path d="M22 26 L108 26 L104 36 L26 36 Z" fill="#18181c" />

      {/* Minimalist Axles */}
      <line x1="25" y1="68" x2="105" y2="68" stroke="#27272a" strokeWidth="2.2" />
      <line x1="25" y1="196" x2="105" y2="196" stroke="#27272a" strokeWidth="2.2" />

      {/* 4 Corner Wheels with active F1 Tire Compound Markings */}
      {renderCarWheel(6, 48, 21, 40, spinning.tire)}
      {renderCarWheel(103, 48, 21, 40, spinning.action)}
      {renderCarWheel(4, 174, 23, 44, spinning.bodyPart)}
      {renderCarWheel(103, 174, 23, 44, spinning.style)}

      {/* Sleek F1 Monocoque */}
      <path
        d="M60 12 L70 12 L74 88 C86 99, 88 134, 82 180 L73 210 L57 210 L48 180 C42 134, 44 99, 56 88 Z"
        fill={carBody}
      />

      {/* Team Nose Accent */}
      <line
        x1="65"
        y1="24"
        x2="65"
        y2="54"
        stroke={carTrim}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />

      {/* Minimal Cockpit & Halo */}
      <ellipse cx="65" cy="126" rx="7" ry="14" fill="#09090b" />
      <path
        d="M58 130 C57 112, 62 103, 65 102 C68 103, 73 112, 72 130"
        stroke="#18181b"
        strokeWidth="2.6"
        fill="none"
      />

      {/* Clean Rear Wing */}
      <rect x="33" y="224" width="64" height="14" rx="3" fill="#18181c" />
      <rect x="62" y="241" width="6" height="3" rx="1" fill="#E10600" />
    </svg>
  );
};

export const PitStopModal: React.FC<PitStopModalProps> = ({
  team,
  lap,
  phase,
  onComplete,
  onSkip,
}) => {
  const phaseCfg = PHASE_CONFIGS[phase];
  const durationSec = phaseCfg.durationSec;

  const [combo, setCombo] = useState<FourWheelCombo>(() => rollAllWheels(phase));
  const [spinningWheels, setSpinningWheels] = useState<Record<WheelKey, boolean>>({
    tire: true,
    action: true,
    bodyPart: true,
    style: true,
  });
  const [remainingSec, setRemainingSec] = useState<number>(durationSec);

  const donePlayedRef = useRef(false);
  const spinIntervalsRef = useRef<number[]>([]);
  const lockTimeoutsRef = useRef<number[]>([]);
  const spinningRef = useRef(spinningWheels);
  spinningRef.current = spinningWheels;

  const clearSpinTimers = useCallback(() => {
    spinIntervalsRef.current.forEach((id) => window.clearInterval(id));
    lockTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
    spinIntervalsRef.current = [];
    lockTimeoutsRef.current = [];
  }, []);

  const triggerAllSpin = useCallback(
    (previous?: FourWheelCombo) => {
      clearSpinTimers();
      const target = rollAllWheels(phase, previous);

      setSpinningWheels({
        tire: true,
        action: true,
        bodyPart: true,
        style: true,
      });

      const cycleId = window.setInterval(() => {
        setCombo((curr) => {
          const nextTire = spinningRef.current.tire
            ? pickRandomFrom(TIRE_ORDER)
            : curr.tire;
          return {
            tire: nextTire,
            action: spinningRef.current.action
              ? pickRandomFrom(ACTIONS_BY_TIRE[nextTire])
              : curr.action,
            bodyPart: spinningRef.current.bodyPart
              ? pickRandomFrom(BODY_PARTS_BY_PHASE[phase])
              : curr.bodyPart,
            style: spinningRef.current.style
              ? pickRandomFrom(STYLES_BY_PHASE[phase])
              : curr.style,
          };
        });
      }, 65);
      spinIntervalsRef.current.push(cycleId);

      // Lock 1st wheel (Pneumatika) first, then Čo, Miesto, Štýl
      const lockDelays = [320, 580, 840, 1100];
      WHEEL_CORNERS.forEach((meta, idx) => {
        const tId = window.setTimeout(() => {
          setCombo((curr) => ({ ...curr, [meta.key]: target[meta.key] }));
          setSpinningWheels((prev) => ({ ...prev, [meta.key]: false }));
          raceAudio.playWheelLock(idx);

          if (idx === WHEEL_CORNERS.length - 1) {
            window.clearInterval(cycleId);
          }
        }, lockDelays[idx]);
        lockTimeoutsRef.current.push(tId);
      });
    },
    [clearSpinTimers, phase],
  );

  const spinSingleWheel = (key: WheelKey, idx: number) => {
    if (spinningWheels[key]) return;

    setSpinningWheels((prev) => ({ ...prev, [key]: true }));

    if (key === 'tire') {
      const tirePool = getTirePoolForPhase(phase);
      const nextTire = pickRandomFrom(tirePool, combo.tire);
      const matchingAction = pickRandomFrom(ACTIONS_BY_TIRE[nextTire], combo.action);

      const iv = window.setInterval(() => {
        const tempTire = pickRandomFrom(tirePool);
        setCombo((curr) => ({
          ...curr,
          tire: tempTire,
          action: pickRandomFrom(ACTIONS_BY_TIRE[tempTire]),
        }));
      }, 60);
      spinIntervalsRef.current.push(iv);

      const to = window.setTimeout(() => {
        window.clearInterval(iv);
        setCombo((curr) => ({ ...curr, tire: nextTire, action: matchingAction }));
        setSpinningWheels((prev) => ({ ...prev, tire: false }));
        raceAudio.playWheelLock(idx);
      }, 320);
      lockTimeoutsRef.current.push(to);
      return;
    }

    const poolMap: Record<Exclude<WheelKey, 'tire'>, string[]> = {
      action: ACTIONS_BY_TIRE[combo.tire],
      bodyPart: BODY_PARTS_BY_PHASE[phase],
      style: STYLES_BY_PHASE[phase],
    };
    const nextVal = pickRandomFrom(poolMap[key], combo[key]);

    const iv = window.setInterval(() => {
      setCombo((curr) => ({ ...curr, [key]: pickRandomFrom(poolMap[key]) }));
    }, 60);
    spinIntervalsRef.current.push(iv);

    const to = window.setTimeout(() => {
      window.clearInterval(iv);
      setCombo((curr) => ({ ...curr, [key]: nextVal }));
      setSpinningWheels((prev) => ({ ...prev, [key]: false }));
      raceAudio.playWheelLock(idx);
    }, 320);
    lockTimeoutsRef.current.push(to);
  };

  useEffect(() => {
    triggerAllSpin();
    return () => clearSpinTimers();
  }, [lap, triggerAllSpin, clearSpinTimers]);

  const allLocked =
    !spinningWheels.tire &&
    !spinningWheels.action &&
    !spinningWheels.bodyPart &&
    !spinningWheels.style;

  useEffect(() => {
    if (!allLocked) {
      setRemainingSec(durationSec);
      donePlayedRef.current = false;
      return;
    }

    const start = performance.now();
    const interval = window.setInterval(() => {
      const elapsed = (performance.now() - start) / 1000;
      const next = Math.max(0, durationSec - elapsed);
      setRemainingSec(next);
      if (next <= 0 && !donePlayedRef.current) {
        donePlayedRef.current = true;
        raceAudio.playTimerDone();
      }
    }, 80);

    return () => window.clearInterval(interval);
  }, [allLocked, durationSec]);

  const progress = Math.max(0, Math.min(1, remainingSec / durationSec));
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);
  const displaySec = Math.ceil(remainingSec);
  const timerExpired = remainingSec <= 0;
  const activeTire = TIRE_COMPOUNDS[combo.tire];

  const renderCallout = (meta: WheelCornerMeta, idx: number) => {
    const isSpinning = spinningWheels[meta.key];
    const isLeft = meta.side === 'left';

    if (meta.key === 'tire') {
      return (
        <button
          key={meta.key}
          type="button"
          onClick={() => spinSingleWheel('tire', idx)}
          className="flex flex-col justify-center items-end text-right w-full py-3 px-2 rounded-2xl active:bg-white/6 transition-colors min-h-[82px]"
        >
          <span className="text-[11px] font-medium text-neutral-500">
            {meta.roleLabel}
          </span>
          <div
            className={`mt-1.5 flex items-center justify-end gap-2 transition-opacity ${
              isSpinning ? 'opacity-65' : 'opacity-100'
            }`}
          >
            <span className="font-display text-lg font-bold text-white leading-none">
              {activeTire.name}
            </span>
            <F1TireBadge compound={combo.tire} size="md" />
          </div>
          <span className="mt-1 text-[11px] text-neutral-400 leading-tight">
            {activeTire.vibe}
          </span>
        </button>
      );
    }

    const val = combo[meta.key];

    return (
      <button
        key={meta.key}
        type="button"
        onClick={() => spinSingleWheel(meta.key, idx)}
        className={`flex flex-col justify-center w-full py-3 px-2 rounded-2xl active:bg-white/6 transition-colors min-h-[82px] ${
          isLeft ? 'items-end text-right' : 'items-start text-left'
        }`}
      >
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-neutral-500">
          {!isLeft && (
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: activeTire.color }}
            />
          )}
          <span>{meta.roleLabel}</span>
          {isLeft && (
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: activeTire.color }}
            />
          )}
        </div>

        <div
          className={`mt-1.5 font-display text-base font-bold leading-snug transition-opacity ${
            isSpinning ? 'text-neutral-500 opacity-70' : 'text-white opacity-100'
          }`}
        >
          {val}
        </div>
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/95">
      {/* Spacious Mobile Pit Stop Card */}
      <div className="w-full max-w-md h-[94dvh] rounded-t-3xl bg-[#0a0a0c] border-t border-x border-white/10 px-5 pt-4 pb-5 pb-safe shadow-2xl flex flex-col justify-between overflow-hidden" style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom, 20px))', backgroundColor: '#0a0a0c' }}>
        {/* Clean Header: F1 Logo + Team/Pit Stop + Countdown Ring */}
        <div className="flex items-center justify-between w-full pb-3 border-b border-white/8 shrink-0">
          <div className="text-left">
            <F1Logo size="sm" />
            <div className="flex items-center gap-1.5 text-xs text-neutral-400 mt-1.5">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: team.primary }}
              />
              <span className="text-white font-semibold">
                {team.short} · Pit Stop #{lap}
              </span>
              <span aria-hidden="true">·</span>
              <span style={{ color: phaseCfg.accentColor }} className="font-semibold">
                {phaseCfg.name}
              </span>
            </div>
          </div>

          <div className="relative flex items-center justify-center w-[68px] h-[68px] shrink-0">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 72 72">
              <circle
                cx="36"
                cy="36"
                r={radius}
                fill="none"
                stroke="rgba(255, 255, 255, 0.08)"
                strokeWidth="4.5"
              />
              <circle
                cx="36"
                cy="36"
                r={radius}
                fill="none"
                stroke={timerExpired ? '#10b981' : activeTire.color}
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-100 ease-linear"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-tabular text-xl font-bold text-white leading-none">
                {displaySec}
              </span>
              <span className="text-[9px] text-neutral-400 mt-0.5">
                {allLocked ? (timerExpired ? 'Hotovo' : 'sek') : 'Boxy'}
              </span>
            </div>
          </div>
        </div>

        {/* Spacious Center Stage: Large Formula Silhouette + 4 Corner Wheels */}
        <div className="flex-1 min-h-0 w-full flex items-center justify-center py-2">
          <div className="w-full grid grid-cols-[1fr_118px_1fr] items-center gap-1.5 h-full max-h-[320px]">
            {/* Left Side: Wheel 1 (Pneumatika), Wheel 3 (Miesto) */}
            <div className="flex flex-col justify-between h-full py-4">
              {renderCallout(WHEEL_CORNERS[0], 0)}
              {renderCallout(WHEEL_CORNERS[2], 2)}
            </div>

            {/* Center Formula 1 Car with Compound Markings */}
            <div className="h-full max-h-[290px] w-[118px] mx-auto">
              <MinimalF1Blueprint
                carBody={team.carBody}
                carTrim={team.carTrim}
                tireCompound={combo.tire}
                spinning={spinningWheels}
              />
            </div>

            {/* Right Side: Wheel 2 (Čo), Wheel 4 (Štýl) */}
            <div className="flex flex-col justify-between h-full py-4">
              {renderCallout(WHEEL_CORNERS[1], 1)}
              {renderCallout(WHEEL_CORNERS[3], 3)}
            </div>
          </div>
        </div>

        {/* Bottom Summary & Controls */}
        <div className="w-full shrink-0">
          <div className="w-full py-3 border-t border-white/8 text-center">
            <p className="font-display text-[11px] font-medium text-neutral-400 leading-snug [text-wrap:balance]">
              {allLocked
                ? `${activeTire.name} (${activeTire.code}) · ${combo.action} ${combo.bodyPart} · ${combo.style}`
                : 'Mechanici nasadzujú pneumatiky...'}
            </p>
          </div>

          <div className="mt-1 w-full flex flex-col gap-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => triggerAllSpin(combo)}
                className="flex items-center justify-center gap-1.5 h-11 px-3 text-xs font-semibold text-neutral-200 bg-white/5 active:bg-white/12 border border-white/10 rounded-xl transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Roztočiť znova</span>
              </button>

              <button
                type="button"
                onClick={() => onSkip(combo)}
                className="flex items-center justify-center gap-1.5 h-11 px-3 text-xs font-medium text-neutral-400 active:text-white bg-transparent active:bg-white/8 border border-white/8 rounded-xl transition-colors"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Preskočiť</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onComplete(combo)}
              disabled={!allLocked}
              className="flex items-center justify-center gap-2 w-full h-14 px-6 text-base font-bold text-neutral-950 bg-emerald-400 hover:bg-emerald-300 active:scale-[0.98] disabled:opacity-45 rounded-2xl transition-all"
            >
              <Check className="w-5 h-5 stroke-[2.5]" />
              <span>Splnené</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
