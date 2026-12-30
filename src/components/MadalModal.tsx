import { Play, RotateCcw, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

interface MadalModalProps {
  bestScore: number;
  onClose: () => void;
  onFinish: (score: number) => void;
  onDrum: (head: 'dhin' | 'tang') => void;
}

interface BeatNote {
  id: number;
  time: number; // seconds after start
  head: 'dhin' | 'tang';
  status: 'pending' | 'hit' | 'miss';
}

// 20-beat Nepali folk Jhyaure-inspired pattern (Dhin = bass left, Tang = treble right)
const PATTERN: ('dhin' | 'tang')[] = [
  'dhin', 'tang', 'dhin', 'tang',
  'dhin', 'dhin', 'tang', 'dhin',
  'tang', 'dhin', 'tang', 'tang',
  'dhin', 'tang', 'dhin', 'dhin',
  'tang', 'dhin', 'tang', 'dhin',
];

const BEAT_INTERVAL = 0.62;
const LEAD_IN = 1.4;
const GOOD_WINDOW = 0.24;
const PERFECT_WINDOW = 0.1;

function buildNotes(): BeatNote[] {
  return PATTERN.map((head, i) => ({
    id: i,
    time: LEAD_IN + i * BEAT_INTERVAL,
    head,
    status: 'pending',
  }));
}

export function MadalModal({ bestScore, onClose, onFinish, onDrum }: MadalModalProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  const [elapsed, setElapsed] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [hits, setHits] = useState(0);
  const [feedback, setFeedback] = useState<string>('');
  const [pulseHead, setPulseHead] = useState<'dhin' | 'tang' | null>(null);
  const [notes, setNotes] = useState<BeatNote[]>(() => buildNotes());

  const startRef = useRef(0);
  const rafRef = useRef(0);
  const notesRef = useRef<BeatNote[]>(notes);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const hitsRef = useRef(0);
  const finishedRef = useRef(false);

  const stopLoop = () => {
    cancelAnimationFrame(rafRef.current);
  };

  const startSession = () => {
    stopLoop();
    const fresh = buildNotes();
    notesRef.current = fresh;
    scoreRef.current = 0;
    comboRef.current = 0;
    hitsRef.current = 0;
    finishedRef.current = false;
    setNotes(fresh);
    setScore(0);
    setCombo(0);
    setHits(0);
    setFeedback('Follow the beats!');
    setElapsed(0);
    startRef.current = performance.now();
    setPhase('playing');
  };

  const endSession = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    stopLoop();
    setPhase('done');
    onFinish(scoreRef.current);
  }, [onFinish]);

  const strike = useCallback(
    (head: 'dhin' | 'tang') => {
      onDrum(head);
      setPulseHead(head);
      window.setTimeout(() => setPulseHead((cur) => (cur === head ? null : cur)), 110);

      if (phase !== 'playing') return;
      const now = (performance.now() - startRef.current) * 0.001;

      let candidate: BeatNote | null = null;
      let bestDelta = Infinity;
      for (const n of notesRef.current) {
        if (n.status !== 'pending' || n.head !== head) continue;
        const delta = Math.abs(n.time - now);
        if (delta < bestDelta && delta <= GOOD_WINDOW) {
          bestDelta = delta;
          candidate = n;
        }
      }

      if (candidate) {
        candidate.status = 'hit';
        const isPerfect = bestDelta <= PERFECT_WINDOW;
        comboRef.current += 1;
        hitsRef.current += 1;
        const mult = Math.min(3, 1 + Math.floor(comboRef.current / 5) * 0.5);
        const pts = Math.round((isPerfect ? 100 : 60) * mult);
        scoreRef.current += pts;
        setScore(scoreRef.current);
        setCombo(comboRef.current);
        setHits(hitsRef.current);
        setFeedback(isPerfect ? `Perfect +${pts}` : `Good +${pts}`);
        setNotes(notesRef.current.slice());
      } else {
        comboRef.current = 0;
        setCombo(0);
        setFeedback('Off beat');
      }
    },
    [onDrum, phase],
  );

  useEffect(() => {
    if (phase !== 'playing') return;
    const totalDuration = LEAD_IN + PATTERN.length * BEAT_INTERVAL + 0.9;

    const tick = () => {
      const t = (performance.now() - startRef.current) * 0.001;
      setElapsed(t);

      let changed = false;
      for (const n of notesRef.current) {
        if (n.status === 'pending' && t > n.time + GOOD_WINDOW) {
          n.status = 'miss';
          comboRef.current = 0;
          setCombo(0);
          setFeedback('Miss');
          changed = true;
        }
      }
      if (changed) setNotes(notesRef.current.slice());

      if (t >= totalDuration) {
        endSession();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return stopLoop;
  }, [phase, endSession]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        e.preventDefault();
        strike('dhin');
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        e.preventDefault();
        strike('tang');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [strike]);

  const strikeX = 110;
  const speedPxPerSec = 175;
  const trackW = 480;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0d0a08]/80 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Madal rhythm ceremony"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#1a1511] border border-[#d99b26]/45 rounded-md shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#f4ede1]/10">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#f2be49]">
              Madal Ceremony · मादल
            </p>
            <h2
              className="mt-0.5 text-xl font-semibold text-[#f4ede1]"
              style={{ fontFamily: 'Cinzel, Georgia, serif' }}
            >
              Durbar Square Rhythm
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Madal ceremony"
            className="p-1.5 text-[#f4ede1]/70 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10 rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-between px-5 py-2.5 bg-[#14100d] border-b border-[#f4ede1]/10 text-xs font-mono tabular-nums text-[#f4ede1]/80">
          <span>Score {score}</span>
          <span>Combo ×{combo}</span>
          <span>Best {Math.max(bestScore, score)}</span>
        </div>

        <div className="px-5 py-5 flex flex-col items-center gap-4">
          {/* Scrolling Rhythm Bridge */}
          <svg
            viewBox={`0 0 ${trackW} 104`}
            className="w-full rounded border border-[#d99b26]/35 bg-[#261c14]"
            aria-label="Madal beat track"
          >
            <line x1={0} y1={34} x2={trackW} y2={34} stroke="rgba(244,237,225,0.12)" strokeWidth="2" />
            <line x1={0} y1={70} x2={trackW} y2={70} stroke="rgba(244,237,225,0.12)" strokeWidth="2" />

            {/* Golden strike targets */}
            <circle cx={strikeX} cy={34} r={16} fill="rgba(180,35,45,0.2)" stroke="#f2be49" strokeWidth="2.5" />
            <circle cx={strikeX} cy={70} r={16} fill="rgba(217,155,38,0.2)" stroke="#f2be49" strokeWidth="2.5" />
            <text x={44} y={38} textAnchor="middle" fill="#f4ede1" fontSize="10" fontFamily="IBM Plex Mono, monospace" opacity="0.75">
              DHIN (A)
            </text>
            <text x={44} y={74} textAnchor="middle" fill="#f2be49" fontSize="10" fontFamily="IBM Plex Mono, monospace" opacity="0.85">
              TANG (D)
            </text>

            {/* Note markers */}
            {notes.map((n) => {
              const x = strikeX + (n.time - elapsed) * speedPxPerSec;
              if (x < -20 || x > trackW + 20) return null;
              const y = n.head === 'dhin' ? 34 : 70;
              const fill =
                n.status === 'hit'
                  ? '#4ade80'
                  : n.status === 'miss'
                    ? '#4b5563'
                    : n.head === 'dhin'
                      ? '#c92a35'
                      : '#f2be49';
              return (
                <g key={n.id} opacity={n.status === 'miss' ? 0.4 : 1}>
                  <circle cx={x} cy={y} r={12} fill={fill} stroke="#15120f" strokeWidth="2" />
                  <text
                    x={x}
                    y={y + 4}
                    textAnchor="middle"
                    fill={n.head === 'dhin' ? '#f4ede1' : '#15120f'}
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {n.head === 'dhin' ? 'A' : 'D'}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="h-5 text-xs font-medium text-[#f2be49]">{feedback}</div>

          {/* Two Playable Drumheads */}
          <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
            <button
              type="button"
              onClick={() => strike('dhin')}
              className={`py-5 rounded-md border border-[#f2be49]/50 font-semibold text-sm transition-transform cursor-pointer ${
                pulseHead === 'dhin'
                  ? 'bg-[#c92a35] scale-95 text-[#f4ede1]'
                  : 'bg-[#8f1d26] hover:bg-[#b4232d] text-[#f4ede1]'
              }`}
            >
              <span className="block text-base" style={{ fontFamily: 'Cinzel, serif' }}>
                DHIN
              </span>
              <span className="block text-[10px] font-mono opacity-80 mt-0.5">Bass · Key A / ←</span>
            </button>

            <button
              type="button"
              onClick={() => strike('tang')}
              className={`py-5 rounded-md border border-[#f2be49]/60 font-semibold text-sm transition-transform cursor-pointer ${
                pulseHead === 'tang'
                  ? 'bg-[#f2be49] scale-95 text-[#15120f]'
                  : 'bg-[#c48b20] hover:bg-[#d99b26] text-[#15120f]'
              }`}
            >
              <span className="block text-base" style={{ fontFamily: 'Cinzel, serif' }}>
                TANG
              </span>
              <span className="block text-[10px] font-mono opacity-80 mt-0.5">Treble · Key D / →</span>
            </button>
          </div>

          {phase !== 'playing' && (
            <div className="flex items-center gap-3 mt-1">
              <button
                type="button"
                onClick={startSession}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#b4232d] hover:bg-[#c92a35] text-[#f4ede1] text-sm font-semibold rounded border border-[#f2be49]/50 cursor-pointer"
              >
                {phase === 'done' ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {phase === 'done' ? `Play Again (${hits}/${PATTERN.length})` : 'Begin Ceremony'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
