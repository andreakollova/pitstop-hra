import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, RotateCcw } from 'lucide-react';
import { cards, phaseInfo, Phase, Card } from './data/cards';

type Screen = 'home' | 'game' | 'card-reveal';

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [currentPhase, setCurrentPhase] = useState<Phase | null>(null);
  const [revealedCard, setRevealedCard] = useState<Card | null>(null);
  const [usedIds, setUsedIds] = useState<Set<string>>(new Set());

  const drawCard = (phase: Phase) => {
    const available = cards.filter((c) => c.phase === phase && !usedIds.has(c.id));
    if (available.length === 0) {
      // Reset pool for this phase
      const phaseIds = cards.filter((c) => c.phase === phase).map((c) => c.id);
      setUsedIds((prev) => {
        const next = new Set(prev);
        phaseIds.forEach((id) => next.delete(id));
        return next;
      });
      const all = cards.filter((c) => c.phase === phase);
      const card = all[Math.floor(Math.random() * all.length)];
      setRevealedCard(card);
    } else {
      const card = available[Math.floor(Math.random() * available.length)];
      setRevealedCard(card);
      setUsedIds((prev) => new Set(prev).add(card.id));
    }
    setCurrentPhase(phase);
    setScreen('card-reveal');
  };

  const resetGame = () => {
    setUsedIds(new Set());
    setRevealedCard(null);
    setCurrentPhase(null);
    setScreen('home');
  };

  // HOME
  if (screen === 'home') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="min-h-dvh flex flex-col"
        style={{ background: '#FEFDFB', padding: '0 24px' }}
      >
        <div className="flex-1 flex flex-col items-center justify-center">
          {/* Logo */}
          <img src="/images/logo.png" alt="Sexy Roulette" style={{ width: '180px', objectFit: 'contain', marginBottom: '12px' }} />

          <p style={{ fontSize: '8px', fontWeight: 500, textTransform: 'uppercase', color: '#C5A46D', letterSpacing: '4px', marginBottom: '8px' }}>
            Christmas Edition
          </p>

          <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: '32px', fontWeight: 700, color: '#172B20', marginBottom: '8px' }}>
            Pit Stop
          </h1>

          <p style={{ fontSize: '13px', color: '#999D96', textAlign: 'center', marginBottom: '48px', lineHeight: 1.6 }}>
            Vytiahni si kartičku.<br />Každá skrýva výzvu len pre vás dve.
          </p>

          {/* Kiss */}
          <img src="/images/kiss.png" alt="" style={{ width: '48px', marginBottom: '48px', opacity: 0.7 }} />

          {/* Phase cards */}
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '32px' }}>
            {(['warmup', 'main', 'cooldown'] as Phase[]).map((phase) => {
              const info = phaseInfo[phase];
              return (
                <motion.button
                  key={phase}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => drawCard(phase)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    padding: '20px',
                    borderRadius: '16px',
                    border: 'none',
                    background: '#FFFFFF',
                    boxShadow: 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                    outline: `1px solid #EDEBE6`,
                  }}
                >
                  <div style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: `${info.color}12`,
                    fontSize: '20px',
                    flexShrink: 0,
                  }}>
                    {info.emoji}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '15px', fontWeight: 600, color: '#172B20' }}>{info.name}</div>
                    <div style={{ fontSize: '12px', color: '#999D96', marginTop: '2px' }}>{info.description}</div>
                  </div>
                  <div style={{ fontSize: '10px', color: '#D4D0C8', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '1px' }}>
                    Vytiahni
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Bottom */}
        <div style={{ textAlign: 'center', paddingBottom: '32px', paddingTop: '8px' }}>
          <p style={{ fontFamily: "'Pinyon Script', cursive", fontSize: '15px', color: '#B51D28' }}>
            S láskou, tvoja škriatkyňa &#9825;
          </p>
        </div>
      </motion.div>
    );
  }

  // CARD REVEAL
  if (screen === 'card-reveal' && revealedCard && currentPhase) {
    const info = phaseInfo[currentPhase];

    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25 }}
        className="min-h-dvh flex flex-col"
        style={{ background: '#FEFDFB', padding: '0 24px', paddingTop: 'max(14px, env(safe-area-inset-top, 14px))' }}
      >
        {/* Back */}
        <button onClick={() => setScreen('home')} style={{ padding: '8px', marginLeft: '-4px', cursor: 'pointer', background: 'none', border: 'none', marginBottom: '16px' }}>
          <ChevronLeft size={22} strokeWidth={1.5} color="#172B20" />
        </button>

        <div className="flex-1 flex flex-col items-center justify-center">
          {/* Phase label */}
          <div style={{
            fontSize: '10px',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '2.5px',
            color: info.color,
            marginBottom: '12px',
          }}>
            {info.name}
          </div>

          {/* Emoji */}
          <div style={{ fontSize: '48px', marginBottom: '32px' }}>
            {info.emoji}
          </div>

          {/* Card */}
          <motion.div
            initial={{ opacity: 0, y: 16, rotateY: 90 }}
            animate={{ opacity: 1, y: 0, rotateY: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            style={{
              width: '100%',
              maxWidth: '320px',
              padding: '40px 28px',
              borderRadius: '20px',
              background: '#FFFFFF',
              border: `2px solid ${info.color}20`,
              textAlign: 'center',
              marginBottom: '40px',
            }}
          >
            {/* Top accent */}
            <div style={{ width: '40px', height: '3px', background: info.color, borderRadius: '2px', margin: '0 auto 24px' }} />

            <p style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontSize: '22px',
              fontWeight: 600,
              color: '#172B20',
              lineHeight: 1.4,
            }}>
              {revealedCard.text}
            </p>
          </motion.div>

          {/* Actions */}
          <div style={{ width: '100%', maxWidth: '320px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => setScreen('home')}
              style={{
                width: '100%',
                height: '54px',
                borderRadius: '14px',
                border: 'none',
                background: info.color,
                color: '#FFFFFF',
                fontSize: '15px',
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: "'DM Sans', sans-serif",
              }}
            >
              Splnené &#9825;
            </motion.button>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => drawCard(currentPhase)}
                style={{
                  flex: 1,
                  padding: '14px',
                  borderRadius: '14px',
                  border: '1px solid #EDEBE6',
                  background: 'none',
                  fontSize: '13px',
                  color: '#777D73',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                <RotateCcw size={14} strokeWidth={1.5} />
                Ďalšia
              </button>
              <button
                onClick={() => setScreen('home')}
                style={{
                  flex: 1,
                  padding: '14px',
                  borderRadius: '14px',
                  border: 'none',
                  background: 'none',
                  fontSize: '13px',
                  color: '#B5B0A8',
                  cursor: 'pointer',
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                Preskočiť
              </button>
            </div>
          </div>
        </div>

        {/* Bottom safe area */}
        <div style={{ height: 'max(24px, env(safe-area-inset-bottom, 24px))' }} />
      </motion.div>
    );
  }

  // Fallback
  return null;
}
