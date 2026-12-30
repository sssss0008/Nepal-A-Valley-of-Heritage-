import { Anchor, ArrowUp, Hand, Wind } from 'lucide-react';
import { useRef, useState } from 'react';

interface MobileControlsProps {
  inBoat: boolean;
  onMove: (x: number, y: number) => void;
  onJump: () => void;
  onSprint: (active: boolean) => void;
  onGlide: (active: boolean) => void;
  onInteract: () => void;
}

/**
 * Compact touch/pointer virtual thumbstick + action pad for mobile/tablet play.
 * Zero backdrop-filter over WebGL; generous >=44px hit targets.
 */
export function MobileControls({
  inBoat,
  onMove,
  onJump,
  onSprint,
  onGlide,
  onInteract,
}: MobileControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprinting, setSprinting] = useState(false);
  const maxR = 36;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxR, dy / maxR);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div className="fixed inset-x-0 bottom-20 z-20 px-4 flex items-end justify-between pointer-events-none select-none">
      {/* Left Virtual Movement Thumbstick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          pointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current === e.pointerId) resetStick();
        }}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative w-28 h-28 rounded-full bg-[#15120f]/72 border border-[#d99b26]/45 flex items-center justify-center touch-none"
        aria-label="Movement joystick"
      >
        <div
          className="w-11 h-11 rounded-full bg-[#d99b26]/80 border border-[#f4ede1]/70 shadow-lg transition-transform duration-75"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Right Touch Action Buttons */}
      <div className="pointer-events-auto flex flex-col items-end gap-2.5 touch-none">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              const next = !sprinting;
              setSprinting(next);
              onSprint(next);
            }}
            className={`w-12 h-12 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
              sprinting
                ? 'bg-[#d99b26] border-[#f4ede1] text-[#15120f]'
                : 'bg-[#15120f]/78 border-[#d99b26]/40 text-[#f4ede1]'
            }`}
            aria-label="Toggle sprint"
          >
            <Wind className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onInteract}
            className="w-14 h-14 rounded-full bg-[#b4232d]/90 active:bg-[#c92a35] border border-[#f2be49]/65 text-[#f4ede1] flex flex-col items-center justify-center shadow-lg cursor-pointer"
            aria-label="Interact"
          >
            {inBoat ? <Anchor className="w-5 h-5" /> : <Hand className="w-5 h-5" />}
            <span className="text-[9px] font-mono leading-none mt-0.5">{inBoat ? 'ASHORE' : 'USE'}</span>
          </button>
        </div>

        <button
          type="button"
          onPointerDown={() => {
            onJump();
            onGlide(true);
          }}
          onPointerUp={() => onGlide(false)}
          onPointerCancel={() => onGlide(false)}
          onPointerLeave={() => onGlide(false)}
          className="w-14 h-14 rounded-full bg-[#15120f]/82 active:bg-[#2a221c] border border-[#f2be49]/55 text-[#f4ede1] flex flex-col items-center justify-center shadow-lg cursor-pointer"
          aria-label="Jump or hold to glide"
        >
          <ArrowUp className="w-5 h-5 text-[#f2be49]" />
          <span className="text-[8px] font-mono leading-none">JUMP/GLIDE</span>
        </button>
      </div>
    </div>
  );
}
