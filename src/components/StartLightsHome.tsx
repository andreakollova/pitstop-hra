import React, { useEffect, useState } from 'react';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { F1Team, F1_TEAMS } from '../data/challenges';
import { raceAudio } from '../utils/raceAudio';
import { F1Logo } from './F1Logo';

interface StartLightsHomeProps {
  selectedTeam: F1Team;
  onSelectTeam: (team: F1Team) => void;
  onStartRace: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

export const StartLightsHome: React.FC<StartLightsHomeProps> = ({
  selectedTeam,
  onSelectTeam,
  onStartRace,
  muted,
  onToggleMute,
}) => {
  const [idleLitCount, setIdleLitCount] = useState(1);
  const [launching, setLaunching] = useState(false);
  const [launchLitCount, setLaunchLitCount] = useState(0);

  useEffect(() => {
    if (launching) return;
    const interval = window.setInterval(() => {
      setIdleLitCount((prev) => (prev >= 5 ? 0 : prev + 1));
    }, 520);
    return () => window.clearInterval(interval);
  }, [launching]);

  const handleStartClick = () => {
    if (launching) return;
    raceAudio.unlock();
    setLaunching(true);
    setLaunchLitCount(1);
    raceAudio.playStartLightBeep(false);

    const timers: number[] = [];
    for (let i = 2; i <= 5; i++) {
      timers.push(
        window.setTimeout(() => {
          setLaunchLitCount(i);
          raceAudio.playStartLightBeep(false);
        }, (i - 1) * 320),
      );
    }

    timers.push(
      window.setTimeout(() => {
        setLaunchLitCount(0);
        raceAudio.playStartLightBeep(true);
        onStartRace();
      }, 5 * 320 + 260),
    );
  };

  const activeLights = launching ? launchLitCount : idleLitCount;

  return (
    <div className="relative flex flex-col justify-between w-full h-[100dvh] px-5 pt-safe pb-safe bg-[#050506] overflow-hidden">
      {/* Subtle radial motorsport glow tinted by chosen team */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full opacity-25 transition-colors duration-300"
        style={{
          background: `radial-gradient(circle, rgba(${selectedTeam.glowRgb},0.36) 0%, rgba(${selectedTeam.glowRgb},0.06) 45%, transparent 72%)`,
        }}
      />

      {/* Mobile Top Bar */}
      <header className="relative z-10 flex items-center justify-between h-14 max-w-md w-full mx-auto shrink-0">
        <F1Logo size="sm" />
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Zapnúť zvuk' : 'Vypnúť zvuk'}
          className="flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl bg-white/5 active:bg-white/15 text-neutral-300 transition-colors"
        >
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </header>

      {/* Center Stretch Zone */}
      <main className="relative z-10 flex flex-col items-center justify-center text-center max-w-md w-full mx-auto flex-1 py-2 min-h-0">
        <F1Logo size="lg" className="mb-5" />

        {/* 5 Animated Red F1 Start Lights */}
        <div
          className="flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-2xl bg-[#0c0c0e] border border-white/12 shadow-2xl w-full max-w-[330px]"
          aria-label="Štartové svetlá F1"
        >
          {[1, 2, 3, 4, 5].map((idx) => {
            const isLit = idx <= activeLights;
            return (
              <div
                key={idx}
                className="flex flex-col items-center gap-2 px-1.5 py-2 rounded-xl bg-[#050506] border border-white/8 flex-1"
              >
                <div className="w-5 h-5 rounded-full bg-[#141416] border border-white/5" />
                <div
                  className="w-8 h-8 rounded-full transition-all duration-150"
                  style={{
                    backgroundColor: isLit ? '#E10600' : '#261216',
                    boxShadow: isLit
                      ? '0 0 20px rgba(225, 6, 0, 0.95), inset 0 0 8px rgba(255, 215, 215, 0.65)'
                      : 'inset 0 2px 5px rgba(0, 0, 0, 0.85)',
                    border: isLit
                      ? '1px solid rgba(254, 202, 202, 0.75)'
                      : '1px solid rgba(255,255,255,0.06)',
                  }}
                />
              </div>
            );
          })}
        </div>

        <h1 className="mt-6 font-display text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
          Private Pit Stop
        </h1>

        <p className="mt-2 text-sm text-neutral-400 leading-relaxed max-w-[300px]">
          Škriatkyňa si pre teba pripravila Private Pit Stop. V každom kole ťa v boxoch čaká bozk.
        </p>

        {/* Team Picker */}
        <div className="mt-6 w-full max-w-[330px]">
          <div className="flex items-center justify-between text-[11px] font-medium text-neutral-400 mb-2 px-0.5">
            <span>Tvoj tím</span>
            <span className="font-semibold text-white">{selectedTeam.name}</span>
          </div>
          <div className="grid grid-cols-5 gap-1.5 p-1 rounded-2xl bg-[#0c0c0e] border border-white/10">
            {F1_TEAMS.map((team) => {
              const active = selectedTeam.id === team.id;
              return (
                <button
                  key={team.id}
                  type="button"
                  disabled={launching}
                  onClick={() => onSelectTeam(team)}
                  className={`flex flex-col items-center justify-center min-h-[50px] rounded-xl transition-all ${
                    active
                      ? 'bg-white/12 text-white border border-white/20'
                      : 'text-neutral-400 border border-transparent active:bg-white/6'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-white/25"
                    style={{
                      backgroundColor: team.primary,
                      boxShadow: active ? `0 0 10px ${team.primary}` : 'none',
                    }}
                  />
                  <span className="font-mono-tabular text-[10px] font-bold mt-1.5 leading-none">
                    {team.short}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </main>

      {/* Bottom Natural Thumb Zone: Full-width Primary CTA */}
      <footer className="relative z-10 w-full max-w-md mx-auto pb-6 pt-2 shrink-0">
        <button
          type="button"
          onClick={handleStartClick}
          disabled={launching}
          className="flex items-center justify-center gap-2.5 w-full h-14 text-base font-bold tracking-wide text-white bg-[#E10600] hover:bg-red-500 active:scale-[0.98] disabled:opacity-80 rounded-2xl transition-all shadow-lg shadow-red-950/60"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>{launching ? 'Štartujeme...' : 'Štart'}</span>
        </button>
      </footer>
    </div>
  );
};
