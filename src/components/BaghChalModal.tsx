import { RotateCcw, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

interface BaghChalModalProps {
  onClose: () => void;
  onWin: () => void;
  onTap: (capture?: boolean) => void;
}

type Cell = 0 | 1 | 2; // 0 = empty, 1 = tiger, 2 = goat
type Side = 'goat' | 'tiger';
type Pos = [number, number];

interface Move {
  from?: Pos;
  to: Pos;
  capture?: Pos;
}

const SIZE = 5;

function idx(r: number, c: number): number {
  return r * SIZE + c;
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
}

function isConnected(r1: number, c1: number, r2: number, c2: number): boolean {
  const dr = Math.abs(r1 - r2);
  const dc = Math.abs(c1 - c2);
  if (dr === 0 && dc === 0) return false;
  if (dr + dc === 1) return true;
  if (dr === 1 && dc === 1 && (r1 + c1) % 2 === 0 && (r2 + c2) % 2 === 0) return true;
  return false;
}

function getNeighbors(r: number, c: number): Pos[] {
  const out: Pos[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && isConnected(r, c, nr, nc)) {
        out.push([nr, nc]);
      }
    }
  }
  return out;
}

function initialBoard(): Cell[] {
  const b: Cell[] = Array(SIZE * SIZE).fill(0);
  b[idx(0, 0)] = 1;
  b[idx(0, 4)] = 1;
  b[idx(4, 0)] = 1;
  b[idx(4, 4)] = 1;
  return b;
}

function getTigerMoves(board: Cell[], r?: number, c?: number): Move[] {
  const moves: Move[] = [];
  const origins: Pos[] = [];
  if (r !== undefined && c !== undefined) {
    if (board[idx(r, c)] === 1) origins.push([r, c]);
  } else {
    for (let rr = 0; rr < SIZE; rr++) {
      for (let cc = 0; cc < SIZE; cc++) {
        if (board[idx(rr, cc)] === 1) origins.push([rr, cc]);
      }
    }
  }

  for (const [or, oc] of origins) {
    for (const [nr, nc] of getNeighbors(or, oc)) {
      if (board[idx(nr, nc)] === 0) {
        moves.push({ from: [or, oc], to: [nr, nc] });
      } else if (board[idx(nr, nc)] === 2) {
        const jr = nr + (nr - or);
        const jc = nc + (nc - oc);
        if (inBounds(jr, jc) && isConnected(nr, nc, jr, jc) && board[idx(jr, jc)] === 0) {
          moves.push({ from: [or, oc], to: [jr, jc], capture: [nr, nc] });
        }
      }
    }
  }
  return moves;
}

function getGoatMoves(board: Cell[], goatsToPlace: number): Move[] {
  const moves: Move[] = [];
  if (goatsToPlace > 0) {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (board[idx(r, c)] === 0) moves.push({ to: [r, c] });
      }
    }
    return moves;
  }
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[idx(r, c)] !== 2) continue;
      for (const [nr, nc] of getNeighbors(r, c)) {
        if (board[idx(nr, nc)] === 0) moves.push({ from: [r, c], to: [nr, nc] });
      }
    }
  }
  return moves;
}

function applyMove(board: Cell[], move: Move, side: Side): Cell[] {
  const next = board.slice();
  if (side === 'tiger' && move.from) {
    next[idx(move.from[0], move.from[1])] = 0;
    next[idx(move.to[0], move.to[1])] = 1;
    if (move.capture) next[idx(move.capture[0], move.capture[1])] = 0;
  } else if (side === 'goat') {
    if (move.from) next[idx(move.from[0], move.from[1])] = 0;
    next[idx(move.to[0], move.to[1])] = 2;
  }
  return next;
}

function countImmediateTigerCaptures(board: Cell[]): number {
  return getTigerMoves(board).filter((m) => !!m.capture).length;
}

function pickAiTigerMove(board: Cell[]): Move | null {
  const moves = getTigerMoves(board);
  if (moves.length === 0) return null;
  let bestScore = -1e9;
  let bestMoves: Move[] = [];
  for (const m of moves) {
    const next = applyMove(board, m, 'tiger');
    const nextMobility = getTigerMoves(next).length;
    const nextCaptures = countImmediateTigerCaptures(next);
    let score = (m.capture ? 120 : 0) + nextMobility * 2.5 + nextCaptures * 18;
    // Prefer central squares slightly
    const centerDist = Math.abs(m.to[0] - 2) + Math.abs(m.to[1] - 2);
    score -= centerDist * 2.2;
    score += Math.random() * 4;
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [m];
    } else if (Math.abs(score - bestScore) < 1e-4) {
      bestMoves.push(m);
    }
  }
  return bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? moves[0];
}

function pickAiGoatMove(board: Cell[], goatsToPlace: number): Move | null {
  const moves = getGoatMoves(board, goatsToPlace);
  if (moves.length === 0) return null;
  let bestScore = -1e9;
  let bestMoves: Move[] = [];
  for (const m of moves) {
    const next = applyMove(board, m, 'goat');
    const tigerCaps = countImmediateTigerCaptures(next);
    const tigerMobility = getTigerMoves(next).length;
    const edgeBonus = m.to[0] === 0 || m.to[0] === 4 || m.to[1] === 0 || m.to[1] === 4 ? 7 : 0;
    const score = -tigerCaps * 80 - tigerMobility * 3.5 + edgeBonus + Math.random() * 4;
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [m];
    } else if (Math.abs(score - bestScore) < 1e-4) {
      bestMoves.push(m);
    }
  }
  return bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? moves[0];
}

export function BaghChalModal({ onClose, onWin, onTap }: BaghChalModalProps) {
  const [playerSide, setPlayerSide] = useState<Side>('goat');
  const [board, setBoard] = useState<Cell[]>(() => initialBoard());
  const [turn, setTurn] = useState<Side>('goat');
  const [goatsToPlace, setGoatsToPlace] = useState(20);
  const [captured, setCaptured] = useState(0);
  const [selected, setSelected] = useState<Pos | null>(null);
  const [winner, setWinner] = useState<Side | null>(null);
  const awardedRef = useRef(false);

  const resetGame = (side: Side = playerSide) => {
    setPlayerSide(side);
    setBoard(initialBoard());
    setTurn('goat');
    setGoatsToPlace(20);
    setCaptured(0);
    setSelected(null);
    setWinner(null);
    awardedRef.current = false;
  };

  const evaluateOutcome = (nextBoard: Cell[], nextCaptured: number): Side | null => {
    if (nextCaptured >= 5) return 'tiger';
    if (getTigerMoves(nextBoard).length === 0) return 'goat';
    return null;
  };

  const commitMove = (move: Move, side: Side) => {
    const nextBoard = applyMove(board, move, side);
    const nextCaptured = captured + (move.capture ? 1 : 0);
    const nextPlace = side === 'goat' && !move.from ? Math.max(0, goatsToPlace - 1) : goatsToPlace;

    setBoard(nextBoard);
    setCaptured(nextCaptured);
    setGoatsToPlace(nextPlace);
    setSelected(null);
    onTap(!!move.capture);

    const out = evaluateOutcome(nextBoard, nextCaptured);
    if (out) {
      setWinner(out);
      if (out === playerSide && !awardedRef.current) {
        awardedRef.current = true;
        onWin();
      }
      return;
    }
    setTurn(side === 'goat' ? 'tiger' : 'goat');
  };

  // AI turn scheduler
  useEffect(() => {
    if (winner || turn === playerSide) return;
    const timer = window.setTimeout(() => {
      const move = turn === 'tiger' ? pickAiTigerMove(board) : pickAiGoatMove(board, goatsToPlace);
      if (!move) {
        const out: Side = turn === 'tiger' ? 'goat' : 'tiger';
        setWinner(out);
        if (out === playerSide && !awardedRef.current) {
          awardedRef.current = true;
          onWin();
        }
        return;
      }
      commitMove(move, turn);
    }, 360);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, winner, playerSide, board, goatsToPlace, captured]);

  const validTargets = useMemo(() => {
    const map = new Map<string, Move>();
    if (winner || turn !== playerSide) return map;
    if (playerSide === 'goat' && goatsToPlace > 0) {
      return map;
    }
    if (!selected) return map;
    const [sr, sc] = selected;
    if (playerSide === 'tiger') {
      for (const m of getTigerMoves(board, sr, sc)) {
        map.set(`${m.to[0]},${m.to[1]}`, m);
      }
    } else {
      for (const [nr, nc] of getNeighbors(sr, sc)) {
        if (board[idx(nr, nc)] === 0) {
          map.set(`${nr},${nc}`, { from: [sr, sc], to: [nr, nc] });
        }
      }
    }
    return map;
  }, [board, goatsToPlace, playerSide, selected, turn, winner]);

  const handleIntersectionClick = (r: number, c: number) => {
    if (winner || turn !== playerSide) return;
    const cell = board[idx(r, c)];

    if (playerSide === 'goat' && goatsToPlace > 0) {
      if (cell === 0) {
        commitMove({ to: [r, c] }, 'goat');
      }
      return;
    }

    const targetMove = validTargets.get(`${r},${c}`);
    if (targetMove) {
      commitMove(targetMove, playerSide);
      return;
    }

    if ((playerSide === 'tiger' && cell === 1) || (playerSide === 'goat' && cell === 2)) {
      if (selected && selected[0] === r && selected[1] === c) setSelected(null);
      else setSelected([r, c]);
    }
  };

  // Precompute all SVG board line segments once
  const boardEdges = useMemo(() => {
    const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        for (const [nr, nc] of getNeighbors(r, c)) {
          if (nr > r || (nr === r && nc > c)) {
            lines.push({ x1: c, y1: r, x2: nc, y2: nr });
          }
        }
      }
    }
    return lines;
  }, []);

  const pad = 42;
  const step = 68;
  const svgSize = pad * 2 + step * (SIZE - 1);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0d0a08]/80 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Bagh-Chal board game"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#1a1511] border border-[#d99b26]/45 rounded-md shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#f4ede1]/10">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#f2be49]">
              Bagh-Chal · बाघचाल
            </p>
            <h2
              className="mt-0.5 text-xl font-semibold text-[#f4ede1]"
              style={{ fontFamily: 'Cinzel, Georgia, serif' }}
            >
              Tigers &amp; Goats
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Bagh-Chal"
            className="p-1.5 text-[#f4ede1]/70 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10 rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status & Side Switch */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-[#14100d] border-b border-[#f4ede1]/10 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-[#f4ede1]/55 mr-1">Play as:</span>
            <button
              type="button"
              onClick={() => resetGame('goat')}
              className={`px-2.5 py-1 rounded-sm font-medium cursor-pointer transition-colors ${
                playerSide === 'goat'
                  ? 'bg-[#b4232d] text-[#f4ede1]'
                  : 'text-[#f4ede1]/70 hover:bg-[#f4ede1]/10'
              }`}
            >
              Goats
            </button>
            <button
              type="button"
              onClick={() => resetGame('tiger')}
              className={`px-2.5 py-1 rounded-sm font-medium cursor-pointer transition-colors ${
                playerSide === 'tiger'
                  ? 'bg-[#b4232d] text-[#f4ede1]'
                  : 'text-[#f4ede1]/70 hover:bg-[#f4ede1]/10'
              }`}
            >
              Tigers
            </button>
          </div>
          <div className="font-mono tabular-nums text-[#f4ede1]/80 flex items-center gap-2">
            <span>Left {goatsToPlace}</span>
            <span aria-hidden="true">·</span>
            <span>Captured {captured}/5</span>
          </div>
        </div>

        {/* Board */}
        <div className="flex flex-col items-center px-5 py-4">
          <div className="text-xs font-medium mb-3 text-[#f2be49]">
            {winner
              ? winner === playerSide
                ? `Victory! ${winner === 'goat' ? 'All tigers are trapped.' : 'Five goats captured!'}`
                : `${winner === 'goat' ? 'Goats trap the tigers.' : 'Tigers capture five goats.'}`
              : turn === playerSide
                ? playerSide === 'goat' && goatsToPlace > 0
                  ? 'Your turn — place a Goat on any open intersection.'
                  : `Your turn — select a ${playerSide === 'tiger' ? 'Tiger' : 'Goat'} to move.`
                : `${turn === 'tiger' ? 'Tiger' : 'Goat'} AI is thinking…`}
          </div>

          <svg
            viewBox={`0 0 ${svgSize} ${svgSize}`}
            className="w-full max-w-[360px] h-auto rounded border border-[#d99b26]/35 bg-[#2a1f16]"
            aria-label="5 by 5 Bagh-Chal game board"
          >
            {/* Outer carved frame lines */}
            <rect
              x={pad - 12}
              y={pad - 12}
              width={step * (SIZE - 1) + 24}
              height={step * (SIZE - 1) + 24}
              fill="none"
              stroke="rgba(217,155,38,0.28)"
              strokeWidth="1.5"
            />
            {boardEdges.map((e, i) => (
              <line
                key={i}
                x1={pad + e.x1 * step}
                y1={pad + e.y1 * step}
                x2={pad + e.x2 * step}
                y2={pad + e.y2 * step}
                stroke="#d9b26c"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.72"
              />
            ))}

            {/* Intersections & Pieces */}
            {Array.from({ length: SIZE }).map((_, r) =>
              Array.from({ length: SIZE }).map((__, c) => {
                const cx = pad + c * step;
                const cy = pad + r * step;
                const cell = board[idx(r, c)];
                const isSel = selected?.[0] === r && selected?.[1] === c;
                const targetMove = validTargets.get(`${r},${c}`);
                const isCapture = !!targetMove?.capture;

                return (
                  <g
                    key={`${r}-${c}`}
                    onClick={() => handleIntersectionClick(r, c)}
                    className="cursor-pointer"
                  >
                    {/* Generous invisible hit area */}
                    <circle cx={cx} cy={cy} r={24} fill="transparent" />

                    {/* Highlight for legal move destination */}
                    {targetMove && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isCapture ? 13 : 9}
                        fill={isCapture ? 'rgba(201,42,53,0.45)' : 'rgba(242,190,73,0.35)'}
                        stroke={isCapture ? '#ff6b6b' : '#f2be49'}
                        strokeWidth="2"
                      />
                    )}

                    {/* Intersection peg */}
                    {cell === 0 && (
                      <circle cx={cx} cy={cy} r={4.5} fill="#8a6c44" stroke="#15120f" strokeWidth="1" />
                    )}

                    {/* Tiger piece (crimson & gold disc) */}
                    {cell === 1 && (
                      <g>
                        <circle
                          cx={cx}
                          cy={cy}
                          r={16}
                          fill="#b4232d"
                          stroke={isSel ? '#fff5cc' : '#f2be49'}
                          strokeWidth={isSel ? 3.5 : 2.2}
                        />
                        <text
                          x={cx}
                          y={cy + 5}
                          textAnchor="middle"
                          fill="#f4ede1"
                          fontSize="13"
                          fontWeight="700"
                          fontFamily="Cinzel, serif"
                        >
                          T
                        </text>
                      </g>
                    )}

                    {/* Goat piece (ivory disc) */}
                    {cell === 2 && (
                      <g>
                        <circle
                          cx={cx}
                          cy={cy}
                          r={13.5}
                          fill="#f4ede1"
                          stroke={isSel ? '#f2be49' : '#4a3525'}
                          strokeWidth={isSel ? 3.5 : 2}
                        />
                        <text
                          x={cx}
                          y={cy + 4.5}
                          textAnchor="middle"
                          fill="#2a1d15"
                          fontSize="11.5"
                          fontWeight="700"
                          fontFamily="Plus Jakarta Sans, sans-serif"
                        >
                          G
                        </text>
                      </g>
                    )}
                  </g>
                );
              }),
            )}
          </svg>

          <div className="mt-4 w-full flex items-center justify-between gap-3 text-[11px] text-[#f4ede1]/65">
            <span>Goats trap all 4 Tigers. Tigers jump to capture 5 Goats.</span>
            <button
              type="button"
              onClick={() => resetGame(playerSide)}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#f4ede1]/10 hover:bg-[#f4ede1]/18 text-[#f4ede1] rounded text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
