import { Compass as CompassIcon, MapPin, X } from 'lucide-react';
import { GUIDE_NPCS, LANDMARKS, TOTAL_TARGETS, type GameSnapshot } from '../game/data';

interface JournalModalProps {
  snapshot: GameSnapshot;
  onClose: () => void;
  onTravel: (landmarkId: string) => void;
}

export function JournalModal({ snapshot, onClose, onTravel }: JournalModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0d0a08]/75 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Heritage Journal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[84vh] flex flex-col bg-[#1a1511] border border-[#d99b26]/35 rounded-md overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#f4ede1]/10">
          <div>
            <p className="text-xs font-mono tracking-wider text-[#f2be49]/90 uppercase">
              Heritage Journal · Nepal Valley
            </p>
            <h2
              className="mt-1 text-2xl font-semibold text-[#f4ede1]"
              style={{ fontFamily: 'Cinzel, Georgia, serif' }}
            >
              Chronicle of Sacred Sites
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-[#f4ede1]/65">
              <span>
                Landmarks {snapshot.discoveredLandmarks.length}/{TOTAL_TARGETS.landmarks}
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

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto journal-scroll px-6 py-5 space-y-6">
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
                    <button
                      type="button"
                      onClick={() => onTravel(lm.id)}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#b4232d] hover:bg-[#c92c37] text-[#f4ede1] rounded transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Visit
                    </button>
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

          {/* Cultural Guides Section */}
          <div className="pt-4 border-t border-[#f4ede1]/10">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#f2be49] mb-3">
              <CompassIcon className="w-4 h-4" />
              Valley Guides
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {GUIDE_NPCS.map((g) => {
                const met = snapshot.greetedGuides.includes(g.id);
                return (
                  <div
                    key={g.id}
                    className={`p-3 rounded border text-xs ${
                      met
                        ? 'bg-[#231c16] border-[#d99b26]/30 text-[#f4ede1]/90'
                        : 'bg-[#16120e] border-[#f4ede1]/10 text-[#f4ede1]/50'
                    }`}
                  >
                    <div className="font-semibold text-[#f4ede1]">{g.name}</div>
                    <div className="text-[11px] text-[#f2be49]/80">
                      {g.role} · {g.region}
                    </div>
                    <div className="mt-1.5 text-[11px] leading-relaxed">
                      {met ? g.topicTitle : 'Unmet — look for their lantern glow.'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
