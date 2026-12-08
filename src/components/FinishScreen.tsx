import React from 'react';
import { Home, Plus, RotateCcw, Trophy } from 'lucide-react';
import { F1Team, LapPitRecord, PHASE_CONFIGS } from '../data/challenges';
import { F1Logo } from './F1Logo';

interface FinishScreenProps {
  team: F1Team;
  records: LapPitRecord[];
  onContinueRace: () => void;
  onNewRace: () => void;
  onGoHome: () => void;
}

export const FinishScreen: React.FC<FinishScreenProps> = ({
  team,
  records,
  onContinueRace,
  onNewRace,
  onGoHome,
}) => {
  const completedCount = records.filter((r) => r.status === 'completed').length;
  const totalStops = records.length;

  return (
    <div className="flex flex-col justify-between w-full h-[100dvh] px-5 pt-safe pb-safe bg-[#050506] overflow-hidden">
      {/* Compact Mobile Header with F1 Logo */}
      <header className="flex items-center justify-between h-14 max-w-md w-full mx-auto shrink-0">
        <F1Logo size="sm" />
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-white/5 active:bg-white/15 text-xs font-medium text-neutral-300 transition-colors"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Domov</span>
        </button>
      </header>

      {/* Scrollable Middle Summary */}
      <main className="flex-1 min-h-0 overflow-y-auto max-w-md w-full mx-auto py-2">
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center justify-center w-14 h-14 rounded-full bg-amber-400/12 border border-amber-400/30 text-amber-400">
            <Trophy className="w-7 h-7" />
          </div>

          <h1 className="mt-3.5 font-display text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
            Cieľ preteku
          </h1>
          <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-neutral-300">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: team.primary }}
            />
            <span>{team.name}</span>
          </div>
          <p className="mt-1 text-xs text-neutral-400">
            {totalStops > 0
              ? `Máte za sebou ${totalStops} zastávok v boxoch a ${completedCount} splnených výziev.`
              : 'Pretek bol ukončený v boxovej uličke.'}
          </p>
        </div>

        {/* Finish Stat Cards */}
        <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
          <div className="p-3 rounded-2xl bg-[#111114] border border-white/10">
            <div className="text-[11px] font-medium text-neutral-400">Pit Stopy</div>
            <div className="font-display font-mono-tabular text-xl font-bold text-white mt-0.5">
              {totalStops}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#111114] border border-white/10">
            <div className="text-[11px] font-medium text-neutral-400">Výzvy</div>
            <div className="font-display font-mono-tabular text-xl font-bold text-emerald-400 mt-0.5">
              {completedCount}/{totalStops}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#111114] border border-white/10">
            <div className="text-[11px] font-medium text-amber-400/90">Race Leader</div>
            <div className="font-display font-mono-tabular text-xl font-bold text-amber-400 mt-0.5">
              P1 · {team.short}
            </div>
          </div>
        </div>

        {/* Pit Stop Log Rows */}
        {records.length > 0 && (
          <div className="mt-5">
            <div className="text-xs font-medium text-neutral-400 mb-2">
              Prehľad pit stopov ({records.length})
            </div>
            <div className="divide-y divide-white/8 rounded-2xl bg-[#111114] border border-white/10 overflow-hidden">
              {records.map((rec) => {
                const pCfg = PHASE_CONFIGS[rec.phase];
                return (
                  <div
                    key={rec.lap}
                    className="flex items-center justify-between gap-3 px-3.5 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-neutral-400">
                        <span className="font-mono-tabular font-semibold text-white">
                          Pit Stop {rec.lap}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span style={{ color: pCfg.accentColor }}>{pCfg.name}</span>
                      </div>
                      <div className="text-neutral-300 truncate mt-0.5">
                        {rec.challengeText}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 font-semibold ${
                        rec.status === 'completed' ? 'text-emerald-400' : 'text-neutral-500'
                      }`}
                    >
                      {rec.status === 'completed' ? 'Splnené' : 'Preskočené'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Thumb-Zone Bottom Actions */}
      <footer className="max-w-md w-full mx-auto pt-3 pb-6 shrink-0 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onContinueRace}
          className="flex items-center justify-center gap-2 w-full h-12 px-6 text-sm font-semibold text-white bg-white/8 hover:bg-white/12 active:scale-[0.98] border border-white/12 rounded-2xl transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Pokračovať v preteku</span>
        </button>

        <button
          type="button"
          onClick={onNewRace}
          className="flex items-center justify-center gap-2 w-full h-14 px-6 text-base font-bold text-white bg-[#E10600] hover:bg-red-500 active:scale-[0.98] rounded-2xl transition-all shadow-lg shadow-red-950/60"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Nový pretek</span>
        </button>
      </footer>
    </div>
  );
};
