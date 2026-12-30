import { LANDMARKS, RELICS, type GameSnapshot } from '../game/data';
import { LAKE_CENTER, LAKE_RADIUS } from '../game/terrain';

interface CompassProps {
  snapshot: GameSnapshot;
}

/**
 * Compact inline SVG Valley Compass showing player facing, Phewa Lake,
 * 12 landmark markers, uncollected golden butter lamps, and Heritage Rank.
 * Uses solid/rgba backing (no backdrop-filter over WebGL).
 */
export function Compass({ snapshot }: CompassProps) {
  const size = 122;
  const cx = size / 2;
  const cy = size / 2;
  const mapRadius = 112; // wider world view so Pokhara, Chitwan & Mustang appear clearly
  const rInner = 48;

  const project = (wx: number, wz: number) => {
    const dx = wx - snapshot.playerX;
    const dz = wz - snapshot.playerZ;
    const dist = Math.hypot(dx, dz);
    const scale = Math.min(dist, mapRadius) / mapRadius;
    const ang = Math.atan2(dx, dz);
    return {
      x: cx + Math.sin(ang) * scale * rInner,
      y: cy + Math.cos(ang) * scale * rInner,
      clamped: dist > mapRadius,
    };
  };

  const lakePt = project(LAKE_CENTER.x, LAKE_CENTER.z);
  const lakeR = (LAKE_RADIUS / mapRadius) * rInner;
  const headingDeg = (-snapshot.playerHeading * 180) / Math.PI + 180;

  return (
    <div
      className="flex flex-col items-end gap-1 pointer-events-none"
      aria-label="Valley compass map"
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="block"
      >
        <defs>
          <clipPath id="compass-clip">
            <circle cx={cx} cy={cy} r={rInner + 2} />
          </clipPath>
        </defs>

        {/* Outer lacquered brass ring */}
        <circle
          cx={cx}
          cy={cy}
          r={58}
          fill="rgba(21, 18, 15, 0.82)"
          stroke="rgba(217, 155, 38, 0.55)"
          strokeWidth="1.5"
        />
        <circle
          cx={cx}
          cy={cy}
          r={50}
          fill="none"
          stroke="rgba(244, 237, 225, 0.12)"
          strokeWidth="1"
        />

        {/* Subtle region hints inside clip */}
        <g clipPath="url(#compass-clip)">
          <circle
            cx={lakePt.x}
            cy={lakePt.y}
            r={lakeR}
            fill="rgba(56, 134, 168, 0.28)"
            stroke="rgba(120, 200, 230, 0.45)"
            strokeWidth="0.8"
          />
          {/* Faint crosshairs */}
          <line x1={cx} y1={14} x2={cx} y2={size - 14} stroke="rgba(244,237,225,0.08)" strokeWidth="1" />
          <line x1={14} y1={cy} x2={size - 14} y2={cy} stroke="rgba(244,237,225,0.08)" strokeWidth="1" />
        </g>

        {/* Cardinal Labels */}
        <text x={cx} y={13} textAnchor="middle" fill="#f2be49" fontSize="9" fontWeight="700" fontFamily="Cinzel, serif">
          N
        </text>
        <text x={cx} y={size - 5} textAnchor="middle" fill="rgba(244,237,225,0.55)" fontSize="8" fontFamily="Plus Jakarta Sans, sans-serif">
          S
        </text>
        <text x={size - 7} y={cy + 3} textAnchor="middle" fill="rgba(244,237,225,0.55)" fontSize="8" fontFamily="Plus Jakarta Sans, sans-serif">
          E
        </text>
        <text x={7} y={cy + 3} textAnchor="middle" fill="rgba(244,237,225,0.55)" fontSize="8" fontFamily="Plus Jakarta Sans, sans-serif">
          W
        </text>

        {/* Uncollected Relic butter lamps */}
        {RELICS.map((r) => {
          if (snapshot.collectedRelics.includes(r.id)) return null;
          const pt = project(r.x, r.z);
          if (pt.clamped) return null;
          return <circle key={r.id} cx={pt.x} cy={pt.y} r={1.8} fill="#f2be49" opacity="0.8" />;
        })}

        {/* Heritage Landmarks (crimson=undiscovered, bright gold=discovered) */}
        {LANDMARKS.map((lm) => {
          const found = snapshot.discoveredLandmarks.includes(lm.id);
          const pt = project(lm.x, lm.z);
          return (
            <g key={lm.id} transform={`translate(${pt.x}, ${pt.y}) rotate(45)`}>
              <rect
                x={-2.8}
                y={-2.8}
                width={5.6}
                height={5.6}
                fill={found ? '#f2be49' : '#c92a35'}
                stroke="#15120f"
                strokeWidth="0.9"
              />
            </g>
          );
        })}

        {/* Player heading chevron */}
        <g transform={`translate(${cx}, ${cy}) rotate(${headingDeg})`}>
          <polygon points="0,-7 4.5,5 0,2.5 -4.5,5" fill="#f4ede1" stroke="#15120f" strokeWidth="1" />
        </g>
      </svg>

      <div className="flex items-center gap-1.5 text-[10px] font-mono tabular-nums text-[#f4ede1]/82 tracking-tight pr-1">
        <span>{snapshot.elevationMeters.toLocaleString()} m</span>
        <span aria-hidden="true">·</span>
        <span>{snapshot.score.toLocaleString()} pts</span>
      </div>
      <div className="text-[10px] text-[#f2be49]/90 font-medium pr-1">
        {snapshot.rankTitle}
      </div>
    </div>
  );
}
