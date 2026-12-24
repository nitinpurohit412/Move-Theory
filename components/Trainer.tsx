'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import Link from 'next/link';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  BrainCircuit,
  CheckCircle2,
  Lightbulb,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Target,
  Undo2,
} from 'lucide-react';
import { toast } from 'sonner';

import { buildTree, randomPick, pathFromRoot, type ChessNode } from '@/lib/chess-tree';
import type { Opening } from '@/data/openings';
import {
  getOpeningStats,
  loadStore,
  recordCompletion,
  recordMove,
  type Store,
} from '@/lib/storage';
import { recordActivity } from '@/lib/streak';

type Mode = 'guided' | 'deviation';
type Feedback = { type: 'wrong'; message: string };
type LegalTarget = { to: string; capture: boolean };

type WrongAttempt = {
  fen: string;
  from: string;
  to: string;
  san: string;
  expectedSan: string;
  expectedNote?: string;
  previousNode: ChessNode;
  previousLastCoachNote: string | null;
};

const OPPONENT_DELAY_MS = 500;

function resolve(
  start: ChessNode,
  userColor: 'w' | 'b',
  mode: Mode,
  focusLineId?: string
): ChessNode {
  let cur = start;
  let guard = 0;

  while (cur.children.length > 0 && guard++ < 100) {
    const turn = new Chess(cur.fen).turn();
    if (turn === userColor) break;

    if (mode === 'deviation') {
      cur = randomPick(cur.children);
    } else if (focusLineId) {
      const preferred = cur.children.find((c) => c.lineIds.includes(focusLineId));
      cur = preferred ?? cur.children[0];
    } else {
      cur = cur.children[0];
    }
  }

  return cur;
}

function pieceAt(game: Chess, square: string) {
  for (const row of game.board()) {
    for (const cell of row) {
      if (cell && cell.square === square) return cell;
    }
  }
  return null;
}

function findKing(game: Chess, color: 'w' | 'b'): string | null {
  for (const row of game.board()) {
    for (const cell of row) {
      if (cell && cell.type === 'k' && cell.color === color) return cell.square;
    }
  }
  return null;
}

function getLastMove(node: ChessNode): { from: string; to: string } | null {
  if (!node.parent || !node.san) return null;
  try {
    const g = new Chess(node.parent.fen);
    const mv = g.move(node.san);
    return { from: mv.from, to: mv.to };
  } catch {
    return null;
  }
}

function squareToXY(square: string, orientation: 'white' | 'black', boardWidth: number) {
  const file = square.charCodeAt(0) - 97;
  const rank = parseInt(square[1], 10);
  const col = orientation === 'white' ? file : 7 - file;
  const row = orientation === 'white' ? 8 - rank : rank - 1;
  const size = boardWidth / 8;
  return { left: col * size, top: row * size, size };
}

export default function Trainer({
  opening,
  focusLineId,
}: {
  opening: Opening;
  focusLineId?: string;
}) {
  const tree = useMemo(() => buildTree(opening), [opening]);
  const userColor: 'w' | 'b' = opening.side === 'white' ? 'w' : 'b';

  const lineNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const line of opening.lines) map[line.id] = line.name;
    return map;
  }, [opening]);

  const [activeLineId, setActiveLineId] = useState<string | undefined>(focusLineId);

  const focusLine = useMemo(
    () => opening.lines.find((l) => l.id === activeLineId),
    [opening, activeLineId]
  );

  const initialNode = useMemo(
    () => resolve(tree, userColor, 'guided', activeLineId),
    [tree, userColor, activeLineId]
  );

  const [mode, setMode] = useState<Mode>('guided');
  const [node, setNode] = useState<ChessNode>(initialNode);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [runCorrect, setRunCorrect] = useState(0);
  const [done, setDone] = useState(initialNode.children.length === 0);
  const [store, setStore] = useState<Store>({ lines: {} });
  const [lastCoachNote, setLastCoachNote] = useState<string | null>(
    initialNode.note ??
      opening.lines.find((l) => l.id === activeLineId)?.idea ??
      opening.description
  );
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [isOpponentThinking, setIsOpponentThinking] = useState(false);
  const [wrongAttempt, setWrongAttempt] = useState<WrongAttempt | null>(null);
  const opponentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Measure the real container instead of window.innerWidth so page padding
  // and the card's own border/padding are accounted for. Board can never
  // exceed its parent, on any screen size.
  const boardOuterRef = useRef<HTMLDivElement>(null);
  const [boardWidth, setBoardWidth] = useState(0);

  useEffect(() => {
    const el = boardOuterRef.current;
    if (!el) return;

    const update = () => {
      // Outer has no border/padding, so clientWidth is its full width.
      // Inner card adds 1px border + 10px padding per side → subtract 22.
      const available = el.clientWidth - 22;
      setBoardWidth(Math.max(0, Math.min(500, Math.floor(available))));
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const orientation: 'white' | 'black' =
    opening.side === 'white' ? 'white' : 'black';
  const displayFen = wrongAttempt ? wrongAttempt.fen : node.fen;

  useEffect(() => {
    setStore(loadStore());
  }, []);

  useEffect(() => {
    setSelectedSquare(null);
  }, [node.fen]);

  useEffect(() => {
    return () => {
      if (opponentTimer.current) clearTimeout(opponentTimer.current);
    };
  }, []);

  function clearOpponentTimer() {
    if (opponentTimer.current) {
      clearTimeout(opponentTimer.current);
      opponentTimer.current = null;
    }
  }

  const legalMoves = useMemo<LegalTarget[]>(() => {
    if (!selectedSquare || wrongAttempt) return [];
    const game = new Chess(node.fen);
    if (game.turn() !== userColor) return [];

    const moves = game.moves({ verbose: true }) as Array<{
      from: string;
      to: string;
      flags: string;
    }>;

    return moves
      .filter((m) => m.from === selectedSquare)
      .map((m) => ({
        to: m.to,
        capture: m.flags.includes('c') || m.flags.includes('e'),
      }));
  }, [selectedSquare, node.fen, userColor, wrongAttempt]);

  const squareStyles = useMemo<Record<string, CSSProperties>>(() => {
    const styles: Record<string, CSSProperties> = {};

    if (wrongAttempt) {
      styles[wrongAttempt.from] = {
        ...(styles[wrongAttempt.from] ?? {}),
        backgroundColor: 'rgba(198, 107, 98, 0.28)',
      };
      styles[wrongAttempt.to] = {
        ...(styles[wrongAttempt.to] ?? {}),
        backgroundColor: 'rgba(198, 107, 98, 0.38)',
      };
    } else {
      const last = getLastMove(node);
      if (last) {
        styles[last.from] = {
          ...(styles[last.from] ?? {}),
          backgroundColor: 'rgba(227, 189, 114, 0.55)',
        };
        styles[last.to] = {
          ...(styles[last.to] ?? {}),
          backgroundColor: 'rgba(227, 189, 114, 0.72)',
        };
      }
    }

    const game = new Chess(displayFen);
    if (game.inCheck()) {
      const king = findKing(game, game.turn());
      if (king) {
        styles[king] = {
          ...(styles[king] ?? {}),
          backgroundColor: 'rgba(198, 107, 98, 0.78)',
        };
      }
    }

    if (!wrongAttempt) {
      if (selectedSquare) {
        styles[selectedSquare] = {
          ...(styles[selectedSquare] ?? {}),
          backgroundColor: '#B0A5C5',
        };
      }

      for (const m of legalMoves) {
        if (m.capture) {
          styles[m.to] = {
            ...(styles[m.to] ?? {}),
            boxShadow: 'inset 0 0 0 4px rgba(130, 149, 128, 0.85)',
          };
        } else {
          styles[m.to] = {
            ...(styles[m.to] ?? {}),
            backgroundImage:
              'radial-gradient(circle, rgba(130, 149, 128, 0.9) 16%, transparent 18%)',
          };
        }
      }
    }

    return styles;
  }, [node, selectedSquare, legalMoves, wrongAttempt, displayFen]);

  const wrongSquare =
    wrongAttempt && boardWidth > 0
      ? squareToXY(wrongAttempt.to, orientation, boardWidth)
      : null;

  function restart(m: Mode, lineIdOverride = activeLineId) {
    clearOpponentTimer();
    setIsOpponentThinking(false);
    setWrongAttempt(null);
    setMode(m);

    const next = resolve(
      tree,
      userColor,
      m,
      m === 'guided' ? lineIdOverride : undefined
    );
    const nextFocusLine = opening.lines.find((l) => l.id === lineIdOverride);

    setNode(next);
    setFeedback(null);
    setMistakes(0);
    setRunCorrect(0);
    setDone(next.children.length === 0);
    setLastCoachNote(
      next.note ??
        (m === 'guided' ? nextFocusLine?.idea : undefined) ??
        opening.description
    );
    setSelectedSquare(null);
  }

  function handleLineChange(lineId: string) {
    const nextLineId = lineId || undefined;
    setActiveLineId(nextLineId);
    restart('guided', nextLineId);
  }

  function undoWrongMove() {
    if (!wrongAttempt) return;

    clearOpponentTimer();
    setIsOpponentThinking(false);
    setNode(wrongAttempt.previousNode);
    setLastCoachNote(
      wrongAttempt.previousLastCoachNote ??
        (mode === 'guided' ? focusLine?.idea : undefined) ??
        opening.description
    );
    setFeedback(null);
    setWrongAttempt(null);
    setSelectedSquare(null);
  }

  function attemptMove(source: string, target: string): boolean {
    if (done || isOpponentThinking || wrongAttempt) return false;

    const game = new Chess(node.fen);
    if (game.turn() !== userColor) return false;

    let move;
    try {
      move = game.move({ from: source, to: target, promotion: 'q' });
    } catch {
      return false;
    }
    if (!move) return false;

    const focusActive = mode === 'guided' && !!activeLineId;
    const candidates = focusActive
      ? node.children.filter((c) => c.lineIds.includes(activeLineId!))
      : node.children;

    const child = candidates.find((c) => c.san === move.san);

    if (!child) {
      const correctNode = candidates[0];
      const correctSan = correctNode?.san ?? '…';
      const lineIdsForStats = focusActive ? [activeLineId!] : node.lineIds;

      recordMove(opening.id, lineIdsForStats, lineNameById, false);
      setStore(loadStore());
      setMistakes((m) => m + 1);

      setWrongAttempt({
        fen: game.fen(),
        from: move.from,
        to: move.to,
        san: move.san,
        expectedSan: correctSan,
        expectedNote: correctNode?.note,
        previousNode: node,
        previousLastCoachNote: lastCoachNote,
      });
      setSelectedSquare(null);

      const extra = correctNode?.note ? ` — ${correctNode.note}` : '';
      const msg = `Not in this repertoire. Book move: ${correctSan}${extra}. Use Undo to retry.`;
      setFeedback({ type: 'wrong', message: msg });
      toast.error(`Book move: ${correctSan}`, {
        description: correctNode?.note ?? 'Use Undo to take the move back.',
      });

      return true;
    }

    const lineIdsForStats = focusActive ? [activeLineId!] : child.lineIds;
    recordMove(opening.id, lineIdsForStats, lineNameById, true);
    setRunCorrect((c) => c + 1);
    setFeedback(null);
    setWrongAttempt(null);
    setStore(loadStore());

    setNode(child);
    setLastCoachNote(
      (prev) =>
        child.note ??
        prev ??
        (focusActive ? focusLine?.idea : undefined) ??
        opening.description
    );
    setSelectedSquare(null);

    const streakRes = recordActivity();
    if (streakRes.incremented) {
      toast.success(
        streakRes.streak > 1
          ? `🔥 ${streakRes.streak}-day streak!`
          : '🔥 Streak started!',
        {
          description:
            streakRes.streak > 1
              ? 'Keep practicing daily to grow your streak.'
              : 'Practice at least one correct move every day to keep it going.',
        }
      );
    }

    clearOpponentTimer();
    setIsOpponentThinking(true);

    opponentTimer.current = setTimeout(() => {
      opponentTimer.current = null;
      setIsOpponentThinking(false);

      const next = resolve(
        child,
        userColor,
        mode,
        focusActive ? activeLineId : undefined
      );
      setNode(next);
      setLastCoachNote(
        (prev) =>
          next.note ??
          child.note ??
          (focusActive ? focusLine?.idea : undefined) ??
          prev ??
          opening.description
      );

      if (next.children.length === 0) {
        const completedLineId = next.lineId ?? activeLineId ?? child.lineIds[0];
        if (completedLineId) {
          const cleanRun = mistakes === 0;
          recordCompletion(
            opening.id,
            completedLineId,
            lineNameById[completedLineId] ?? completedLineId,
            cleanRun
          );
          toast.success(cleanRun ? 'Clean run!' : 'Line completed', {
            description: cleanRun
              ? 'Interval extended. See you in a few days.'
              : 'Mistakes reset the timer — review again soon.',
          });
        }
        setDone(true);
      }

      setStore(loadStore());
    }, OPPONENT_DELAY_MS);

    return true;
  }

  function onPieceDrop(source: string, target: string): boolean {
    return attemptMove(source, target);
  }

  function handleSquareClick(square: string) {
    if (done || isOpponentThinking || wrongAttempt) return;

    const game = new Chess(node.fen);
    if (game.turn() !== userColor) return;

    if (selectedSquare) {
      const target = legalMoves.find((m) => m.to === square);
      if (target) {
        attemptMove(selectedSquare, square);
        setSelectedSquare(null);
        return;
      }
    }

    const piece = pieceAt(game, square);
    if (piece && piece.color === userColor) {
      setSelectedSquare((prev) => (prev === square ? null : square));
      return;
    }

    setSelectedSquare(null);
  }

  const history = pathFromRoot(node);
  const stats = getOpeningStats(opening.id, store);
  const focusActive = mode === 'guided' && !!activeLineId;
  const turn = new Chess(node.fen).turn();
  const turnLabel = wrongAttempt
    ? 'Wrong move — undo to retry'
    : isOpponentThinking
    ? 'Opponent thinking…'
    : turn === 'w'
    ? 'White to move'
    : 'Black to move';

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Link
          href="/"
          className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#707970] hover:text-[#303A34]"
        >
          <ArrowLeft size={15} />
          Openings
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-[#303A34] sm:text-4xl">
            {opening.name}
          </h1>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${
              opening.side === 'white'
                ? 'border-[#E3E0D7] bg-[#EAECE5] text-[#303A34]'
                : 'border-[#ded6e8] bg-[#efeaf4] text-[#5c5270]'
            }`}
          >
            {opening.side}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#E3E0D7] bg-[#EAECE5] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#303A34]">
            <Target size={12} />
            {turnLabel}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <div
          ref={boardOuterRef}
          className="w-full max-w-[520px] shrink-0"
        >
          <motion.div
            className="rounded-[18px] border border-[#E3E0D7] bg-white p-2.5 shadow-[0_2px_10px_rgba(48,58,52,0.05)]"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            {boardWidth > 0 ? (
              <div
                className="relative"
                style={{ width: boardWidth, height: boardWidth }}
              >
                <Chessboard
                  position={displayFen}
                  onPieceDrop={onPieceDrop}
                  onSquareClick={handleSquareClick}
                  customSquareStyles={squareStyles}
                  boardOrientation={orientation}
                  arePiecesDraggable={!done && !isOpponentThinking && !wrongAttempt}
                  boardWidth={boardWidth}
                  customDarkSquareStyle={{ backgroundColor: '#929d91' }}
                  customLightSquareStyle={{ backgroundColor: '#f0e9dc' }}
                  customBoardStyle={{ borderRadius: '10px', overflow: 'hidden' }}
                />

                {wrongAttempt && wrongSquare && (
                  <div
                    style={{
                      position: 'absolute',
                      left: wrongSquare.left,
                      top: wrongSquare.top,
                      width: wrongSquare.size,
                      height: wrongSquare.size,
                      display: 'grid',
                      placeItems: 'center',
                      pointerEvents: 'none',
                      zIndex: 5,
                    }}
                  >
                    <svg viewBox="0 0 100 100" width="82%" height="82%" aria-hidden="true">
                      <line
                        x1="18"
                        y1="18"
                        x2="82"
                        y2="82"
                        stroke="#ffffff"
                        strokeWidth="18"
                        strokeLinecap="round"
                        opacity="0.92"
                      />
                      <line
                        x1="82"
                        y1="18"
                        x2="18"
                        y2="82"
                        stroke="#ffffff"
                        strokeWidth="18"
                        strokeLinecap="round"
                        opacity="0.92"
                      />
                      <line
                        x1="18"
                        y1="18"
                        x2="82"
                        y2="82"
                        stroke="#C66B62"
                        strokeWidth="11"
                        strokeLinecap="round"
                      />
                      <line
                        x1="82"
                        y1="18"
                        x2="18"
                        y2="82"
                        stroke="#C66B62"
                        strokeWidth="11"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                )}
              </div>
            ) : (
              // Placeholder with the same aspect ratio so there is no layout
              // shift when the measured width lands on the next frame.
              <div className="aspect-square w-full" />
            )}
          </motion.div>
        </div>

        <aside className="flex min-w-[290px] max-w-[540px] flex-1 basis-[340px] flex-col gap-3.5 rounded-[14px] border border-[#E3E0D7] bg-white p-5 shadow-[0_2px_10px_rgba(48,58,52,0.05)]">
          {opening.lines.length > 1 && (
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#B96852]">
                  <Sparkles size={13} />
                  Focus line
                </div>
                <span className="rounded-full border border-[#E3E0D7] bg-[#F6F4EE] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#707970]">
                  {opening.lines.length} lines
                </span>
              </div>

              <select
                className="w-full rounded-[10px] border border-[#E3E0D7] bg-white px-2.5 py-2 text-[13px] font-semibold text-[#303A34] outline-none focus:border-[#B96852] focus:ring-2 focus:ring-[#B96852]/20"
                value={activeLineId ?? ''}
                onChange={(e) => handleLineChange(e.target.value)}
              >
                <option value="">All lines (main branch)</option>
                {opening.lines.map((l) => {
                  const k = `${opening.id}::${l.id}`;
                  const prog = store.lines[k];
                  const hasProgress =
                    prog && prog.correctMoves + prog.wrongMoves > 0;
                  const acc = hasProgress
                    ? Math.round(
                        (prog.correctMoves /
                          (prog.correctMoves + prog.wrongMoves)) *
                          100
                      )
                    : null;

                  return (
                    <option key={l.id} value={l.id}>
                      {l.name}
                      {acc !== null ? ` — ${acc}%` : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                mode === 'guided'
                  ? 'border border-[#B96852] bg-[#B96852] text-white hover:bg-[#A65340]'
                  : 'border border-[#E3E0D7] bg-white text-[#303A34] hover:bg-[#EAECE5]'
              }`}
              onClick={() => restart('guided')}
            >
              <Play size={15} />
              Guided
            </button>
            <button
              className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                mode === 'deviation'
                  ? 'border border-[#B96852] bg-[#B96852] text-white hover:bg-[#A65340]'
                  : 'border border-[#E3E0D7] bg-white text-[#303A34] hover:bg-[#EAECE5]'
              }`}
              onClick={() => restart('deviation')}
            >
              <Shuffle size={15} />
              Deviation
            </button>
            <button
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#E3E0D7] bg-transparent px-3.5 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5]"
              onClick={() => restart(mode)}
            >
              <RotateCcw size={15} />
              Restart
            </button>
            <button
              className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-3.5 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                wrongAttempt
                  ? 'border border-[#B96852] bg-[#B96852] text-white hover:bg-[#A65340]'
                  : 'border border-[#E3E0D7] bg-transparent text-[#303A34] hover:bg-[#EAECE5]'
              }`}
              onClick={undoWrongMove}
              disabled={!wrongAttempt}
            >
              <Undo2 size={15} />
              Undo
            </button>
          </div>

          <p className="-mt-1.5 text-[12.5px] text-[#707970]">
            Tip: click a piece to highlight legal moves, then click a highlighted
            square to move. If a move is wrong, it stays on the board with an X —
            press Undo to retry.
          </p>

          {/* Coach explanation — highlighted gold */}
          <div className="relative flex flex-col gap-2 overflow-hidden rounded-xl border border-[#D8AD65]/55 bg-[#FBF5E8] px-4 py-3.5 shadow-[0_2px_10px_rgba(216,173,101,0.14)]">
            <span className="absolute inset-y-0 left-0 w-1 bg-[#D8AD65]" />

            <div className="flex items-center gap-2 pl-1">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-[#D8AD65]/20 text-[#8a6a2f]">
                <Lightbulb size={14} />
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8a6a2f]">
                Coach explanation
              </span>
            </div>

            <div className="pl-1 text-[13.5px] font-medium leading-relaxed text-[#303A34]">
              {lastCoachNote
                ? lastCoachNote
                : focusLine
                ? focusLine.idea
                : opening.description}
            </div>

            {focusLine && lastCoachNote && lastCoachNote !== focusLine.idea && (
              <div className="mt-0.5 rounded-lg border border-[#D8AD65]/30 bg-white/70 px-2.5 py-1.5 pl-2 text-[12px] leading-relaxed text-[#707970]">
                <span className="font-semibold text-[#8a6a2f]">Plan: </span>
                {focusLine.idea}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-[#E3E0D7] bg-[#EAECE5] px-3 py-2.5">
              <div className="text-[19px] font-bold text-[#303A34]">
                {stats.accuracy}%
              </div>
              <div className="mt-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#707970]">
                Opening accuracy
              </div>
            </div>
            <div className="rounded-xl border border-[#E3E0D7] bg-[#EAECE5] px-3 py-2.5">
              <div className="text-[19px] font-bold text-[#303A34]">
                {stats.completions}
              </div>
              <div className="mt-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#707970]">
                Completions
              </div>
            </div>
            <div className="rounded-xl border border-[#E3E0D7] bg-[#EAECE5] px-3 py-2.5">
              <div className="text-[19px] font-bold text-[#303A34]">
                {mistakes}
              </div>
              <div className="mt-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#707970]">
                Mistakes this run
              </div>
            </div>
            <div className="rounded-xl border border-[#E3E0D7] bg-[#EAECE5] px-3 py-2.5">
              <div className="text-[19px] font-bold text-[#303A34]">
                {runCorrect}
              </div>
              <div className="mt-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#707970]">
                Correct this run
              </div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {feedback && (
              <motion.div
                key="feedback"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="flex items-start gap-2 rounded-xl border border-[#C66B62]/30 bg-[#C66B62]/10 px-3.5 py-2.5 text-[13px] font-semibold text-[#9f4a42]"
              >
                <AlertTriangle size={17} className="mt-0.5 shrink-0" />
                <span>{feedback.message}</span>
              </motion.div>
            )}

            {done && !feedback && (
              <motion.div
                key="done"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="flex items-start gap-2 rounded-xl border border-[#829580]/30 bg-[#829580]/15 px-3.5 py-2.5 text-[13px] font-semibold text-[#4f644d]"
              >
                <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
                <span>
                  Line complete. {node.explanation ?? focusLine?.idea ?? ''}
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="rounded-xl border border-[#E3E0D7] bg-[#EAECE5] p-3">
            <h3 className="flex items-center gap-1.5 text-base font-bold text-[#303A34]">
              <BrainCircuit size={15} />
              Moves
            </h3>
            {history.length === 0 ? (
              <p className="mt-1.5 text-[13px] text-[#707970]">
                Make your first move.
              </p>
            ) : (
              <div
                className="mt-2 flex flex-wrap gap-1.5"
                style={{
                  fontFamily:
                    'var(--font-dm-mono), ui-monospace, SFMono-Regular, Menlo, monospace',
                }}
              >
                {history.map((san, i) => (
                  <span
                    key={i}
                    className={`rounded-lg border px-2 py-1 text-xs font-medium ${
                      i === history.length - 1
                        ? 'border-[#D8AD65] bg-[#D8AD65]/15 text-[#8a6a2f]'
                        : 'border-[#E3E0D7] bg-white text-[#303A34]'
                    }`}
                  >
                    <span className="mr-0.5 text-[#707970]">{i + 1}.</span> {san}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/review"
              className="inline-flex items-center justify-center rounded-[10px] border border-[#E3E0D7] bg-transparent px-3.5 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5]"
            >
              Review weak lines
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-[10px] border border-[#E3E0D7] bg-transparent px-3.5 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5]"
            >
              All openings
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}