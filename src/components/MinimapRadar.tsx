import { QUESTS, type GameSnapshot } from '../game/data';
import { LAKE_CENTER, LAKE_RADIUS, riverCenterX } from '../game/terrain';

interface MinimapRadarProps {
  snapshot: GameSnapshot;
}

const SIZE = 148;
const R = SIZE / 2;
const RANGE = 78; // world units visible from center to rim

export function MinimapRadar({ snapshot }: MinimapRadarProps) {
  const px = snapshot.playerX;
  const pz = snapshot.playerZ;
  const scale = (R - 10) / RANGE;

  const toMap = (wx: number, wz: number) => ({
    mx: R + (wx - px) * scale,
    my: R + (wz - pz) * scale,
  });

  // River path polyline relative to player
  const riverPts: string[] = [];
  for (let dz = -RANGE; dz <= RANGE; dz += 10) {
    const wz = pz + dz;
    const wx = riverCenterX(wz);
    const { mx, my } = toMap(wx, wz);
    riverPts.push(`${mx.toFixed(1)},${my.toFixed(1)}`);
  }

  const lake = toMap(LAKE_CENTER.x, LAKE_CENTER.z);

  // Active quest beacon direction
  const activeQuest = snapshot.activeQuestId
    ? QUESTS.find((q) => q.id === snapshot.activeQuestId) ?? null
    : null;
  let questAngle: number | null = null;
  let questDist = 0;
  let questDot: { mx: number; my: number } | null = null;
  if (activeQuest) {
    const dx = activeQuest.targetX - px;
    const dz = activeQuest.targetZ - pz;
    questDist = Math.round(Math.hypot(dx, dz));
    questAngle = Math.atan2(dx, -dz);
    const clampedR = Math.min(R - 11, questDist * scale);
    questDot = {
      mx: R + Math.sin(questAngle) * clampedR,
      my: R - Math.cos(questAngle) * clampedR,
    };
  }

  // Player heading cone
  const headingDeg = (-snapshot.playerHeading * 180) / Math.PI + 180;

  return (
    <div className="flex flex-col items-end gap-1 pointer-events-none select-none">
      <div className="relative rounded-full overflow-hidden border border-[#d99b26]/60 bg-[#120f0c]/88 shadow-lg">
        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label="Dynamic valley radar minimap">
          <defs>
            <clipPath id="radar-clip">
              <circle cx={R} cy={R} r={R - 2} />
            </clipPath>
          </defs>

          <g clipPath="url(#radar-clip)">
            {/* Subtle range rings */}
            <circle cx={R} cy={R} r={R * 0.36} fill="none" stroke="rgba(242,190,73,0.12)" strokeWidth="1" />
            <circle cx={R} cy={R} r={R * 0.68} fill="none" stroke="rgba(242,190,73,0.14)" strokeWidth="1" />

            {/* River */}
            <polyline
              points={riverPts.join(' ')}
              fill="none"
              stroke="rgba(59,130,246,0.48)"
              strokeWidth="4.5"
              strokeLinecap="round"
            />

            {/* Phewa Lake */}
            <circle
              cx={lake.mx}
              cy={lake.my}
              r={LAKE_RADIUS * scale}
              fill="rgba(37,99,235,0.34)"
              stroke="rgba(147,197,253,0.5)"
              strokeWidth="1"
            />

            {/* Radar Entities */}
            {snapshot.radarEntities.map((ent) => {
              const { mx, my } = toMap(ent.x, ent.z);
              if (Math.hypot(mx - R, my - R) > R - 6) return null;

              if (ent.kind === 'landmark') {
                return (
                  <rect
                    key={ent.id}
                    x={mx - 3}
                    y={my - 3}
                    width={6}
                    height={6}
                    fill={ent.done ? '#22c55e' : '#f2be49'}
                    stroke="#120e0b"
                    strokeWidth="0.9"
                    transform={`rotate(45 ${mx} ${my})`}
                  />
                );
              }
              if (ent.kind === 'guide') {
                return (
                  <circle
                    key={ent.id}
                    cx={mx}
                    cy={my}
                    r={2.8}
                    fill={ent.done ? '#94a3b8' : '#38bdf8'}
                  />
                );
              }
              if (ent.kind === 'relic') {
                return <circle key={ent.id} cx={mx} cy={my} r={2} fill="#fde047" />;
              }
              if (ent.kind === 'wildlife') {
                return <circle key={ent.id} cx={mx} cy={my} r={2.4} fill="#fb923c" />;
              }
              if (ent.kind === 'activity') {
                return <circle key={ent.id} cx={mx} cy={my} r={2.9} fill="#e11d48" stroke="#fef3c7" strokeWidth="0.8" />;
              }
              return null;
            })}

            {/* Active Quest Beacon */}
            {questDot && (
              <g>
                <circle cx={questDot.mx} cy={questDot.my} r={5.5} fill="none" stroke="#f2be49" strokeWidth="1.5" />
                <circle cx={questDot.mx} cy={questDot.my} r={2.5} fill="#f2be49" />
              </g>
            )}

            {/* Player View Cone & Arrow */}
            <g transform={`translate(${R},${R}) rotate(${headingDeg})`}>
              <path d="M 0 0 L -10 -22 A 24 24 0 0 1 10 -22 Z" fill="rgba(242,190,73,0.18)" />
              <polygon points="0,-6 4.5,5 0,2.5 -4.5,5" fill="#f4ede1" stroke="#b4232d" strokeWidth="1" />
            </g>
          </g>

          {/* Cardinal N indicator */}
          <text
            x={R}
            y={12}
            textAnchor="middle"
            fill="#f2be49"
            fontSize="8.5"
            fontFamily="IBM Plex Mono, monospace"
            fontWeight="700"
          >
            N
          </text>
        </svg>
      </div>

      {/* Compact legend & elevation */}
      <div
        className="text-[10px] font-mono tabular-nums text-[#f4ede1]/85 flex items-center gap-1.5"
        style={{ textShadow: '0 1px 6px rgba(0,0,0,0.85)' }}
      >
        <span>{snapshot.elevationMeters} m</span>
        {activeQuest && (
          <>
            <span aria-hidden="true">·</span>
            <span className="text-[#f2be49]">Quest {questDist}m</span>
          </>
        )}
      </div>
    </div>
  );
}
