import { Chess } from 'chess.js';
import type { Opening } from '@/data/openings';

export type ChessNode = {
  id: string;
  san: string | null;
  fen: string;
  children: ChessNode[];
  explanation?: string;
  note?: string;
  lineId?: string;
  lineIds: string[];
  parent?: ChessNode;
};

export function buildTree(opening: Opening): ChessNode {
  const root: ChessNode = {
    id: 'root',
    san: null,
    fen: new Chess().fen(),
    children: [],
    lineIds: opening.lines.map((l) => l.id),
  };

  for (const line of opening.lines) {
    let cur = root;
    const game = new Chess();

    line.moves.forEach((san, idx) => {
      try {
        game.move(san);
      } catch {
        throw new Error(`Illegal SAN "${san}" in line "${line.id}"`);
      }

      const fen = game.fen();
      let child = cur.children.find((c) => c.san === san);

      if (!child) {
        child = {
          id: `${cur.id}/${san}`,
          san,
          fen,
          children: [],
          lineIds: [],
          parent: cur,
        };
        cur.children.push(child);
      }

      if (line.notes?.[idx] && !child.note) {
        child.note = line.notes[idx];
      }

      if (!child.lineIds.includes(line.id)) {
        child.lineIds.push(line.id);
      }

      cur = child;
    });

    cur.explanation = line.idea;
    cur.lineId = line.id;
  }

  return root;
}

export function randomPick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function pathFromRoot(node: ChessNode): string[] {
  const out: string[] = [];
  let cur: ChessNode | undefined = node;
  while (cur && cur.san) {
    out.unshift(cur.san);
    cur = cur.parent;
  }
  return out;
}