import { Keyboard, Sliders, Volume2, X } from 'lucide-react';
import { useState } from 'react';
import type { AudioMixerState, GameSettings, KeyBindings } from '../game/data';

interface SettingsDrawerProps {
  mixer: AudioMixerState;
  settings: GameSettings;
  keyBindings: KeyBindings;
  onChangeMixer: (next: AudioMixerState) => void;
  onChangeSettings: (next: GameSettings) => void;
  onChangeKeyBindings: (next: KeyBindings) => void;
  onTestNepaliVoice: () => void;
  onClose: () => void;
}

const KEY_LABELS: { field: keyof KeyBindings; label: string }[] = [
  { field: 'interact', label: 'Interact / Board Boat' },
  { field: 'jump', label: 'Jump / Hold Paraglide' },
  { field: 'viewToggle', label: '1st / 3rd Person View' },
  { field: 'photoMode', label: 'Photo Mode' },
  { field: 'journal', label: 'Heritage Journal' },
  { field: 'liveMap', label: 'Live Google Maps' },
];

export function SettingsDrawer({
  mixer,
  settings,
  keyBindings,
  onChangeMixer,
  onChangeSettings,
  onChangeKeyBindings,
  onTestNepaliVoice,
  onClose,
}: SettingsDrawerProps) {
  const [rebinding, setRebinding] = useState<keyof KeyBindings | null>(null);

  const toggleChannel = (key: 'wind' | 'bells' | 'river' | 'flute' | 'rain') => {
    onChangeMixer({ ...mixer, [key]: !mixer[key] });
  };

  const setVol = (key: 'windVol' | 'bellsVol' | 'riverVol' | 'fluteVol' | 'rainVol', val: number) => {
    onChangeMixer({ ...mixer, [key]: val });
  };

  const startRebind = (field: keyof KeyBindings) => {
    setRebinding(field);
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code !== 'Escape') {
        onChangeKeyBindings({ ...keyBindings, [field]: e.code });
      }
      setRebinding(null);
      window.removeEventListener('keydown', onKey, true);
    };
    window.addEventListener('keydown', onKey, true);
  };

  const fmtKey = (code: string) => code.replace(/^Key/, '').replace(/^Digit/, '');

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-end bg-[#0d0a08]/62 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Audio, Camera & Controls Settings"
      onClick={onClose}
    >
      <div
        className="h-full w-full max-w-sm flex flex-col bg-[#1a1511] border-l border-[#d99b26]/45 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#f4ede1]/10">
          <div>
            <p className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#f2be49]">
              Audio &amp; Controls
            </p>
            <h2 className="text-lg font-semibold text-[#f4ede1]" style={{ fontFamily: 'Cinzel, Georgia, serif' }}>
              Valley Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-2 text-[#f4ede1]/70 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10 rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto journal-scroll p-5 space-y-6 text-xs">
          {/* Ambient Audio Mixer */}
          <section className="space-y-3">
            <h3 className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#f2be49]">
              <Volume2 className="w-4 h-4" />
              Ambient Soundscape Mixer
            </h3>

            {([
              ['wind', 'windVol', 'Mountain Winds'],
              ['bells', 'bellsVol', 'Prayer Bell Resonance'],
              ['river', 'riverVol', 'Flowing River & Waterfalls'],
              ['flute', 'fluteVol', 'Festival Bansuri Flute'],
              ['rain', 'rainVol', 'Monsoon Rain'],
            ] as const).map(([toggleKey, volKey, label]) => (
              <div key={toggleKey} className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-[#f4ede1]/90 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mixer[toggleKey]}
                      onChange={() => toggleChannel(toggleKey)}
                      className="accent-[#b4232d]"
                    />
                    {label}
                  </label>
                  <span className="font-mono tabular-nums text-[10px] text-[#f2be49]">
                    {mixer[toggleKey] ? `${Math.round(mixer[volKey] * 100)}%` : 'Off'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  disabled={!mixer[toggleKey]}
                  value={mixer[volKey]}
                  onChange={(e) => setVol(volKey, parseFloat(e.target.value))}
                  className="w-full accent-[#d99b26] disabled:opacity-35"
                />
              </div>
            ))}

            {/* Spoken Nepali Voice Toggle */}
            <div className="pt-2 border-t border-[#f4ede1]/10 flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-[#f4ede1]/90 cursor-pointer">
                <input
                  type="checkbox"
                  checked={mixer.nepaliVoice}
                  onChange={() => onChangeMixer({ ...mixer, nepaliVoice: !mixer.nepaliVoice })}
                  className="accent-[#b4232d]"
                />
                Spoken Nepali Greetings
              </label>
              <button
                type="button"
                onClick={onTestNepaliVoice}
                className="px-2.5 py-1 text-[10px] font-medium bg-[#285675] hover:bg-[#336b91] text-[#f4ede1] rounded-sm cursor-pointer"
              >
                Test Voice
              </button>
            </div>
          </section>

          {/* Camera & HUD Preferences */}
          <section className="space-y-3 pt-4 border-t border-[#f4ede1]/10">
            <h3 className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#f2be49]">
              <Sliders className="w-4 h-4" />
              Camera &amp; HUD
            </h3>

            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-[#f4ede1]/85">Camera Smoothing</span>
                <span className="font-mono tabular-nums text-[10px] text-[#f2be49]">
                  {Math.round(settings.cameraSmoothing * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={settings.cameraSmoothing}
                onChange={(e) =>
                  onChangeSettings({ ...settings, cameraSmoothing: parseFloat(e.target.value) })
                }
                className="w-full accent-[#d99b26]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-[#f4ede1]/85">Look Sensitivity</span>
                <span className="font-mono tabular-nums text-[10px] text-[#f2be49]">
                  {settings.lookSensitivity.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min={0.4}
                max={2}
                step={0.1}
                value={settings.lookSensitivity}
                onChange={(e) =>
                  onChangeSettings({ ...settings, lookSensitivity: parseFloat(e.target.value) })
                }
                className="w-full accent-[#d99b26]"
              />
            </div>

            <label className="flex items-center justify-between pt-1 cursor-pointer text-[#f4ede1]/85">
              <span>Show Corner Radar Minimap</span>
              <input
                type="checkbox"
                checked={settings.showRadarMinimap}
                onChange={() =>
                  onChangeSettings({ ...settings, showRadarMinimap: !settings.showRadarMinimap })
                }
                className="accent-[#b4232d]"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer text-[#f4ede1]/85">
              <span>Floating Live Google Maps Minimap</span>
              <input
                type="checkbox"
                checked={settings.floatingGoogleMap}
                onChange={() =>
                  onChangeSettings({ ...settings, floatingGoogleMap: !settings.floatingGoogleMap })
                }
                className="accent-[#b4232d]"
              />
            </label>
          </section>

          {/* Custom Keybindings */}
          <section className="space-y-2.5 pt-4 border-t border-[#f4ede1]/10">
            <h3 className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#f2be49]">
              <Keyboard className="w-4 h-4" />
              Custom Keybindings
            </h3>

            <div className="space-y-1.5">
              {KEY_LABELS.map(({ field, label }) => (
                <div key={field} className="flex items-center justify-between gap-2">
                  <span className="text-[#f4ede1]/80">{label}</span>
                  <button
                    type="button"
                    onClick={() => startRebind(field)}
                    className={`min-w-[74px] px-2.5 py-1 text-[10px] font-mono rounded-sm border cursor-pointer ${
                      rebinding === field
                        ? 'bg-[#b4232d] border-[#f2be49] text-[#f4ede1]'
                        : 'bg-[#261f18] border-[#f4ede1]/20 text-[#f2be49] hover:border-[#f2be49]'
                    }`}
                  >
                    {rebinding === field ? 'Press Key…' : fmtKey(keyBindings[field])}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
