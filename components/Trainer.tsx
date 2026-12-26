'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Lightbulb,
  Play,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Sparkles,
  Target,
  Trophy,
  X,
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
import {
  getOpeningFamily,
  type FamilyVariation,
} from '@/lib/opening-families';
import { playSound } from '@/lib/sound';
import {
  BOARD_THEMES,
  BOARD_THEME_EVENT,
  getBoardThemeId,
} from '@/lib/board-themes';
import BoardThemePicker from '@/components/BoardThemePicker';

type Mode = 'guided' | 'practice' | 'deviation';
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

const OPPONENT_DELAY_MS = 350;
const WRONG_UNDO_DELAY_MS = 650;

function turnFromFen(fen: string): 'w' | 'b' {
  return fen.split(' ')[1] === 'b' ? 'b' : 'w';
}

function countPieces(fen: string): number {
  return fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
}

function resolve(
  start: ChessNode,
  userColor: 'w' | 'b',
  mode: Mode,
  focusLineId?: string
): ChessNode {
  let cur = start;
  let guard = 0;

  while (cur.children.length > 0 && guard++ < 100) {
    const turn = turnFromFen(cur.fen);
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
  familyVariations,
}: {
  opening: Opening;
  focusLineId?: string;
  familyVariations?: FamilyVariation[];
}) {
  const router = useRouter();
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
  const [redoStack, setRedoStack] = useState<ChessNode[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [topError, setTopError] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [runCorrect, setRunCorrect] = useState(0);
  const [done, setDone] = useState(initialNode.children.length === 0);
  const [completedLineId, setCompletedLineId] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [store, setStore] = useState<Store>({ lines: {} });
  const [lastCoachNote, setLastCoachNote] = useState<string | null>(
    initialNode.note ??
      opening.lines.find((l) => l.id === activeLineId)?.idea ??
      opening.description
  );
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [isOpponentThinking, setIsOpponentThinking] = useState(false);
  const [wrongAttempt, setWrongAttempt] = useState<WrongAttempt | null>(null);

  const [flipped, setFlipped] = useState(false);
  const [boardThemeId, setBoardThemeId] = useState('sage');

  const opponentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrongUndoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const topErrorTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const boardOuterRef = useRef<HTMLDivElement>(null);
  const [boardWidth, setBoardWidth] = useState(0);

  useEffect(() => {
    const el = boardOuterRef.current;
    if (!el) return;

    const update = () => {
      const available = el.clientWidth - 22;
      setBoardWidth(Math.max(0, Math.min(500, Math.floor(available))));
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    setBoardThemeId(getBoardThemeId());
    const onTheme = () => setBoardThemeId(getBoardThemeId());
    window.addEventListener(BOARD_THEME_EVENT, onTheme);
    return () => window.removeEventListener(BOARD_THEME_EVENT, onTheme);
  }, []);

  const boardTheme =
    BOARD_THEMES.find((t) => t.id === boardThemeId) ?? BOARD_THEMES[0];

  const baseOrientation: 'white' | 'black' =
    opening.side === 'white' ? 'white' : 'black';
  const orientation: 'white' | 'black' = flipped
    ? baseOrientation === 'white'
      ? 'black'
      : 'white'
    : baseOrientation;

  const displayFen = wrongAttempt ? wrongAttempt.fen : node.fen;

  const lastMove = useMemo(() => getLastMove(node), [node]);
  const inCheckKing = useMemo(() => {
    const game = new Chess(displayFen);
    return game.inCheck() ? findKing(game, game.turn()) : null;
  }, [displayFen]);

  useEffect(() => {
    setStore(loadStore());
  }, []);

  useEffect(() => {
    setSelectedSquare(null);
  }, [node.fen]);

  useEffect(() => {
    return () => {
      if (opponentTimer.current) clearTimeout(opponentTimer.current);
      if (wrongUndoTimer.current) clearTimeout(wrongUndoTimer.current);
      if (topErrorTimer.current) clearTimeout(topErrorTimer.current);
    };
  }, []);

  function clearOpponentTimer() {
    if (opponentTimer.current) {
      clearTimeout(opponentTimer.current);
      opponentTimer.current = null;
    }
  }

  function clearWrongUndoTimer() {
    if (wrongUndoTimer.current) {
      clearTimeout(wrongUndoTimer.current);
      wrongUndoTimer.current = null;
    }
  }

  function clearTopErrorTimer() {
    if (topErrorTimer.current) {
      clearTimeout(topErrorTimer.current);
      topErrorTimer.current = null;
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

  const practiceLine = useMemo(() => {
    if (mode !== 'practice') return null;
    return focusLine ?? opening.lines[0] ?? null;
  }, [mode, focusLine, opening.lines]);

  const nextExpectedNode = useMemo(() => {
    if (done || wrongAttempt) return null;
    const focusActive = (mode === 'guided' || mode === 'practice') && !!activeLineId;
    const candidates = focusActive
      ? node.children.filter((c) => c.lineIds.includes(activeLineId!))
      : node.children;
    return candidates[0] ?? null;
  }, [done, wrongAttempt, mode, activeLineId, node]);

  const practiceHint = useMemo(() => {
    if (mode !== 'practice' || !nextExpectedNode) return null;
    if (isOpponentThinking) return null;
    if (turnFromFen(node.fen) !== userColor) return null;
    try {
      const g = new Chess(node.fen);
      const mv = g.move(nextExpectedNode.san);
      return {
        san: nextExpectedNode.san,
        from: mv.from,
        to: mv.to,
        note: nextExpectedNode.note,
      };
    } catch {
      return null;
    }
  }, [mode, nextExpectedNode, node.fen, isOpponentThinking, userColor]);

  const movePairs = useMemo(() => {
    const list = practiceLine?.moves ?? [];
    const pairs: {
      num: number;
      white?: string;
      black?: string;
      whiteIdx: number;
      blackIdx?: number;
    }[] = [];

    for (let i = 0; i < list.length; i += 2) {
      pairs.push({
        num: Math.floor(i / 2) + 1,
        white: list[i],
        black: list[i + 1],
        whiteIdx: i,
        blackIdx: i + 1 < list.length ? i + 1 : undefined,
      });
    }

    return pairs;
  }, [practiceLine]);

  const familyName = useMemo(
    () => getOpeningFamily(opening.name),
    [opening.name]
  );

  const familyNext = useMemo(() => {
    if (!done) return { next: null, allCompleted: false };

    const allLines: FamilyVariation[] =
      familyVariations && familyVariations.length > 0
        ? familyVariations
        : opening.lines.map((l) => ({
            openingId: opening.id,
            openingName: opening.name,
            lineId: l.id,
            lineName: l.name,
            side: opening.side,
          }));

    const currentLineId =
      completedLineId ?? node.lineId ?? activeLineId ?? opening.lines[0]?.id;

    const currentIdx = allLines.findIndex(
      (item) =>
        item.openingId === opening.id && item.lineId === currentLineId
    );

    const isCompleted = (item: FamilyVariation) => {
      if (item.openingId === opening.id && item.lineId === completedLineId) {
        return true;
      }
      const prog = store.lines[`${item.openingId}::${item.lineId}`];
      return (prog?.completions ?? 0) > 0;
    };

    if (currentIdx !== -1 && allLines.length > 0) {
      for (let i = 1; i < allLines.length; i++) {
        const candidate = allLines[(currentIdx + i) % allLines.length];
        if (!isCompleted(candidate)) {
          return { next: candidate, allCompleted: false };
        }
      }
    } else {
      const firstUncompleted = allLines.find((item) => !isCompleted(item));
      if (firstUncompleted) {
        return { next: firstUncompleted, allCompleted: false };
      }
    }

    return { next: null, allCompleted: allLines.length > 0 };
  }, [
    done,
    familyVariations,
    opening,
    completedLineId,
    node.lineId,
    activeLineId,
    store.lines,
  ]);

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
    } else if (lastMove) {
      styles[lastMove.from] = {
        ...(styles[lastMove.from] ?? {}),
        backgroundColor: 'rgba(227, 189, 114, 0.55)',
      };
      styles[lastMove.to] = {
        ...(styles[lastMove.to] ?? {}),
        backgroundColor: 'rgba(227, 189, 114, 0.72)',
      };
    }

    if (inCheckKing) {
      styles[inCheckKing] = {
        ...(styles[inCheckKing] ?? {}),
        backgroundColor: 'rgba(198, 107, 98, 0.78)',
      };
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

    if (mode === 'practice' && practiceHint && !wrongAttempt) {
      styles[practiceHint.from] = {
        ...(styles[practiceHint.from] ?? {}),
        backgroundColor: '#22D3EE',
      };
      styles[practiceHint.to] = {
        ...(styles[practiceHint.to] ?? {}),
        backgroundColor: 'rgba(34, 211, 238, 0.42)',
      };
    }

    return styles;
  }, [
    wrongAttempt,
    lastMove,
    inCheckKing,
    selectedSquare,
    legalMoves,
    mode,
    practiceHint,
  ]);

  const wrongSquare =
    wrongAttempt && boardWidth > 0
      ? squareToXY(wrongAttempt.to, orientation, boardWidth)
      : null;

  function clearTransientState() {
    clearOpponentTimer();
    clearWrongUndoTimer();
    clearTopErrorTimer();
    setIsOpponentThinking(false);
    setWrongAttempt(null);
    setFeedback(null);
    setTopError(null);
    setSelectedSquare(null);
  }

  function restart(m: Mode, lineIdOverride = activeLineId) {
    clearTransientState();
    setDone(false);
    setShowCelebration(false);
    setCompletedLineId(null);
    setRedoStack([]);
    setMode(m);

    const effectiveLineId =
      m === 'practice'
        ? lineIdOverride ?? activeLineId ?? opening.lines[0]?.id
        : lineIdOverride;

    const next = resolve(
      tree,
      userColor,
      m,
      m === 'guided' || m === 'practice' ? effectiveLineId : undefined
    );
    const nextFocusLine = opening.lines.find((l) => l.id === effectiveLineId);

    setNode(next);
    setMistakes(0);
    setRunCorrect(0);
    setDone(next.children.length === 0);
    setLastCoachNote(
      next.note ??
        (m === 'guided' || m === 'practice' ? nextFocusLine?.idea : undefined) ??
        opening.description
    );
  }

  function stepBack() {
    if (!node.parent) return;
    clearTransientState();
    setDone(false);
    setShowCelebration(false);
    setCompletedLineId(null);
    setRedoStack((stack) => [node, ...stack]);
    const prev = node.parent;
    setNode(prev);
    setLastCoachNote(
      prev.note ??
        (mode === 'guided' || mode === 'practice' ? focusLine?.idea : undefined) ??
        opening.description
    );
  }

  function stepForward() {
    if (redoStack.length === 0) return;
    clearTransientState();
    const [next, ...rest] = redoStack;
    setRedoStack(rest);
    setNode(next);
    setDone(next.children.length === 0);
    setLastCoachNote(
      next.note ??
        (mode === 'guided' || mode === 'practice' ? focusLine?.idea : undefined) ??
        opening.description
    );
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepBack();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepForward();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node, redoStack, mode, focusLine, opening.description]);

  function handleSelectMode(nextMode: Mode) {
    if (nextMode === 'practice' && !activeLineId && opening.lines.length > 0) {
      const firstId = opening.lines[0].id;
      setActiveLineId(firstId);
      restart(nextMode, firstId);
      return;
    }
    restart(nextMode);
  }

  function handleLineChange(lineId: string) {
    const nextLineId = lineId || undefined;
    setActiveLineId(nextLineId);
    restart(mode, nextLineId);
  }

  function handlePlayNextVariation() {
    const next = familyNext.next;
    if (!next) return;
    setShowCelebration(false);
    router.push(`/train/${next.openingId}?line=${next.lineId}`);
  }

  function handleReplayLine() {
    const targetId = completedLineId ?? activeLineId ?? opening.lines[0]?.id;
    if (targetId) setActiveLineId(targetId);
    restart(mode === 'deviation' ? 'guided' : mode, targetId);
  }

  function attemptMove(source: string, target: string): boolean {
    if (done || isOpponentThinking || wrongAttempt) return false;

    if (turnFromFen(node.fen) !== userColor) return false;

    const game = new Chess(node.fen);

    let move;
    try {
      move = game.move({ from: source, to: target, promotion: 'q' });
    } catch {
      return false;
    }
    if (!move) return false;

    const focusActive = (mode === 'guided' || mode === 'practice') && !!activeLineId;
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
      const msg = `Wrong move. Play ${correctSan} instead${extra}.`;
      setFeedback({ type: 'wrong', message: msg });
      setTopError(
        `Play ${correctSan} instead${extra ? ` — ${correctNode.note}` : ''}`
      );
      playSound('wrong');

      clearTopErrorTimer();
      topErrorTimer.current = setTimeout(() => {
        topErrorTimer.current = null;
        setTopError(null);
      }, 3800);

      clearWrongUndoTimer();
      wrongUndoTimer.current = setTimeout(() => {
        wrongUndoTimer.current = null;
        setWrongAttempt(null);
      }, WRONG_UNDO_DELAY_MS);

      return true;
    }

    const lineIdsForStats = focusActive ? [activeLineId!] : child.lineIds;
    recordMove(opening.id, lineIdsForStats, lineNameById, true);
    setRunCorrect((c) => c + 1);
    setFeedback(null);
    setWrongAttempt(null);
    setStore(loadStore());

    setRedoStack([]);
    setNode(child);
    setLastCoachNote(
      (prev) =>
        child.note ??
        prev ??
        (focusActive ? focusLine?.idea : undefined) ??
        opening.description
    );
    setSelectedSquare(null);

    const wasCapture =
      !!move.captured ||
      move.flags.includes('c') ||
      move.flags.includes('e');
    playSound(wasCapture ? 'capture' : 'move');
    if (game.inCheck()) {
      window.setTimeout(() => playSound('check'), 90);
    }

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

      if (next.fen !== child.fen) {
        const oppCaptured = countPieces(next.fen) < countPieces(child.fen);
        playSound(oppCaptured ? 'capture' : 'move');
        if (new Chess(next.fen).inCheck()) {
          window.setTimeout(() => playSound('check'), 90);
        }
      }

      if (next.children.length === 0) {
        const finishedLineId =
          next.lineId ?? activeLineId ?? child.lineIds[0] ?? opening.lines[0]?.id;
        if (finishedLineId) {
          const cleanRun = mistakes === 0;
          recordCompletion(
            opening.id,
            finishedLineId,
            lineNameById[finishedLineId] ?? finishedLineId,
            cleanRun
          );
          setCompletedLineId(finishedLineId);
          toast.success(cleanRun ? 'Clean run!' : 'Line completed', {
            description: cleanRun
              ? 'Interval extended. See you in a few days.'
              : 'Mistakes reset the timer — review again soon.',
          });
        }
        setDone(true);
        setShowCelebration(true);
        playSound('complete');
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

    if (turnFromFen(node.fen) !== userColor) return;

    if (selectedSquare) {
      const target = legalMoves.find((m) => m.to === square);
      if (target) {
        attemptMove(selectedSquare, square);
        setSelectedSquare(null);
        return;
      }
    }

    const game = new Chess(node.fen);
    const piece = pieceAt(game, square);
    if (piece && piece.color === userColor) {
      setSelectedSquare((prev) => (prev === square ? null : square));
      return;
    }

    setSelectedSquare(null);
  }

  const history = useMemo(() => pathFromRoot(node), [node]);
  const stats = useMemo(
    () => getOpeningStats(opening.id, store),
    [opening.id, store]
  );
  const turn = turnFromFen(node.fen);
  const cleanRun = mistakes === 0;
  const runAccuracy =
    runCorrect + mistakes > 0
      ? Math.round((runCorrect / (runCorrect + mistakes)) * 100)
      : 100;
  const completedLineName =
    (completedLineId && lineNameById[completedLineId]) ||
    focusLine?.name ||
    opening.lines[0]?.name ||
    'Line';

  const turnLabel = wrongAttempt
    ? 'Wrong move — resetting…'
    : isOpponentThinking
    ? 'Opponent thinking…'
    : turn === 'w'
    ? 'White to move'
    : 'Black to move';

  return (
    <div className="flex flex-col gap-5">
      {/* Top popup for wrong move */}
      <AnimatePresence>
        {topError && (
          <motion.div
            initial={{ opacity: 0, y: -24, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -24, x: '-50%' }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="fixed top-4 left-1/2 z-[100] w-[calc(100%-2rem)] max-w-md rounded-xl border border-[#C66B62]/40 bg-white/95 px-4 py-3 shadow-[0_12px_32px_rgba(48,58,52,0.2)] backdrop-blur-md"
          >
            <div className="flex items-start gap-2.5">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#C66B62]/15 text-[#C66B62]">
                <AlertTriangle size={16} />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#303A34]">Wrong move</div>
                <div className="mt-0.5 text-xs font-medium leading-relaxed text-[#707970]">
                  {topError}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Celebration Modal */}
      <AnimatePresence>
        {showCelebration && done && (
          <motion.div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[#1a1f1b]/45 px-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCelebration(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="completion-modal-title"
              className="relative w-full max-w-[440px] overflow-hidden rounded-[20px] border border-[#E3E0D7] bg-white p-6 text-center shadow-[0_24px_60px_rgba(48,58,52,0.22)]"
              initial={{ opacity: 0, scale: 0.92, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 18 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setShowCelebration(false)}
                className="absolute top-4 right-4 grid place-items-center rounded-lg p-1.5 text-[#707970] transition-colors hover:bg-[#EAECE5] hover:text-[#303A34]"
                aria-label="Close"
              >
                <X size={17} />
              </button>

              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                {[
                  { left: '12%', top: '16%', color: '#B96852', size: 8, delay: 0 },
                  { left: '84%', top: '20%', color: '#D8AD65', size: 10, delay: 0.08 },
                  { left: '18%', top: '42%', color: '#829580', size: 7, delay: 0.14 },
                  { left: '78%', top: '48%', color: '#B0A5C5', size: 8, delay: 0.05 },
                  { left: '48%', top: '12%', color: '#D8AD65', size: 6, delay: 0.18 },
                  { left: '26%', top: '24%', color: '#B0A5C5', size: 6, delay: 0.1 },
                ].map((dot, i) => (
                  <motion.span
                    key={i}
                    className="absolute rounded-full opacity-70"
                    style={{
                      left: dot.left,
                      top: dot.top,
                      width: dot.size,
                      height: dot.size,
                      backgroundColor: dot.color,
                    }}
                    initial={{ scale: 0, y: 8 }}
                    animate={{ scale: [0, 1.2, 1], y: [8, -6, 0] }}
                    transition={{
                      duration: 0.6,
                      delay: dot.delay,
                      ease: 'easeOut',
                    }}
                  />
                ))}
              </div>

              <div className="relative mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-[#D8AD65]/18 text-[#8a6a2f]">
                <motion.div
                  initial={{ scale: 0.6, rotate: -12 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 16 }}
                >
                  <Trophy size={30} />
                </motion.div>
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D8AD65]/45 bg-[#FBF5E8] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#8a6a2f]">
                <Sparkles size={12} />
                {cleanRun ? 'Clean run' : 'Line complete'}
              </div>

              <h2
                id="completion-modal-title"
                className="mt-2 text-2xl font-bold tracking-tight text-[#303A34]"
              >
                {cleanRun ? 'Excellent work!' : 'Line finished'}
              </h2>

              <p className="mt-1 text-sm text-[#707970]">
                {opening.name} · {completedLineName}
              </p>

              <div className="my-5 grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-[#E3E0D7] bg-[#F6F4EE] px-3 py-2.5">
                  <div className="text-xl font-bold text-[#303A34]">
                    {runCorrect}
                  </div>
                  <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-[#707970]">
                    Correct
                  </div>
                </div>
                <div className="rounded-xl border border-[#E3E0D7] bg-[#F6F4EE] px-3 py-2.5">
                  <div className="text-xl font-bold text-[#303A34]">
                    {mistakes}
                  </div>
                  <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-[#707970]">
                    Mistakes
                  </div>
                </div>
                <div className="rounded-xl border border-[#E3E0D7] bg-[#F6F4EE] px-3 py-2.5">
                  <div className="text-xl font-bold text-[#303A34]">
                    {runAccuracy}%
                  </div>
                  <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-[#707970]">
                    Accuracy
                  </div>
                </div>
              </div>

              {familyNext.next ? (
                <div className="mb-5 rounded-xl border border-[#E3E0D7] bg-[#F6F4EE] px-4 py-3 text-left">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#B96852]">
                    Next variation
                  </div>
                  <div className="mt-0.5 truncate text-sm font-bold text-[#303A34]">
                    {familyNext.next.openingName}
                  </div>
                  {familyNext.next.lineName &&
                    familyNext.next.lineName !== 'Main line' && (
                      <div className="mt-0.5 truncate text-xs text-[#707970]">
                        {familyNext.next.lineName}
                      </div>
                    )}
                </div>
              ) : familyNext.allCompleted ? (
                <div className="mb-5 rounded-xl border border-[#829580]/40 bg-[#829580]/15 px-4 py-3 text-left">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#4f644d]">
                    All variations completed
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-[#303A34]">
                    Completed all {familyName} variations
                  </div>
                </div>
              ) : null}

              <div className="flex flex-col gap-2.5">
                {familyNext.next ? (
                  <button
                    type="button"
                    onClick={handlePlayNextVariation}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-[10px] border border-[#B96852] bg-[#B96852] px-4 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(185,104,82,0.25)] transition-colors hover:bg-[#A65340]"
                  >
                    <Play size={16} />
                    Play next variation
                    <ArrowRight size={15} />
                  </button>
                ) : familyNext.allCompleted ? (
                  <Link
                    href="/"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-[10px] border border-[#B96852] bg-[#B96852] px-4 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(185,104,82,0.25)] transition-colors hover:bg-[#A65340]"
                  >
                    Back to openings
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={handleReplayLine}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-[10px] border border-[#B96852] bg-[#B96852] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A65340]"
                  >
                    <RotateCcw size={15} />
                    Practice this line again
                  </button>
                )}

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={handleReplayLine}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-[10px] border border-[#E3E0D7] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5]"
                  >
                    <RotateCcw size={14} />
                    Replay
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCelebration(false)}
                    className="inline-flex flex-1 items-center justify-center rounded-[10px] border border-[#E3E0D7] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5]"
                  >
                    View board
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
        <div ref={boardOuterRef} className="w-full max-w-[520px] shrink-0">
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
                  customDarkSquareStyle={{ backgroundColor: boardTheme.dark }}
                  customLightSquareStyle={{ backgroundColor: boardTheme.light }}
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
              <div className="aspect-square w-full" />
            )}
          </motion.div>

          {done && !showCelebration && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#D8AD65]/50 bg-[#FBF5E8] px-4 py-3 shadow-[0_2px_10px_rgba(216,173,101,0.12)]"
            >
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#D8AD65]/20 text-[#8a6a2f]">
                  <CheckCircle2 size={17} />
                </span>
                <div>
                  <div className="text-sm font-bold text-[#303A34]">
                    {cleanRun ? 'Clean run complete!' : 'Line complete'}
                  </div>
                  <div className="text-xs text-[#707970]">
                    {runCorrect} correct · {mistakes} mistakes · {runAccuracy}% accuracy
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {familyNext.next && (
                  <button
                    type="button"
                    onClick={handlePlayNextVariation}
                    className="inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[#B96852] bg-[#B96852] px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#A65340]"
                  >
                    <Play size={14} />
                    Next variation
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleReplayLine}
                  className="inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[#E3E0D7] bg-white px-3.5 py-2 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5]"
                >
                  <RotateCcw size={14} />
                  Replay
                </button>
                <button
                  type="button"
                  onClick={() => setShowCelebration(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[#E3E0D7] bg-white px-3.5 py-2 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5]"
                >
                  <Trophy size={14} />
                  Summary
                </button>
              </div>
            </motion.div>
          )}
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
              onClick={() => handleSelectMode('guided')}
            >
              <Play size={15} />
              Guided
            </button>

            <button
              className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                mode === 'practice'
                  ? 'border border-[#B96852] bg-[#B96852] text-white hover:bg-[#A65340]'
                  : 'border border-[#E3E0D7] bg-white text-[#303A34] hover:bg-[#EAECE5]'
              }`}
              onClick={() => handleSelectMode('practice')}
            >
              <GraduationCap size={15} />
              Practice
            </button>

            <button
              className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                mode === 'deviation'
                  ? 'border border-[#B96852] bg-[#B96852] text-white hover:bg-[#A65340]'
                  : 'border border-[#E3E0D7] bg-white text-[#303A34] hover:bg-[#EAECE5]'
              }`}
              onClick={() => handleSelectMode('deviation')}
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
              type="button"
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border border-[#E3E0D7] bg-transparent px-3.5 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5] disabled:cursor-not-allowed disabled:opacity-50"
              onClick={stepBack}
              disabled={!node.parent}
              title="Move back (←)"
            >
              <ChevronLeft size={15} />
              Back
            </button>

            <button
              type="button"
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border border-[#E3E0D7] bg-transparent px-3.5 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5] disabled:cursor-not-allowed disabled:opacity-50"
              onClick={stepForward}
              disabled={redoStack.length === 0}
              title="Move forward (→)"
            >
              Forward
              <ChevronRight size={15} />
            </button>

            <button
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#E3E0D7] bg-transparent px-3.5 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5]"
              onClick={() => setFlipped((f) => !f)}
              title="Flip board (F)"
            >
              <RefreshCw size={15} />
              Flip
            </button>
          </div>

          <p className="-mt-1.5 text-[12.5px] text-[#707970]">
            {mode === 'practice'
              ? 'Practice mode: follow the written move sequence below. The next piece and target square are highlighted on the board.'
              : 'Tip: click a piece to highlight legal moves, then click a highlighted square to move. Wrong moves reset automatically.'}
          </p>

          <BoardThemePicker />

          {/* Practice Guide */}
          {mode === 'practice' && (
            <div className="flex flex-col gap-2.5 rounded-xl border border-[#D8AD65]/60 bg-[#FBF5E8] p-3.5 shadow-[0_2px_10px_rgba(216,173,101,0.14)]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8a6a2f]">
                  <BookOpen size={13} />
                  Practice guide
                </div>
                {practiceHint ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#B96852]/30 bg-[#B96852] px-2.5 py-0.5 text-[11px] font-bold text-white">
                    Next: {practiceHint.san}
                  </span>
                ) : done ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#829580]/40 bg-[#829580]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#4f644d]">
                    Completed
                  </span>
                ) : null}
              </div>

              {practiceLine && (
                <div className="text-[12px] font-semibold text-[#303A34]">
                  {practiceLine.name}
                </div>
              )}

              {practiceHint && (
                <div className="rounded-lg border border-[#D8AD65]/40 bg-white/80 px-2.5 py-2 text-[12.5px] text-[#303A34]">
                  Play{' '}
                  <strong className="text-[#B96852]">{practiceHint.san}</strong>{' '}
                  (
                  <span className="font-mono">
                    {practiceHint.from} → {practiceHint.to}
                  </span>
                  )
                  {practiceHint.note && (
                    <div className="mt-1 text-[11.5px] text-[#707970]">
                      {practiceHint.note}
                    </div>
                  )}
                </div>
              )}

              {movePairs.length > 0 && (
                <div
                  className="flex flex-wrap gap-1.5"
                  style={{
                    fontFamily:
                      'var(--font-dm-mono), ui-monospace, SFMono-Regular, Menlo, monospace',
                  }}
                >
                  {movePairs.map((pair) => (
                    <div
                      key={pair.num}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E3E0D7] bg-white/80 px-2 py-1 text-xs"
                    >
                      <span className="text-[#707970]">{pair.num}.</span>
                      {pair.white && (
                        <span
                          className={`rounded px-1.5 py-0.5 font-semibold ${
                            pair.whiteIdx < history.length
                              ? 'bg-[#EAECE5] text-[#707970]'
                              : pair.whiteIdx === history.length
                              ? 'bg-[#B96852] text-white'
                              : 'text-[#303A34]'
                          }`}
                        >
                          {pair.white}
                        </span>
                      )}
                      {pair.black && (
                        <span
                          className={`rounded px-1.5 py-0.5 font-semibold ${
                            pair.blackIdx !== undefined &&
                            pair.blackIdx < history.length
                              ? 'bg-[#EAECE5] text-[#707970]'
                              : pair.blackIdx === history.length
                              ? 'bg-[#B96852] text-white'
                              : 'text-[#303A34]'
                          }`}
                        >
                          {pair.black}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Coach explanation */}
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