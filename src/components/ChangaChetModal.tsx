import { Wind, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface ChangaChetModalProps {
  wonBefore: boolean;
  onClose: () => void;
  onWin: () => void;
  onSwoosh: (cut: boolean) => void;
}

interface RivalKite {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  cut: boolean;
  fallVy: number;
  phase: number;
}

const TARGET_CUTS = 3;

export function ChangaChetModal({ wonBefore, onClose, onWin, onSwoosh }: ChangaChetModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cuts, setCuts] = useState(0);
  const [tension, setTension] = useState(32);
  const [windLabel, setWindLabel] = useState('East Breeze');
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  const wonRef = useRef(false);
  const stateRef = useRef({
    px: 260,
    py: 210,
    tx: 260,
    ty: 210,
    tension: 32,
    windX: 18,
    windTimer: 0,
    cuts: 0,
    pulling: false,
    rivals: [] as RivalKite[],
    status: 'playing' as 'playing' | 'won' | 'lost',
  });

  const resetMatch = () => {
    wonRef.current = false;
    stateRef.current = {
      px: 260,
      py: 220,
      tx: 260,
      ty: 220,
      tension: 32,
      windX: 18,
      windTimer: 0,
      cuts: 0,
      pulling: false,
      status: 'playing',
      rivals: [
        { x: 110, y: 120, vx: 38, vy: 18, color: '#dc2626', cut: false, fallVy: 0, phase: 0.5 },
        { x: 420, y: 105, vx: -42, vy: 22, color: '#2563eb', cut: false, fallVy: 0, phase: 1.9 },
        { x: 310, y: 165, vx: 34, vy: -20, color: '#16a34a', cut: false, fallVy: 0, phase: 3.1 },
      ],
    };
    setCuts(0);
    setTension(32);
    setStatus('playing');
  };

  useEffect(() => {
    resetMatch();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();

    const drawKite = (x: number, y: number, color: string, tilt: number, cut: boolean) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);

      // Diamond kite body
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(20, 0);
      ctx.lineTo(0, 24);
      ctx.lineTo(-20, 0);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#f4ede1';
      ctx.stroke();

      // Bamboo cross spar
      ctx.beginPath();
      ctx.moveTo(-20, 0);
      ctx.lineTo(20, 0);
      ctx.moveTo(0, -24);
      ctx.lineTo(0, 24);
      ctx.strokeStyle = 'rgba(21,18,15,0.55)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Triangle tail
      ctx.beginPath();
      ctx.moveTo(0, 24);
      ctx.lineTo(-8, 36);
      ctx.lineTo(8, 36);
      ctx.closePath();
      ctx.fillStyle = cut ? '#64748b' : '#f2be49';
      ctx.fill();

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = stateRef.current;
      const w = canvas.width;
      const h = canvas.height;

      // Sky background (golden Kathmandu Dashain sky)
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#1e3a5f');
      grad.addColorStop(0.55, '#4b7aa1');
      grad.addColorStop(1, '#e8b382');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Himalayan ridge silhouette
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h - 75);
      ctx.lineTo(95, h - 125);
      ctx.lineTo(175, h - 92);
      ctx.lineTo(265, h - 148);
      ctx.lineTo(355, h - 102);
      ctx.lineTo(445, h - 134);
      ctx.lineTo(w, h - 88);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#2d241c';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h - 42);
      ctx.lineTo(140, h - 62);
      ctx.lineTo(280, h - 48);
      ctx.lineTo(420, h - 64);
      ctx.lineTo(w, h - 40);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      if (s.status === 'playing') {
        s.windTimer += dt;
        if (s.windTimer > 3.5) {
          s.windTimer = 0;
          s.windX = (Math.random() - 0.5) * 56;
          setWindLabel(s.windX >= 0 ? `East Gust ${Math.round(Math.abs(s.windX))}` : `West Gust ${Math.round(Math.abs(s.windX))}`);
        }

        // Smooth player kite steering
        s.px += (s.tx - s.px + s.windX * 0.25) * Math.min(1, dt * 6.5);
        s.py += (s.ty - s.py) * Math.min(1, dt * 6.5);
        s.px = Math.max(30, Math.min(w - 30, s.px));
        s.py = Math.max(32, Math.min(h - 90, s.py));

        // Tension climbs when pulling (Space or Mouse down)
        s.tension += (s.pulling ? 46 : -26) * dt;
        s.tension = Math.max(10, Math.min(100, s.tension));
        setTension(Math.round(s.tension));

        if (s.tension >= 99.5) {
          s.status = 'lost';
          setStatus('lost');
          onSwoosh(false);
        }

        // Move rival kites and check string crossings
        for (const r of s.rivals) {
          if (r.cut) {
            r.fallVy += 90 * dt;
            r.y += r.fallVy * dt;
            r.x += (s.windX * 0.6 + Math.sin(now * 0.005 + r.phase) * 28) * dt;
            continue;
          }
          r.phase += dt * 1.4;
          r.x += (r.vx + s.windX * 0.3) * dt;
          r.y += (r.vy + Math.sin(r.phase) * 24) * dt;
          if (r.x < 40 || r.x > w - 40) r.vx *= -1;
          if (r.y < 38 || r.y > h - 120) r.vy *= -1;

          // Check cut collision (player kite or player taut string near rival)
          const dist = Math.hypot(s.px - r.x, s.py - r.y);
          if (dist < 42 && (s.pulling || s.tension > 45)) {
            r.cut = true;
            r.fallVy = -35;
            s.cuts++;
            setCuts(s.cuts);
            onSwoosh(true);
            if (s.cuts >= TARGET_CUTS && !wonRef.current) {
              wonRef.current = true;
              s.status = 'won';
              setStatus('won');
              onWin();
            }
          }
        }
      }

      // Draw kite strings from bottom spool
      const spoolX = w * 0.5;
      const spoolY = h - 12;

      ctx.strokeStyle = s.pulling ? '#fef08a' : 'rgba(255,255,255,0.68)';
      ctx.lineWidth = s.pulling ? 2.2 : 1.3;
      ctx.beginPath();
      ctx.moveTo(spoolX, spoolY);
      ctx.quadraticCurveTo(spoolX + (s.px - spoolX) * 0.45, spoolY - 40, s.px, s.py);
      ctx.stroke();

      for (const r of s.rivals) {
        if (!r.cut) {
          ctx.strokeStyle = 'rgba(255,255,255,0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(spoolX + (r.x - spoolX) * 0.55, h);
          ctx.lineTo(r.x, r.y);
          ctx.stroke();
        }
        drawKite(r.x, r.y, r.color, Math.sin(now * 0.004 + r.phase) * 0.25 + (r.cut ? 1.1 : 0), r.cut);
      }

      drawKite(s.px, s.py, '#f2be49', ((s.tx - s.px) * 0.008) + (s.pulling ? -0.1 : 0.1), false);

      // Spool icon at bottom
      ctx.fillStyle = '#d99b26';
      ctx.fillRect(spoolX - 18, spoolY - 6, 36, 10);

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onSwoosh, onWin]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0d0a08]/80 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Changa Chet Kite Flying"
    >
      <div className="w-full max-w-xl bg-[#1a1511] border border-[#d99b26]/45 rounded-md overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#f4ede1]/10">
          <div>
            <p className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#f2be49]">
              Dashain Festival · चङ्गा चेट
            </p>
            <h2 className="text-xl font-semibold text-[#f4ede1]" style={{ fontFamily: 'Cinzel, Georgia, serif' }}>
              Changa Chet Kite Battle
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close kite mini-game"
            className="p-2 text-[#f4ede1]/70 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10 rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
            <span className="text-[#f2be49]">
              Cuts: {cuts}/{TARGET_CUTS} {wonBefore ? '· Previously Won' : ''}
            </span>
            <span className="inline-flex items-center gap-1 text-[#93c5fd]">
              <Wind className="w-3.5 h-3.5" />
              {windLabel}
            </span>
            <span className={tension > 80 ? 'text-[#fca5a5]' : 'text-[#f4ede1]/80'}>
              String Tension {tension}%
            </span>
          </div>

          <div className="h-1.5 bg-[#120e0b] rounded overflow-hidden">
            <div
              className={`h-full transition-all ${tension > 80 ? 'bg-[#ef4444]' : tension > 50 ? 'bg-[#f2be49]' : 'bg-[#22c55e]'}`}
              style={{ width: `${tension}%` }}
            />
          </div>

          <div className="relative rounded overflow-hidden border border-[#d99b26]/35">
            <canvas
              ref={canvasRef}
              width={540}
              height={320}
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                stateRef.current.tx = ((e.clientX - rect.left) / rect.width) * e.currentTarget.width;
                stateRef.current.ty = ((e.clientY - rect.top) / rect.height) * e.currentTarget.height;
              }}
              onPointerDown={() => {
                stateRef.current.pulling = true;
                onSwoosh(false);
              }}
              onPointerUp={() => {
                stateRef.current.pulling = false;
              }}
              onPointerLeave={() => {
                stateRef.current.pulling = false;
              }}
              className="w-full h-auto block cursor-crosshair touch-none"
            />

            {status !== 'playing' && (
              <div className="absolute inset-0 bg-[#0d0a08]/75 flex flex-col items-center justify-center gap-3 text-center p-4">
                <div className="text-2xl font-bold text-[#f2be49]" style={{ fontFamily: 'Cinzel, serif' }}>
                  {status === 'won' ? 'Changa Chet!' : 'String Snapped!'}
                </div>
                <p className="text-xs text-[#f4ede1]/80 max-w-xs">
                  {status === 'won'
                    ? 'You sliced all 3 rival kites above Kathmandu! +300 Heritage Points awarded.'
                    : 'Your string tension reached 100%. Release click to ease the spool between pulls.'}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={resetMatch}
                    className="px-4 py-2 bg-[#b4232d] hover:bg-[#c92a35] text-[#f4ede1] text-xs font-semibold rounded cursor-pointer"
                  >
                    Fly Again
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 bg-[#f4ede1]/15 hover:bg-[#f4ede1]/25 text-[#f4ede1] text-xs font-medium rounded cursor-pointer"
                  >
                    Return
                  </button>
                </div>
              </div>
            )}
          </div>

          <p className="text-[11px] text-[#f4ede1]/65 text-center">
            Move cursor over the sky to steer your golden kite. Hold click to pull taut and slice through rival kite strings!
          </p>
        </div>
      </div>
    </div>
  );
}
