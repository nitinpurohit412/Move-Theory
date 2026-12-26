"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import { motion } from "motion/react";
import {
  ArrowLeft,
  CheckCircle2,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Undo2,
} from "lucide-react";
import { playSound } from "@/lib/sound";
import {
  BOARD_THEMES,
  BOARD_THEME_EVENT,
  getBoardThemeId,
} from "@/lib/board-themes";
import BoardThemePicker from "@/components/BoardThemePicker";
import { toast } from "sonner";

import type { Opening } from "@/data/openings";
import {
  addCustomOpening,
  CUSTOM_EVENT,
  deleteCustomOpening,
  loadCustomOpenings,
} from "@/lib/custom-openings";
import DeleteCustomOpeningButton from "@/components/DeleteCustomOpeningButton";

function pieceAt(game: Chess, square: string) {
  for (const row of game.board()) {
    for (const cell of row) {
      if (cell && cell.square === square) return cell;
    }
  }
  return null;
}

export default function CustomOpeningPage() {
  const [customOpenings, setCustomOpenings] = useState<Opening[]>([]);
  const [fen, setFen] = useState(() => new Chess().fen());
  const [moves, setMoves] = useState<string[]>([]);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [side, setSide] = useState<"white" | "black">("white");
  const [description, setDescription] = useState("");
  const [lineName, setLineName] = useState("");
  const [idea, setIdea] = useState("");

  const boardOuterRef = useRef<HTMLDivElement>(null);
  const [boardWidth, setBoardWidth] = useState(0);
  const [boardThemeId, setBoardThemeId] = useState("sage");

  useEffect(() => {
    setBoardThemeId(getBoardThemeId());
    const onTheme = () => setBoardThemeId(getBoardThemeId());
    window.addEventListener(BOARD_THEME_EVENT, onTheme);
    return () => window.removeEventListener(BOARD_THEME_EVENT, onTheme);
  }, []);

  const boardTheme =
    BOARD_THEMES.find((t) => t.id === boardThemeId) ?? BOARD_THEMES[0];

  useEffect(() => {
    const el = boardOuterRef.current;
    if (!el) return;

    const update = () => {
      const available = el.clientWidth - 22;
      setBoardWidth(Math.max(0, Math.min(480, Math.floor(available))));
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const refresh = () => setCustomOpenings(loadCustomOpenings());
    refresh();

    window.addEventListener(CUSTOM_EVENT, refresh);
    window.addEventListener("storage", refresh);

    return () => {
      window.removeEventListener(CUSTOM_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const legalMoves = useMemo(() => {
    if (!selectedSquare) return [];
    const game = new Chess(fen);
    const all = game.moves({ verbose: true }) as Array<{
      from: string;
      to: string;
      flags: string;
    }>;

    return all
      .filter((m) => m.from === selectedSquare)
      .map((m) => ({
        to: m.to,
        capture: m.flags.includes("c") || m.flags.includes("e"),
      }));
  }, [selectedSquare, fen]);

  const squareStyles = useMemo<Record<string, CSSProperties>>(() => {
    const styles: Record<string, CSSProperties> = {};

    if (selectedSquare) {
      styles[selectedSquare] = {
        ...(styles[selectedSquare] ?? {}),
        backgroundColor: "#B0A5C5",
      };
    }

    for (const m of legalMoves) {
      if (m.capture) {
        styles[m.to] = {
          ...(styles[m.to] ?? {}),
          boxShadow: "inset 0 0 0 4px rgba(130, 149, 128, 0.85)",
        };
      } else {
        styles[m.to] = {
          ...(styles[m.to] ?? {}),
          backgroundImage:
            "radial-gradient(circle, rgba(130, 149, 128, 0.9) 16%, transparent 18%)",
        };
      }
    }

    return styles;
  }, [selectedSquare, legalMoves]);

  function applyMove(from: string, to: string): boolean {
    const game = new Chess(fen);
    let move;
    try {
      move = game.move({ from, to, promotion: "q" });
    } catch {
      return false;
    }
    if (!move) return false;

    setFen(game.fen());
    setMoves((prev) => [...prev, move.san]);
    setSelectedSquare(null);
    const wasCapture =
      !!move.captured || move.flags.includes("c") || move.flags.includes("e");
    playSound(wasCapture ? "capture" : "move");
    if (game.inCheck()) {
      window.setTimeout(() => playSound("check"), 90);
    }
    return true;
  }

  function onPieceDrop(source: string, target: string): boolean {
    return applyMove(source, target);
  }

  function handleSquareClick(square: string) {
    const game = new Chess(fen);

    if (selectedSquare) {
      const target = legalMoves.find((m) => m.to === square);
      if (target) {
        applyMove(selectedSquare, square);
        return;
      }
    }

    const piece = pieceAt(game, square);
    if (piece && piece.color === game.turn()) {
      setSelectedSquare((prev) => (prev === square ? null : square));
      return;
    }

    setSelectedSquare(null);
  }

  function undoMove() {
    if (!moves.length) return;

    const nextMoves = moves.slice(0, -1);
    const game = new Chess();
    for (const san of nextMoves) game.move(san);

    setMoves(nextMoves);
    setFen(game.fen());
    setSelectedSquare(null);
  }

  function resetBoard() {
    setFen(new Chess().fen());
    setMoves([]);
    setSelectedSquare(null);
  }

  function handleSave() {
    const trimmedName = name.trim();

    if (!trimmedName) {
      toast.error("Give your opening a name first.");
      return;
    }

    if (moves.length < 2) {
      toast.error("Play at least 2 moves (one for each side).");
      return;
    }

    const id = `custom-${Date.now()}`;

    const opening: Opening = {
      id,
      name: trimmedName,
      side,
      description: description.trim() || `Custom ${side} opening`,
      lines: [
        {
          id: `${id}-main`,
          name: lineName.trim() || "Main line",
          idea: idea.trim() || "Custom opening line.",
          moves,
        },
      ],
    };

    addCustomOpening(opening);
    setCustomOpenings(loadCustomOpenings());

    toast.success("Custom opening saved", {
      description: "You can practice it from the list below or the home page.",
    });

    setName("");
    setDescription("");
    setLineName("");
    setIdea("");
    setMoves([]);
    setFen(new Chess().fen());
    setSelectedSquare(null);
  }

  function handleDelete(id: string) {
    if (!window.confirm("Delete this custom opening?")) return;
    deleteCustomOpening(id);
    setCustomOpenings(loadCustomOpenings());
    toast.success("Custom opening deleted");
  }

  return (
    <main className="mx-auto max-w-[1160px] px-3 py-7 pb-10 sm:px-6 sm:py-9">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/"
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#707970] hover:text-[#303A34]"
          >
            <ArrowLeft size={15} />
            Openings
          </Link>
          <h1 className="text-3xl font-bold tracking-tight text-[#303A34] sm:text-4xl">
            Custom Opening
          </h1>
          <p className="mt-2 max-w-[620px] text-[15px] text-[#707970]">
            Play any moves on the board to build a line, then save it and
            practice it like a built-in opening.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <div ref={boardOuterRef} className="w-full max-w-[502px] shrink-0">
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
                  position={fen}
                  onPieceDrop={onPieceDrop}
                  onSquareClick={handleSquareClick}
                  customSquareStyles={squareStyles}
                  boardOrientation={side}
                  arePiecesDraggable
                  boardWidth={boardWidth}
                  customDarkSquareStyle={{ backgroundColor: boardTheme.dark }}
                  customLightSquareStyle={{ backgroundColor: boardTheme.light }}
                  customBoardStyle={{
                    borderRadius: "10px",
                    overflow: "hidden",
                  }}
                />
              </div>
            ) : (
              <div className="aspect-square w-full" />
            )}
          </motion.div>
        </div>

        <aside className="flex min-w-[290px] max-w-[540px] flex-1 basis-[340px] flex-col gap-3.5 rounded-[14px] border border-[#E3E0D7] bg-white p-5 shadow-[0_2px_10px_rgba(48,58,52,0.05)]">
          <div className="flex flex-col gap-1.5 rounded-xl border border-[#E3E0D7] bg-[#EAECE5] px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#B96852]">
              <Sparkles size={13} />
              Builder
            </div>
            <div className="text-[13.5px] leading-relaxed text-[#303A34]">
              Play both sides’ moves to define your opening. Then choose which
              side you want to practice.
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <div className="flex min-w-0 flex-1 basis-[180px] flex-col gap-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#707970]">
                Opening name
              </label>
              <input
                className="w-full rounded-[10px] border border-[#E3E0D7] bg-white px-3 py-2.5 text-[13px] text-[#303A34] outline-none focus:border-[#B96852] focus:ring-2 focus:ring-[#B96852]/20"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. My Sicilian line"
              />
            </div>

            <div className="flex w-[140px] flex-col gap-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#707970]">
                Practice side
              </label>
              <select
                className="w-full rounded-[10px] border border-[#E3E0D7] bg-white px-3 py-2.5 text-[13px] font-semibold text-[#303A34] outline-none focus:border-[#B96852]"
                value={side}
                onChange={(e) => setSide(e.target.value as "white" | "black")}
              >
                <option value="white">White</option>
                <option value="black">Black</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#707970]">
              Description (optional)
            </label>
            <input
              className="w-full rounded-[10px] border border-[#E3E0D7] bg-white px-3 py-2.5 text-[13px] text-[#303A34] outline-none focus:border-[#B96852] focus:ring-2 focus:ring-[#B96852]/20"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description"
            />
          </div>

          <div className="flex flex-wrap gap-2.5">
            <div className="flex min-w-0 flex-1 basis-[180px] flex-col gap-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#707970]">
                Line name (optional)
              </label>
              <input
                className="w-full rounded-[10px] border border-[#E3E0D7] bg-white px-3 py-2.5 text-[13px] text-[#303A34] outline-none focus:border-[#B96852] focus:ring-2 focus:ring-[#B96852]/20"
                value={lineName}
                onChange={(e) => setLineName(e.target.value)}
                placeholder="Main line"
              />
            </div>

            <div className="flex min-w-0 flex-1 basis-[180px] flex-col gap-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#707970]">
                Idea (optional)
              </label>
              <input
                className="w-full rounded-[10px] border border-[#E3E0D7] bg-white px-3 py-2.5 text-[13px] text-[#303A34] outline-none focus:border-[#B96852] focus:ring-2 focus:ring-[#B96852]/20"
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="Plan for this line"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#E3E0D7] bg-transparent px-3.5 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5] disabled:cursor-not-allowed disabled:opacity-50"
              onClick={undoMove}
              disabled={moves.length === 0}
            >
              <Undo2 size={15} />
              Undo move
            </button>

            <button
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#E3E0D7] bg-transparent px-3.5 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5] disabled:cursor-not-allowed disabled:opacity-50"
              onClick={resetBoard}
              disabled={moves.length === 0}
            >
              <RotateCcw size={15} />
              Reset
            </button>

            <button
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#B96852] bg-[#B96852] px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A65340]"
              onClick={handleSave}
            >
              <Save size={15} />
              Save opening
            </button>
            <BoardThemePicker />
          </div>

          <div className="rounded-xl border border-[#E3E0D7] bg-[#EAECE5] p-3">
            <h3 className="flex items-center gap-1.5 text-base font-bold text-[#303A34]">
              <CheckCircle2 size={15} />
              Moves ({moves.length})
            </h3>

            {moves.length === 0 ? (
              <p className="mt-1.5 text-[13px] text-[#707970]">
                Play moves to build your line.
              </p>
            ) : (
              <div
                className="mt-2 flex flex-wrap gap-1.5"
                style={{
                  fontFamily:
                    "var(--font-dm-mono), ui-monospace, SFMono-Regular, Menlo, monospace",
                }}
              >
                {moves.map((san, i) => (
                  <span
                    key={i}
                    className={`rounded-lg border px-2 py-1 text-xs font-medium ${
                      i === moves.length - 1
                        ? "border-[#D8AD65] bg-[#D8AD65]/15 text-[#8a6a2f]"
                        : "border-[#E3E0D7] bg-white text-[#303A34]"
                    }`}
                  >
                    <span className="mr-0.5 text-[#707970]">{i + 1}.</span>{" "}
                    {san}
                  </span>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      <div className="mt-8 mb-3.5 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[19px] font-bold text-[#303A34]">
          <Plus size={18} />
          Saved custom openings ({customOpenings.length})
        </h2>
      </div>

      {customOpenings.length === 0 ? (
        <div className="mt-3.5 rounded-[14px] border border-dashed border-[#d6d2c7] bg-[#EAECE5] p-6 text-center text-sm text-[#707970]">
          No custom openings yet. Build one above and save it.
        </div>
      ) : (
        <div className="mt-3.5 flex flex-col gap-2.5">
          {customOpenings.map((o) => (
            <div
              className="flex flex-wrap items-center justify-between gap-3.5 rounded-[14px] border border-[#E3E0D7] bg-white px-[17px] py-[15px] shadow-[0_2px_10px_rgba(48,58,52,0.05)]"
              key={o.id}
            >
              <div className="flex min-w-[240px] flex-1 basis-[320px] flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2 font-bold text-[#303A34]">
                  <span>{o.name}</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${
                      o.side === "white"
                        ? "border-[#E3E0D7] bg-[#EAECE5] text-[#303A34]"
                        : "border-[#ded6e8] bg-[#efeaf4] text-[#5c5270]"
                    }`}
                  >
                    {o.side}
                  </span>
                </div>

                <div className="flex flex-wrap gap-3 text-xs text-[#707970]">
                  <span>{o.description}</span>
                  <span>{o.lines[0]?.moves.length ?? 0} plies</span>
                </div>

                <div
                  className="flex flex-wrap gap-1.5"
                  style={{
                    fontFamily:
                      "var(--font-dm-mono), ui-monospace, SFMono-Regular, Menlo, monospace",
                  }}
                >
                  {(o.lines[0]?.moves ?? []).map((san, i) => (
                    <span
                      key={i}
                      className="rounded-lg border border-[#E3E0D7] bg-white px-2 py-1 text-xs font-medium text-[#303A34]"
                    >
                      <span className="mr-0.5 text-[#707970]">{i + 1}.</span>{" "}
                      {san}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <Link
                  href={`/train/${o.id}`}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#B96852] bg-[#B96852] px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A65340]"
                >
                  <Play size={14} />
                  Practice
                </Link>

                <DeleteCustomOpeningButton
                  openingId={o.id}
                  openingName={o.name}
                  size="md"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
