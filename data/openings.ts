import dataset from "@/data/openings.json";

export type OpeningLine = {
  id: string;
  name: string;
  idea: string;
  moves: string[];
  /** Keyed by 0-based index in `moves` */
  notes?: Record<number, string>;
};

export type Opening = {
  id: string;
  name: string;
  side: 'white' | 'black';
  description: string;
  lines: OpeningLine[];
};

const CURATED_OPENINGS: Opening[] = [
  {
    id: 'london',
    name: 'London System',
    side: 'white',
    description: 'Solid low-maintenance setup: d4, Bf4, e3, Nf3, c3, Nbd2, Bd3.',
    lines: [
      {
        id: 'london-main',
        name: 'Main line vs ...d5/...Nf6/...e6/...c5',
        idea: 'Build the London triangle (c3, e3, Bd3, Nbd2), castle, and aim for Ne5. The bishop on g3 eyes the c7-h2 diagonal.',
        moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'e6', 'Nf3', 'c5', 'c3', 'Nc6', 'Nbd2', 'Bd6', 'Bg3', 'O-O', 'Bd3'],
        notes: {
          0: 'd4 claims the centre and opens the c1 bishop.',
          2: 'Bf4 develops the bishop outside the pawn chain before locking it in with e3.',
          4: 'e3 builds the solid London pawn triangle and prepares Bd3.',
          6: 'Nf3 supports d4 and prepares kingside castling.',
          8: 'c3 reinforces d4 and gives the queen/bishop flexibility.',
          10: 'Nbd2 develops the b1 knight and supports the c4/e4 breaks later.',
          12: 'Bg3 retreats the bishop so it keeps eyeing the c7-h2 diagonal after ...Bd6.',
          14: 'Bd3 places the bishop on the b1-h7 diagonal, aiming at h7.',
        },
      },
      {
        id: 'london-vs-c5',
        name: 'vs early ...c5 and ...cxd4',
        idea: 'Against an early ...c5, recapture with the e-pawn and keep the bishop active on f4. ...Bf5 trades your good bishop — recapture with the queen.',
        moves: ['d4', 'Nf6', 'Bf4', 'c5', 'e3', 'cxd4', 'exd4', 'd5', 'Nf3', 'Nc6', 'c3', 'Bf5', 'Bd3', 'Bxd3', 'Qxd3'],
        notes: {
          1: '...Nf6 controls e4 and d5 before committing pawns.',
          3: '...c5 immediately challenges the d4 pawn.',
          4: 'e3 supports d4 and prepares to recapture with the e-pawn.',
          6: 'exd4 keeps a strong pawn on d4 and opens the f1 bishop.',
          8: 'Nf3 develops and protects d4.',
          10: 'c3 bolsters the d4 pawn chain.',
          12: 'Bd3 offers to trade a bishop; recapturing with Qxd3 keeps the centre solid.',
          14: 'Qxd3 centralises the queen and keeps the c3/d4 structure intact.',
        },
      },
      {
        id: 'london-vs-g6',
        name: "vs King's Indian setup (...g6)",
        idea: 'Against ...g6 the London bishop is already outside the pawn chain. Develop Nbd2, castle, and push c3-c4 later.',
        moves: ['d4', 'Nf6', 'Bf4', 'g6', 'e3', 'Bg7', 'Nf3', 'O-O', 'Bd3', 'd6', 'c3', 'Nbd7', 'Nbd2'],
        notes: {
          3: '...g6 prepares a fianchetto and targets d4 from g7.',
          5: '...Bg7 eyes the long diagonal and pressures d4.',
          7: '...O-O castles into a safe position.',
          9: '...d6 supports e5 and limits White’s space.',
          12: 'Nbd2 completes development and prepares c4/e4 breaks.',
        },
      },
      {
        id: 'london-vs-kid',
        name: 'Quiet King’s Indian setup (...d6/...Nbd7)',
        idea: 'Use Be2 instead of Bd3 to avoid ...Nh5 tempo tricks, then castle and prepare c3-c4 or Ne5.',
        moves: ['d4', 'Nf6', 'Bf4', 'g6', 'Nf3', 'Bg7', 'e3', 'd6', 'Be2', 'O-O', 'O-O', 'Nbd7', 'h3', 'c5', 'c3'],
        notes: {
          8: 'Be2 develops safely before kingside castling.',
          10: 'O-O secures the king while keeping the centre flexible.',
          12: 'h3 prevents ...Bg4 or ...Nh5 jumping in.',
          14: 'c3 prepares the d4/d5 tension and keeps the centre solid.',
        },
      },
      {
        id: 'london-vs-qb',
        name: 'vs Classical ...c5/...Nc6/...Bd6',
        idea: 'Against ...Nc6 and ...Bd6, trade off the dangerous bishop with Bg3 and finish kingside development with Bd3.',
        moves: ['d4', 'd5', 'Bf4', 'c5', 'e3', 'Nc6', 'Nf3', 'Nf6', 'c3', 'e6', 'Nbd2', 'Bd6', 'Bg3', 'O-O', 'Bd3'],
        notes: {
          3: '...c5 attacks d4 from the flank.',
          5: '...Nc6 pressures d4 with a second piece.',
          11: '...Bd6 challenges the active f4 bishop.',
          12: 'Bg3 preserves the bishop and eyes the c7-h2 diagonal.',
          14: 'Bd3 completes the classic London battery.',
        },
      },
    ],
  },
  {
    id: 'queens-gambit',
    name: "Queen's Gambit",
    side: 'white',
    description: 'Classical 1.d4 d5 2.c4 — pressure d5 and fight for the centre.',
    lines: [
      {
        id: 'qgd-main',
        name: "Queen's Gambit Declined",
        idea: 'Bg5 pins the knight, e3 supports the centre, Rc1 pressures c6. ...dxc4 gives you a free developing move with Bxc4.',
        moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3', 'O-O', 'Nf3', 'Nbd7', 'Rc1', 'c6', 'Bd3', 'dxc4', 'Bxc4'],
        notes: {
          0: 'd4 stakes the centre and prepares c4.',
          2: 'c4 challenges d5 immediately.',
          3: '...e6 solidifies d5 and opens the f8 bishop.',
          6: 'Bg5 pins the f6 knight to keep pressure on d5.',
          12: 'Rc1 puts the rook behind the c-pawn and eyes c6.',
          14: 'Bd3 aims the bishop at h7 and protects c4.',
          16: 'Bxc4 develops with tempo and eyes f7.',
        },
      },
      {
        id: 'qga-main',
        name: "Queen's Gambit Accepted",
        idea: "Don't try to hold the pawn. Develop, castle, recapture on c4. ...a6 is met by dxc5, trading into a comfortable endgame.",
        moves: ['d4', 'd5', 'c4', 'dxc4', 'Nf3', 'Nf6', 'e3', 'e6', 'Bxc4', 'c5', 'O-O', 'a6', 'dxc5', 'Qxd1', 'Rxd1', 'Bxc5', 'Nbd2'],
        notes: {
          3: '...dxc4 accepts the gambit pawn and lures the bishop out.',
          8: 'Bxc4 develops and eyes f7.',
          10: 'O-O prioritises king safety.',
          12: 'dxc5 opens the d-file and trades off central tension.',
          16: 'Nbd2 develops and prepares Nb3 or e4.',
        },
      },
      {
        id: 'slav-main',
        name: 'Slav Defence (...c6)',
        idea: 'Against the Slav, a4 stops ...b5 and Bxc4 recaptures the pawn. ...Bb4 pins the c3 knight — castle and play Qc2 or Ne5.',
        moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4', 'a4', 'Bf5', 'e3', 'e6', 'Bxc4', 'Bb4', 'O-O'],
        notes: {
          3: '...c6 supports d5 without blocking the c8 bishop.',
          8: 'a4 stops ...b5 and prepares to recapture on c4.',
          9: '...Bf5 develops outside the pawn chain.',
          12: 'Bxc4 regains the pawn and eyes f7.',
          13: '...Bb4 pins the c3 knight and pressures the centre.',
        },
      },
      {
        id: 'qgd-orthodox',
        name: 'Orthodox Exchange (Tartakower setup)',
        idea: 'After ...h6, retreat Bh4 and trade on d5 when Black plays ...b6. Bxe7 removes the dark-squared bishop.',
        moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3', 'O-O', 'Nf3', 'h6', 'Bh4', 'b6', 'cxd5', 'Nxd5', 'Bxe7', 'Qxe7'],
        notes: {
          11: '...h6 questions the g5 bishop.',
          12: 'Bh4 keeps the pin alive.',
          14: 'cxd5 relieves tension and fixes Black’s queenside.',
          16: 'Bxe7 trades into a clean, slightly better endgame.',
        },
      },
      {
        id: 'semi-slav',
        name: 'Semi-Slav Meran (...e6/...dxc4/...b5)',
        idea: 'Build a wide pawn centre with e3 and Bd3. When Black grabs c4 and pushes ...b5, retreat the bishop to d3 and castle.',
        moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'e6', 'e3', 'Nbd7', 'Bd3', 'dxc4', 'Bxc4', 'b5', 'Bd3', 'Bb7', 'O-O'],
        notes: {
          11: '...dxc4 deflects the bishop.',
          13: '...b5 kicks the bishop off the a2-g8 diagonal.',
          14: 'Bd3 keeps the bishop aimed at h7.',
          16: 'O-O finishes development before launching e4.',
        },
      },
    ],
  },
  {
    id: 'caro-kann',
    name: 'Caro-Kann',
    side: 'black',
    description: '1.e4 c6 — solid, structural, and easy to learn as Black.',
    lines: [
      {
        id: 'caro-classical',
        name: 'Classical (3.Nc3 dxe4 4.Nxe4 Bf5)',
        idea: 'Get the bishop outside the pawn chain with ...Bf5. h4-h5 gains space; ...Nd7 supports ...Ngf6 later.',
        moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5', 'Ng3', 'Bg6', 'h4', 'h6', 'Nf3', 'Nd7', 'h5', 'Bh7'],
        notes: {
          1: '...c6 prepares ...d5 without blocking the c8 bishop.',
          7: '...Bf5 develops the bishop before ...e6 locks it in.',
          11: '...h6 gives the bishop a retreat square on h7.',
          15: '...Bh7 tucks the bishop away safely.',
        },
      },
      {
        id: 'caro-advance',
        name: 'Advance (3.e5 Bf5)',
        idea: 'Develop before ...e6 with ...Bf5. ...c5 hits d4, and ...Nc6 pressures e5.',
        moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5', 'Nf3', 'e6', 'Be2', 'c5', 'Be3', 'Nc6', 'O-O', 'Be7'],
        notes: {
          5: '...Bf5 activates the bishop before ...e6.',
          9: '...c5 challenges White’s d4 pawn.',
          11: '...Nc6 develops with pressure on d4 and e5.',
        },
      },
      {
        id: 'caro-two-knights',
        name: 'vs 2.Nc3',
        idea: 'Against 2.Nc3, ...d5 is the point. ...Bg4 trades the bishop for a knight, and after gxf3 you get a safe, solid position.',
        moves: ['e4', 'c6', 'Nc3', 'd5', 'Nf3', 'Bg4', 'h3', 'Bxf3', 'gxf3', 'Nf6', 'd3', 'e6'],
        notes: {
          5: '...Bg4 pins the f3 knight and pressures d4.',
          7: '...Bxf3 trades bishop for knight to damage White’s structure.',
          11: '...e6 solidifies d5 and opens the f8 bishop.',
        },
      },
      {
        id: 'caro-exchange',
        name: 'Exchange variation (...Bg4/...e6)',
        idea: 'Recapture with the c-pawn to keep the bishop pair path open, develop ...Nc6 and ...Nf6, and pressure d4.',
        moves: ['e4', 'c6', 'd4', 'd5', 'exd5', 'cxd5', 'Bd3', 'Nc6', 'c3', 'Nf6', 'Bf4', 'Bg4', 'Qb3', 'Qd7', 'Nd2', 'e6'],
        notes: {
          5: '...cxd5 creates a symmetrical pawn structure.',
          7: '...Nc6 pressures d4.',
          11: '...Bg4 pins/annoys the f3 knight.',
          13: '...Qd7 defends d5 and unpins smoothly.',
        },
      },
      {
        id: 'caro-panov',
        name: 'Panov-Botvinnik Attack',
        idea: 'When White plays c4, castle quickly and strike at d5 with ...exd5 once the bishop is developed to e7.',
        moves: ['e4', 'c6', 'd4', 'd5', 'exd5', 'cxd5', 'c4', 'Nf6', 'Nc3', 'e6', 'Nf3', 'Be7', 'cxd5', 'exd5', 'Bd3', 'O-O', 'O-O'],
        notes: {
          6: 'c4 creates an isolated d5 pawn target if Black exchanges.',
          11: '...Be7 prepares kingside castling before resolving the centre.',
          15: '...O-O prioritises king safety in the IQP position.',
        },
      },
    ],
  },
  {
    id: 'italian',
    name: 'Italian Game',
    side: 'white',
    description: '1.e4 e5 2.Nf3 Nc6 3.Bc4 — classical development targeting f7.',
    lines: [
      {
        id: 'italian-pianissimo',
        name: 'Giuoco Pianissimo',
        idea: 'Slow build-up with c3, d3, O-O, Re1. Keep the tension and prepare d4 or Nbd2-f1-g3.',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O', 'Re1', 'a6', 'Bb3', 'Ba7'],
        notes: {
          4: 'Bc4 eyes f7 — the weakest square in Black’s camp.',
          6: 'c3 prepares d4 while giving the bishop a retreat on c2.',
          12: 'Re1 supports e4 and prepares Nbd2-f1-g3.',
        },
      },
      {
        id: 'italian-two-knights-quiet',
        name: 'vs ...Nf6 (quiet setup)',
        idea: 'Against 3...Nf6, d3 and c3 build a solid centre. Nbd2 and Re1 prepare the standard kingside build-up.',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'd3', 'Bc5', 'c3', 'd6', 'O-O', 'O-O', 'Nbd2', 'a6', 'Bb3'],
        notes: {
          5: 'd3 defends e4 and prepares c3.',
          8: 'c3 supports a future d4 break.',
          12: 'Nbd2 develops and prepares Nf1-g3 or c4.',
        },
      },
      {
        id: 'italian-vs-be7',
        name: 'vs ...Be7 (Hungarian setup)',
        idea: 'When Black plays ...Be7, d4 opens the centre immediately and Nxd4 gives quick piece activity.',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Be7', 'd4', 'exd4', 'Nxd4', 'Nf6', 'Nc3', 'O-O', 'O-O', 'd6', 'h3'],
        notes: {
          5: '...Be7 is passive, so d4 seizes the centre.',
          8: 'Nxd4 centralises the knight on a strong square.',
          14: 'h3 stops ...Bg4 and prepares Be3/f4.',
        },
      },
      {
        id: 'italian-evans',
        name: 'Evans Gambit (...b4/...Ba5)',
        idea: 'Sacrifice the b-pawn to deflect Black’s bishop and build a massive d4 centre with fast development.',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4', 'Bxb4', 'c3', 'Ba5', 'd4', 'exd4', 'O-O', 'Nge7', 'cxd4', 'd5'],
        notes: {
          6: 'b4 deflects the c5 bishop away from the centre.',
          8: 'c3 prepares to recapture d4 with tempo.',
          12: 'O-O brings the rook to the e-file quickly.',
          14: 'cxd4 establishes a broad central pawn duo.',
        },
      },
      {
        id: 'italian-two-knights',
        name: 'Two Knights Defence (4.Ng5 d5)',
        idea: 'After 4.Ng5, strike back with ...d5 and sacrifice the c6 knight if needed. Retreat Bb5+ and Be2 to keep pieces coordinated.',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Na5', 'Bb5+', 'c6', 'dxc6', 'bxc6', 'Be2', 'h6', 'Nf3', 'e4', 'Ne5', 'Bd6'],
        notes: {
          6: 'Ng5 attacks f7 immediately.',
          7: '...d5 counterattacks in the centre.',
          10: 'Bb5+ gains a tempo before retreating.',
          14: 'Be2 keeps the bishop safe and prepares castling.',
        },
      },
    ],
  },
  {
    id: 'sicilian',
    name: 'Sicilian Defence (Najdorf)',
    side: 'black',
    description: '1.e4 c5 — fight for the centre asymmetrically with the Najdorf ...a6 setup.',
    lines: [
      {
        id: 'sicilian-najdorf-english',
        name: 'Najdorf — English Attack (6.Be3 e5)',
        idea: 'Meet 6.Be3 with ...e5 to gain space and control d4. ...Be6 develops with pressure on c4/b3.',
        moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3', 'e5', 'Nb3', 'Be6'],
        notes: {
          9: '...a6 stops Nb5 and Bb5+, preparing ...e5 or ...b5.',
          11: '...e5 grabs space and kicks the knight from d4.',
          13: '...Be6 develops and eyes the b3 knight and c4 square.',
        },
      },
      {
        id: 'sicilian-najdorf-bg5',
        name: 'Najdorf — Classical 6.Bg5',
        idea: 'Against 6.Bg5, ...e6 and ...Be7 blunt the pin. ...Qc7 connects the rooks and eyes c-file.',
        moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Bg5', 'e6', 'f4', 'Be7', 'Qf3', 'Qc7'],
        notes: {
          11: '...e6 challenges the bishop and prepares ...Be7.',
          13: '...Be7 breaks the pin and prepares castling.',
          15: '...Qc7 centralises the queen and connects with the b8 knight.',
        },
      },
      {
        id: 'sicilian-najdorf-be2',
        name: 'Najdorf — Classical 6.Be2',
        idea: 'Against 6.Be2, ...e5 grabs space and ...Be7/...O-O completes development.',
        moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be2', 'e5', 'Nb3', 'Be7', 'O-O', 'O-O'],
        notes: {
          11: '...e5 seizes space and drives the knight back.',
          13: '...Be7 prepares kingside castling.',
        },
      },
      {
        id: 'sicilian-sveshnikov',
        name: 'Sveshnikov variation (...e5/...b5)',
        idea: 'Against Nc3/Nd5 setups, ...e5 gives Black dynamic play. Kick the knight with ...d6, ...a6, and ...b5.',
        moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6', 'Bg5', 'a6', 'Na3', 'b5'],
        notes: {
          9: '...e5 attacks the d4 knight and creates a structural weakness on d5.',
          11: '...d6 supports e5 and kicks the b5 knight.',
          13: '...a6 pressures the knight on b5.',
          15: '...b5 traps/expels the knight to a3.',
        },
      },
      {
        id: 'sicilian-dragon',
        name: 'Dragon variation (...g6/...Bg7)',
        idea: 'Fianchetto the bishop on g7 to aim along the long diagonal. Castle quickly and prepare counterplay on the c-file.',
        moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6', 'O-O-O'],
        notes: {
          9: '...g6 prepares the Dragon bishop fianchetto.',
          11: '...Bg7 targets the long diagonal and d4.',
          13: '...O-O castles before White launches a pawn storm.',
          15: '...Nc6 develops and pressures d4.',
        },
      },
    ],
  },
{
    id: 'french',
    name: 'French Defence',
    side: 'black',
    description: '1.e4 e6 — solid counterattacking setup striking d4 with ...d5.',
    lines: [
      {
        id: 'french-advance',
        name: 'Advance Variation (3.e5 c5)',
        idea: 'Attack the base of White’s pawn chain with ...c5 and ...Qb6. Develop ...Nc6 and ...Nh6 to pressure d4.',
        moves: ['e4', 'e6', 'd4', 'd5', 'e5', 'c5', 'c3', 'Nc6', 'Nf3', 'Qb6', 'Be2', 'cxd4', 'cxd4', 'Nh6'],
        notes: {
          1: '...e6 prepares ...d5 and keeps a solid pawn structure.',
          3: '...d5 challenges White’s d4 pawn immediately.',
          5: '...c5 hits d4 from the flank.',
          7: '...Nc6 reinforces the attack on d4.',
          9: '...Qb6 increases pressure on d4.',
          11: '...cxd4 forces White to recapture.',
          13: '...Nh6 prepares ...Nf5 or ...Ng4 targeting the centre.',
        },
      },
      {
        id: 'french-winawer',
        name: 'Winawer (...Bb4 pin)',
        idea: 'Pin the c3 knight with ...Bb4 to pressure e4. After a3 Bxc3+, White has doubled pawns and Black targets dark squares.',
        moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Bb4', 'e5', 'c5', 'a3', 'Bxc3+', 'bxc3', 'Ne7'],
        notes: {
          1: '...e6 sets up the French structure.',
          3: '...d5 strikes at d4.',
          5: '...Bb4 pins the c3 knight and fights for e4.',
          7: '...c5 attacks d4 and challenges e5.',
          9: '...Bxc3+ damages White’s pawn structure.',
          11: '...Ne7 prepares ...Nbc6 and ...O-O.',
        },
      },
      {
        id: 'french-classical',
        name: 'Classical Variation (3.Nc3 Nf6)',
        idea: 'Develop ...Nf6 to pressure e4. After Bg5 Be7, exchange on e7 and castle quickly while targeting d4.',
        moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e5', 'Nfd7', 'Bxe7', 'Qxe7', 'f4', 'O-O'],
        notes: {
          1: '...e6 prepares central counterplay.',
          3: '...Nf6 attacks e4 immediately.',
          5: '...Be7 blunts the pin on the f6 knight.',
          7: '...Nfd7 retreats to attack the e5 chain.',
          9: '...Qxe7 recaptures with the queen.',
          11: '...O-O secures the king before ...c5.',
        },
      },
      {
        id: 'french-tarrasch',
        name: 'Tarrasch Variation (3.Nd2 c5)',
        idea: 'Meet 3.Nd2 with ...c5 to open the position for the bishops. ...Bd6 and ...Nge7 coordinate smoothly.',
        moves: ['e4', 'e6', 'd4', 'd5', 'Nd2', 'c5', 'exd5', 'exd5', 'Ngf3', 'Nc6', 'Bb5', 'Bd6', 'O-O', 'Nge7'],
        notes: {
          1: '...e6 prepares ...d5.',
          3: '...c5 strikes at d4 right away.',
          5: '...exd5 keeps an isolated pawn Black can defend actively.',
          7: '...Nc6 develops and pressures d4.',
          9: '...Bd6 develops toward the kingside.',
          11: '...Nge7 prepares castling and ...Bg4.',
        },
      },
      {
        id: 'french-exchange',
        name: 'Exchange Variation (...Bd6/...Qh4)',
        idea: 'Against the Exchange French, develop symmetrically and use ...Qh4 to create kingside pressure.',
        moves: ['e4', 'e6', 'd4', 'd5', 'exd5', 'exd5', 'Bd3', 'Nc6', 'c3', 'Bd6', 'Ne2', 'Qh4', 'O-O'],
        notes: {
          1: '...e6 prepares the central exchange.',
          3: '...exd5 mirrors White’s structure.',
          5: '...Nc6 develops with pressure on d4.',
          7: '...Bd6 places the bishop on the b8-h2 diagonal.',
          9: '...Qh4 eyes h2 and creates tactical threats.',
          11: 'O-O is met by active kingside play — watch ...Bxh2+ ideas.',
        },
      },
    ],
  },
  {
    id: 'ruy-lopez',
    name: 'Ruy Lopez (Spanish)',
    side: 'white',
    description: '1.e4 e5 2.Nf3 Nc6 3.Bb5 — pressure the c6 knight and build long-term central control.',
    lines: [
      {
        id: 'spanish-closed',
        name: 'Closed Spanish (Chigorin/Morphy setup)',
        idea: 'Build the big centre with c3 and d4. Retreat Bc2 when chased by ...Na5 and prepare Nbd2-f1-g3.',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O', 'h3', 'Na5', 'Bc2', 'c5', 'd4'],
        notes: {
          0: 'e4 claims the centre and opens lines for the pieces.',
          2: 'Nf3 develops and attacks e5.',
          4: 'Bb5 pressures the c6 knight that defends e5.',
          6: 'Ba4 keeps the bishop on the a4-e8 pin line.',
          8: 'O-O prioritises king safety before building the centre.',
          10: 'Re1 supports e4 and prepares c3-d4.',
          12: 'Bb3 keeps the bishop aimed at f7.',
          14: 'c3 prepares the d4 pawn break.',
          16: 'h3 stops ...Bg4 and gives the king luft.',
          18: 'Bc2 preserves the bishop and prepares d4.',
          20: 'd4 opens the centre with a strong pawn duo.',
        },
      },
      {
        id: 'spanish-berlin',
        name: 'Berlin Defence (3...Nf6)',
        idea: 'After ...Nxe4, take on c6 and push dxe5. Trade queens early with Qxd8+ to reach a clean endgame.',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'O-O', 'Nxe4', 'd4', 'Nd6', 'Bxc6', 'dxc6', 'dxe5', 'Nf5', 'Qxd8+', 'Kxd8'],
        notes: {
          0: 'e4 takes the centre.',
          2: 'Nf3 attacks e5.',
          4: 'Bb5 pressures c6.',
          6: 'O-O prioritises king safety against the Berlin pin.',
          8: 'd4 strikes back in the centre after ...Nxe4.',
          10: 'Bxc6 damages Black’s pawn structure.',
          12: 'dxe5 wins space and opens the d-file.',
          14: 'Qxd8+ forces the king to recapture and simplifies into a Berlin endgame.',
        },
      },
      {
        id: 'spanish-exchange',
        name: 'Exchange Variation (4.Bxc6)',
        idea: 'Trade off the c6 knight to give Black doubled c-pawns, then castle and play d4 to open lines.',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6', 'dxc6', 'O-O', 'f6', 'd4', 'exd4', 'Nxd4', 'c5', 'Ne2', 'Qxd1', 'Rxd1'],
        notes: {
          0: 'e4 claims the centre.',
          2: 'Nf3 develops with tempo on e5.',
          4: 'Bb5 pressures the c6 defender.',
          6: 'Bxc6 trades bishop for knight and saddles Black with doubled c-pawns.',
          8: 'O-O prioritises king safety.',
          10: 'd4 challenges the centre immediately.',
          12: 'Nxd4 centralises the knight.',
          14: 'Ne2 re-routes toward c3/f4/g3.',
          16: 'Rxd1 activates the rook on the open d-file.',
        },
      },
      {
        id: 'spanish-marshall',
        name: 'Marshall Attack (8...d5!?)',
        idea: 'Black sacrifices a pawn with ...d5 to open lines against the white king. Defend accurately with c3 and Nxe5.',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'O-O', 'c3', 'd5', 'exd5', 'Nxd5', 'Nxe5', 'Nxe5', 'Rxe5', 'c6'],
        notes: {
          0: 'e4 takes the centre.',
          2: 'Nf3 develops and attacks e5.',
          4: 'Bb5 pressures c6.',
          6: 'Ba4 maintains the pin line.',
          8: 'O-O gets the king safe.',
          10: 'Re1 protects e4.',
          12: 'Bb3 aims at f7.',
          14: 'c3 prepares d4 and gives the bishop a retreat.',
          16: 'exd5 accepts the Marshall pawn sacrifice.',
          18: 'Nxe5 removes the central defender.',
          20: 'Rxe5 keeps the extra pawn while defending against ...Bd6.',
        },
      },
      {
        id: 'spanish-bird',
        name: 'Bird’s Defence (3...Nd4)',
        idea: 'When Black plays 3...Nd4, trade knights with Nxd4 and pressure e5. Develop d4 and Nc3 quickly.',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nd4', 'Nxd4', 'exd4', 'O-O', 'Bc5', 'd3', 'c6', 'Ba4', 'Ne7', 'Nd2', 'O-O', 'f4'],
        notes: {
          0: 'e4 claims the centre.',
          2: 'Nf3 attacks e5.',
          4: 'Bb5 pressures c6.',
          6: 'Nxd4 trades knights and disrupts Black’s central pawns.',
          8: 'O-O gets the king safe.',
          10: 'd3 supports e4 and prepares Nd2.',
          12: 'Ba4 keeps the bishop active and eyes c6.',
          14: 'Nd2 develops toward c4/f3.',
          16: 'f4 grabs kingside space and prepares f5.',
        },
      },
    ],
  },
  {
    id: 'kings-indian',
    name: "King's Indian Defence",
    side: 'black',
    description: "1.d4 Nf6 2.c4 g6 — hypermodern setup with fianchettoed bishop and central counterattack.",
    lines: [
      {
        id: 'kid-mar-del-plata',
        name: 'Classical Mar del Plata (...e5/...Ne7)',
        idea: 'Strike the centre with ...e5 and close the queenside with ...Nc6/...Ne7. Prepare ...f5 on the kingside.',
        moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O', 'Be2', 'e5', 'O-O', 'Nc6', 'd5', 'Ne7'],
        notes: {
          1: '...Nf6 controls e4 and prepares the fianchetto.',
          3: '...g6 prepares ...Bg7.',
          5: '...Bg7 eyes the long diagonal and pressures d4.',
          7: '...d6 supports e5 and limits White’s space.',
          9: '...O-O castles into a safe position.',
          11: '...e5 challenges White’s central space.',
          13: '...Nc6 pressures d4.',
          15: '...Ne7 reroutes the knight to prepare ...f5.',
        },
      },
      {
        id: 'kid-samisch',
        name: 'Sämisch Variation (5.f3 O-O)',
        idea: 'Meet 5.f3 with ...e5 and ...c6 to attack the d5 pawn chain. ...cxd5 opens the c-file for queenside play.',
        moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f3', 'O-O', 'Be3', 'e5', 'd5', 'c6', 'Qd2', 'cxd5', 'cxd5'],
        notes: {
          1: '...Nf6 controls e4.',
          3: '...g6 prepares the fianchetto.',
          5: '...Bg7 pressures d4.',
          7: '...d6 prepares ...e5.',
          9: '...O-O prioritises king safety.',
          11: '...e5 strikes at d4.',
          13: '...c6 attacks the d5 pawn chain from the base.',
          15: '...cxd5 opens the c-file for the rook and queen.',
        },
      },
      {
        id: 'kid-fianchetto',
        name: 'Fianchetto Variation (3.Nf3 Bg7)',
        idea: 'Against the quiet g3/Bg2 setup, play ...d6 and ...e5 to control d4, then ...c6 to blunt the bishop on g2.',
        moves: ['d4', 'Nf6', 'c4', 'g6', 'Nf3', 'Bg7', 'g3', 'O-O', 'Bg2', 'd6', 'O-O', 'Nbd7', 'Nc3', 'e5', 'e4', 'c6'],
        notes: {
          1: '...Nf6 controls e4.',
          3: '...g6 prepares ...Bg7.',
          5: '...Bg7 eyes the long diagonal.',
          7: '...O-O castles early.',
          9: '...d6 supports e5.',
          11: '...Nbd7 supports ...e5 and ...c6.',
          13: '...e5 grabs central space.',
          15: '...c6 limits the c4/d4 break.',
        },
      },
      {
        id: 'kid-four-pawns',
        name: 'Four Pawns Attack (5.f4 O-O)',
        idea: 'When White pushes all four central pawns, strike back with ...Na6-c7 and ...c6/...e5 to undermine d5.',
        moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f4', 'O-O', 'Nf3', 'Na6', 'Bd3', 'e5', 'd5', 'c6'],
        notes: {
          1: '...Nf6 controls e4.',
          3: '...g6 prepares the fianchetto.',
          5: '...Bg7 pressures d4.',
          7: '...d6 limits White’s centre.',
          9: '...O-O castles safely.',
          11: '...Na6 prepares ...Nc7 or ...Nb4 to hit d5/c4.',
          13: '...e5 challenges d4.',
          15: '...c6 undermines the d5 pawn chain.',
        },
      },
      {
        id: 'kid-samisch-panno',
        name: 'Sämisch Panno (...a6/...Nbd7)',
        idea: 'Use the Panno ...a6 and ...Nbd7 setup to avoid sharp lines, aiming for ...c5 or ...e5 with solid piece play.',
        moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f3', 'O-O', 'Be3', 'a6', 'Qd2', 'Nbd7', 'Nge2', 'c5'],
        notes: {
          1: '...Nf6 controls e4.',
          3: '...g6 prepares ...Bg7.',
          5: '...Bg7 eyes d4.',
          7: '...d6 prepares central counterplay.',
          9: '...O-O gets the king safe.',
          11: '...a6 takes away Nb5 and prepares queenside expansion.',
          13: '...Nbd7 develops while keeping ...e5 and ...c5 options open.',
          15: '...c5 hits d4 and challenges the centre directly.',
        },
      },
    ],
  },
  {
    id: 'scandinavian',
    name: 'Scandinavian Defence',
    side: 'black',
    description: "1.e4 d5 — immediately challenge White's central pawn and play a clean, practical game.",
    lines: [
      {
        id: 'scandi-qa5',
        name: 'Main line (3...Qa5)',
        idea: 'Centralise the queen on a5, play ...Nf6/...Bf5, and aim for solid development with ...e6 and ...c6.',
        moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'Nf6', 'Nf3', 'Bf5', 'Bc4', 'e6', 'O-O', 'c6', 'Re1', 'Bb4'],
        notes: {
          1: '...d5 strikes the centre immediately.',
          3: '...Qxd5 recaptures the pawn.',
          5: '...Qa5 places the queen on an active square outside c3 pressure.',
          7: '...Nf6 develops and controls e4.',
          9: '...Bf5 develops the bishop outside the pawn chain.',
          11: '...e6 supports d5 and opens the f8 bishop.',
          13: '...c6 gives the queen an exit and supports the centre.',
          15: '...Bb4 pins the c3 knight.',
        },
      },
      {
        id: 'scandi-qd6',
        name: 'Modern Scandinavian (3...Qd6)',
        idea: 'Keep the queen on d6 to control d4/e5. Expand with ...a6 and ...b5 to gain queenside space.',
        moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qd6', 'd4', 'Nf6', 'Nf3', 'a6', 'g3', 'b5', 'Bg2', 'Bb7', 'O-O'],
        notes: {
          1: '...d5 challenges e4.',
          3: '...Qxd5 recaptures.',
          5: '...Qd6 defends d5, controls b4/e5, and prepares ...a6/...b5.',
          7: '...Nf6 develops and attacks e4.',
          9: '...a6 prepares queenside expansion.',
          11: '...b5 gains space and fianchettoes the c8 bishop.',
          13: '...Bb7 develops on the long diagonal.',
        },
      },
      {
        id: 'scandi-qd8',
        name: 'Retreat Variation (3...Qd8)',
        idea: 'Retreat the queen to d8 for a safe setup. Trade the bishop on f3 to blunt White’s attack and play ...c6/...e6.',
        moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qd8', 'd4', 'Nf6', 'Nf3', 'Bg4', 'h3', 'Bxf3', 'Qxf3', 'c6', 'Bc4', 'e6'],
        notes: {
          1: '...d5 challenges e4.',
          3: '...Qxd5 recaptures.',
          5: '...Qd8 avoids any early queen harassment.',
          7: '...Nf6 develops.',
          9: '...Bg4 pressures d4 and the f3 knight.',
          11: '...Bxf3 forces White’s queen to f3 where it can be targeted.',
          13: '...c6 supports the centre.',
          15: '...e6 solidifies d5.',
        },
      },
      {
        id: 'scandi-nf3',
        name: 'vs 3.Nf3 (3...Nf6 4.d4 Bf5)',
        idea: 'When White develops Nf3 instead of Nc3, get the bishop to f5 immediately and pressure c4/d4.',
        moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nf3', 'Nf6', 'd4', 'Bf5', 'c4', 'Qd6', 'Nc3', 'e6', 'g3', 'c6', 'Bg2', 'Nbd7'],
        notes: {
          1: '...d5 hits e4.',
          3: '...Qxd5 recaptures.',
          5: '...Nf6 develops and controls e4.',
          7: '...Bf5 develops actively before ...e6.',
          9: '...Qd6 keeps the queen safe and watches c4.',
          11: '...e6 supports d5 and central structure.',
          13: '...c6 supports the centre.',
          15: '...Nbd7 develops toward the centre.',
        },
      },
      {
        id: 'scandi-qd6-g3',
        name: 'vs Fianchetto setup (...Qd6/...b5)',
        idea: 'Against g3/Bg2, strike on the queenside with ...b5 and pressure d4/c4 while keeping the bishop on b7.',
        moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'Nf6', 'Nf3', 'c6', 'g3', 'Bf5', 'Bg2', 'e6', 'O-O', 'Nbd7'],
        notes: {
          1: '...d5 strikes the centre.',
          3: '...Qxd5 recaptures.',
          5: '...Qa5 centralises the queen safely.',
          7: '...Nf6 develops.',
          9: '...c6 supports d5 and gives the queen an exit.',
          11: '...Bf5 develops with pressure on c2.',
          13: '...e6 solidifies the centre.',
          15: '...Nbd7 completes development and eyes c4/e5.',
        },
      },
    ],
  },
  {
    id: 'english',
    name: 'English Opening',
    side: 'white',
    description: '1.c4 — flexible flank opening controlling d5 and steering into rich positional battles.',
    lines: [
      {
        id: 'english-symmetrical',
        name: 'Symmetrical Variation (1...c5)',
        idea: 'Fianchetto the bishop on g2 and control d5. Open the centre with d4 once pieces are developed.',
        moves: ['c4', 'c5', 'Nf3', 'Nf6', 'g3', 'b6', 'Bg2', 'Bb7', 'O-O', 'e6', 'Nc3', 'Be7', 'd4', 'cxd4', 'Qxd4', 'd6'],
        notes: {
          0: 'c4 controls d5 and prepares a flexible queenside/fianchetto setup.',
          2: 'Nf3 develops and supports d4.',
          4: 'g3 prepares the long-diagonal bishop.',
          6: 'Bg2 eyes the d5 square.',
          8: 'O-O gets the king safe.',
          10: 'Nc3 develops and pressures d5.',
          12: 'd4 challenges the symmetrical structure.',
          14: 'Qxd4 centralises the queen and eyes the centre.',
        },
      },
      {
        id: 'english-four-knights',
        name: 'Four Knights (...Nf6/...e6/...d5)',
        idea: 'Against the Four Knights setup, take on d5 or build d4 while developing rapidly with Bg5 and e3.',
        moves: ['c4', 'Nf6', 'Nc3', 'e6', 'Nf3', 'd5', 'd4', 'Be7', 'Bg5', 'O-O', 'e3', 'h6', 'Bh4', 'b6'],
        notes: {
          0: 'c4 controls d5.',
          2: 'Nc3 develops and supports d5/e4 tension.',
          4: 'Nf3 develops toward the centre.',
          6: 'd4 stakes the centre.',
          8: 'Bg5 develops with pressure on the d5 pawn.',
          10: 'e3 solidifies d4.',
          12: 'Bh4 keeps the bishop active and prepares Bd3.',
        },
      },
      {
        id: 'english-reversed-sicilian',
        name: 'Reversed Sicilian (1...e5)',
        idea: 'Treat 1...e5 like a Sicilian with an extra tempo. G3/Bg2 controls the long diagonal and d5.',
        moves: ['c4', 'e5', 'Nc3', 'Nf6', 'Nf3', 'Nc6', 'g3', 'd5', 'cxd5', 'Nxd5', 'Bg2', 'Nb6', 'O-O', 'Be7', 'a3', 'O-O'],
        notes: {
          0: 'c4 controls d5.',
          2: 'Nc3 develops and prepares g3/Bg2.',
          4: 'Nf3 controls d4/e5.',
          6: 'g3 prepares the fianchetto.',
          8: 'cxd5 opens lines for the g2 bishop.',
          10: 'Bg2 controls the long diagonal.',
          12: 'O-O secures the king.',
          14: 'a3 prepares b4 and controls b4.',
        },
      },
      {
        id: 'english-hedgehog',
        name: 'Hedgehog setup (...b6/...Bb7/...d6)',
        idea: 'When Black adopts a Hedgehog, build a bind with b3, Bb2, e3, and d4 without allowing ...b5 or ...d5 breaks.',
        moves: ['c4', 'c5', 'Nf3', 'Nf6', 'g3', 'e6', 'Bg2', 'b6', 'O-O', 'Bb7', 'b3', 'Be7', 'Bb2', 'O-O', 'e3', 'd6'],
        notes: {
          0: 'c4 controls d5.',
          2: 'Nf3 develops.',
          4: 'g3 prepares the fianchetto.',
          6: 'Bg2 controls the long diagonal.',
          8: 'O-O gets the king safe.',
          10: 'b3 prepares Bb2 to control the long diagonal.',
          12: 'Bb2 reinforces the long diagonal.',
          14: 'e3 builds the flexible central bind.',
        },
      },
      {
        id: 'english-anti-nimzo',
        name: 'Anti-Nimzo (...e6/...d5 setup)',
        idea: 'Play g3/Bg2 first to avoid Nimzo pins, then develop Nf3 and Nc3 with a strong central clamp.',
        moves: ['c4', 'Nf6', 'Nc3', 'e6', 'Nf3', 'Bb4', 'Qc2', 'O-O', 'a3', 'Bxc3', 'Qxc3', 'b6', 'b4', 'Bb7', 'Bb2', 'd6'],
        notes: {
          0: 'c4 controls d5.',
          2: 'Nc3 develops.',
          4: 'Nf3 develops toward the centre.',
          6: 'Qc2 sidesteps the pin and eyes e4/c4.',
          8: 'a3 forces a favourable bishop trade.',
          10: 'Qxc3 gives White a clean bishop pair / space edge.',
          12: 'b4 gains queenside space.',
          14: 'Bb2 develops on the long diagonal.',
        },
      },
    ],
  },
];


// ---- Dataset adapter ----

type RawDatasetOpening = {
  name: string;
  eco: string;
  moves: string;
  side: "white" | "black" | "either";
  description?: string;
  white_ideas?: string;
  black_ideas?: string;
};

function splitMoves(san: string): string[] {
  return san
    .trim()
    .split(/\s+/)
    .map((token) => token.replace(/^\d+\.+/, "").trim())
    .filter(Boolean);
}

function adaptDataset(raw: RawDatasetOpening[]): Opening[] {
  return raw.map((item, index) => {
    const id = `ds-${item.eco.toLowerCase()}-${index}`;
    const idea =
      item.side === "black"
        ? item.black_ideas || item.white_ideas || item.description || ""
        : item.white_ideas || item.black_ideas || item.description || "";

    const side: "white" | "black" =
      item.side === "black" ? "black" : "white";

    const opening: Opening = {
      id,
      name: item.name,
      side,
      description: item.description ?? "",
      lines: [
        {
          id: `${id}-main`,
          name: "Main line",
          idea,
          moves: splitMoves(item.moves),
        },
      ],
    };

    return opening;
  });
}

const curatedNames = new Set(
  CURATED_OPENINGS.map((o) => o.name.toLowerCase()),
);

const DATASET_ONLY = adaptDataset(dataset as RawDatasetOpening[]).filter(
  (o) => !curatedNames.has(o.name.toLowerCase()),
);

export const OPENINGS: Opening[] = [...CURATED_OPENINGS, ...DATASET_ONLY];