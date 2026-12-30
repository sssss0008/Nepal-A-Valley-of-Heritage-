/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Compass } from './components/Compass';
import { JournalModal } from './components/JournalModal';
import { TitleScreen } from './components/TitleScreen';
import {
  TIME_LABELS,
  TIME_ORDER,
  TOTAL_TARGETS,
  type GameSnapshot,
  type TimeOfDay,
} from './game/data';
import { NepalGameEngine } from './game/engine';

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<NepalGameEngine | null>(null);
  const [snap, setSnap] = useState<GameSnapshot | null>(null);
  const [journalOpen, setJournalOpen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new NepalGameEngine(el, (nextSnap) => {
      setSnap(nextSnap);
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync modal state to engine so player doesn't move while reading the journal
  useEffect(() => {
    engineRef.current?.setModalOpen(journalOpen);
  }, [journalOpen]);

  // Global keyboard toggles for Journal (J), HUD collapse (H), and Escape closing Journal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (snap?.mode === 'title') return;
      if (e.code === 'KeyJ' && !e.repeat) {
        setJournalOpen((open) => !open);
      } else if (e.code === 'Escape' && journalOpen && !e.repeat) {
        setJournalOpen(false);
      } else if (e.code === 'KeyH' && !e.repeat) {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [snap?.mode, journalOpen]);

  const hasSavedProgress =
    !!snap &&
    (snap.discoveredLandmarks.length > 0 ||
      snap.collectedRelics.length > 0 ||
      snap.spunWheels.length > 0 ||
      snap.litBraziers.length > 0);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#12100e]">
      {/* Isolated WebGL Canvas Container (never re-rendered by HUD state changes) */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Title Screen */}
      {snap && snap.mode === 'title' && (
        <TitleScreen
          hasSavedProgress={hasSavedProgress}
          onStart={() => engineRef.current?.startGame()}
          onNewJourney={() => engineRef.current?.resetJourney()}
        />
      )}

      {/* Active Playing Minimal HUD (>85% unobstructed center, zero backdrop-filter) */}
      {snap && snap.mode !== 'title' && (
        <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-5">
          {/* Top Perimeter Row */}
          <div className="flex items-start justify-between gap-4">
            {/* Top-Left: Quiet Unboxed Region & Pilgrimage Progress */}
            <div className="space-y-1">
              <div
                className="text-lg md:text-xl font-semibold tracking-wide text-[#f4ede1]"
                style={{
                  fontFamily: 'Cinzel, Georgia, serif',
                  textShadow: '0 2px 10px rgba(0,0,0,0.65)',
                }}
              >
                {snap.currentRegion}
              </div>
              <div
                className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-[#f4ede1]/85"
                style={{ textShadow: '0 1px 6px rgba(0,0,0,0.75)' }}
              >
                <span>
                  Sites {snap.discoveredLandmarks.length}/{TOTAL_TARGETS.landmarks}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Lamps {snap.collectedRelics.length}/{TOTAL_TARGETS.relics}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Wheels {snap.spunWheels.length}/{TOTAL_TARGETS.wheels}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Braziers {snap.litBraziers.length}/{TOTAL_TARGETS.braziers}
                </span>
              </div>
            </div>

            {/* Top-Center: Non-blocking Landmark / Offering Toast */}
            <div className="hidden md:flex flex-1 justify-center">
              {snap.activeToast && (
                <div
                  key={snap.activeToast.id}
                  className="max-w-md px-5 py-2.5 bg-[#15120f]/82 border border-[#d99b26]/45 rounded text-center shadow-lg"
                >
                  <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#f2be49]">
                    {snap.activeToast.kicker}
                  </div>
                  <div
                    className="text-sm font-semibold text-[#f4ede1]"
                    style={{ fontFamily: 'Cinzel, Georgia, serif' }}
                  >
                    {snap.activeToast.title}
                  </div>
                  <div className="text-[11px] text-[#f4ede1]/75 mt-0.5">
                    {snap.activeToast.body}
                  </div>
                </div>
              )}
            </div>

            {/* Top-Right: Inline SVG Valley Compass */}
            <Compass snapshot={snap} />
          </div>

          {/* Mobile-only toast */}
          {snap.activeToast && (
            <div className="md:hidden self-center mt-2 px-4 py-2 bg-[#15120f]/85 border border-[#d99b26]/45 rounded text-center max-w-[90vw]">
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#f2be49]">
                {snap.activeToast.kicker}
              </div>
              <div className="text-xs font-semibold text-[#f4ede1]">{snap.activeToast.title}</div>
            </div>
          )}

          {/* Bottom Area: Guide Dialog / Interact Prompt / Collapsible Bottom Control Dock */}
          <div className="flex flex-col items-center gap-3">
            {/* Guide Dialogue Panel */}
            {snap.activeDialog && (
              <div className="w-full max-w-xl px-5 py-4 bg-[#15120f]/90 border border-[#d99b26]/50 rounded shadow-2xl pointer-events-auto">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-mono text-[#f2be49]">
                      {snap.activeDialog.role} · {snap.activeDialog.topicTitle}
                    </div>
                    <div
                      className="text-base font-semibold text-[#f4ede1]"
                      style={{ fontFamily: 'Cinzel, Georgia, serif' }}
                    >
                      {snap.activeDialog.name}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.dismissDialog()}
                    className="px-3 py-1 text-xs font-medium bg-[#f4ede1]/10 hover:bg-[#f4ede1]/20 text-[#f4ede1] rounded transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#f4ede1]/90">
                  {snap.activeDialog.text}
                </p>
              </div>
            )}

            {/* Context Interact Prompt (E) */}
            {!snap.activeDialog && snap.nearbyPrompt && snap.mode === 'playing' && (
              <button
                type="button"
                onClick={() => engineRef.current?.triggerInteract()}
                className="pointer-events-auto flex items-center gap-3 px-4 py-2 bg-[#15120f]/86 border border-[#f2be49]/60 rounded shadow-lg hover:bg-[#241d17] transition-colors cursor-pointer"
              >
                <span className="w-6 h-6 flex items-center justify-center bg-[#b4232d] text-[#f4ede1] text-xs font-mono font-semibold rounded-sm">
                  {snap.nearbyPrompt.key}
                </span>
                <span className="text-left">
                  <span className="block text-xs font-semibold text-[#f4ede1]">
                    {snap.nearbyPrompt.label}
                  </span>
                  {snap.nearbyPrompt.sublabel && (
                    <span className="block text-[10px] text-[#f4ede1]/65">
                      {snap.nearbyPrompt.sublabel}
                    </span>
                  )}
                </span>
              </button>
            )}

            {/* Collapsible Bottom Control Dock (Cinema / Zen Toggle) */}
            <div className="flex flex-col items-center pointer-events-auto">
              <button
                type="button"
                onClick={() => setDockCollapsed((c) => !c)}
                className="inline-flex items-center gap-1 px-3 py-1 text-[10px] font-mono text-[#f4ede1]/75 hover:text-[#f4ede1] bg-[#15120f]/75 border border-b-0 border-[#f4ede1]/15 rounded-t transition-colors cursor-pointer"
                aria-label={dockCollapsed ? 'Show controls' : 'Hide controls'}
              >
                {dockCollapsed ? (
                  <>
                    <ChevronUp className="w-3 h-3" /> Show Controls
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3 h-3" /> Hide
                  </>
                )}
              </button>

              {!dockCollapsed && (
                <div className="flex flex-wrap items-center justify-center gap-2 px-3 py-2 bg-[#15120f]/84 border border-[#d99b26]/30 rounded shadow-xl max-w-[94vw]">
                  {/* Time of Day Segmented Switcher */}
                  <div className="flex items-center gap-1 pr-2 border-r border-[#f4ede1]/12">
                    <Sun className="w-3.5 h-3.5 text-[#f2be49] mr-0.5" aria-hidden="true" />
                    {TIME_ORDER.map((tod: TimeOfDay) => {
                      const active = snap.timeOfDay === tod;
                      return (
                        <button
                          key={tod}
                          type="button"
                          onClick={() => engineRef.current?.setTimeOfDay(tod)}
                          className={`px-2.5 py-1 text-[11px] font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-[#b4232d] text-[#f4ede1]'
                              : 'text-[#f4ede1]/70 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10'
                          }`}
                        >
                          {TIME_LABELS[tod]}
                        </button>
                      );
                    })}
                  </div>

                  {/* Action Controls */}
                  <button
                    type="button"
                    onClick={() => setJournalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[#f4ede1]/85 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10 rounded-sm transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#f2be49]" />
                    Journal
                  </button>

                  <button
                    type="button"
                    onClick={() => engineRef.current?.toggleMute()}
                    aria-label={snap.muted ? 'Unmute audio' : 'Mute audio'}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[#f4ede1]/85 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10 rounded-sm transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {snap.muted ? (
                      <VolumeX className="w-3.5 h-3.5 text-[#f4ede1]/60" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-[#f2be49]" />
                    )}
                    {snap.muted ? 'Muted' : 'Sound'}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      snap.mode === 'paused'
                        ? engineRef.current?.resumeGame()
                        : engineRef.current?.pauseGame()
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[#f4ede1]/85 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10 rounded-sm transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {snap.mode === 'paused' ? (
                      <>
                        <Play className="w-3.5 h-3.5 text-[#f2be49]" /> Resume
                      </>
                    ) : (
                      <>
                        <Pause className="w-3.5 h-3.5 text-[#f2be49]" /> Pause
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Heritage Journal Modal */}
      {snap && journalOpen && (
        <JournalModal
          snapshot={snap}
          onClose={() => setJournalOpen(false)}
          onTravel={(id) => {
            setJournalOpen(false);
            engineRef.current?.teleportToLandmark(id);
          }}
        />
      )}

      {/* Pause Modal */}
      {snap && snap.mode === 'paused' && !journalOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0d0a08]/68 pointer-events-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Game paused"
        >
          <div className="w-full max-w-sm p-6 bg-[#1a1511] border border-[#d99b26]/40 rounded-md text-center shadow-2xl">
            <p className="text-[11px] font-mono tracking-[0.2em] uppercase text-[#f2be49]">
              Pilgrimage Paused
            </p>
            <h2
              className="mt-1 text-2xl font-semibold text-[#f4ede1]"
              style={{ fontFamily: 'Cinzel, Georgia, serif' }}
            >
              Valley Rest
            </h2>
            <p className="mt-2 text-xs font-mono tabular-nums text-[#f4ede1]/65">
              Time {formatClock(snap.elapsedSeconds)} · Score {snap.score.toLocaleString()}
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.resumeGame()}
                className="w-full py-2.5 bg-[#b4232d] hover:bg-[#c92a35] text-[#f4ede1] text-sm font-semibold rounded border border-[#f2be49]/40 transition-colors cursor-pointer"
              >
                Resume Journey
              </button>
              <button
                type="button"
                onClick={() => setJournalOpen(true)}
                className="w-full py-2.5 bg-[#f4ede1]/10 hover:bg-[#f4ede1]/18 text-[#f4ede1] text-sm font-medium rounded transition-colors cursor-pointer"
              >
                Open Heritage Journal
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.resetJourney()}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-[#f4ede1]/65 hover:text-[#f4ede1] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restart Pilgrimage
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Valley Blessed Modal */}
      {snap && snap.mode === 'victory' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0d0a08]/75 pointer-events-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Valley blessed victory"
        >
          <div className="w-full max-w-md p-7 bg-[#1a1511] border border-[#f2be49]/60 rounded-md text-center shadow-2xl">
            <p className="text-xs font-mono tracking-[0.2em] uppercase text-[#f2be49]">
              Pilgrimage Complete
            </p>
            <h2
              className="mt-1 text-3xl font-bold text-[#f4ede1]"
              style={{ fontFamily: 'Cinzel, Georgia, serif' }}
            >
              Valley Blessed
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#f4ede1]/80">
              Every sacred landmark has been honored, every butter lamp gathered, and the courtyard braziers shine beneath the Himalayas.
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2 py-3 border-y border-[#f4ede1]/12 text-xs font-mono tabular-nums">
              <div>
                <div className="text-[#f2be49] text-base font-semibold">
                  {snap.score.toLocaleString()}
                </div>
                <div className="text-[#f4ede1]/55 text-[10px]">Score</div>
              </div>
              <div>
                <div className="text-[#f2be49] text-base font-semibold">
                  {formatClock(snap.elapsedSeconds)}
                </div>
                <div className="text-[#f4ede1]/55 text-[10px]">Time</div>
              </div>
              <div>
                <div className="text-[#f2be49] text-base font-semibold">
                  {snap.spunWheels.length}/{TOTAL_TARGETS.wheels}
                </div>
                <div className="text-[#f4ede1]/55 text-[10px]">Wheels</div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.resumeGame()}
                className="w-full py-2.5 bg-[#b4232d] hover:bg-[#c92a35] text-[#f4ede1] text-sm font-semibold rounded border border-[#f2be49]/40 transition-colors cursor-pointer"
              >
                Continue Exploring
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.resetJourney()}
                className="w-full py-2 text-xs font-medium text-[#f4ede1]/70 hover:text-[#f4ede1] transition-colors cursor-pointer"
              >
                New Pilgrimage
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
