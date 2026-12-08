import React, { useEffect, useRef } from 'react';
import { Flag, Volume2, VolumeX } from 'lucide-react';
import { ChallengePhaseId, F1Team, PHASE_CONFIGS, getPhaseForLap } from '../data/challenges';
import { F1Logo } from './F1Logo';

interface CircuitCanvasProps {
  team: F1Team;
  lap: number;
  pausedForPit: boolean;
  pitTriggeredThisLap: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onTelemetryTick: (speedKmh: number, tireWearPct: number) => void;
  onEnterPitStop: () => void;
  onLapCrossed: () => void;
  onEndRace: () => void;
  tireWearPct: number;
  speedKmh: number;
}

interface Vec2 {
  x: number;
  y: number;
}

interface RivalDriver {
  id: string;
  color: string;
  t: number;
  baseSpeed: number;
  wobblePhase: number;
  trail: Vec2[];
}

// Vertical portrait F1 circuit control points:
// t = 0.00 is Start/Finish line at (0.68, 0.83)
// t ≈ 0.86 is Pit Entry at (0.24, 0.83)
const TRACK_CONTROL_POINTS: Vec2[] = [
  { x: 0.68, y: 0.83 }, // 0: Start/Finish Straight
  { x: 0.84, y: 0.78 }, // 1: Turn 1 entry
  { x: 0.86, y: 0.63 }, // 2: Turn 2 exit
  { x: 0.68, y: 0.55 }, // 3: Mid chicane
  { x: 0.84, y: 0.39 }, // 4: Fast right sweeper
  { x: 0.76, y: 0.18 }, // 5: North apex
  { x: 0.48, y: 0.10 }, // 6: Top hairpin
  { x: 0.21, y: 0.18 }, // 7: West kink
  { x: 0.14, y: 0.37 }, // 8: Technical S-bend
  { x: 0.35, y: 0.50 }, // 9: Inner apex
  { x: 0.14, y: 0.67 }, // 10: Southern sweeper
  { x: 0.24, y: 0.83 }, // 11: Pit Entry / Final corner onto main straight
];

const PIT_ENTRY_T = 0.86;
const PIT_REJOIN_T = 0.96;

const INITIAL_RIVALS: Array<{ id: string; color: string; t: number; baseSpeed: number; wobblePhase: number }> = [
  { id: 'P2', color: '#ff8000', t: 0.89, baseSpeed: 0.154, wobblePhase: 0.3 },
  { id: 'P3', color: '#38bdf8', t: 0.81, baseSpeed: 0.151, wobblePhase: 1.4 },
  { id: 'P4', color: '#10b981', t: 0.72, baseSpeed: 0.149, wobblePhase: 2.2 },
  { id: 'P5', color: '#a855f7', t: 0.61, baseSpeed: 0.150, wobblePhase: 3.1 },
  { id: 'P6', color: '#eab308', t: 0.49, baseSpeed: 0.146, wobblePhase: 4.0 },
  { id: 'P7', color: '#ec4899', t: 0.36, baseSpeed: 0.148, wobblePhase: 5.2 },
  { id: 'P8', color: '#94a3b8', t: 0.21, baseSpeed: 0.143, wobblePhase: 0.9 },
];

function catmullRom(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function buildSplineSamples(pts: Vec2[], samplesPerSeg = 32): { points: Vec2[]; curvatures: number[] } {
  const n = pts.length;
  const points: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let s = 0; s < samplesPerSeg; s++) {
      points.push(catmullRom(p0, p1, p2, p3, s / samplesPerSeg));
    }
  }

  const total = points.length;
  const curvatures: number[] = [];
  for (let i = 0; i < total; i++) {
    const a = points[(i - 5 + total) % total];
    const b = points[i];
    const c = points[(i + 5) % total];
    const v1x = b.x - a.x;
    const v1y = b.y - a.y;
    const v2x = c.x - b.x;
    const v2y = c.y - b.y;
    const len1 = Math.hypot(v1x, v1y) || 1;
    const len2 = Math.hypot(v2x, v2y) || 1;
    const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (len1 * len2)));
    curvatures.push(Math.acos(dot));
  }

  return { points, curvatures };
}

const SPLINE = buildSplineSamples(TRACK_CONTROL_POINTS, 32);

function sampleSplineAt(tNorm: number): { pos: Vec2; tangent: Vec2; curvature: number } {
  const n = SPLINE.points.length;
  const wrapped = ((tNorm % 1) + 1) % 1;
  const exact = wrapped * n;
  const i0 = Math.floor(exact) % n;
  const i1 = (i0 + 1) % n;
  const frac = exact - Math.floor(exact);

  const p0 = SPLINE.points[i0];
  const p1 = SPLINE.points[i1];
  const pos = {
    x: p0.x + (p1.x - p0.x) * frac,
    y: p0.y + (p1.y - p0.y) * frac,
  };

  const pPrev = SPLINE.points[(i0 - 1 + n) % n];
  const tx = p1.x - pPrev.x;
  const ty = p1.y - pPrev.y;
  const len = Math.hypot(tx, ty) || 1;
  return { pos, tangent: { x: tx / len, y: ty / len }, curvature: SPLINE.curvatures[i0] };
}

function quadBezier(a: Vec2, ctrl: Vec2, b: Vec2, u: number): Vec2 {
  const inv = 1 - u;
  return {
    x: inv * inv * a.x + 2 * inv * u * ctrl.x + u * u * b.x,
    y: inv * inv * a.y + 2 * inv * u * ctrl.y + u * u * b.y,
  };
}

export const CircuitCanvas: React.FC<CircuitCanvasProps> = ({
  team,
  lap,
  pausedForPit,
  pitTriggeredThisLap,
  muted,
  onToggleMute,
  onTelemetryTick,
  onEnterPitStop,
  onLapCrossed,
  onEndRace,
  tireWearPct,
  speedKmh,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const lapProgressRef = useRef(0);
  const lastLapPropRef = useRef(lap);
  const pausedRef = useRef(pausedForPit);
  const pitTriggeredRef = useRef(pitTriggeredThisLap);
  const teamRef = useRef(team);
  const speedRef = useRef(278);
  const trailRef = useRef<Vec2[]>([]);

  // Pit lane exact geographic state:
  // 'track' -> 'pit_entry' (0..1 into pit box) -> 'in_box' -> 'pit_exit' (0..1 out to rejoin) -> 'track'
  const pitNavStateRef = useRef<'track' | 'pit_entry' | 'in_box' | 'pit_exit'>('track');
  const pitNavProgressRef = useRef(0);
  const prevPausedRef = useRef(pausedForPit);

  const rivalsRef = useRef<RivalDriver[]>(
    INITIAL_RIVALS.map((r) => ({ ...r, trail: [] })),
  );

  pausedRef.current = pausedForPit;
  pitTriggeredRef.current = pitTriggeredThisLap;
  teamRef.current = team;

  // Detect pit stop completion -> transition smoothly from Pit Box out through Pit Exit!
  useEffect(() => {
    if (prevPausedRef.current && !pausedForPit) {
      pitNavStateRef.current = 'pit_exit';
      pitNavProgressRef.current = 0;
    }
    prevPausedRef.current = pausedForPit;
  }, [pausedForPit]);

  // Reset on fresh race start
  useEffect(() => {
    if (lap === 1 && !pitTriggeredThisLap && lastLapPropRef.current !== 1) {
      lapProgressRef.current = 0;
      trailRef.current = [];
      pitNavStateRef.current = 'track';
      pitNavProgressRef.current = 0;
      rivalsRef.current = INITIAL_RIVALS.map((r) => ({ ...r, trail: [] }));
    }
    lastLapPropRef.current = lap;
  }, [lap, pitTriggeredThisLap]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frameId = 0;
    let lastTime = performance.now();
    let lastHudPush = 0;

    const pitEntryPt = sampleSplineAt(PIT_ENTRY_T).pos;
    const pitRejoinPt = sampleSplineAt(PIT_REJOIN_T).pos;
    const pitBoxPt: Vec2 = { x: 0.44, y: 0.92 };
    const pitEntryCtrl: Vec2 = { x: pitEntryPt.x + 0.04, y: 0.92 };
    const pitExitCtrl: Vec2 = { x: pitRejoinPt.x - 0.04, y: 0.92 };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;

      const maxTrackW = Math.min(width - 28, 440);
      const maxTrackH = Math.min(height - 28, 640);
      const offsetX = (width - maxTrackW) / 2;
      const offsetY = (height - maxTrackH) / 2;

      const toPx = (p: Vec2): Vec2 => ({
        x: offsetX + p.x * maxTrackW,
        y: offsetY + p.y * maxTrackH,
      });

      // Advance rival racers continuously around the main circuit (keep racing even during pit)
      const timeSec = now / 1000;
      rivalsRef.current.forEach((rival) => {
        const { curvature } = sampleSplineAt(rival.t);
        const cornerPenalty = Math.max(0.55, 1 - curvature * 1.15);
        const packWave = 1 + Math.sin(timeSec * 1.4 + rival.wobblePhase) * 0.08;
        rival.t = (rival.t + dt * rival.baseSpeed * cornerPenalty * packWave) % 1;
      });

      // Advance Leader (Red Car)
      let leaderPosNorm = sampleSplineAt(lapProgressRef.current).pos;

      if (!pausedRef.current) {
        if (pitNavStateRef.current === 'pit_entry') {
          // Drive smoothly along Pit Entry spline into the Pit Box while decelerating to 0 km/h
          pitNavProgressRef.current = Math.min(1, pitNavProgressRef.current + dt * 1.05);
          const u = pitNavProgressRef.current;
          const eased = 1 - Math.pow(1 - u, 2); // Smooth braking deceleration
          leaderPosNorm = quadBezier(pitEntryPt, pitEntryCtrl, pitBoxPt, eased);
          speedRef.current = Math.round(205 * (1 - eased));

          if (pitNavProgressRef.current >= 1) {
            pitNavStateRef.current = 'in_box';
            speedRef.current = 0;
            onEnterPitStop();
          }
        } else if (pitNavStateRef.current === 'pit_exit') {
          // Accelerate smoothly from Pit Box out of Pit Exit back onto main track at PIT_REJOIN_T
          pitNavProgressRef.current = Math.min(1, pitNavProgressRef.current + dt * 1.15);
          const u = pitNavProgressRef.current;
          const eased = u * u; // Smooth acceleration out of pit lane
          leaderPosNorm = quadBezier(pitBoxPt, pitExitCtrl, pitRejoinPt, eased);
          speedRef.current = Math.round(60 + 210 * eased);

          if (pitNavProgressRef.current >= 1) {
            pitNavStateRef.current = 'track';
            lapProgressRef.current = PIT_REJOIN_T;
          }
        } else {
          // Racing around main circuit
          const { curvature, pos } = sampleSplineAt(lapProgressRef.current);
          leaderPosNorm = pos;
          const targetSpeed = Math.max(152, Math.min(318, 318 - curvature * 330));
          speedRef.current += (targetSpeed - speedRef.current) * Math.min(1, dt * 5);

          const speedFactor = speedRef.current / 245;
          lapProgressRef.current += dt * 0.155 * speedFactor;

          // At exact Pit Entry coordinate (t = 0.86), pull cleanly into Pit Lane!
          if (!pitTriggeredRef.current && lapProgressRef.current >= PIT_ENTRY_T) {
            lapProgressRef.current = PIT_ENTRY_T;
            pitNavStateRef.current = 'pit_entry';
            pitNavProgressRef.current = 0;
          } else if (lapProgressRef.current >= 1.0) {
            lapProgressRef.current -= 1.0;
            onLapCrossed();
          }
        }
      } else {
        leaderPosNorm = pitBoxPt;
        speedRef.current = 0;
      }

      // Compute Tire Wear so it arrives cleanly at 28% right at Pit Entry (t = 0.86)
      let wear = 100;
      if (pitNavStateRef.current === 'pit_exit' || pitTriggeredRef.current) {
        wear = 100;
      } else {
        const ratio = Math.min(1, lapProgressRef.current / PIT_ENTRY_T);
        wear = Math.max(28, 100 - ratio * 72);
      }

      if (now - lastHudPush > 75) {
        lastHudPush = now;
        onTelemetryTick(Math.round(speedRef.current), Math.round(wear));
      }

      // Render Top-Down Mobile Portrait Circuit
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Background grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
      ctx.lineWidth = 1;
      const gridStep = 36;
      for (let gx = (width % gridStep) / 2; gx < width; gx += gridStep) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = (height % gridStep) / 2; gy < height; gy += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      const trackWidth = Math.max(20, Math.min(28, maxTrackW * 0.068));

      // Draw Pit Lane (Entry -> Pit Box -> Exit) matching exact vehicle paths
      const pEntryPx = toPx(pitEntryPt);
      const pEntryCtrlPx = toPx(pitEntryCtrl);
      const pBoxPx = toPx(pitBoxPt);
      const pExitCtrlPx = toPx(pitExitCtrl);
      const pRejoinPx = toPx(pitRejoinPt);

      ctx.beginPath();
      ctx.moveTo(pEntryPx.x, pEntryPx.y);
      ctx.quadraticCurveTo(pEntryCtrlPx.x, pEntryCtrlPx.y, pBoxPx.x, pBoxPx.y);
      ctx.quadraticCurveTo(pExitCtrlPx.x, pExitCtrlPx.y, pRejoinPx.x, pRejoinPx.y);
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = trackWidth * 0.56;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Pit Box glowing target pad
      ctx.fillStyle = pausedRef.current ? 'rgba(16, 185, 129, 0.9)' : 'rgba(245, 158, 11, 0.85)';
      ctx.fillRect(pBoxPx.x - 10, pBoxPx.y - 3, 20, 6);

      ctx.fillStyle = 'rgba(245, 158, 11, 0.8)';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PIT BOX', pBoxPx.x, pBoxPx.y + 18);

      const activeTeam = teamRef.current;

      // Track Border Glow
      ctx.beginPath();
      SPLINE.points.forEach((pt, idx) => {
        const px = toPx(pt);
        if (idx === 0) ctx.moveTo(px.x, px.y);
        else ctx.lineTo(px.x, px.y);
      });
      ctx.closePath();
      ctx.strokeStyle = `rgba(${activeTeam.glowRgb}, 0.24)`;
      ctx.lineWidth = trackWidth + 7;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Main Asphalt
      ctx.strokeStyle = '#141417';
      ctx.lineWidth = trackWidth;
      ctx.stroke();

      // Racing Centerline
      ctx.setLineDash([7, 10]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);

      // Start/Finish Checkered Line at t = 0.00
      const sf = sampleSplineAt(0);
      const sfPx = toPx(sf.pos);
      const perp = { x: -sf.tangent.y, y: sf.tangent.x };
      const halfW = trackWidth * 0.52;
      ctx.save();
      ctx.translate(sfPx.x, sfPx.y);
      ctx.rotate(Math.atan2(perp.y, perp.x));
      const squares = 6;
      const sqW = (halfW * 2) / squares;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < squares; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#0f172a';
          ctx.fillRect(-halfW + c * sqW, -4 + r * 4, sqW, 4);
        }
      }
      ctx.restore();

      // Draw Multiple Racing Drivers (7 F1 Rivals with distinct non-clashing team colors)
      rivalsRef.current.forEach((rival) => {
        const rivalColor =
          rival.color.toLowerCase() === activeTeam.primary.toLowerCase() ||
          (activeTeam.id === 'mercedes' && rival.color === '#38bdf8') ||
          (activeTeam.id === 'redbull' && rival.color === '#38bdf8')
            ? '#f43f5e'
            : rival.color;

        const rSample = sampleSplineAt(rival.t);
        const rPx = toPx(rSample.pos);
        rival.trail.push(rPx);
        if (rival.trail.length > 7) rival.trail.shift();

        for (let i = 0; i < rival.trail.length; i++) {
          const tp = rival.trail[i];
          const alpha = ((i + 1) / rival.trail.length) * 0.22;
          ctx.beginPath();
          ctx.arc(tp.x, tp.y, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = rivalColor;
          ctx.globalAlpha = alpha;
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        ctx.beginPath();
        ctx.arc(rPx.x, rPx.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = rivalColor;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });

      // Draw Race Leader (Team-colored Dot + Glow + "P1" tag)
      const carPx = toPx(leaderPosNorm);
      if (!pausedRef.current) {
        trailRef.current.push(carPx);
        if (trailRef.current.length > 14) trailRef.current.shift();
      }

      for (let i = 0; i < trailRef.current.length; i++) {
        const tp = trailRef.current[i];
        const alpha = ((i + 1) / trailRef.current.length) * 0.38;
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, 3.5 + (i / trailRef.current.length) * 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${activeTeam.glowRgb}, ${alpha})`;
        ctx.fill();
      }

      const glow = ctx.createRadialGradient(carPx.x, carPx.y, 2, carPx.x, carPx.y, 21);
      glow.addColorStop(0, `rgba(${activeTeam.glowRgb}, 0.9)`);
      glow.addColorStop(1, `rgba(${activeTeam.glowRgb}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(carPx.x, carPx.y, 21, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(carPx.x, carPx.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = activeTeam.primary;
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Clear "P1" leader marker next to her dot
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#fbbf24';
      ctx.textAlign = 'left';
      ctx.fillText('P1', carPx.x + 11, carPx.y - 8);

      ctx.restore();
      frameId = requestAnimationFrame(draw);
    };

    frameId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
    };
  }, [onEnterPitStop, onLapCrossed, onTelemetryTick]);

  const phaseId: ChallengePhaseId = getPhaseForLap(lap);
  const phaseCfg = PHASE_CONFIGS[phaseId];
  const wearColor =
    tireWearPct <= 35 ? '#E10600' : tireWearPct <= 60 ? '#f59e0b' : '#22c55e';
  const wearStatus =
    tireWearPct <= 35
      ? 'Vjazd do boxov'
      : tireWearPct <= 60
      ? 'Opotrebenie'
      : 'Optimálne';

  return (
    <div className="relative flex flex-col w-full h-[100dvh] pt-safe pb-safe bg-[#050506] overflow-hidden">
      {/* Compact Mobile Top App Bar & Race Leader Dashboard */}
      <header className="relative z-10 bg-[#0b0b0d]/95 border-b border-white/10 px-4 py-2.5">
        <div className="max-w-md mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <F1Logo size="sm" className="shrink-0" />
            <div className="h-5 w-px bg-white/10 shrink-0" />
            <div className="flex items-center gap-3 min-w-0">
              <div>
                <div className="text-[10px] text-neutral-400 leading-none">Kolo</div>
                <div className="font-display font-mono-tabular text-base font-bold text-white leading-tight mt-0.5">
                  {lap}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-neutral-400 leading-none">Rýchlosť</div>
                <div className="font-display font-mono-tabular text-base font-bold text-white leading-tight mt-0.5">
                  {speedKmh} <span className="text-[10px] font-sans font-normal text-neutral-400">km/h</span>
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] text-amber-400/90 font-semibold leading-none truncate">
                  Race Leader
                </div>
                <div className="font-display font-mono-tabular text-base font-bold text-amber-400 leading-tight mt-0.5">
                  P1
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onEndRace}
              aria-label="Ukončiť pretek"
              title="Ukončiť pretek"
              className="flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl bg-white/5 active:bg-white/15 text-neutral-300 transition-colors"
            >
              <Flag className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Zapnúť zvuk' : 'Vypnúť zvuk'}
              className="flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl bg-white/5 active:bg-white/15 text-neutral-300 transition-colors"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Center Stretch Zone: Portrait Mini F1 Circuit with Full Racing Pack */}
      <div className="relative flex-1 w-full min-h-0">
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>

      {/* Mobile Bottom Telemetry Bar: Tire Wear */}
      <footer className="relative z-10 px-4 py-3 bg-[#0b0b0d]/95 border-t border-white/10">
        <div className="max-w-md mx-auto">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <div className="flex items-center gap-2 truncate">
              <span className="font-semibold text-white">Tire Wear</span>
              <span aria-hidden="true" className="text-neutral-600">·</span>
              <span className="text-neutral-400 truncate">{wearStatus}</span>
              <span aria-hidden="true" className="text-neutral-600">·</span>
              <span style={{ color: phaseCfg.accentColor }} className="font-medium truncate">
                {phaseCfg.name}
              </span>
            </div>
            <span className="font-mono-tabular font-bold text-sm shrink-0 ml-2" style={{ color: wearColor }}>
              {tireWearPct}%
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-neutral-800/90 overflow-hidden border border-white/8">
            <div
              className="h-full rounded-full transition-all duration-100"
              style={{
                width: `${tireWearPct}%`,
                backgroundColor: wearColor,
              }}
            />
          </div>
        </div>
      </footer>
    </div>
  );
};
