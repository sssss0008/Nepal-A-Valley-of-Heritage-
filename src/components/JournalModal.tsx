import {
  Camera,
  CheckCircle2,
  Compass as CompassIcon,
  Drum,
  Globe,
  Grid,
  Lock,
  MapPin,
  Sailboat,
  ScrollText,
  Shirt,
  Sparkles,
  Wind,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  GLIDER_COLORS,
  GUIDE_NPCS,
  LANDMARKS,
  OUTFITS,
  QUESTS,
  TOTAL_TARGETS,
  WILDLIFE_SPECIES,
  type ActiveMiniGame,
  type GameSnapshot,
} from '../game/data';

interface JournalModalProps {
  snapshot: GameSnapshot;
  onClose: () => void;
  onTravel: (landmarkId: string) => void;
  onOpenMiniGame: (game: ActiveMiniGame) => void;
  onOpenPhotoMode: () => void;
  onOpenLiveMap: (landmarkId?: string) => void;
  onSelectOutfit: (id: string) => void;
  onSelectGlider: (id: string) => void;
}

type TabKey = 'quests' | 'landmarks' | 'guides' | 'wildlife' | 'wardrobe' | 'activities' | 'atlas';

const RANK_TIERS = [
  { name: 'Valley Visitor', min: 0 },
  { name: 'Trail Explorer', min: 1000 },
  { name: 'Temple Keeper', min: 2200 },
  { name: 'Mountain Pilgrim', min: 4000 },
  { name: 'Master of Heritage', min: 5800 },
  { name: 'Living Legend of Nepal', min: 7600 },
];

function hexColor(num: number): string {
  return `#${num.toString(16).padStart(6, '0')}`;
}

export function JournalModal({
  snapshot,
  onClose,
  onTravel,
  onOpenMiniGame,
  onOpenPhotoMode,
  onOpenLiveMap,
  onSelectOutfit,
  onSelectGlider,
}: JournalModalProps) {
  const [tab, setTab] = useState<TabKey>('quests');
  const nextTier = RANK_TIERS.find((t) => t.min > snapshot.score);
  const pct = Math.min(100, Math.round((snapshot.score / 6200) * 100));

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0d0a08]/78 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Heritage Journal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[86vh] flex flex-col bg-[#1a1511] border border-[#d99b26]/40 rounded-md overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#f4ede1]/10">
          <div>
            <p className="text-[11px] font-mono tracking-[0.16em] text-[#f2be49]/90 uppercase">
              Heritage Journal · {snapshot.rankTitle}
            </p>
            <h2
              className="mt-0.5 text-2xl font-semibold text-[#f4ede1]"
              style={{ fontFamily: 'Cinzel, Georgia, serif' }}
            >
              Chronicle of Nepal
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-[#f4ede1]/70">
              <span>
                Sites {snapshot.discoveredLandmarks.length}/{TOTAL_TARGETS.landmarks}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Lamps {snapshot.collectedRelics.length}/{TOTAL_TARGETS.relics}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Wheels {snapshot.spunWheels.length}/{TOTAL_TARGETS.wheels}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Braziers {snapshot.litBraziers.length}/{TOTAL_TARGETS.braziers}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Guides {snapshot.greetedGuides.length}/{TOTAL_TARGETS.guides}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close journal"
            className="p-2 text-[#f4ede1]/70 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10 rounded transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-6 py-2.5 bg-[#14100d] border-b border-[#f4ede1]/10 overflow-x-auto">
          {([
            ['quests', `Quests (${snapshot.completedQuests.length}/${TOTAL_TARGETS.quests})`],
            ['landmarks', `Landmarks (${TOTAL_TARGETS.landmarks})`],
            ['activities', 'Activities (6)'],
            ['wildlife', `Wildlife (${snapshot.spottedWildlife.length}/${TOTAL_TARGETS.wildlife})`],
            ['wardrobe', 'Wardrobe'],
            ['guides', `Guides (${TOTAL_TARGETS.guides})`],
            ['atlas', 'Rank & Controls'],
          ] as [TabKey, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-sm whitespace-nowrap transition-colors cursor-pointer ${
                tab === key
                  ? 'bg-[#b4232d] text-[#f4ede1]'
                  : 'text-[#f4ede1]/70 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto journal-scroll px-6 py-5">
          {tab === 'quests' && (
            <div className="space-y-3">
              {QUESTS.map((q) => {
                const done = snapshot.completedQuests.includes(q.id);
                const active = snapshot.activeQuestId === q.id;
                return (
                  <div
                    key={q.id}
                    className={`p-4 rounded border flex flex-wrap items-start justify-between gap-3 ${
                      done
                        ? 'bg-[#1c241b] border-[#22c55e]/40'
                        : active
                          ? 'bg-[#2a1f16] border-[#f2be49]/65'
                          : 'bg-[#16120e] border-[#f4ede1]/10 opacity-75'
                    }`}
                  >
                    <div className="space-y-1 max-w-xl">
                      <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-[#f2be49]">
                        <ScrollText className="w-3.5 h-3.5" />
                        Chapter {q.chapter} · {done ? 'Completed' : active ? 'Active Quest' : 'Upcoming'}
                      </div>
                      <h3 className="text-base font-semibold text-[#f4ede1]">
                        {q.title} <span className="text-xs font-normal text-[#f2be49]/80">({q.nepaliTitle})</span>
                      </h3>
                      <p className="text-xs text-[#f4ede1]/80 leading-relaxed">{q.summary}</p>
                      <div className="text-[11px] font-mono text-[#f2be49]">
                        Reward: {q.rewardLabel}
                      </div>
                    </div>
                    {done && <CheckCircle2 className="w-5 h-5 text-[#22c55e] shrink-0" />}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'wildlife' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {WILDLIFE_SPECIES.map((w) => {
                const spotted = snapshot.spottedWildlife.includes(w.id);
                return (
                  <div
                    key={w.id}
                    className={`p-4 rounded border ${
                      spotted
                        ? 'bg-[#231c16] border-[#d99b26]/45'
                        : 'bg-[#16120e] border-[#f4ede1]/10 opacity-70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-mono text-[#f2be49]">
                          {w.region} · {spotted ? 'Photographed' : 'Unspotted'}
                        </div>
                        <h3 className="text-base font-semibold text-[#f4ede1] mt-0.5">{w.name}</h3>
                        <div className="text-xs text-[#f2be49]/80">{w.nepaliName}</div>
                      </div>
                      {spotted ? (
                        <CheckCircle2 className="w-5 h-5 text-[#f2be49] shrink-0" />
                      ) : (
                        <Camera className="w-5 h-5 text-[#f4ede1]/35 shrink-0" />
                      )}
                    </div>
                    <p className="mt-2 text-xs text-[#f4ede1]/80 leading-relaxed">{w.description}</p>
                    <p className="mt-2 pt-2 border-t border-[#f4ede1]/10 text-[11px] text-[#f4ede1]/65 italic">
                      {spotted ? w.fact : 'Approach this species in the valley to record it in your wildlife journal.'}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'wardrobe' && (
            <div className="space-y-6">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-[#f2be49] mb-3">
                  <Shirt className="w-4 h-4" />
                  Nepali Outfits
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {OUTFITS.map((o) => {
                    const unlocked = snapshot.unlockedOutfits.includes(o.id);
                    const equipped = snapshot.activeOutfitId === o.id;
                    return (
                      <div
                        key={o.id}
                        className={`p-3.5 rounded border space-y-2 ${
                          equipped
                            ? 'bg-[#2a1f16] border-[#f2be49]'
                            : unlocked
                              ? 'bg-[#1f1914] border-[#f4ede1]/18'
                              : 'bg-[#15110d] border-[#f4ede1]/8 opacity-60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex gap-1">
                            {[o.vestColor, o.dauraColor, o.sashColor].map((c, idx) => (
                              <span
                                key={idx}
                                className="w-4 h-4 rounded-sm border border-black/40"
                                style={{ backgroundColor: hexColor(c) }}
                              />
                            ))}
                          </div>
                          {!unlocked && <Lock className="w-3.5 h-3.5 text-[#f4ede1]/45" />}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-[#f4ede1]">{o.name}</div>
                          <div className="text-[11px] text-[#f4ede1]/65">{o.subtitle}</div>
                        </div>
                        {unlocked ? (
                          <button
                            type="button"
                            onClick={() => onSelectOutfit(o.id)}
                            className={`w-full py-1.5 text-[11px] font-semibold rounded-sm cursor-pointer ${
                              equipped
                                ? 'bg-[#22c55e] text-[#15120f]'
                                : 'bg-[#b4232d] hover:bg-[#c92a35] text-[#f4ede1]'
                            }`}
                          >
                            {equipped ? 'Equipped' : 'Wear Outfit'}
                          </button>
                        ) : (
                          <div className="text-[10px] font-mono text-[#f2be49]/80">{o.unlockHint}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-[#f2be49] mb-3">
                  <Sparkles className="w-4 h-4" />
                  Paraglider Wing Colors
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {GLIDER_COLORS.map((g) => {
                    const unlocked = snapshot.unlockedGliders.includes(g.id);
                    const equipped = snapshot.activeGliderId === g.id;
                    return (
                      <div
                        key={g.id}
                        className={`p-3.5 rounded border space-y-2 ${
                          equipped
                            ? 'bg-[#2a1f16] border-[#f2be49]'
                            : unlocked
                              ? 'bg-[#1f1914] border-[#f4ede1]/18'
                              : 'bg-[#15110d] border-[#f4ede1]/8 opacity-60'
                        }`}
                      >
                        <div className="flex h-4 rounded-sm overflow-hidden border border-black/40">
                          {g.panels.map((c, idx) => (
                            <span key={idx} className="flex-1" style={{ backgroundColor: hexColor(c) }} />
                          ))}
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-[#f4ede1]">{g.name}</span>
                          {!unlocked && <Lock className="w-3.5 h-3.5 text-[#f4ede1]/45" />}
                        </div>
                        {unlocked ? (
                          <button
                            type="button"
                            onClick={() => onSelectGlider(g.id)}
                            className={`w-full py-1.5 text-[11px] font-semibold rounded-sm cursor-pointer ${
                              equipped
                                ? 'bg-[#22c55e] text-[#15120f]'
                                : 'bg-[#285675] hover:bg-[#336b91] text-[#f4ede1]'
                            }`}
                          >
                            {equipped ? 'Equipped' : 'Equip Wing'}
                          </button>
                        ) : (
                          <div className="text-[10px] font-mono text-[#f2be49]/80">{g.unlockHint}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'landmarks' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {LANDMARKS.map((lm) => {
                const found = snapshot.discoveredLandmarks.includes(lm.id);
                return (
                  <div
                    key={lm.id}
                    className={`p-4 rounded border transition-colors ${
                      found
                        ? 'bg-[#231c16] border-[#d99b26]/35'
                        : 'bg-[#16120e] border-[#f4ede1]/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-mono text-[#f4ede1]/55">
                          {lm.region} · {lm.elevationLabel}
                        </div>
                        <h3 className="mt-0.5 text-base font-semibold text-[#f4ede1]">
                          {lm.name}
                        </h3>
                        <div className="text-xs text-[#f2be49]/80">{lm.nepaliName}</div>
                      </div>
                      <div className="shrink-0 flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={() => onTravel(lm.id)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#b4232d] hover:bg-[#c92c37] text-[#f4ede1] rounded transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          Visit
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenLiveMap(lm.id)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1 text-[11px] font-medium bg-[#285675] hover:bg-[#336b91] text-[#f4ede1] rounded transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Globe className="w-3 h-3" />
                          Live 3D
                        </button>
                      </div>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-[#f4ede1]/80">
                      {lm.heritageDetail}
                    </p>

                    {found ? (
                      <ul className="mt-2.5 space-y-1.5 pt-2.5 border-t border-[#f4ede1]/10 text-[11px] leading-relaxed text-[#f4ede1]/70">
                        {lm.culturalFacts.map((fact, idx) => (
                          <li key={idx}>— {fact}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2.5 pt-2 border-t border-[#f4ede1]/10 text-[11px] italic text-[#f4ede1]/45">
                        Explore this site in the valley to record field notes.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'guides' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {GUIDE_NPCS.map((g) => {
                const met = snapshot.greetedGuides.includes(g.id);
                return (
                  <div
                    key={g.id}
                    className={`p-4 rounded border text-xs ${
                      met
                        ? 'bg-[#231c16] border-[#d99b26]/35 text-[#f4ede1]/90'
                        : 'bg-[#16120e] border-[#f4ede1]/10 text-[#f4ede1]/55'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-[#f4ede1] text-sm">{g.name}</div>
                      {met && <CheckCircle2 className="w-4 h-4 text-[#f2be49] shrink-0" />}
                    </div>
                    <div className="text-[11px] text-[#f2be49]/85 mt-0.5">
                      {g.role} · {g.region}
                    </div>
                    <div className="mt-2 text-[11px] leading-relaxed text-[#f4ede1]/75">
                      {met ? g.lore : 'Unmet — look for their glowing lantern in the region.'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'activities' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded border border-[#d99b26]/35 bg-[#231c16] flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-[#f2be49]">
                    <Grid className="w-4 h-4" />
                    <span className="text-xs font-mono uppercase tracking-wider">Board Game</span>
                  </div>
                  <h3 className="mt-1 text-lg font-semibold text-[#f4ede1]">Bagh-Chal (Tigers &amp; Goats)</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#f4ede1]/75">
                    Play Nepal’s traditional 5×5 strategy game as either Goats or Tigers against an AI opponent.
                  </p>
                  <div className="mt-2 text-[11px] font-mono text-[#f2be49]">
                    Status: {snapshot.wonBaghChal ? 'Victory Recorded (+350 pts)' : 'Unwon'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenMiniGame('baghchal')}
                  className="self-start px-4 py-2 text-xs font-semibold bg-[#b4232d] hover:bg-[#c92a35] text-[#f4ede1] rounded cursor-pointer"
                >
                  Play Bagh-Chal
                </button>
              </div>

              <div className="p-5 rounded border border-[#d99b26]/35 bg-[#231c16] flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-[#f2be49]">
                    <Drum className="w-4 h-4" />
                    <span className="text-xs font-mono uppercase tracking-wider">Rhythm Ceremony</span>
                  </div>
                  <h3 className="mt-1 text-lg font-semibold text-[#f4ede1]">Madal Folk Drum</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#f4ede1]/75">
                    Keep the 20-beat Durbar Square festival rhythm using Dhin (A) and Tang (D) drumheads.
                  </p>
                  <div className="mt-2 text-[11px] font-mono text-[#f2be49]">
                    Best Score: {snapshot.madalBestScore.toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenMiniGame('madal')}
                  className="self-start px-4 py-2 text-xs font-semibold bg-[#b4232d] hover:bg-[#c92a35] text-[#f4ede1] rounded cursor-pointer"
                >
                  Start Ceremony
                </button>
              </div>

              <div className="p-5 rounded border border-[#d99b26]/35 bg-[#231c16] flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-[#f2be49]">
                    <Wind className="w-4 h-4" />
                    <span className="text-xs font-mono uppercase tracking-wider">Dashain Sky Sport</span>
                  </div>
                  <h3 className="mt-1 text-lg font-semibold text-[#f4ede1]">Changa Chet Kite Battle</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#f4ede1]/75">
                    Steer your golden diamond kite through shifting Himalayan gusts and cut 3 rival kite strings.
                  </p>
                  <div className="mt-2 text-[11px] font-mono text-[#f2be49]">
                    Status: {snapshot.wonKite ? 'Sky Master (+300 pts)' : 'Unwon'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenMiniGame('kite')}
                  className="self-start px-4 py-2 text-xs font-semibold bg-[#b4232d] hover:bg-[#c92a35] text-[#f4ede1] rounded cursor-pointer"
                >
                  Fly Kite
                </button>
              </div>

              <div className="p-5 rounded border border-[#d99b26]/35 bg-[#231c16] flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-[#f2be49]">
                    <Sparkles className="w-4 h-4" />
                    <span className="text-xs font-mono uppercase tracking-wider">Artisan Craft</span>
                  </div>
                  <h3 className="mt-1 text-lg font-semibold text-[#f4ede1]">Bhaktapur Pottery Wheel</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#f4ede1]/75">
                    Sculpt traditional Gagri, Kalash, and Diyo terracotta shapes on the spinning lathe wheel.
                  </p>
                  <div className="mt-2 text-[11px] font-mono text-[#f2be49]">
                    Best Accuracy: {snapshot.potteryBestScore}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenMiniGame('pottery')}
                  className="self-start px-4 py-2 text-xs font-semibold bg-[#d97326] hover:bg-[#e88332] text-[#f4ede1] rounded cursor-pointer"
                >
                  Shape Clay
                </button>
              </div>

              <div className="p-5 rounded border border-[#d99b26]/35 bg-[#231c16] flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-[#f2be49]">
                    <Sailboat className="w-4 h-4" />
                    <span className="text-xs font-mono uppercase tracking-wider">Lake Exploration</span>
                  </div>
                  <h3 className="mt-1 text-lg font-semibold text-[#f4ede1]">Phewa Lake Rowboat</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#f4ede1]/75">
                    Travel straight to Pokhara’s Phewa Dock, press E to board a wooden dunga, and row to Tal Barahi Island.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onTravel('phewa-dock')}
                  className="self-start px-4 py-2 text-xs font-semibold bg-[#285675] hover:bg-[#336b91] text-[#f4ede1] rounded cursor-pointer"
                >
                  Travel to Dock
                </button>
              </div>

              <div className="p-5 rounded border border-[#d99b26]/35 bg-[#231c16] flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-[#f2be49]">
                    <Camera className="w-4 h-4" />
                    <span className="text-xs font-mono uppercase tracking-wider">Photography</span>
                  </div>
                  <h3 className="mt-1 text-lg font-semibold text-[#f4ede1]">Scenic Photo Mode</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#f4ede1]/75">
                    Frame Himalayan views with zoom, custom lighting, weather toggles, and download framed PNG postcards.
                  </p>
                  <div className="mt-2 text-[11px] font-mono text-[#f2be49]">
                    Postcards Saved: {snapshot.postcardsTaken}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenPhotoMode}
                  className="self-start px-4 py-2 text-xs font-semibold bg-[#d99b26] hover:bg-[#e8a828] text-[#15120f] rounded cursor-pointer"
                >
                  Open Photo Mode
                </button>
              </div>
            </div>
          )}

          {tab === 'atlas' && (
            <div className="space-y-5">
              {/* Rank progress */}
              <div className="p-4 rounded border border-[#d99b26]/35 bg-[#231c16]">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#f4ede1]">
                    Rank: <span className="text-[#f2be49]">{snapshot.rankTitle}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[#f4ede1]/75">
                    {snapshot.score.toLocaleString()} pts
                    {nextTier ? ` / ${nextTier.min.toLocaleString()} for ${nextTier.name}` : ' (Max Rank)'}
                  </span>
                </div>
                <div className="h-2 bg-[#120e0b] rounded overflow-hidden">
                  <div className="h-full bg-[#d99b26] transition-all" style={{ width: `${pct}%` }} />
                </div>
              </div>

              {/* Regions & Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded border border-[#f4ede1]/10 bg-[#16120e] space-y-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-[#f2be49]">
                    <CompassIcon className="w-4 h-4" />
                    Living World Features
                  </h3>
                  <ul className="space-y-1.5 text-[#f4ede1]/80 leading-relaxed">
                    <li>— Pokhara Phewa Lake, rowboats &amp; Tal Barahi Island</li>
                    <li>— Chitwan sal grove, watchtower &amp; armored rhinos</li>
                    <li>— Upper Mustang sky-cave cliffs &amp; striped gompa</li>
                    <li>— Asan Bazaar colorful spice, brass &amp; fabric stalls</li>
                    <li>— Tihar sky lanterns, floating diyo lamps &amp; fireflies</li>
                    <li>— 10 wandering villagers &amp; doko porters along trails</li>
                    <li>— Dynamic Clear, Mist, Rain &amp; Snow weather modes</li>
                    <li>— Automatic Day/Night cycle with dusk temple bells</li>
                  </ul>
                </div>

                <div className="p-4 rounded border border-[#f4ede1]/10 bg-[#16120e] space-y-2">
                  <h3 className="text-sm font-semibold text-[#f2be49]">Explorer Controls</h3>
                  <div className="grid grid-cols-2 gap-y-1.5 font-mono text-[11px] text-[#f4ede1]/82">
                    <span className="text-[#f2be49]">WASD / Arrows</span><span>Move / Row boat</span>
                    <span className="text-[#f2be49]">Shift</span><span>Sprint faster</span>
                    <span className="text-[#f2be49]">Space (Hold)</span><span>Jump &amp; Paraglide</span>
                    <span className="text-[#f2be49]">E</span><span>Interact / Boat</span>
                    <span className="text-[#f2be49]">C</span><span>1st / 3rd Person</span>
                    <span className="text-[#f2be49]">L</span><span>Toggle Pointer Lock</span>
                    <span className="text-[#f2be49]">P</span><span>Photo Mode / PNG</span>
                    <span className="text-[#f2be49]">T / V</span><span>Cycle Sky / Weather</span>
                    <span className="text-[#f2be49]">J / H</span><span>Journal / Hide Dock</span>
                    <span className="text-[#f2be49]">M / Esc</span><span>Mute / Pause</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
