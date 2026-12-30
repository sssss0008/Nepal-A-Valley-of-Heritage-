/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Drum,
  Eye,
  Gamepad2,
  Globe,
  Grid,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Smartphone,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { BaghChalModal } from './components/BaghChalModal';
import { ChangaChetModal } from './components/ChangaChetModal';
import { Compass } from './components/Compass';
import { FloatingLiveMap } from './components/FloatingLiveMap';
import { JournalModal } from './components/JournalModal';
import { LiveMapsAtlasModal } from './components/LiveMapsAtlasModal';
import { MadalModal } from './components/MadalModal';
import { MinimapRadar } from './components/MinimapRadar';
import { MobileControls } from './components/MobileControls';
import { PhotoModeOverlay } from './components/PhotoModeOverlay';
import { PotteryWheelModal } from './components/PotteryWheelModal';
import { SettingsDrawer } from './components/SettingsDrawer';
import { TitleScreen } from './components/TitleScreen';
import {
  DEFAULT_KEY_BINDINGS,
  DEFAULT_SETTINGS,
  QUESTS,
  TIME_LABELS,
  TIME_ORDER,
  TOTAL_TARGETS,
  WEATHER_LABELS,
  WEATHER_ORDER,
  type ActiveMiniGame,
  type GameSettings,
  type GameSnapshot,
  type KeyBindings,
  type TimeOfDay,
  type WeatherType,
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
  const [miniGame, setMiniGame] = useState<ActiveMiniGame>('none');
  const [gamesMenuOpen, setGamesMenuOpen] = useState(false);
  const [liveMapOpen, setLiveMapOpen] = useState(false);
  const [liveMapLandmarkId, setLiveMapLandmarkId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<GameSettings>({ ...DEFAULT_SETTINGS });
  const [keyBindings, setKeyBindings] = useState<KeyBindings>({ ...DEFAULT_KEY_BINDINGS });
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [touchVisible, setTouchVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(pointer: coarse)').matches ?? false;
  });

  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new NepalGameEngine(
      el,
      (nextSnap) => setSnap(nextSnap),
      (game) => {
        setGamesMenuOpen(false);
        setJournalOpen(false);
        setSettingsOpen(false);
        setMiniGame(game);
      },
    );
    engineRef.current = engine;
    setSettings(engine.getSettings());
    setKeyBindings(engine.getKeyBindings());

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync modal state to engine so player doesn't move or pause behind modals
  useEffect(() => {
    engineRef.current?.setModalOpen(journalOpen || miniGame !== 'none' || liveMapOpen || settingsOpen);
  }, [journalOpen, miniGame, liveMapOpen, settingsOpen]);

  // Global keyboard toggles for Journal, Live Map, HUD collapse (H), and Escape closing modals
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (snap?.mode === 'title') return;
      if (e.code === keyBindings.journal && !e.repeat && !snap?.photoMode) {
        setMiniGame('none');
        setGamesMenuOpen(false);
        setLiveMapOpen(false);
        setSettingsOpen(false);
        setJournalOpen((open) => !open);
      } else if (e.code === keyBindings.liveMap && !e.repeat && !snap?.photoMode) {
        setMiniGame('none');
        setGamesMenuOpen(false);
        setJournalOpen(false);
        setSettingsOpen(false);
        setLiveMapOpen((open) => !open);
      } else if (e.code === 'Escape' && !e.repeat) {
        if (settingsOpen) {
          setSettingsOpen(false);
        } else if (liveMapOpen) {
          setLiveMapOpen(false);
        } else if (miniGame !== 'none') {
          setMiniGame('none');
        } else if (journalOpen) {
          setJournalOpen(false);
        } else if (gamesMenuOpen) {
          setGamesMenuOpen(false);
        }
      } else if (e.code === 'KeyH' && !e.repeat && !snap?.photoMode && !liveMapOpen) {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [snap?.mode, snap?.photoMode, journalOpen, miniGame, gamesMenuOpen, liveMapOpen, settingsOpen, keyBindings.journal, keyBindings.liveMap]);

  const hasSavedProgress =
    !!snap &&
    (snap.discoveredLandmarks.length > 0 ||
      snap.collectedRelics.length > 0 ||
      snap.spunWheels.length > 0 ||
      snap.litBraziers.length > 0 ||
      snap.wonBaghChal ||
      snap.madalBestScore > 0);

  const showGameplayHud = snap && snap.mode !== 'title' && !snap.photoMode;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#12100e]">
      {/* Demo Key Quota Banner (sticky top z-50, never blocks full viewport) */}
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center fixed top-0 inset-x-0 z-50 shadow-sm flex items-center justify-center gap-3">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
          <button
            type="button"
            onClick={() => setQuotaExceeded(false)}
            className="text-amber-900/70 hover:text-amber-950 font-semibold cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {/* Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Title Screen */}
      {snap && snap.mode === 'title' && (
        <TitleScreen
          hasSavedProgress={hasSavedProgress}
          onStart={() => engineRef.current?.startGame()}
          onNewJourney={() => engineRef.current?.resetJourney()}
        />
      )}

      {/* Photo Mode Studio Overlay */}
      {snap && snap.photoMode && (
        <PhotoModeOverlay
          snapshot={snap}
          onClose={() => engineRef.current?.togglePhotoMode()}
          onSetTime={(t: TimeOfDay) => engineRef.current?.setTimeOfDay(t)}
          onSetWeather={(w: WeatherType) => engineRef.current?.setWeather(w)}
          onSetFov={(fov: number) => engineRef.current?.setPhotoFov(fov)}
          onCapture={(caption: string) => engineRef.current?.downloadPostcard(caption)}
        />
      )}

      {/* Active Playing Minimal HUD (>85% unobstructed center, zero backdrop-filter) */}
      {showGameplayHud && (
        <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-5">
          {/* Top Perimeter Row */}
          <div className="flex items-start justify-between gap-4">
            {/* Top-Left: Region & Pilgrimage Counters */}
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
                className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-[#f4ede1]/85"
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
                  Quests {snap.completedQuests.length}/{TOTAL_TARGETS.quests}
                </span>
              </div>
              {snap.activeQuestId && (() => {
                const aq = QUESTS.find((q) => q.id === snap.activeQuestId);
                if (!aq) return null;
                return (
                  <div
                    className="max-w-xs text-[11px] text-[#f2be49]"
                    style={{ textShadow: '0 1px 8px rgba(0,0,0,0.9)' }}
                  >
                    Ch.{aq.chapter}: {aq.title}
                  </div>
                );
              })()}
              {(snap.inBoat || snap.isGliding || snap.pointerLocked) && (
                <div className="text-[11px] font-mono text-[#93c5fd]" style={{ textShadow: '0 1px 6px rgba(0,0,0,0.85)' }}>
                  {snap.inBoat
                    ? 'Rowboat · W/S row · A/D steer · E shore'
                    : snap.isGliding
                      ? 'Paragliding · Release Space to descend'
                      : 'Look Locked · Press L or Esc to release'}
                </div>
              )}
            </div>

            {/* Top-Center: Non-blocking Landmark / Offering Toast */}
            <div className="hidden md:flex flex-1 justify-center">
              {snap.activeToast && (
                <div
                  key={snap.activeToast.id}
                  className="max-w-md px-5 py-2.5 bg-[#15120f]/86 border border-[#d99b26]/45 rounded text-center shadow-lg"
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

            {/* Top-Right: Dynamic Corner Radar Minimap (or fallback Compass) */}
            {settings.showRadarMinimap ? (
              <MinimapRadar snapshot={snap} />
            ) : (
              <Compass snapshot={snap} />
            )}
          </div>

          {/* Mobile-only toast */}
          {snap.activeToast && (
            <div className="md:hidden self-center mt-2 px-4 py-2 bg-[#15120f]/88 border border-[#d99b26]/45 rounded text-center max-w-[90vw]">
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#f2be49]">
                {snap.activeToast.kicker}
              </div>
              <div className="text-xs font-semibold text-[#f4ede1]">{snap.activeToast.title}</div>
            </div>
          )}

          {/* Bottom Area: Guide Dialog / Interact Prompt / Collapsible Control Dock */}
          <div className="flex flex-col items-center gap-2.5">
            {/* Guide Dialogue Panel */}
            {snap.activeDialog && (
              <div className="w-full max-w-xl px-5 py-4 bg-[#15120f]/92 border border-[#d99b26]/50 rounded shadow-2xl pointer-events-auto">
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
                  <div className="flex items-center gap-1.5">
                    {snap.activeDialog.nepaliSpeech && (
                      <button
                        type="button"
                        onClick={() => engineRef.current?.speakGuide(snap.activeDialog!.nepaliSpeech!)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-[#285675] hover:bg-[#336b91] text-[#f4ede1] rounded transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Nepali Voice
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => engineRef.current?.dismissDialog()}
                      className="px-3 py-1 text-xs font-medium bg-[#f4ede1]/10 hover:bg-[#f4ede1]/20 text-[#f4ede1] rounded transition-colors cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
                {snap.activeDialog.nepaliSpeech && (
                  <p className="mt-1.5 text-xs text-[#f2be49]/90">{snap.activeDialog.nepaliSpeech}</p>
                )}
                <p className="mt-1.5 text-sm leading-relaxed text-[#f4ede1]/90">
                  {snap.activeDialog.text}
                </p>
              </div>
            )}

            {/* Context Interact Prompt (E) */}
            {!snap.activeDialog && snap.nearbyPrompt && snap.mode === 'playing' && miniGame === 'none' && !journalOpen && (
              <button
                type="button"
                onClick={() => engineRef.current?.triggerInteract()}
                className="pointer-events-auto flex items-center gap-3 px-4 py-2 bg-[#15120f]/88 border border-[#f2be49]/65 rounded shadow-lg hover:bg-[#241d17] transition-colors cursor-pointer"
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

            {/* Quick Activities Mini-Menu */}
            {gamesMenuOpen && !dockCollapsed && (
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3 py-2 bg-[#15120f]/92 border border-[#d99b26]/45 rounded shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setGamesMenuOpen(false);
                    setMiniGame('baghchal');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#2a1f16] hover:bg-[#b4232d] text-[#f4ede1] border border-[#f2be49]/35 rounded-sm cursor-pointer"
                >
                  <Grid className="w-3.5 h-3.5 text-[#f2be49]" />
                  Bagh-Chal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGamesMenuOpen(false);
                    setMiniGame('madal');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#2a1f16] hover:bg-[#b4232d] text-[#f4ede1] border border-[#f2be49]/35 rounded-sm cursor-pointer"
                >
                  <Drum className="w-3.5 h-3.5 text-[#f2be49]" />
                  Madal Drum
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGamesMenuOpen(false);
                    setMiniGame('kite');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#2a1f16] hover:bg-[#b4232d] text-[#f4ede1] border border-[#f2be49]/35 rounded-sm cursor-pointer"
                >
                  <Wind className="w-3.5 h-3.5 text-[#f2be49]" />
                  Changa Chet
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGamesMenuOpen(false);
                    setMiniGame('pottery');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#2a1f16] hover:bg-[#d97326] text-[#f4ede1] border border-[#f2be49]/35 rounded-sm cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#f2be49]" />
                  Pottery Wheel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGamesMenuOpen(false);
                    engineRef.current?.teleportToLandmark('phewa-dock');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#2a1f16] hover:bg-[#285675] text-[#f4ede1] border border-[#f2be49]/35 rounded-sm cursor-pointer"
                >
                  Phewa Boat
                </button>
              </div>
            )}

            {/* Collapsible Bottom Control Dock */}
            <div className="flex flex-col items-center pointer-events-auto">
              <button
                type="button"
                onClick={() => setDockCollapsed((c) => !c)}
                className="inline-flex items-center gap-1 px-3 py-0.5 text-[10px] font-mono text-[#f4ede1]/75 hover:text-[#f4ede1] bg-[#15120f]/78 border border-b-0 border-[#f4ede1]/15 rounded-t transition-colors cursor-pointer"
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
                <div className="flex flex-wrap items-center justify-center gap-1.5 px-3 py-1.5 bg-[#15120f]/86 border border-[#d99b26]/30 rounded shadow-xl max-w-[96vw]">
                  {/* Time of Day + Auto Cycle */}
                  <div className="flex items-center gap-0.5 pr-1.5 border-r border-[#f4ede1]/12">
                    <Sun className="w-3.5 h-3.5 text-[#f2be49] mr-0.5" aria-hidden="true" />
                    {TIME_ORDER.map((tod: TimeOfDay) => (
                      <button
                        key={tod}
                        type="button"
                        onClick={() => engineRef.current?.setTimeOfDay(tod)}
                        className={`px-2 py-1 text-[10px] font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                          snap.timeOfDay === tod
                            ? 'bg-[#b4232d] text-[#f4ede1]'
                            : 'text-[#f4ede1]/70 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10'
                        }`}
                      >
                        {TIME_LABELS[tod]}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => engineRef.current?.toggleAutoCycle()}
                      title="Toggle automatic day/night cycle"
                      className={`px-2 py-1 text-[10px] font-mono rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                        snap.autoCycle
                          ? 'bg-[#d99b26] text-[#15120f] font-semibold'
                          : 'text-[#f4ede1]/65 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10'
                      }`}
                    >
                      Auto
                    </button>
                  </div>

                  {/* Weather Switcher */}
                  <div className="flex items-center gap-0.5 pr-1.5 border-r border-[#f4ede1]/12">
                    <CloudRain className="w-3.5 h-3.5 text-[#93c5fd] mr-0.5" aria-hidden="true" />
                    {WEATHER_ORDER.map((w: WeatherType) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => engineRef.current?.setWeather(w)}
                        className={`px-2 py-1 text-[10px] font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                          snap.weather === w
                            ? 'bg-[#285675] text-[#f4ede1]'
                            : 'text-[#f4ede1]/70 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10'
                        }`}
                      >
                        {WEATHER_LABELS[w]}
                      </button>
                    ))}
                  </div>

                  {/* Action Controls */}
                  <button
                    type="button"
                    onClick={() => engineRef.current?.toggleCameraView()}
                    title="Toggle 1st/3rd person view (C)"
                    className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-[#f4ede1]/85 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10 rounded-sm whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#f2be49]" />
                    {snap.cameraView === 'first' ? '1P' : '3P'}
                  </button>

                  <button
                    type="button"
                    onClick={() => engineRef.current?.togglePhotoMode()}
                    title="Open Photo Mode (P)"
                    className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-[#f4ede1]/85 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10 rounded-sm whitespace-nowrap cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#f2be49]" />
                    Photo
                  </button>

                  <button
                    type="button"
                    onClick={() => setGamesMenuOpen((o) => !o)}
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium rounded-sm whitespace-nowrap cursor-pointer ${
                      gamesMenuOpen
                        ? 'bg-[#d99b26] text-[#15120f]'
                        : 'text-[#f4ede1]/85 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10'
                    }`}
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                    Games
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setLiveMapLandmarkId(null);
                      setLiveMapOpen(true);
                    }}
                    title="Open Live Google Maps & 3D Scene (G)"
                    className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium bg-[#285675]/80 hover:bg-[#336b91] text-[#f4ede1] rounded-sm whitespace-nowrap cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5 text-[#f2be49]" />
                    Live Map
                  </button>

                  <button
                    type="button"
                    onClick={() => setJournalOpen(true)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-[#f4ede1]/85 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10 rounded-sm whitespace-nowrap cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#f2be49]" />
                    Journal
                  </button>

                  <button
                    type="button"
                    onClick={() => setTouchVisible((v) => !v)}
                    title="Toggle on-screen touch controls"
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium rounded-sm whitespace-nowrap cursor-pointer ${
                      touchVisible
                        ? 'bg-[#f4ede1]/18 text-[#f2be49]'
                        : 'text-[#f4ede1]/70 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    title="Ambient audio mixer, camera & keybindings"
                    aria-label="Open audio and controls settings"
                    className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-[#f4ede1]/85 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10 rounded-sm whitespace-nowrap cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#f2be49]" />
                    Audio
                  </button>

                  <button
                    type="button"
                    onClick={() => engineRef.current?.toggleMute()}
                    aria-label={snap.muted ? 'Unmute audio' : 'Mute audio'}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-[#f4ede1]/85 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10 rounded-sm whitespace-nowrap cursor-pointer"
                  >
                    {snap.muted ? (
                      <VolumeX className="w-3.5 h-3.5 text-[#f4ede1]/60" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-[#f2be49]" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      snap.mode === 'paused'
                        ? engineRef.current?.resumeGame()
                        : engineRef.current?.pauseGame()
                    }
                    aria-label={snap.mode === 'paused' ? 'Resume game' : 'Pause game'}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-[#f4ede1]/85 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10 rounded-sm whitespace-nowrap cursor-pointer"
                  >
                    {snap.mode === 'paused' ? (
                      <Play className="w-3.5 h-3.5 text-[#f2be49]" />
                    ) : (
                      <Pause className="w-3.5 h-3.5 text-[#f2be49]" />
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* On-Screen Mobile Touch Joystick & Actions */}
      {showGameplayHud && touchVisible && snap.mode === 'playing' && !journalOpen && miniGame === 'none' && !liveMapOpen && (
        <MobileControls
          inBoat={snap.inBoat}
          onMove={(x, y) => engineRef.current?.setVirtualMove(x, y)}
          onJump={() => engineRef.current?.triggerJump()}
          onSprint={(active) => engineRef.current?.setVirtualSprint(active)}
          onGlide={(active) => engineRef.current?.setVirtualGlide(active)}
          onInteract={() => engineRef.current?.triggerInteract()}
        />
      )}

      {/* Live Google Maps & Photorealistic 3D Scene Atlas Modal */}
      {snap && liveMapOpen && (
        <LiveMapsAtlasModal
          snapshot={snap}
          initialLandmarkId={liveMapLandmarkId}
          onClose={() => setLiveMapOpen(false)}
          onTravelInGame={(landmarkId) => {
            setLiveMapOpen(false);
            engineRef.current?.teleportToLandmark(landmarkId);
          }}
        />
      )}

      {/* Bagh-Chal Board Game Modal */}
      {miniGame === 'baghchal' && (
        <BaghChalModal
          onClose={() => setMiniGame('none')}
          onWin={() => engineRef.current?.recordBaghChalWin()}
          onTap={(capture) => engineRef.current?.audio.playBoardTap(capture)}
        />
      )}

      {/* Madal Folk Drum Rhythm Modal */}
      {snap && miniGame === 'madal' && (
        <MadalModal
          bestScore={snap.madalBestScore}
          onClose={() => setMiniGame('none')}
          onFinish={(score) => engineRef.current?.recordMadalScore(score)}
          onDrum={(head) => engineRef.current?.audio.playMadal(head)}
        />
      )}

      {/* Optional Floating Live Google Maps Minimap */}
      {showGameplayHud && settings.floatingGoogleMap && !journalOpen && !liveMapOpen && miniGame === 'none' && (
        <div className="fixed bottom-20 left-4 z-20 hidden sm:block">
          <FloatingLiveMap
            regionName={snap.currentRegion}
            onExpand={() => setLiveMapOpen(true)}
            onClose={() => {
              const next = { ...settings, floatingGoogleMap: false };
              setSettings(next);
              engineRef.current?.updateSettings(next);
            }}
          />
        </div>
      )}

      {/* Changa Chet Kite Flying Mini-Game */}
      {snap && miniGame === 'kite' && (
        <ChangaChetModal
          wonBefore={snap.wonKite}
          onClose={() => setMiniGame('none')}
          onWin={() => engineRef.current?.recordKiteWin()}
          onSwoosh={(cut) => engineRef.current?.audio.playKiteSwoosh(cut)}
        />
      )}

      {/* Bhaktapur Clay Pottery Wheel Mini-Game */}
      {snap && miniGame === 'pottery' && (
        <PotteryWheelModal
          bestScore={snap.potteryBestScore}
          onClose={() => setMiniGame('none')}
          onFinish={(score) => engineRef.current?.recordPotteryScore(score)}
        />
      )}

      {/* Ambient Audio Mixer & Controls Settings Drawer */}
      {snap && settingsOpen && (
        <SettingsDrawer
          mixer={snap.audioMixer}
          settings={settings}
          keyBindings={keyBindings}
          onChangeMixer={(next) => engineRef.current?.setAudioMixer(next)}
          onChangeSettings={(next) => {
            setSettings(next);
            engineRef.current?.updateSettings(next);
          }}
          onChangeKeyBindings={(next) => {
            setKeyBindings(next);
            engineRef.current?.setKeyBindings(next);
          }}
          onTestNepaliVoice={() =>
            engineRef.current?.speakGuide('नमस्ते यात्री! नेपालको सम्पदा उपत्यकामा स्वागत छ।')
          }
          onClose={() => setSettingsOpen(false)}
        />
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
          onOpenMiniGame={(game) => {
            setJournalOpen(false);
            setMiniGame(game);
          }}
          onOpenPhotoMode={() => {
            setJournalOpen(false);
            engineRef.current?.togglePhotoMode();
          }}
          onOpenLiveMap={(landmarkId) => {
            setJournalOpen(false);
            setLiveMapLandmarkId(landmarkId ?? null);
            setLiveMapOpen(true);
          }}
          onSelectOutfit={(id) => engineRef.current?.selectOutfit(id)}
          onSelectGlider={(id) => engineRef.current?.selectGlider(id)}
        />
      )}

      {/* Pause Modal */}
      {snap && snap.mode === 'paused' && !journalOpen && miniGame === 'none' && !liveMapOpen && (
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
              {snap.rankTitle} · {formatClock(snap.elapsedSeconds)} · {snap.score.toLocaleString()} pts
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
