import { useCallback, useState } from 'react';
import { CircuitCanvas } from './components/CircuitCanvas';
import { FinishScreen } from './components/FinishScreen';
import { PitStopModal } from './components/PitStopModal';
import { StartLightsHome } from './components/StartLightsHome';
import {
  F1Team,
  F1_TEAMS,
  FourWheelCombo,
  GameScreen,
  LapPitRecord,
  formatComboSummary,
  getPhaseForLap,
} from './data/challenges';
import { raceAudio } from './utils/raceAudio';

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('HOME');
  const [selectedTeam, setSelectedTeam] = useState<F1Team>(F1_TEAMS[0]);
  const [lap, setLap] = useState<number>(1);
  const [speedKmh, setSpeedKmh] = useState<number>(278);
  const [tireWearPct, setTireWearPct] = useState<number>(100);
  const [pitTriggeredThisLap, setPitTriggeredThisLap] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);

  const [records, setRecords] = useState<LapPitRecord[]>([]);
  const [raceRunId, setRaceRunId] = useState<number>(0);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      raceAudio.setMuted(next);
      return next;
    });
  }, []);

  const handleStartRace = useCallback(() => {
    setRaceRunId((id) => id + 1);
    setLap(1);
    setSpeedKmh(282);
    setTireWearPct(100);
    setPitTriggeredThisLap(false);
    setRecords([]);
    setScreen('RACING');
  }, []);

  const handleTelemetryTick = useCallback((speed: number, wear: number) => {
    setSpeedKmh(speed);
    setTireWearPct(wear);
  }, []);

  const handleEnterPitStop = useCallback(() => {
    raceAudio.playPitEntryChime();
    setPitTriggeredThisLap(true);
    setTireWearPct(28);
    setScreen('PIT_STOP');
  }, []);

  const finishPitStop = useCallback(
    (combo: FourWheelCombo, status: 'completed' | 'skipped') => {
      const phase = getPhaseForLap(lap);
      setRecords((prev) => [
        ...prev,
        {
          lap,
          phase,
          combo,
          challengeText: formatComboSummary(combo),
          status,
        },
      ]);
      raceAudio.playPitRelease();
      setTireWearPct(100);
      setScreen('RACING');
    },
    [lap],
  );

  const handleLapCrossed = useCallback(() => {
    setLap((prev) => prev + 1);
    setPitTriggeredThisLap(false);
  }, []);

  const handleEndRace = useCallback(() => {
    raceAudio.playVictory();
    setScreen('FINISH');
  }, []);

  const handleContinueRace = useCallback(() => {
    const nextStartLap = records.length + 1;
    setLap(nextStartLap);
    setPitTriggeredThisLap(false);
    setTireWearPct(100);
    setSpeedKmh(282);
    setRaceRunId((id) => id + 1);
    setScreen('RACING');
  }, [records.length]);

  const handleGoHome = useCallback(() => {
    setScreen('HOME');
  }, []);

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-[#050506] select-none">
      {screen === 'HOME' && (
        <StartLightsHome
          selectedTeam={selectedTeam}
          onSelectTeam={setSelectedTeam}
          onStartRace={handleStartRace}
          muted={muted}
          onToggleMute={handleToggleMute}
        />
      )}

      {(screen === 'RACING' || screen === 'PIT_STOP') && (
        <CircuitCanvas
          key={raceRunId}
          team={selectedTeam}
          lap={lap}
          pausedForPit={screen === 'PIT_STOP'}
          pitTriggeredThisLap={pitTriggeredThisLap}
          muted={muted}
          onToggleMute={handleToggleMute}
          onTelemetryTick={handleTelemetryTick}
          onEnterPitStop={handleEnterPitStop}
          onLapCrossed={handleLapCrossed}
          onEndRace={handleEndRace}
          tireWearPct={tireWearPct}
          speedKmh={speedKmh}
        />
      )}

      {screen === 'PIT_STOP' && (
        <PitStopModal
          team={selectedTeam}
          lap={lap}
          phase={getPhaseForLap(lap)}
          onComplete={(combo) => finishPitStop(combo, 'completed')}
          onSkip={(combo) => finishPitStop(combo, 'skipped')}
        />
      )}

      {screen === 'FINISH' && (
        <FinishScreen
          team={selectedTeam}
          records={records}
          onContinueRace={handleContinueRace}
          onNewRace={handleStartRace}
          onGoHome={handleGoHome}
        />
      )}
    </div>
  );
}
