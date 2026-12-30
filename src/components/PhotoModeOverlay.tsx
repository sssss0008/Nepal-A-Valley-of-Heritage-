import { Camera, Grid3x3, X } from 'lucide-react';
import { useState } from 'react';
import {
  TIME_LABELS,
  TIME_ORDER,
  WEATHER_LABELS,
  WEATHER_ORDER,
  type GameSnapshot,
  type TimeOfDay,
  type WeatherType,
} from '../game/data';

interface PhotoModeOverlayProps {
  snapshot: GameSnapshot;
  onClose: () => void;
  onSetTime: (t: TimeOfDay) => void;
  onSetWeather: (w: WeatherType) => void;
  onSetFov: (fov: number) => void;
  onCapture: (caption: string) => void;
}

export function PhotoModeOverlay({
  snapshot,
  onClose,
  onSetTime,
  onSetWeather,
  onSetFov,
  onCapture,
}: PhotoModeOverlayProps) {
  const [caption, setCaption] = useState(snapshot.currentRegion);
  const [showGrid, setShowGrid] = useState(true);

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between p-5">
      {/* Subtle Rule-of-Thirds Composition Grid */}
      {showGrid && (
        <svg className="fixed inset-0 w-full h-full pointer-events-none" aria-hidden="true">
          <line x1="33.33%" y1="0" x2="33.33%" y2="100%" stroke="rgba(244,237,225,0.2)" strokeWidth="1" />
          <line x1="66.66%" y1="0" x2="66.66%" y2="100%" stroke="rgba(244,237,225,0.2)" strokeWidth="1" />
          <line x1="0" y1="33.33%" x2="100%" y2="33.33%" stroke="rgba(244,237,225,0.2)" strokeWidth="1" />
          <line x1="0" y1="66.66%" x2="100%" y2="66.66%" stroke="rgba(244,237,225,0.2)" strokeWidth="1" />
        </svg>
      )}

      {/* Corner Viewfinder Brackets */}
      <div className="fixed top-4 left-4 w-7 h-7 border-t-2 border-l-2 border-[#f2be49]/80 pointer-events-none" />
      <div className="fixed top-4 right-4 w-7 h-7 border-t-2 border-r-2 border-[#f2be49]/80 pointer-events-none" />
      <div className="fixed bottom-4 left-4 w-7 h-7 border-b-2 border-l-2 border-[#f2be49]/80 pointer-events-none" />
      <div className="fixed bottom-4 right-4 w-7 h-7 border-b-2 border-r-2 border-[#f2be49]/80 pointer-events-none" />

      {/* Top Strip */}
      <div className="relative z-10 flex items-center justify-between pointer-events-auto">
        <div className="text-xs font-mono tracking-[0.18em] uppercase text-[#f2be49] bg-[#15120f]/82 px-3 py-1.5 border border-[#d99b26]/35 rounded-sm">
          Photo Mode · {snapshot.postcardsTaken} Saved
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#15120f]/82 hover:bg-[#231d17] text-[#f4ede1] border border-[#f4ede1]/20 rounded-sm cursor-pointer"
          >
            <Grid3x3 className="w-3.5 h-3.5 text-[#f2be49]" />
            Grid
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit photo mode"
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[#15120f]/82 hover:bg-[#231d17] text-[#f4ede1] border border-[#f4ede1]/20 rounded-sm cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Exit
          </button>
        </div>
      </div>

      {/* Bottom Postcard Studio Bar */}
      <div className="relative z-10 self-center w-full max-w-4xl bg-[#15120f]/88 border border-[#d99b26]/40 rounded px-4 py-3 flex flex-wrap items-center justify-between gap-3 pointer-events-auto shadow-2xl">
        <div className="flex flex-col gap-1 min-w-[180px] flex-1">
          <label htmlFor="postcard-caption" className="text-[10px] font-mono uppercase tracking-wider text-[#f2be49]">
            Postcard Caption
          </label>
          <input
            id="postcard-caption"
            type="text"
            maxLength={42}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Name your view…"
            className="px-2.5 py-1.5 bg-[#0e0b09] border border-[#f4ede1]/20 rounded-sm text-xs text-[#f4ede1] focus:outline-none focus:border-[#f2be49]"
          />
        </div>

        <div className="flex flex-col gap-1 w-36">
          <div className="flex justify-between text-[10px] font-mono text-[#f4ede1]/75">
            <span>Zoom (FOV)</span>
            <span>{Math.round(snapshot.photoFov)}°</span>
          </div>
          <input
            type="range"
            min={26}
            max={78}
            value={snapshot.photoFov}
            onChange={(e) => onSetFov(Number(e.target.value))}
            className="accent-[#d99b26] cursor-pointer"
          />
        </div>

        <div className="flex items-center gap-1">
          {TIME_ORDER.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onSetTime(t)}
              className={`px-2 py-1 text-[10px] font-medium rounded-sm cursor-pointer ${
                snapshot.timeOfDay === t
                  ? 'bg-[#b4232d] text-[#f4ede1]'
                  : 'text-[#f4ede1]/75 hover:bg-[#f4ede1]/10'
              }`}
            >
              {TIME_LABELS[t]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          {WEATHER_ORDER.map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => onSetWeather(w)}
              className={`px-2 py-1 text-[10px] font-medium rounded-sm cursor-pointer ${
                snapshot.weather === w
                  ? 'bg-[#d99b26] text-[#15120f]'
                  : 'text-[#f4ede1]/75 hover:bg-[#f4ede1]/10'
              }`}
            >
              {WEATHER_LABELS[w]}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onCapture(caption)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#b4232d] hover:bg-[#c92a35] text-[#f4ede1] text-xs font-semibold rounded-sm border border-[#f2be49]/50 cursor-pointer whitespace-nowrap"
        >
          <Camera className="w-3.5 h-3.5" />
          Save Postcard
        </button>
      </div>
    </div>
  );
}
