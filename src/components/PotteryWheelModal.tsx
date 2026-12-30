import { RotateCcw, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

interface PotteryWheelModalProps {
  bestScore: number;
  onClose: () => void;
  onFinish: (score: number) => void;
}

const SEGMENTS = 14;
const TARGET_SHAPES: { name: string; nepali: string; profile: number[] }[] = [
  {
    name: 'Gagri Water Vessel',
    nepali: 'गाग्री',
    profile: [52, 46, 56, 78, 92, 96, 94, 84, 62, 42, 34, 38, 48, 44],
  },
  {
    name: 'Sacred Kalash',
    nepali: 'कलश',
    profile: [58, 66, 84, 94, 90, 74, 52, 38, 36, 46, 58, 42, 30, 36],
  },
  {
    name: 'Bhaktapur Diyo Lamp',
    nepali: 'दियो',
    profile: [44, 52, 62, 74, 86, 92, 86, 66, 48, 42, 40, 42, 46, 50],
  },
];

export function PotteryWheelModal({ bestScore, onClose, onFinish }: PotteryWheelModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [shapeIdx, setShapeIdx] = useState(0);
  const [accuracy, setAccuracy] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const radiiRef = useRef<number[]>(Array(SEGMENTS).fill(62));
  const paintingRef = useRef(false);

  const target = TARGET_SHAPES[shapeIdx];

  const computeAccuracy = useCallback(() => {
    let err = 0;
    for (let i = 0; i < SEGMENTS; i++) {
      err += Math.abs(radiiRef.current[i] - target.profile[i]);
    }
    const avgErr = err / SEGMENTS;
    return Math.max(0, Math.min(100, Math.round(100 - avgErr * 2.1)));
  }, [target]);

  const drawPottery = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cx = w * 0.5;
    const bottomY = h - 42;
    const topY = 50;
    const potH = bottomY - topY;

    ctx.fillStyle = '#18120e';
    ctx.fillRect(0, 0, w, h);

    // Subtle wheel backdrop glow
    const glow = ctx.createRadialGradient(cx, h * 0.52, 20, cx, h * 0.52, 180);
    glow.addColorStop(0, 'rgba(217,155,38,0.16)');
    glow.addColorStop(1, 'rgba(24,18,14,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Spinning stone wheel platter
    ctx.fillStyle = '#5c4b3c';
    ctx.beginPath();
    ctx.ellipse(cx, bottomY + 6, 130, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8b735d';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Target outline dashed silhouette
    ctx.save();
    ctx.strokeStyle = '#f2be49';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < SEGMENTS; i++) {
      const y = bottomY - (i / (SEGMENTS - 1)) * potH;
      const r = target.profile[i];
      if (i === 0) ctx.moveTo(cx - r, y);
      else ctx.lineTo(cx - r, y);
    }
    for (let i = SEGMENTS - 1; i >= 0; i--) {
      const y = bottomY - (i / (SEGMENTS - 1)) * potH;
      const r = target.profile[i];
      ctx.lineTo(cx + r, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Wet clay body sculpted by player
    const clayGrad = ctx.createLinearGradient(cx - 100, 0, cx + 100, 0);
    clayGrad.addColorStop(0, '#6e361c');
    clayGrad.addColorStop(0.35, '#b86239');
    clayGrad.addColorStop(0.6, '#d17c50');
    clayGrad.addColorStop(1, '#5e2c16');

    ctx.fillStyle = clayGrad;
    ctx.beginPath();
    for (let i = 0; i < SEGMENTS; i++) {
      const y = bottomY - (i / (SEGMENTS - 1)) * potH;
      const r = radiiRef.current[i];
      if (i === 0) ctx.moveTo(cx - r, y);
      else ctx.lineTo(cx - r, y);
    }
    for (let i = SEGMENTS - 1; i >= 0; i--) {
      const y = bottomY - (i / (SEGMENTS - 1)) * potH;
      const r = radiiRef.current[i];
      ctx.lineTo(cx + r, y);
    }
    ctx.closePath();
    ctx.fill();

    // Subtle wheel turning lines
    ctx.strokeStyle = 'rgba(255,220,185,0.22)';
    ctx.lineWidth = 1;
    for (let i = 1; i < SEGMENTS - 1; i++) {
      const y = bottomY - (i / (SEGMENTS - 1)) * potH;
      const r = radiiRef.current[i];
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.9, y);
      ctx.lineTo(cx + r * 0.9, y);
      ctx.stroke();
    }

    // Center rim highlight
    const topR = radiiRef.current[SEGMENTS - 1];
    ctx.fillStyle = '#3b1c0f';
    ctx.beginPath();
    ctx.ellipse(cx, topY, topR, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d98a5f';
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [target]);

  useEffect(() => {
    setAccuracy(computeAccuracy());
    drawPottery();
  }, [computeAccuracy, drawPottery]);

  const sculptAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || submitted) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    const bottomY = canvas.height - 42;
    const topY = 50;
    const potH = bottomY - topY;
    const norm = (bottomY - y) / potH;
    const idx = Math.max(0, Math.min(SEGMENTS - 1, Math.round(norm * (SEGMENTS - 1))));
    const desiredR = Math.max(22, Math.min(115, Math.abs(x - canvas.width * 0.5)));

    // Gently blend adjacent rings for realistic wet clay feel
    for (let i = Math.max(0, idx - 1); i <= Math.min(SEGMENTS - 1, idx + 1); i++) {
      const w = i === idx ? 0.65 : 0.25;
      radiiRef.current[i] = radiiRef.current[i] * (1 - w) + desiredR * w;
    }
    setAccuracy(computeAccuracy());
    drawPottery();
  };

  const resetClay = (nextShape?: number) => {
    if (typeof nextShape === 'number') setShapeIdx(nextShape);
    radiiRef.current = Array(SEGMENTS).fill(62);
    setSubmitted(false);
    setTimeout(() => {
      setAccuracy(computeAccuracy());
      drawPottery();
    }, 0);
  };

  const handleFireKiln = () => {
    const finalAcc = computeAccuracy();
    setAccuracy(finalAcc);
    setSubmitted(true);
    onFinish(finalAcc);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0d0a08]/80 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Bhaktapur Clay Pottery Wheel"
    >
      <div className="w-full max-w-lg bg-[#1a1511] border border-[#d99b26]/45 rounded-md overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#f4ede1]/10">
          <div>
            <p className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#f2be49]">
              Bhaktapur Pottery Square · {target.nepali}
            </p>
            <h2 className="text-xl font-semibold text-[#f4ede1]" style={{ fontFamily: 'Cinzel, Georgia, serif' }}>
              {target.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pottery wheel"
            className="p-2 text-[#f4ede1]/70 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10 rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums">
            <div className="flex gap-1">
              {TARGET_SHAPES.map((s, idx) => (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => resetClay(idx)}
                  className={`px-2 py-1 text-[10px] rounded-sm cursor-pointer ${
                    idx === shapeIdx
                      ? 'bg-[#b4232d] text-[#f4ede1]'
                      : 'bg-[#261f18] text-[#f4ede1]/70 hover:text-[#f4ede1]'
                  }`}
                >
                  {s.nepali}
                </button>
              ))}
            </div>
            <span className="text-[#f2be49]">
              Match {accuracy}% · Best {bestScore}%
            </span>
          </div>

          <canvas
            ref={canvasRef}
            width={420}
            height={300}
            onPointerDown={(e) => {
              paintingRef.current = true;
              sculptAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (paintingRef.current) sculptAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              paintingRef.current = false;
            }}
            onPointerLeave={() => {
              paintingRef.current = false;
            }}
            className="w-full h-auto block rounded border border-[#d99b26]/30 cursor-ew-resize touch-none"
          />

          <p className="text-[11px] text-[#f4ede1]/65 text-center">
            Drag along either side of the spinning clay to match the golden dashed silhouette.
          </p>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => resetClay()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs bg-[#261f18] hover:bg-[#332920] text-[#f4ede1]/85 rounded cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Clay
            </button>

            <button
              type="button"
              onClick={handleFireKiln}
              disabled={submitted}
              className="px-4 py-2 text-xs font-semibold bg-[#b4232d] hover:bg-[#c92a35] disabled:bg-[#2c824c] text-[#f4ede1] rounded cursor-pointer"
            >
              {submitted ? `Fired! (${accuracy}% Match)` : 'Fire in Kiln'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
