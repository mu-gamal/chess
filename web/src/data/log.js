const LOG = {
  updated: '2026-11-11',
  numbers: [
    {
      label: 'Starting superset (exact count)',
      value: '5.21 × 10<sup>49</sup>',
      note: 'Before any rule: material, pawn ranks, promotions ≤ missing pawns, castling, en passant, side to move',
    },
    {
      label: 'Our superset (exact count)',
      value: '1.65 × 10<sup>46</sup>',
      note: 'After space rules 1–12',
    },
    {
      label: "Tromp's estimate (reference)",
      value: '4.82 × 10<sup>44</sup>',
      note: 'Not reproduced by us yet',
    },
    {
      label: 'Solved positions (our rules)',
      value: '1,039,160,604',
      pct: "6.30 × 10<sup>−36</sup> % of our superset<br><span class='pct2'>2.16 × 10<sup>−34</sup> % of Tromp's estimate</span>",
      note: 'Positions proven by our strategy rules',
    },
    {
      label: 'Coverage (opening + middlegame + endgame)',
      value: '≈ 4.82 × 10<sup>44</sup>',
      pct: "≈ 100 % of Tromp's estimate",
      note: 'Estimate, middlegame ≈ 4.82 × 10<sup>44</sup>, opening part 2 ≈ 10<sup>24</sup>, part 1 up to 821,809,066,436, solved endgames 1,039,160,604',
    },
  ],
  phases: [
    {
      n: 1,
      title: 'Space rules',
      status: 'active',
      note: "Apply guaranteed rules one by one and measure each one's impact",
    },
    {
      n: 2,
      title: 'Mini experiment',
      status: 'pending',
      note: 'Apply the method to a 5×5 board and compare with the known result (draw)',
    },
    {
      n: 3,
      title: 'Proof tree',
      status: 'pending',
      note: 'Build the proof from the starting position and measure its size',
    },
    {
      n: 4,
      title: 'Continuous cycle',
      status: 'pending',
      note: 'Idea → verify it is guaranteed → measure → log',
    },
  ],
  rules: [
    {
      rule: 'No capture means no promotion: if all 32 pieces are on the board, neither side has promoted',
      why: "Without captures every pawn stays on its starting file, where the enemy pawn stands in front of it. A pawn can't move into or jump over an occupied square, so it can never pass that pawn and reach the last rank. En passant is a capture too",
      impact:
        '5.21 × 10<sup>49</sup> → 1.32 × 10<sup>49</sup><br>Removed 74.7%',
      date: '2026-11-10',
    },
    {
      rule: 'No capture means fixed pawn files: if all 32 pieces are on the board, every file has exactly one white pawn and one black pawn, with the white pawn below the black one',
      why: 'Without captures no pawn is lost (and rule 1 rules out promotions), and every pawn stays on its starting file. On each file the white pawn starts below the black pawn and can never pass it',
      impact:
        '32-piece positions: 5.45 × 10<sup>40</sup> → 6.46 × 10<sup>33</sup><br>Whole superset: almost unchanged (1.32 × 10<sup>49</sup>)',
      date: '2026-11-10',
    },
    {
      rule: 'Each capture opens the way for at most 3 promotions: total promotions of both sides ≤ 3 × captures',
      why: "Every pawn has an opposite: the enemy pawn that started on its file. A pawn can only promote if it captured, its opposite captured, or its opposite was captured. A capture serves at most 3 pawns: the capturer, the capturer's opposite and the victim's opposite",
      impact:
        '1.32 × 10<sup>49</sup> → 1.39 × 10<sup>47</sup><br>Removed 98.94% (÷ 94.5)',
      date: '2026-11-10',
    },
    {
      rule: "Captures that don't take a pawn serve at most 2 promotions: promotions ≤ 2 × captures + pawns captured",
      why: "Refines rule 3: a capture serves a third pawn only when the victim is a pawn (the victim's opposite). Pawns captured = 16 − pawns on board − promotions, so the rule becomes 2 × promotions ≤ 2 × captures + 16 − pawns on board",
      impact:
        '1.39 × 10<sup>47</sup> → 9.17 × 10<sup>46</sup><br>Removed 34.2% (÷ 1.52)',
      date: '2026-11-10',
    },
    {
      rule: 'Bishops keep their square color: each side has at most one original bishop on light squares and one on dark squares, any extra bishop on the same color counts as a promotion',
      why: 'A bishop only moves diagonally, and a diagonal move never changes the square color. Each side starts with one bishop on a light square and one on a dark square',
      impact:
        '9.17 × 10<sup>46</sup> → 5.53 × 10<sup>46</sup><br>Removed 39.7% (÷ 1.66)',
      date: '2026-11-10',
    },
    {
      rule: 'The two kings are never on adjacent squares',
      why: 'Adjacent kings attack each other, so the side not to move would be in check. The last move would have left or put its own king in check, which is illegal',
      impact:
        '5.53 × 10<sup>46</sup> → 4.97 × 10<sup>46</sup><br>Removed 10.2% (÷ 1.11)',
      date: '2026-11-10',
    },
    {
      rule: 'The king of the side not to move is not in check from a pawn',
      why: 'If the side not to move were in check, its last move would have left or put its own king in check, which is illegal',
      impact:
        '4.97 × 10<sup>46</sup> → 4.59 × 10<sup>46</sup><br>Removed 7.6% (÷ 1.08)',
      date: '2026-11-10',
    },
    {
      rule: 'The king of the side not to move is not in check from a knight',
      why: 'If the side not to move were in check, its last move would have left or put its own king in check, which is illegal',
      impact:
        '4.59 × 10<sup>46</sup> → 3.67 × 10<sup>46</sup><br>Removed 19.9% (÷ 1.25)',
      date: '2026-11-10',
    },
    {
      rule: 'The king of the side not to move is not in contact check: no enemy queen next to it, no enemy rook on the 4 straight neighbors, no enemy bishop on the 4 diagonal neighbors',
      why: "A piece right next to the king can't be blocked, so this is always a check. If the side not to move were in check, its last move would have left or put its own king in check, which is illegal",
      impact:
        '3.67 × 10<sup>46</sup> → 2.15 × 10<sup>46</sup><br>Removed 41.6% (÷ 1.71)',
      date: '2026-11-10',
    },
    {
      rule: 'An en passant flag only counts if the side to move has a pawn right beside the pawn that just moved two squares',
      why: 'Without such a pawn no en passant capture is possible, so the position with the flag is the same position as without it. Counting both would count one position twice',
      impact:
        '2.15 × 10<sup>46</sup> → 1.92 × 10<sup>46</sup><br>Removed 10.7% (÷ 1.12)',
      date: '2026-11-11',
    },
    {
      rule: 'If a side still has all 16 pieces, the enemy pawns are all on different files',
      why: 'A pawn only changes file by capturing. If the enemy lost nothing, no pawn of ours ever captured, so every pawn is still on its starting file, one per file',
      impact:
        '1.92 × 10<sup>46</sup> → 1.73 × 10<sup>46</sup><br>Removed 10.0% (÷ 1.11)',
      date: '2026-11-11',
    },
    {
      rule: 'Extra pawns on a file need captures: for each color, the sum over files of (pawns on the file − 1) is at most the number of missing enemy pieces',
      why: 'Only one pawn of a color starts on each file, so every extra pawn on a file came from another file and made at least one capture. Each capture removes a different enemy piece',
      impact:
        '1.73 × 10<sup>46</sup> → 1.65 × 10<sup>46</sup><br>Removed 4.2% (÷ 1.04)',
      date: '2026-11-11',
    },
    {
      status: 'pending',
      est: '~8–10 hours',
      rule: 'Pawn file distance needs captures: a pawn that is k files away from its starting file made at least k captures, and the total over all pawns of a color is at most the number of missing enemy pieces',
      why: 'A pawn only changes file by capturing, one file per capture, and each capture removes a different enemy piece',
    },
    {
      status: 'pending',
      est: '~2–3 days (needs a new counting method)',
      rule: 'Impossible checks on the side to move: never in check from 3 or more pieces, and never in a double check that no single move can create (like two knights, or two pawns)',
      why: 'A check can only be given by the last move: by the moved piece, by a piece it uncovered, or both. So at most 2 checking pieces, and only certain pairs',
    },
    {
      status: 'pending',
      est: '~1.5–2 days (mostly compute)',
      rule: "Trapped pieces: a piece can't stand on a square it could never reach, like a bishop behind its own pawns that never moved",
      why: 'A bishop on c1 or f1 can only leave through b2/d2 or e2/g2. If those pawns are still on their starting squares, no bishop could have come back in, and the original one never left',
    },
    {
      status: 'pending',
      est: '~4–7 days (hardest)',
      rule: 'The king of the side not to move is not in check from a distant queen, rook or bishop with nothing in between',
      why: 'If the side not to move were in check, its last move would have left or put its own king in check, which is illegal',
    },
  ],
  inProgress: [
    'No tactic',
    'Caro-Kann',
    'Hanging Piece',
    'Fork',
    'Pin Absolute or Cross',
    'Skewer',
    'Dovetail',
    'Hook',
    "King's Pawn",
  ],
  mastered: [
    "Opponent's move",
    'CCTO',
    'Back-rank',
    'Smothered',
    'Anastasia',
    'Arabian',
    'Boden',
    'Connect your rooks and put them on central files',
    "Don't block the c and d pawns with pieces",
    'Avoid early f-pawn moves that weaken your king',
    "Don't bring the queen out early",
    "Don't make too many pawn moves",
    'A knight on the rim is dim',
    "Don't move the same piece twice without a reason",
    'Castle early',
    "King safety first: keep the pawn shield, don't open lines near your own king",
    'Put rooks on open or half-open files, double them',
    'A rook on the 7th rank is strong',
    'Outpost: a knight on a square protected by a pawn that no enemy pawn can attack',
    'Prophylaxis: ask what the opponent wants and stop it',
    'Keep the initiative: gain tempo with threats',
    'K vs K',
    'K + B vs K',
    'K + N vs K',
    'Clock',
    'Candidates',
    'Calculate',
    'Control the center with pawns (e4, d4)',
    'Develop knights and bishops toward the center',
    'Knights before bishops in most openings',
    'Polish',
    'Pawn structure: avoid isolated, doubled and backward pawns without compensation',
    'A passed pawn must be pushed',
    'K + Q vs K',
  ],
  sections: [
    {
      stage: 'Thinking Process',
      type: 'ol',
      items: [
        ["Opponent's move", 'What changed, what does it threaten'],
        [
          'CCTO',
          'Checks, captures and threats for both sides, then optimization: improve your worst placed piece',
        ],
        ['Candidates', 'Pick 2 to 4 candidate moves'],
        [
          'Calculate',
          'Follow each forcing line until the position is quiet, then evaluate, every move you play must be calculated, quiet plan moves too',
        ],
        ['No tactic', 'Make a plan from the principles'],
        ['Clock', 'Spend time on critical moments, play known moves fast'],
      ],
    },
    {
      stage: 'Pieces',
      title: 'Most powerful squares',
      type: 'ul',
      fen: '8/8/8/8/3QB3/2N5/1K4P1/R7 w - - 0 1',
      items: [
        'Rook → 64 (all board)',
        'King → 36 (center)',
        'Pawn → 36 (center)',
        'Knight → 16 (center)',
        'Bishop → 4 (center)',
        'Queen → 4 (center)',
      ],
    },
    {
      stage: 'Pieces',
      title: 'Max available moves',
      type: 'ul',
      items: [
        'Queen → 27',
        'Rook → 14',
        'Bishop → 13',
        'Knight → 8',
        'King → 8',
        'Pawn → 4',
      ],
    },
    {
      stage: 'Pieces',
      title: 'Ranked by value (engine)',
      type: 'ul',
      items: [
        'King → #',
        'Queen → 9',
        'Rook → 5',
        'Bishop → 3',
        'Knight → 3',
        'Pawn → 1',
      ],
    },
    {
      stage: 'Opening',
      title: 'Opening principles',
      type: 'ul',
      items: [
        'Control the center with pawns (e4, d4)',
        'Develop knights and bishops toward the center',
        'Knights before bishops in most openings',
        "Don't move the same piece twice without a reason",
        'Castle early',
        "Don't bring the queen out early",
        "Don't make too many pawn moves",
        'A knight on the rim is dim',
        "Don't block the c and d pawns with pieces",
        'Avoid early f-pawn moves that weaken your king',
        "Don't grab pawns at the cost of development",
        'Connect your rooks and put them on central files',
      ],
    },
    {
      stage: 'Opening',
      title: 'White repertoire',
      type: 'rep',
      items: [
        [
          'White',
          "King's Pawn",
          '1.e4',
          'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
        ],
        [
          'White',
          "Queen's Pawn",
          '1.d4',
          'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1',
        ],
        [
          'White',
          'Polish',
          '1.b4',
          'rnbqkbnr/pppppppp/8/8/1P6/8/P1PPPPPP/RNBQKBNR b KQkq - 0 1',
        ],
      ],
    },
    {
      stage: 'Opening',
      title: 'Black repertoire',
      type: 'rep',
      items: [
        [
          'Black',
          'Caro-Kann',
          '1.e4 c6',
          'rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
        ],
        [
          'Black',
          'Sicilian',
          '1.e4 c5',
          'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
        ],
        [
          'Black',
          'Slav',
          '1.d4 d5 2.c4 c6',
          'rnbqkbnr/pp2pppp/2p5/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3',
        ],
      ],
    },
    {
      stage: 'Opening',
      title: 'Gambits',
      type: 'gambit',
      items: [
        [
          'White',
          "King's Gambit",
          '1.e4 e5 2.f4',
          'rnbqkbnr/pppp1ppp/8/4p3/4PP2/8/PPPP2PP/RNBQKBNR b KQkq - 0 2',
        ],
        [
          'White',
          "Queen's Gambit",
          '1.d4 d5 2.c4',
          'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2',
        ],
        [
          'White',
          'Evans Gambit',
          '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.b4',
          'r1bqk1nr/pppp1ppp/2n5/2b1p3/1PB1P3/5N2/P1PP1PPP/RNBQK2R b KQkq - 0 4',
        ],
        [
          'White',
          'Danish Gambit',
          '1.e4 e5 2.d4 exd4 3.c3',
          'rnbqkbnr/pppp1ppp/8/8/3pP3/2P5/PP3PPP/RNBQKBNR b KQkq - 0 3',
        ],
        [
          'White',
          'Smith-Morra Gambit',
          '1.e4 c5 2.d4 cxd4 3.c3',
          'rnbqkbnr/pp1ppppp/8/8/3pP3/2P5/PP3PPP/RNBQKBNR b KQkq - 0 3',
        ],
        [
          'White',
          'Scotch Gambit',
          '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Bc4',
          'r1bqkbnr/pppp1ppp/2n5/8/2BpP3/5N2/PPP2PPP/RNBQK2R b KQkq - 1 4',
        ],
        [
          'White',
          'Vienna Gambit',
          '1.e4 e5 2.Nc3 Nf6 3.f4',
          'rnbqkb1r/pppp1ppp/5n2/4p3/4PP2/2N5/PPPP2PP/R1BQKBNR b KQkq - 0 3',
        ],
        [
          'White',
          'Blackmar-Diemer Gambit',
          '1.d4 d5 2.e4 dxe4 3.Nc3',
          'rnbqkbnr/ppp1pppp/8/8/3Pp3/2N5/PPP2PPP/R1BQKBNR b KQkq - 1 3',
        ],
        [
          'White',
          'Göring Gambit',
          '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.c3',
          'r1bqkbnr/pppp1ppp/2n5/8/3pP3/2P2N2/PP3PPP/RNBQKB1R b KQkq - 0 4',
        ],
        [
          'White',
          'Staunton Gambit',
          '1.d4 f5 2.e4',
          'rnbqkbnr/ppppp1pp/8/5p2/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - 0 2',
        ],
        [
          'White',
          'Alien Gambit',
          '1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Ng5 h6 6.Nxf7',
          'rnbqkb1r/pp2pNp1/2p2n1p/8/3P4/8/PPP2PPP/R1BQKBNR b KQkq - 0 6',
        ],
        [
          'Black',
          'Benko Gambit',
          '1.d4 Nf6 2.c4 c5 3.d5 b5',
          'rnbqkb1r/p2ppppp/5n2/1ppP4/2P5/8/PP2PPPP/RNBQKBNR w KQkq - 0 4',
        ],
        [
          'Black',
          'Budapest Gambit',
          '1.d4 Nf6 2.c4 e5',
          'rnbqkb1r/pppp1ppp/5n2/4p3/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3',
        ],
        [
          'Black',
          'Albin Countergambit',
          '1.d4 d5 2.c4 e5',
          'rnbqkbnr/ppp2ppp/8/3pp3/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3',
        ],
        [
          'Black',
          'Marshall Attack',
          '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 O-O 8.c3 d5',
          'r1bq1rk1/2p1bppp/p1n2n2/1p1pp3/4P3/1BP2N2/PP1P1PPP/RNBQR1K1 w - - 0 9',
        ],
        [
          'Black',
          'Traxler Countergambit',
          '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 Bc5',
          'r1bqk2r/pppp1ppp/2n2n2/2b1p1N1/2B1P3/8/PPPP1PPP/RNBQK2R w KQkq - 6 5',
        ],
        [
          'Black',
          'Latvian Gambit',
          '1.e4 e5 2.Nf3 f5',
          'rnbqkbnr/pppp2pp/8/4pp2/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3',
        ],
        [
          'Black',
          'Englund Gambit',
          '1.d4 e5',
          'rnbqkbnr/pppp1ppp/8/4p3/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2',
        ],
        [
          'Black',
          'Falkbeer Countergambit',
          '1.e4 e5 2.f4 d5',
          'rnbqkbnr/ppp2ppp/8/3pp3/4PP2/8/PPPP2PP/RNBQKBNR w KQkq - 0 3',
        ],
        [
          'Black',
          'Schliemann Gambit',
          '1.e4 e5 2.Nf3 Nc6 3.Bb5 f5',
          'r1bqkbnr/pppp2pp/2n5/1B2pp2/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4',
        ],
      ],
    },
    {
      stage: 'Middlegame',
      title: 'Middlegame principles',
      type: 'ul',
      items: [
        "King safety first: keep the pawn shield, don't open lines near your own king",
        'Improve your worst placed piece',
        'Put rooks on open or half-open files, double them',
        'A rook on the 7th rank is strong',
        'Outpost: a knight on a square protected by a pawn that no enemy pawn can attack',
        'Weak squares: squares no pawn can defend anymore are targets',
        'Pawn structure: avoid isolated, doubled and backward pawns without compensation',
        'A passed pawn must be pushed',
        'Bishop pair is strong in open positions, knights in closed ones',
        'Good and bad bishop: keep your pawns on the opposite color of your bishop',
        'With more space avoid trades, when cramped trade pieces',
        'When ahead in material trade pieces, not pawns',
        'Attack where your pawns point (pawn chain direction)',
        'Castled on opposite sides: storm with pawns at the enemy king',
        'Attack only with enough pieces: count attackers and defenders',
        'Prophylaxis: ask what the opponent wants and stop it',
        'Keep the initiative: gain tempo with threats',
      ],
    },
    {
      stage: 'Middlegame',
      title: 'Mating patterns',
      type: 'chips',
      items: [
        ['Back-rank', 'https://lichess.org/training/backRankMate'],
        ['Smothered', 'https://lichess.org/training/smotheredMate'],
        ['Anastasia', 'https://lichess.org/training/anastasiaMate'],
        ['Arabian', 'https://lichess.org/training/arabianMate'],
        ['Boden', 'https://lichess.org/training/bodenMate'],
        ['Dovetail', 'https://lichess.org/training/dovetailMate'],
        ['Hook', 'https://lichess.org/training/hookMate'],
        ['Epaulette', ''],
        ['Damiano', ''],
        ['Greco', ''],
        ['Lolli', ''],
        ['Légal', ''],
        ['Opera', ''],
        ['Morphy', ''],
        ['Pillsbury', ''],
        ['Blackburne', ''],
        ['Max Lange', ''],
        ["Swallow's tail", ''],
        ['Corridor', ''],
        ['Ladder', ''],
        ['Kill box', ''],
        ['Réti', ''],
        ["Scholar's", ''],
        ["Fool's", ''],
        ['Box (rook)', ''],
      ],
    },
    {
      stage: 'Endgame',
      title: 'Practical endgames',
      type: 'ex',
      items: [
        [
          'Lucena',
          'Rook and pawn vs rook, pawn on the 7th, your king in front of it: build a bridge with your rook to block the checks',
          '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1',
          'Rd1+, then Rd4',
        ],
        [
          'Philidor',
          'Defender keeps the rook on the 6th rank until the pawn steps onto it, then checks from behind',
          '4k3/7R/r7/3KP3/8/8/8/8 b - - 0 1',
          'Rb6, stay on the 6th rank',
        ],
        [
          'Vancura',
          'Against an a-pawn on the 6th, attack it from the side and check from far away',
          'R7/6k1/P4r2/8/8/8/6K1/8 w - - 0 1',
          'Black keeps the rook on the 6th rank',
        ],
        [
          'Saavedra',
          'Promote to a rook instead of a queen to avoid stalemate',
          '8/8/1KP5/3r4/8/8/8/k7 w - - 0 1',
          'c7, later c8=R',
        ],
        [
          'Queen vs pawn on the 7th',
          'Against a c or f pawn on the 7th with the king next to it the defender holds by stalemate, a d or e pawn loses',
          'K7/8/8/8/8/8/1Qpk4/8 w - - 0 1',
          'Draw, black king runs to the corner when attacked',
        ],
      ],
    },
  ],
  openingTotal: '≈ 10<sup>24</sup> positions',
  endgameTotal: '≈ 4.28 × 10<sup>14</sup> positions',
  middlegameTotal: '≈ 4.82 × 10<sup>44</sup> positions',
  middlegameNotes: [
    'Tactics are the base of this part',
    'Win a piece or material, trade down, and enter a winning endgame',
    'Opening and endgame together are only about 2 × 10<sup>−19</sup>% of all positions, and both are already solved (theory and tablebases), so solving chess really means solving the middlegame',
  ],
  middlegame: [
    {
      tactic: 'Hanging Piece',
      desc: 'A piece left without protection',
      link: 'https://lichess.org/training/hangingPiece',
      fen: 'rnbqkb1r/pppp1ppp/8/4p3/4n3/2NP4/PPP2PPP/R1BQKBNR w KQkq - 0 4',
      key: 'dxe4',
    },
    {
      tactic: 'Fork',
      link: 'https://lichess.org/training/fork',
      fen: 'r3kbnr/ppp2ppp/8/1N6/8/8/PPP2PPP/R3KB1R w KQkq - 0 1',
      key: 'Nxc7+',
    },
    {
      tactic: 'Pin Absolute or Cross',
      link: 'https://lichess.org/training/pin',
      fen: 'r1b1k2r/ppppqppp/2n5/4n3/1PP2B2/5N2/1P1NPPPP/R2QKB1R b KQkq - 0 8',
      key: 'Nd3#',
    },
    {
      tactic: 'Skewer',
      link: 'https://lichess.org/training/skewer',
      fen: '3q4/pp6/8/3k4/8/8/5PPP/R5K1 w - - 0 1',
      key: 'Rd1+',
    },
    {
      tactic: 'Double Attack or Check',
      link: 'https://lichess.org/training/doubleCheck',
      fen: 'r2qkb1r/ppp2ppp/8/8/8/8/PPPPBPPP/4R1K1 w kq - 0 1',
      key: 'Bb5#',
    },
    {
      tactic: 'Discovery',
      link: 'https://lichess.org/training/discoveredAttack',
      fen: '4k3/pp3ppp/8/q3N3/8/2P5/PP3PPP/4R1K1 w - - 0 1',
      key: 'Nc4+',
    },
    {
      tactic: 'Trapping a Piece',
      link: 'https://lichess.org/training/trappedPiece',
      fen: 'r1bqkbnr/2p2ppp/p2p4/1p6/3QP3/1B6/PPP2PPP/RNB1K2R b KQkq - 0 8',
      key: 'c5',
    },
    {
      tactic: 'Removing a Defender',
      link: 'https://lichess.org/training/capturingDefender',
      fen: 'r5k1/pp3ppp/2n5/1B2b3/8/6P1/PP1N1P1P/4R1K1 w - - 0 1',
      key: 'Bxc6',
    },
    {
      tactic: 'Deflection',
      desc: 'Force a piece to leave the square or line it guards',
      link: 'https://lichess.org/training/deflection',
    },
    {
      tactic: 'Overloading',
      desc: "One piece has to guard two things and can't do both",
      link: 'https://lichess.org/training/deflection',
      fen: '4r1k1/pp1q1ppp/8/1Q6/8/8/PP3PPP/4R1K1 w - - 0 1',
      key: 'Rxe8+',
    },
    {
      tactic: 'Attraction',
      link: 'https://lichess.org/training/attraction',
      fen: '3q1bk1/pp3pp1/8/4N3/8/8/PPP2PP1/6KR w - - 0 1',
      key: 'Rh8+',
    },
    {
      tactic: 'Clearance',
      desc: 'Clear a square or line for another piece',
      link: 'https://lichess.org/training/clearance',
      fen: '6k1/pp3ppp/q7/3N4/1B6/8/5PPP/3R2K1 w - - 0 1',
      key: 'Ne7+',
    },
    {
      tactic: 'Battery',
      desc: 'When 2 or more pieces line up to work together',
      fen: 'r2q1rk1/pp3pp1/7p/8/8/3Q4/PPB2PPP/6K1 w - - 0 1',
      key: 'Qh7#',
    },
    {
      tactic: 'X-ray',
      link: 'https://lichess.org/training/xRayAttack',
      fen: '3r2k1/3q1ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1',
      key: 'Qxd7',
    },
    { tactic: 'Counter-threat' },
    {
      tactic: 'In-Between Move',
      link: 'https://lichess.org/training/intermezzo',
    },
    { tactic: 'Desperado' },
    {
      tactic: 'Stalemate Trick',
      desc: 'The losing side aims for stalemate',
      fen: '1K5k/5Q2/8/8/8/8/8/r7 b - - 0 1',
      key: 'Ra8+',
    },
    {
      tactic: 'Perpetual Attack or Check',
      fen: '8/pp5k/6pp/8/8/5Q2/r2q1PPP/6K1 w - - 0 1',
      key: 'Qf7+',
    },
    {
      tactic: 'Interference',
      link: 'https://lichess.org/training/interference',
    },
    { tactic: 'Indirect Defense' },
    {
      tactic: 'Quiet Move',
      desc: 'A strong move with no check or capture',
      link: 'https://lichess.org/training/quietMove',
      fen: 'k7/8/8/3K2p1/1Q6/8/8/8 w - - 0 1',
      key: 'Kc6',
    },
    {
      tactic: 'Sacrifice',
      link: 'https://lichess.org/training/sacrifice',
      fen: 'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5',
      key: 'Nxe5',
    },
    {
      tactic: 'Demolition of Pawn Structure',
      fen: 'r1bq1rk1/ppp2ppp/1nn1p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1',
      key: 'Bxh7+',
    },
    {
      tactic: 'Windmill',
      desc: 'Repeated discovered checks that win material one after another',
      fen: '7k/2q2rRN/p7/8/8/8/PB3PPP/6K1 w - - 0 1',
      key: 'Rxf7+',
    },
    {
      tactic: 'Underpromotion',
      desc: 'Promote to a knight or a lesser piece instead of a queen',
      link: 'https://lichess.org/training/underPromotion',
      fen: '8/2q1P3/5k2/8/8/8/P7/6K1 w - - 0 1',
      key: 'e8=N+',
    },
    {
      tactic: 'Opposition',
      desc: 'A technique where your king controls the movement of the other king',
      fen: '8/8/8/4k3/8/8/3KP3/8 w - - 0 1',
      key: 'Ke3',
    },
    { tactic: 'Tempo', fen: '8/8/8/2p5/8/1KP5/2P5/1k6 w - - 0 1', key: 'c4' },
    { tactic: 'Triangulation' },
    {
      tactic: 'Zugzwang',
      desc: 'Any move the opponent makes worsens their position',
      link: 'https://lichess.org/training/zugzwang',
      fen: '8/8/8/3Kp3/4Pk2/8/8/8 w - - 0 1',
      key: 'Whoever moves loses',
    },
  ],
  middlegameExtra: [],
  openingNotes: [
    'Solved with Stockfish, not proven 100%, nothing shows it is not a solution, it stays until a better solution or a position that breaks the rule appears',
    '<b>Rule:</b> known balanced theory for the first 12 moves',
    '<b>Repertoire:</b> 5 to 6 openings per color, as black against 1.e4 and 1.d4',
    '<b>Follow theory:</b> Lichess Masters main line up to move 12',
    '<b>Balance:</b> Stockfish depth 20 stays between −0.3 and +0.3',
    '<b>Coverage:</b> 726,155,461,002 positions after 11 plies (exact, OEIS A083276), up to 821,809,066,436 positions across plies 1 to 11 with some duplicates, and about 10<sup>24</sup> positions from ply 12 to ply 24 (estimate)',
  ],
  opening: [
    {
      part: 'First 12 moves',
      coverage:
        '726,155,461,002 positions after 11 plies (exact, OEIS A083276)<br>About 10<sup>24</sup> positions from ply 12 to ply 24 (estimate)',
      rule: {
        title: 'Known balanced theory',
        steps: [
          [
            'Repertoire',
            "5 to 6 openings per color, as black against 1.e4 and 1.d4<br>White: <a class='olink' target='_blank' href='https://lichess.org/analysis/standard/rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR_b_KQkq_-_0_1#explorer'>1.e4</a>, <a class='olink' target='_blank' href='https://lichess.org/analysis/standard/rnbqkbnr/pppppppp/8/8/1P6/8/P1PPPPPP/RNBQKBNR_b_KQkq_-_0_1#explorer'>Polish (1.b4)</a>, <a class='olink' target='_blank' href='https://lichess.org/analysis/standard/rnbqkbnr/ppp1pppp/8/3p4/3P1B2/8/PPP1PPPP/RN1QKBNR_b_KQkq_-_1_2#explorer'>London System</a><br>Black: <a class='olink' target='_blank' href='https://lichess.org/analysis/standard/rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR_w_KQkq_-_0_2#explorer'>Sicilian</a>, <a class='olink' target='_blank' href='https://lichess.org/analysis/standard/rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR_w_KQkq_-_0_2#explorer'>Caro-Kann</a>, <a class='olink' target='_blank' href='https://lichess.org/analysis/standard/rnbqkbnr/pp2pppp/2p5/3p4/2PP4/8/PP2PPPP/RNBQKBNR_w_KQkq_-_0_3#explorer'>Slav</a>",
          ],
          ['Follow theory', 'Lichess Masters main line up to move 12'],
          ['Balance', 'Stockfish depth 20 stays between −0.3 and +0.3'],
        ],
      },
    },
  ],
  endgameNotes: [
    'Endgame covers positions up to 7 pieces, where exact tablebases exist (Syzygy)',
  ],
  strategy: [
    {
      level: '2 pieces',
      collapsed: true,
      total: '7,224 positions',
      items: [
        {
          endgame: 'K vs K',
          white: 'K',
          black: 'k',
          status: 'proven',
          result: 'Draw',
          rule: 'FIDE Laws 5.2.2',
          coverage: '7,224 positions<br>All draws',
        },
      ],
    },
    {
      level: '3 pieces',
      collapsed: true,
      total: '3,891,168 positions',
      items: [
        {
          endgame: 'K + Q vs K',
          examples: ['8/8/8/5k2/8/8/1Q6/K7 w - - 0 1'],
          white: 'KQ',
          black: 'k',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'Queen box method',
            steps: [
              ['Mate', 'if mate in one exists, play it'],
              [
                'Squeeze',
                'move the queen to the safe square that leaves the black king the smallest area, but at least one move',
              ],
              [
                'Approach',
                'if no queen move shrinks the area, move your king toward the square that will protect the mating square, without enlarging the area',
              ],
              ['Repeat', 'repeat 2–3 until mate in one exists'],
              [
                'Mate',
                'queen protected by the king, or queen check along the edge with your king in opposition',
              ],
            ],
          },
          coverage:
            '368,452 positions<br>345,404 wins (100% of winnable)<br>23,048 draws (queen captured or stalemate, black to move)<br>Longest mate: 10 moves<br>Mirror (black has the piece): 368,452 positions, result reversed<br>Total: 736,904 positions',
        },
        {
          endgame: 'K + R vs K',
          examples: ['2R5/8/8/8/8/3k4/8/K7 w - - 0 1'],
          white: 'KR',
          black: 'k',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: "Box method (Bratko's strategy)",
            steps: [
              ['Mate', 'if mate in one exists, play it'],
              [
                'Squeeze',
                'move the rook to shrink the box around the black king, never undefended next to it, no stalemate',
              ],
              [
                'Approach',
                'move the white king closer to the critical square next to the box corner',
              ],
              ['Keep room', "a king move that doesn't enlarge the box"],
              ['Divide', 'place the rook between the two kings'],
            ],
          },
          coverage:
            '399,112 positions<br>376,868 wins (100% of winnable)<br>22,244 draws (rook captured or stalemate, black to move)<br>Mirror (black has the piece): 399,112 positions, result reversed<br>Total: 798,224 positions',
        },
        {
          endgame: 'K + P vs K',
          examples: [
            '8/8/8/1k6/8/8/K5P1/8 w - - 0 1',
            '8/8/8/2k5/8/8/K5P1/8 w - - 0 1',
          ],
          white: 'KP',
          black: 'k',
          status: 'proven',
          result: 'Depends',
          rule: {
            title: "Niblett's KPK strategy",
            steps: [
              [
                'Run',
                'if the pawn can run to the last rank before the black king catches it, push it',
              ],
              [
                'Rook pawn',
                "a rook pawn wins only if it can run or the rook-pawn pattern can be reached, otherwise it's a draw",
              ],
              [
                'Rank 7',
                'bring the white king safely next to the queening square',
              ],
              [
                'Rank 6',
                'wins when the black king is not on the 8th rank one file from the pawn',
              ],
              ['Rank 5+', 'reach the main pattern or the rank 6 pattern'],
              [
                'Main pattern',
                'keep it while advancing the pawn, never leave the pawn undefended next to the black king, no stalemate',
              ],
              [
                'Otherwise',
                "reach the main pattern or a running pawn, if neither is possible it's a draw",
              ],
            ],
          },
          coverage:
            '331,352 positions<br>222,564 wins (100% of winnable)<br>108,788 draws<br>Longest mate: 28 moves<br>Mirror (black has the piece): 331,352 positions, result reversed<br>Total: 662,704 positions',
        },
        {
          endgame: 'K + B vs K',
          examples: ['8/8/8/4k3/8/8/8/K1B5 w - - 0 1'],
          white: 'KB',
          black: 'k',
          status: 'proven',
          result: 'Draw',
          rule: 'FIDE Laws 5.2.2',
          coverage:
            '417,228 positions<br>All draws<br>Mirror (black has the piece): 417,228 positions, result reversed<br>Total: 834,456 positions',
        },
        {
          endgame: 'K + N vs K',
          examples: ['8/8/8/4k3/8/8/8/K1N5 w - - 0 1'],
          white: 'KN',
          black: 'k',
          status: 'proven',
          result: 'Draw',
          rule: 'FIDE Laws 5.2.2',
          coverage:
            '429,440 positions<br>All draws<br>Mirror (black has the piece): 429,440 positions, result reversed<br>Total: 858,880 positions',
        },
      ],
    },
    {
      level: '4 pieces',
      collapsed: true,
      total: '1,035,262,212 positions',
      items: [
        {
          endgame: 'K + Q + Q vs K',
          examples: ['1Q6/Q7/8/8/8/5k2/8/K7 w - - 0 1'],
          white: 'KQQ',
          black: 'k',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'Ladder mate',
            steps: [
              ['Fence', 'one piece holds the rank in front of the black king'],
              [
                'Check',
                'the other piece checks on the next rank and pushes the king back, if the king attacks a piece move it to the far end of its rank',
              ],
              [
                'Swap',
                'the two pieces swap roles and repeat until the king is on the edge, no stalemate',
              ],
              [
                'Mate',
                'check on the edge rank while the other piece holds the rank before it',
              ],
            ],
          },
          coverage:
            '9,658,852 positions<br>9,517,676 wins (100% of winnable)<br>141,176 draws (piece captured or stalemate, black to move)<br>Longest mate: 4 moves<br>Mirror (black has the pieces): 9,658,852 positions, result reversed<br>Total: 19,317,704 positions',
        },
        {
          endgame: 'K + Q + R vs K',
          examples: ['8/8/8/8/3k4/2R5/8/K6Q w - - 0 1'],
          white: 'KQR',
          black: 'k',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'Ladder mate',
            steps: [
              ['Fence', 'one piece holds the rank in front of the black king'],
              [
                'Check',
                'the other piece checks on the next rank and pushes the king back, if the king attacks a piece move it to the far end of its rank',
              ],
              [
                'Swap',
                'the two pieces swap roles and repeat until the king is on the edge, no stalemate',
              ],
              [
                'Mate',
                'check on the edge rank while the other piece holds the rank before it',
              ],
            ],
          },
          coverage:
            '20,571,880 positions<br>20,430,488 wins (100% of winnable)<br>141,392 draws (piece captured or stalemate, black to move)<br>Longest mate: 6 moves<br>Mirror (black has the pieces): 20,571,880 positions, result reversed<br>Total: 41,143,760 positions',
        },
        {
          endgame: 'K + Q + B vs K',
          examples: ['8/5B2/5k2/8/8/8/8/KQ6 w - - 0 1'],
          white: 'KQB',
          black: 'k',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'Queen mate (as in K + Q vs K)',
            steps: [
              ['Queen method', 'play the K + Q vs K method'],
              ['Extra piece', 'keep the bishop safe, away from the black king'],
            ],
          },
          coverage:
            '21,359,016 positions<br>20,078,000 wins (100% of winnable)<br>1,281,016 draws (piece captured or stalemate, black to move)<br>Longest mate: 8 moves<br>Mirror (black has the pieces): 21,359,016 positions, result reversed<br>Total: 42,718,032 positions',
        },
        {
          endgame: 'K + Q + N vs K',
          examples: ['8/8/5k2/8/8/8/8/KN4Q1 w - - 0 1'],
          white: 'KQN',
          black: 'k',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'Queen mate (as in K + Q vs K)',
            steps: [
              ['Queen method', 'play the K + Q vs K method'],
              ['Extra piece', 'keep the knight safe, away from the black king'],
            ],
          },
          coverage:
            '21,905,880 positions<br>20,589,152 wins (100% of winnable)<br>1,316,728 draws (piece captured or stalemate, black to move)<br>Longest mate: 9 moves<br>Mirror (black has the pieces): 21,905,880 positions, result reversed<br>Total: 43,811,760 positions',
        },
        {
          endgame: 'K + Q + P vs K',
          examples: ['8/8/8/3k4/8/4P3/8/K1Q5 w - - 0 1'],
          white: 'KQP',
          black: 'k',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'Promote, then ladder mate',
            steps: [
              ['Mate', 'if a mate with the queen exists, play it'],
              [
                'Promote',
                "push the pawn and promote it to a queen when it's safe, keep pieces protected next to the black king",
              ],
              ['Ladder', 'play the ladder mate with the queen and the queen'],
            ],
          },
          coverage:
            '16,796,858 positions<br>16,504,986 wins (100% of winnable)<br>291,872 draws (piece captured or stalemate, black to move)<br>Longest mate: 10 moves<br>Mirror (black has the pieces): 16,796,858 positions, result reversed<br>Total: 33,593,716 positions',
        },
        {
          endgame: 'K + R + R vs K',
          examples: ['8/8/8/8/8/3k4/2R5/KR6 w - - 0 1'],
          white: 'KRR',
          black: 'k',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'Ladder mate',
            steps: [
              ['Fence', 'one piece holds the rank in front of the black king'],
              [
                'Check',
                'the other piece checks on the next rank and pushes the king back, if the king attacks a piece move it to the far end of its rank',
              ],
              [
                'Swap',
                'the two pieces swap roles and repeat until the king is on the edge, no stalemate',
              ],
              [
                'Mate',
                'check on the edge rank while the other piece holds the rank before it',
              ],
            ],
          },
          coverage:
            '10,992,884 positions<br>10,973,304 wins (100% of winnable)<br>19,580 draws (piece captured or stalemate, black to move)<br>Longest mate: 7 moves<br>Mirror (black has the pieces): 10,992,884 positions, result reversed<br>Total: 21,985,768 positions',
        },
        {
          endgame: 'K + R + B vs K',
          examples: ['8/8/8/8/3B4/3k4/2R5/K7 w - - 0 1'],
          white: 'KRB',
          black: 'k',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'Box method (as in K + R vs K)',
            steps: [
              ['Rook method', 'play the K + R vs K box method'],
              ['Extra piece', 'keep the bishop safe, away from the black king'],
            ],
          },
          coverage:
            '23,027,424 positions<br>21,825,760 wins (100% of winnable)<br>1,201,664 draws (piece captured or stalemate, black to move)<br>Longest mate: 16 moves<br>Mirror (black has the pieces): 23,027,424 positions, result reversed<br>Total: 46,054,848 positions',
        },
        {
          endgame: 'K + R + N vs K',
          examples: ['8/8/8/8/3N4/3k4/2R5/K7 w - - 0 1'],
          white: 'KRN',
          black: 'k',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'Box method (as in K + R vs K)',
            steps: [
              ['Rook method', 'play the K + R vs K box method'],
              ['Extra piece', 'keep the knight safe, away from the black king'],
            ],
          },
          coverage:
            '23,565,632 positions<br>22,311,940 wins (100% of winnable)<br>1,253,692 draws (piece captured or stalemate, black to move)<br>Longest mate: 16 moves<br>Mirror (black has the pieces): 23,565,632 positions, result reversed<br>Total: 47,131,264 positions',
        },
        {
          endgame: 'K + R + P vs K',
          examples: ['8/8/1R6/2kP4/8/8/8/K7 w - - 0 1'],
          white: 'KRP',
          black: 'k',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'Promote, then ladder mate',
            steps: [
              ['Mate', 'if a mate with the rook exists, play it'],
              [
                'Promote',
                "push the pawn and promote it to a queen when it's safe, keep pieces protected next to the black king",
              ],
              ['Ladder', 'play the ladder mate with the queen and the rook'],
            ],
          },
          coverage:
            '18,126,636 positions<br>17,874,768 wins (100% of winnable)<br>251,868 draws (piece captured or stalemate, black to move)<br>Longest mate: 16 moves<br>Mirror (black has the pieces): 18,126,636 positions, result reversed<br>Total: 36,253,272 positions',
        },
        {
          endgame: 'K + B + B vs K',
          white: 'KBB',
          black: 'k',
          status: 'proven',
          result: 'Depends',
          rule: {
            title: 'Two bishops mate',
            steps: [
              [
                'Wall',
                "bishops must be on opposite colors (same color draws), put them side by side on adjacent diagonals to make a wall the black king can't cross",
              ],
              ['King', 'bring the white king up to support the bishops'],
              [
                'Edge',
                'move the wall forward step by step with the king until the black king is on the edge',
              ],
              [
                'Corner',
                'keep the black king on the edge and drive it into a corner, no stalemate',
              ],
              [
                'Mate',
                'one bishop checks while the other bishop and the king cover the escape squares',
              ],
            ],
          },
          coverage:
            '11,912,320 positions<br>5,317,648 wins (100% of winnable)<br>6,594,672 draws (bishops on the same color, a bishop captured, or stalemate)<br>Longest mate: 19 moves<br>Mirror (black has the pieces): 11,912,320 positions, result reversed<br>Total: 23,824,640 positions',
          examples: ['8/8/8/8/7B/8/3k4/K2B4 w - - 0 1'],
        },
        {
          endgame: 'K + B + N vs K',
          white: 'KBN',
          black: 'k',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'Bishop and knight mate',
            steps: [
              [
                'Edge',
                'drive the black king to the edge with the king, bishop and knight together, never leave a piece undefended next to it',
              ],
              [
                'W manoeuvre',
                "if it runs to the corner opposite to the bishop's color, push it along the edge with the knight moving in a W shape",
              ],
              [
                'Triangles',
                'or confine it in shrinking triangles whose long side is held by the bishop (Delétang)',
              ],
              ['Mate', "mate in a corner of the bishop's color, no stalemate"],
            ],
          },
          coverage:
            '24,536,088 positions<br>22,010,352 wins (100% of winnable)<br>2,525,736 draws (a piece captured or stalemate)<br>Longest mate: 33 moves<br>Mirror (black has the pieces): 24,536,088 positions, result reversed<br>Total: 49,072,176 positions',
          examples: ['8/8/7N/8/8/8/8/K1k1B3 w - - 0 1'],
        },
        {
          endgame: 'K + B + P vs K',
          white: 'KBP',
          black: 'k',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'Escort and promote',
            steps: [
              [
                'Escort',
                'the king walks in front of the pawn while the bishop covers the squares ahead, no stalemate',
              ],
              [
                'Promote',
                'promote the pawn to a queen, then play the K + Q vs K mate',
              ],
              [
                'Wrong bishop',
                "with an a- or h-pawn and a bishop that doesn't control the promotion square, it's a draw once the black king reaches the corner",
              ],
            ],
          },
          coverage:
            '18,882,694 positions<br>16,813,240 wins (100% of winnable)<br>2,069,454 draws (a piece captured, wrong bishop, or stalemate)<br>Longest mate: 31 moves (promotes to a knight with check, a queen or rook would stalemate)<br>Mirror (black has the pieces): 18,882,694 positions, result reversed<br>Total: 37,765,388 positions',
          examples: [
            '8/3P4/KBk5/8/8/8/8/8 w - - 0 1',
            '7k/8/7P/8/8/8/8/4KB2 w - - 0 1',
          ],
        },
        {
          endgame: 'K + N + N vs K',
          white: 'KNN',
          black: 'k',
          status: 'proven',
          result: 'Draw',
          rule: {
            title: "Black's drawing method",
            steps: [
              [
                'Check',
                'before each move, look for squares where white could mate in one, usually in a corner or on the edge next to the knights',
              ],
              ['Avoid', 'never move to one of those squares'],
              [
                'Safe move',
                'in every drawn position at least one safe move exists, the longest mate is one move so no deeper trap exists (Chess.com calls it a draw, FIDE plays on)',
              ],
            ],
          },
          coverage:
            '12,579,944 positions<br>736 wins (only when black is forced into a mate)<br>12,579,208 draws<br>Mirror (black has the pieces): 12,579,944 positions, result reversed<br>Total: 25,159,888 positions',
          examples: ['8/8/8/4k3/8/8/8/K1NN4 w - - 0 1'],
        },
        {
          endgame: 'K + N + P vs K',
          white: 'KNP',
          black: 'k',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'Escort and promote',
            steps: [
              [
                'Escort',
                'the king and knight walk with the pawn, keep it protected, and cover the squares ahead',
              ],
              [
                'Seventh rank',
                'once the pawn is on the seventh rank with the king and knight supporting it, it usually promotes, no stalemate',
              ],
              [
                'Promote',
                'promote the pawn to a queen, then play the K + Q vs K mate',
              ],
            ],
          },
          coverage:
            '19,398,914 positions<br>17,164,440 wins (100% of winnable)<br>2,234,474 draws (a piece captured, blockade, or stalemate)<br>Longest mate: 27 moves<br>Mirror (black has the pieces): 19,398,914 positions, result reversed<br>Total: 38,797,828 positions',
          examples: ['8/7N/8/8/8/5k2/7P/K7 w - - 0 1'],
        },
        {
          endgame: 'K + P + P vs K',
          white: 'KPP',
          black: 'k',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'Two pawns win',
            steps: [
              [
                'Connected',
                'pawns on adjacent files always win, if the black king takes the back pawn the other one promotes',
              ],
              [
                'One file apart',
                'when the black king attacks one pawn, push the other',
              ],
              ['Far apart', "the black king can't stop both pawns at once"],
              [
                'Doubled',
                'doubled pawns win unless one is lost at once, doubled a- or h-pawns are like a single rook pawn',
              ],
              [
                'Promote',
                'promote a pawn to a queen without stalemate, then play the K + Q vs K mate',
              ],
            ],
          },
          coverage:
            '7,438,086 positions<br>7,077,088 wins (100% of winnable)<br>360,998 draws (a pawn captured, rook pawn blockade, or stalemate)<br>Longest mate: 32 moves<br>Mirror (black has the pawns): 7,438,086 positions, result reversed<br>Total: 14,876,172 positions',
          examples: ['8/8/8/8/8/2k3P1/6P1/K7 w - - 0 1'],
        },
        {
          endgame: 'K + Q vs K + Q',
          white: 'KQ',
          black: 'kq',
          status: 'proven',
          result: 'Depends',
          rule: {
            title: 'Draw unless a forcing win',
            steps: [
              ['Draw', 'with no forcing win, the position is a draw'],
              [
                'Forcing win',
                'the side to move wins only with a sequence of checks that wins the queen or mates, no stalemate',
              ],
              [
                'Length',
                'proven by our table: 94.8% of these wins take one move, the longest takes 10 moves',
              ],
              [
                'Defend',
                'keep your queen protected and off the same line as your king facing the enemy queen',
              ],
            ],
          },
          coverage:
            '17,905,216 positions<br>3,777,720 white wins<br>10,349,776 draws<br>3,777,720 black wins<br>Longest mate: 13 moves<br>Symmetric: the mirror is the same endgame',
          examples: ['7k/8/8/6q1/8/1Q6/8/K7 w - - 0 1'],
        },
        {
          endgame: 'K + Q vs K + R',
          white: 'KQ',
          black: 'kr',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'Philidor position',
            steps: [
              ['Push', 'drive the black king and rook to the edge'],
              ['Philidor', 'reach the Philidor position with black to move'],
              [
                'Win the rook',
                'the rook is lost to a fork, or black gets mated, watch for rook checks and stalemate tricks',
              ],
              ['Mate', 'finish with the K + Q vs K mate'],
            ],
          },
          coverage:
            '19,733,336 positions<br>15,926,448 white wins<br>699,664 draws<br>3,107,224 black wins<br>Longest mate: 35 moves<br>Mirror (black has the stronger piece): 19,733,336 positions, result reversed<br>Total: 39,466,672 positions',
          examples: ['8/8/8/8/2r5/8/2k5/K6Q w - - 0 1'],
        },
        {
          endgame: 'K + Q vs K + B',
          white: 'KQ',
          black: 'kb',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'Opposite color method',
            steps: [
              [
                'Ignore',
                "play the K + Q vs K method as if the bishop isn't there",
              ],
              [
                'Color',
                'keep the king and queen only on squares of the opposite color to the bishop (proven by our table: keeps every win, longest mate 18 instead of 17)',
              ],
              [
                'Capture',
                "stepping on the bishop's color is allowed only to capture the bishop",
              ],
              ['Mate', 'deliver the mate as in K + Q vs K'],
            ],
          },
          coverage:
            '20,785,072 positions<br>18,022,584 white wins<br>2,762,488 draws<br>Longest mate: 17 moves (18 with the color rule)<br>Mirror (black has the stronger piece): 20,785,072 positions, result reversed<br>Total: 41,570,144 positions',
          examples: ['8/6Q1/8/4b3/3k4/8/8/K7 w - - 0 1'],
        },
        {
          endgame: 'K + Q vs K + N',
          white: 'KQ',
          black: 'kn',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'No fork method',
            steps: [
              ['Normal', 'play the K + Q vs K method'],
              [
                'No fork',
                'never make a move that lets the knight take an unprotected queen or fork the king and queen (proven by our table: keeps every win, longest mate stays 21)',
              ],
              [
                'Win it',
                'if you can win the knight with a fork or double attack, take it first',
              ],
              ['Mate', 'deliver the mate as in K + Q vs K'],
            ],
          },
          coverage:
            '21,487,864 positions<br>18,982,816 white wins<br>2,505,048 draws<br>Longest mate: 21 moves<br>Mirror (black has the stronger piece): 21,487,864 positions, result reversed<br>Total: 42,975,728 positions',
          examples: ['8/8/8/8/8/2k5/2n5/KQ6 w - - 0 1'],
        },
        {
          endgame: 'K + Q vs K + P',
          white: 'KQ',
          black: 'kp',
          status: 'proven',
          result: 'White wins',
          rule: {
            title: 'Queen stops the pawn',
            steps: [
              [
                'Checks',
                'check from a distance to force the black king in front of its pawn',
              ],
              [
                'Approach',
                'each time the king blocks its pawn, bring the white king one step closer, no stalemate',
              ],
              [
                'Win the pawn',
                'when the white king arrives, win the pawn and mate with K + Q vs K',
              ],
              [
                'Exception',
                'an a- or c-file pawn (or f- or h-file) on the seventh rank with its king next to it draws by stalemate unless the white king is already close',
              ],
            ],
          },
          coverage:
            '16,704,944 positions<br>14,686,852 white wins<br>1,246,100 draws<br>771,992 black wins<br>Longest mate: 28 moves<br>Mirror (colors swapped): 16,704,944 positions, result reversed<br>Total: 33,409,888 positions',
          examples: ['3Q4/3K4/8/8/8/3k4/3p4/8 w - - 0 1'],
        },
        {
          endgame: 'K + R vs K + R',
          white: 'KR',
          black: 'kr',
          status: 'proven',
          result: 'Depends',
          rule: {
            title: 'Draw unless a forcing win',
            steps: [
              ['Draw', 'with no forcing win, the position is a draw'],
              [
                'Forcing win',
                'the side to move wins only with a sequence of checks that wins the rook or mates, no stalemate',
              ],
              [
                'Length',
                'proven by our table: 95.9% of these wins take one move, the longest takes 4 moves, then the K + R vs K mate',
              ],
              [
                'Defend',
                'keep your rook protected and off the same line as your king facing the enemy rook, and watch for back rank mates',
              ],
            ],
          },
          coverage:
            '21,561,456 positions<br>3,211,696 white wins<br>15,138,064 draws<br>3,211,696 black wins<br>Longest mate: 19 moves<br>Symmetric: the mirror is the same endgame',
          examples: ['7k/8/8/6r1/8/1R6/8/K7 w - - 0 1'],
        },
        {
          endgame: 'K + R vs K + B',
          white: 'KR',
          black: 'kb',
          status: 'proven',
          result: 'Depends',
          rule: {
            title: 'Safe corner (black draws)',
            steps: [
              [
                'Safe corner',
                "the black king goes to the corner opposite to the bishop's color",
              ],
              [
                'Hold',
                "stay there and keep the bishop safe from forks and skewers, the rook can't force a win",
              ],
              ['Danger', "in a corner of the bishop's color black loses"],
            ],
          },
          coverage:
            '22,613,192 positions<br>4,169,048 white wins<br>18,444,144 draws<br>Longest mate: 29 moves<br>Mirror (black has the stronger piece): 22,613,192 positions, result reversed<br>Total: 45,226,384 positions',
          examples: ['8/8/8/8/8/2R5/8/3K1bk1 w - - 0 1'],
        },
        {
          endgame: 'K + R vs K + N',
          white: 'KR',
          black: 'kn',
          status: 'proven',
          result: 'Depends',
          rule: {
            title: 'Knight near the king (black draws)',
            steps: [
              [
                'Together',
                'keep the knight close to the black king, and the king away from the corner when possible',
              ],
              [
                'Avoid',
                "don't let the knight get cut off from the king, it can be trapped and lost",
              ],
            ],
          },
          coverage:
            '23,315,984 positions<br>6,575,720 white wins<br>16,740,224 draws<br>40 black wins<br>Longest mate: 40 moves<br>Mirror (black has the stronger piece): 23,315,984 positions, result reversed<br>Total: 46,631,968 positions',
          examples: ['8/2R5/8/8/7k/3K4/8/4n3 w - - 0 1'],
        },
        {
          endgame: 'K + R vs K + P',
          white: 'KR',
          black: 'kp',
          status: 'proven',
          result: 'Depends',
          rule: {
            title: 'Capture the pawn',
            steps: [
              [
                'King in front',
                'if the white king gets in front of the pawn with white to move, the rook wins (100% by our table)',
              ],
              [
                'Cut off',
                'otherwise use the rook to cut the black king off from its pawn',
              ],
              [
                'Capture',
                'win the pawn with king and rook, then mate with K + R vs K',
              ],
              [
                'Seventh rank',
                "if the pawn reaches its seventh rank with its king next to it, it's usually a draw (watch for an underpromotion to a knight with check), with black to move and the pawn able to promote at once, black usually wins",
              ],
              [
                'Loss',
                'if the pawn promotes safely, K + Q vs K + R can be a win for black',
              ],
            ],
          },
          coverage:
            '18,063,048 positions<br>13,991,694 white wins<br>2,424,280 draws<br>1,647,074 black wins<br>Longest mate: 26 moves<br>Mirror (colors swapped): 18,063,048 positions, result reversed<br>Total: 36,126,096 positions',
          examples: [
            '8/8/K7/3p4/8/3k4/4R3/8 w - - 0 1',
            'K7/8/8/8/8/8/1pk5/7R w - - 0 1',
            '8/8/8/8/2R5/4kp2/2K5/8 b - - 0 1',
          ],
        },
        {
          endgame: 'K + B vs K + B',
          white: 'KB',
          black: 'kb',
          status: 'proven',
          result: 'Draw',
          rule: {
            title: 'Drawing method (both sides)',
            steps: [
              [
                'Check',
                'before each move, look for squares where the other side could mate in one, usually in a corner next to its pieces',
              ],
              ['Avoid', 'never move to one of those squares'],
              [
                'Safe move',
                'in every drawn position at least one safe move exists, the longest mate is one move so no deeper trap exists (USCF calls it a draw, FIDE plays on unless the bishops are on the same color)',
              ],
            ],
          },
          coverage:
            '23,664,928 positions<br>23,663,872 draws<br>528 white wins and 528 black wins (only when a side walks into mate in one)<br>Longest mate: 1 move<br>Symmetric: the mirror is the same endgame',
          examples: ['8/8/2b5/4k3/8/8/8/K1B5 w - - 0 1'],
        },
        {
          endgame: 'K + B vs K + N',
          white: 'KB',
          black: 'kn',
          status: 'proven',
          result: 'Draw',
          rule: {
            title: 'Drawing method (both sides)',
            steps: [
              [
                'Check',
                'before each move, look for squares where the other side could mate in one, usually in a corner next to its pieces',
              ],
              ['Avoid', 'never move to one of those squares'],
              [
                'Safe move',
                'in every drawn position at least one safe move exists, the longest mate is one move so no deeper trap exists (online sites often call it a draw, FIDE plays on)',
              ],
            ],
          },
          coverage:
            '24,367,720 positions<br>24,367,648 draws<br>24 white wins and 48 black wins (only when a side walks into mate in one)<br>Longest mate: 1 move<br>Mirror (black has the bishop): 24,367,720 positions, result reversed<br>Total: 48,735,440 positions',
          examples: ['8/8/2n5/4k3/8/8/8/K1B5 w - - 0 1'],
        },
        {
          endgame: 'K + B vs K + P',
          white: 'KB',
          black: 'kp',
          status: 'proven',
          result: 'Depends',
          rule: {
            title: 'Capture the pawn',
            steps: [
              [
                'Goal',
                "the goal is to capture the pawn, with the bishop or the king, keep the bishop away from the black king unless it's protected",
              ],
              [
                'Draw',
                "if white can capture it, or give up the bishop for it, or take the new queen at once, it's a draw",
              ],
              [
                'Loss',
                "if white can't capture it, the pawn promotes and K + Q vs K + B is a win for black, white wins only in rare mate in one positions (264), a quick race check predicts the result in about 96% of positions",
              ],
            ],
          },
          coverage:
            '18,854,368 positions<br>264 white wins<br>16,039,534 draws<br>2,814,570 black wins<br>Longest mate: 29 moves<br>Mirror (colors swapped): 18,854,368 positions, result reversed<br>Total: 37,708,736 positions',
          examples: [
            '8/8/8/8/8/8/p7/k1K1B3 w - - 0 1',
            '8/8/8/4k3/3p4/5B2/8/K7 w - - 0 1',
            '8/6p1/B7/k7/8/K7/8/8 b - - 0 1',
          ],
        },
        {
          endgame: 'K + N vs K + N',
          white: 'KN',
          black: 'kn',
          status: 'proven',
          result: 'Draw',
          rule: {
            title: 'Drawing method (both sides)',
            steps: [
              [
                'Check',
                'before each move, look for squares where the other side could mate in one, usually in a corner next to its pieces',
              ],
              ['Avoid', 'never move to one of those squares'],
              [
                'Safe move',
                'in every drawn position at least one safe move exists, the longest mate is one move so no deeper trap exists (online sites often call it a draw, FIDE plays on)',
              ],
            ],
          },
          coverage:
            '25,070,512 positions<br>25,070,416 draws<br>48 white wins and 48 black wins (only when a side walks into mate in one)<br>Longest mate: 1 move<br>Symmetric: the mirror is the same endgame',
          examples: ['8/8/2n5/4k3/8/8/8/K1N5 w - - 0 1'],
        },
        {
          endgame: 'K + N vs K + P',
          white: 'KN',
          black: 'kp',
          status: 'proven',
          result: 'Depends',
          rule: {
            title: 'Capture the pawn',
            steps: [
              [
                'Goal',
                "the goal is to capture the pawn, with the knight or the king, keep the knight away from the black king unless it's protected, rook pawns are the hardest to stop",
              ],
              [
                'Draw',
                "if white can capture it, or give up the knight for it, or take the new queen at once, it's a draw",
              ],
              [
                'Loss',
                "if white can't capture it, the pawn promotes and K + Q vs K + N is a win for black, white wins only in rare positions (486), the longest is mate in 7 with the black king trapped in the corner by its own pawn",
              ],
            ],
          },
          coverage:
            '19,371,540 positions<br>486 white wins<br>14,909,882 draws<br>4,461,172 black wins<br>Longest mate: 29 moves<br>Mirror (colors swapped): 19,371,540 positions, result reversed<br>Total: 38,743,080 positions',
          examples: [
            '8/8/8/8/p7/8/N7/k1K5 w - - 0 1',
            '8/8/8/4k3/3p4/8/8/K2N4 w - - 0 1',
            '8/6p1/N7/k7/8/K7/8/8 b - - 0 1',
          ],
        },
        {
          endgame: 'K + P vs K + P',
          white: 'KP',
          black: 'kp',
          status: 'proven',
          result: 'Depends',
          rule: {
            title: 'Race or opposition',
            steps: [
              [
                'Race',
                "in a pawn race (watch for a promotion with check) (pawns two or more files apart), check with the rule of the square whether each king can catch the other pawn, the first to promote wins only about 61% of the time by our table, often a king catches a pawn or both promote and it's usually a draw",
              ],
              [
                'Blocked',
                'if the pawns block each other, the side with the opposition wins the other pawn, watch for en passant',
              ],
              [
                'Promote',
                'after winning the other pawn, play the K + P vs K method',
              ],
            ],
          },
          coverage:
            '14,959,748 positions (87,572 with en passant)<br>4,985,462 white wins<br>4,988,824 draws<br>4,985,462 black wins<br>Longest mate: 33 moves<br>Symmetric: the mirror is the same endgame',
          examples: [
            '2K5/k7/7p/8/8/8/6P1/8 w - - 0 1',
            '8/8/4k3/4p3/4P3/4K3/8/8 w - - 0 1',
            '8/6p1/8/8/8/7P/K7/2k5 b - - 0 1',
            '7K/8/k1P5/7p/8/8/8/8 w - - 0 1',
          ],
        },
      ],
    },
    {
      level: '5 pieces',
      collapsed: true,
      total: '181,320,000,664 positions',
      items: [
        {
          endgame: 'K + Q + Q + Q vs K',
          white: 'KQQQ',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '172,709,168 positions<br>167,293,420 white wins<br>5,415,748 draws<br>0 black wins<br>Mirror (colors swapped): 172,709,168 positions, result reversed<br>Total: 345,418,336 positions',
        },
        {
          endgame: 'K + Q + Q + R vs K',
          white: 'KQQR',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '543,286,368 positions<br>530,753,880 white wins<br>12,532,488 draws<br>0 black wins<br>Mirror (colors swapped): 543,286,368 positions, result reversed<br>Total: 1,086,572,736 positions',
        },
        {
          endgame: 'K + Q + Q + B vs K',
          white: 'KQQB',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '560,051,056 positions<br>549,118,444 white wins<br>10,932,612 draws<br>0 black wins<br>Mirror (colors swapped): 560,051,056 positions, result reversed<br>Total: 1,120,102,112 positions',
        },
        {
          endgame: 'K + Q + Q + N vs K',
          white: 'KQQN',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '571,952,496 positions<br>562,166,288 white wins<br>9,786,208 draws<br>0 black wins<br>Mirror (colors swapped): 571,952,496 positions, result reversed<br>Total: 1,143,904,992 positions',
        },
        {
          endgame: 'K + Q + Q + P vs K',
          white: 'KQQP',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '436,114,160 positions<br>429,783,928 white wins<br>6,330,232 draws<br>0 black wins<br>Mirror (colors swapped): 436,114,160 positions, result reversed<br>Total: 872,228,320 positions',
        },
        {
          endgame: 'K + Q + R + R vs K',
          white: 'KQRR',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '571,684,568 positions<br>563,629,064 white wins<br>8,055,504 draws<br>0 black wins<br>Mirror (colors swapped): 571,684,568 positions, result reversed<br>Total: 1,143,369,136 positions',
        },
        {
          endgame: 'K + Q + R + B vs K',
          white: 'KQRB',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '1,188,089,704 positions<br>1,174,341,904 white wins<br>13,747,800 draws<br>0 black wins<br>Mirror (colors swapped): 1,188,089,704 positions, result reversed<br>Total: 2,376,179,408 positions',
        },
        {
          endgame: 'K + Q + R + N vs K',
          white: 'KQRN',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '1,211,785,864 positions<br>1,200,113,216 white wins<br>11,672,648 draws<br>0 black wins<br>Mirror (colors swapped): 1,211,785,864 positions, result reversed<br>Total: 2,423,571,728 positions',
        },
        {
          endgame: 'K + Q + R + P vs K',
          white: 'KQRP',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '926,557,378 positions<br>919,898,666 white wins<br>6,658,712 draws<br>0 black wins<br>Mirror (colors swapped): 926,557,378 positions, result reversed<br>Total: 1,853,114,756 positions',
        },
        {
          endgame: 'K + Q + B + B vs K',
          white: 'KQBB',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '611,140,548 positions<br>590,530,420 white wins<br>20,610,128 draws<br>0 black wins<br>Mirror (colors swapped): 611,140,548 positions, result reversed<br>Total: 1,222,281,096 positions',
        },
        {
          endgame: 'K + Q + B + N vs K',
          white: 'KQBN',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '1,253,759,808 positions<br>1,244,626,104 white wins<br>9,133,704 draws<br>0 black wins<br>Mirror (colors swapped): 1,253,759,808 positions, result reversed<br>Total: 2,507,519,616 positions',
        },
        {
          endgame: 'K + Q + B + P vs K',
          white: 'KQBP',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '959,241,608 positions<br>951,715,484 white wins<br>7,526,124 draws<br>0 black wins<br>Mirror (colors swapped): 959,241,608 positions, result reversed<br>Total: 1,918,483,216 positions',
        },
        {
          endgame: 'K + Q + N + N vs K',
          white: 'KQNN',
          black: 'k',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '640,910,656 positions<br>603,742,468 white wins<br>37,168,188 draws<br>0 black wins<br>Mirror (colors swapped): 640,910,656 positions, result reversed<br>Total: 1,281,821,312 positions',
        },
        {
          endgame: 'K + Q + N + P vs K',
          white: 'KQNP',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '982,300,248 positions<br>975,979,382 white wins<br>6,320,866 draws<br>0 black wins<br>Mirror (colors swapped): 982,300,248 positions, result reversed<br>Total: 1,964,600,496 positions',
        },
        {
          endgame: 'K + Q + P + P vs K',
          white: 'KQPP',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '374,405,870 positions<br>372,872,154 white wins<br>1,533,716 draws<br>0 black wins<br>Mirror (colors swapped): 374,405,870 positions, result reversed<br>Total: 748,811,740 positions',
        },
        {
          endgame: 'K + R + R + R vs K',
          white: 'KRRR',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '201,209,680 positions<br>199,985,792 white wins<br>1,223,888 draws<br>0 black wins<br>Mirror (colors swapped): 201,209,680 positions, result reversed<br>Total: 402,419,360 positions',
        },
        {
          endgame: 'K + R + R + B vs K',
          white: 'KRRB',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '632,360,624 positions<br>629,182,344 white wins<br>3,178,280 draws<br>0 black wins<br>Mirror (colors swapped): 632,360,624 positions, result reversed<br>Total: 1,264,721,248 positions',
        },
        {
          endgame: 'K + R + R + N vs K',
          white: 'KRRN',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '643,947,680 positions<br>641,373,012 white wins<br>2,574,668 draws<br>0 black wins<br>Mirror (colors swapped): 643,947,680 positions, result reversed<br>Total: 1,287,895,360 positions',
        },
        {
          endgame: 'K + R + R + P vs K',
          white: 'KRRP',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '493,803,682 positions<br>492,761,278 white wins<br>1,042,404 draws<br>0 black wins<br>Mirror (colors swapped): 493,803,682 positions, result reversed<br>Total: 987,607,364 positions',
        },
        {
          endgame: 'K + R + B + B vs K',
          white: 'KRBB',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '655,807,840 positions<br>638,201,996 white wins<br>17,605,844 draws<br>0 black wins<br>Mirror (colors swapped): 655,807,840 positions, result reversed<br>Total: 1,311,615,680 positions',
        },
        {
          endgame: 'K + R + B + N vs K',
          white: 'KRBN',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '1,342,873,320 positions<br>1,339,051,232 white wins<br>3,822,088 draws<br>0 black wins<br>Mirror (colors swapped): 1,342,873,320 positions, result reversed<br>Total: 2,685,746,640 positions',
        },
        {
          endgame: 'K + R + B + P vs K',
          white: 'KRBP',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '1,030,527,242 positions<br>1,026,663,076 white wins<br>3,864,166 draws<br>0 black wins<br>Mirror (colors swapped): 1,030,527,242 positions, result reversed<br>Total: 2,061,054,484 positions',
        },
        {
          endgame: 'K + R + N + N vs K',
          white: 'KRNN',
          black: 'k',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '685,072,496 positions<br>650,148,612 white wins<br>34,923,884 draws<br>0 black wins<br>Mirror (colors swapped): 685,072,496 positions, result reversed<br>Total: 1,370,144,992 positions',
        },
        {
          endgame: 'K + R + N + P vs K',
          white: 'KRNP',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '1,053,164,428 positions<br>1,049,839,796 white wins<br>3,324,632 draws<br>0 black wins<br>Mirror (colors swapped): 1,053,164,428 positions, result reversed<br>Total: 2,106,328,856 positions',
        },
        {
          endgame: 'K + R + P + P vs K',
          white: 'KRPP',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '402,612,648 positions<br>402,048,732 white wins<br>563,916 draws<br>0 black wins<br>Mirror (colors swapped): 402,612,648 positions, result reversed<br>Total: 805,225,296 positions',
        },
        {
          endgame: 'K + B + B + B vs K',
          white: 'KBBB',
          black: 'k',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '224,120,100 positions<br>158,161,188 white wins<br>65,958,912 draws<br>0 black wins<br>Mirror (colors swapped): 224,120,100 positions, result reversed<br>Total: 448,240,200 positions',
        },
        {
          endgame: 'K + B + B + N vs K',
          white: 'KBBN',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '692,647,376 positions<br>675,975,136 white wins<br>16,672,240 draws<br>0 black wins<br>Mirror (colors swapped): 692,647,376 positions, result reversed<br>Total: 1,385,294,752 positions',
        },
        {
          endgame: 'K + B + B + P vs K',
          white: 'KBBP',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '531,728,062 positions<br>506,989,252 white wins<br>24,738,810 draws<br>0 black wins<br>Mirror (colors swapped): 531,728,062 positions, result reversed<br>Total: 1,063,456,124 positions',
        },
        {
          endgame: 'K + B + N + N vs K',
          white: 'KBNN',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '710,634,800 positions<br>676,105,720 white wins<br>34,529,080 draws<br>0 black wins<br>Mirror (colors swapped): 710,634,800 positions, result reversed<br>Total: 1,421,269,600 positions',
        },
        {
          endgame: 'K + B + N + P vs K',
          white: 'KBNP',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '1,093,070,660 positions<br>1,087,950,904 white wins<br>5,119,756 draws<br>0 black wins<br>Mirror (colors swapped): 1,093,070,660 positions, result reversed<br>Total: 2,186,141,320 positions',
        },
        {
          endgame: 'K + B + P + P vs K',
          white: 'KBPP',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '418,078,382 positions<br>414,773,360 white wins<br>3,305,022 draws<br>0 black wins<br>Mirror (colors swapped): 418,078,382 positions, result reversed<br>Total: 836,156,764 positions',
        },
        {
          endgame: 'K + N + N + N vs K',
          white: 'KNNN',
          black: 'k',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '242,065,096 positions<br>206,559,084 white wins<br>35,506,012 draws<br>0 black wins<br>Mirror (colors swapped): 242,065,096 positions, result reversed<br>Total: 484,130,192 positions',
        },
        {
          endgame: 'K + N + N + P vs K',
          white: 'KNNP',
          black: 'k',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '559,482,724 positions<br>518,471,938 white wins<br>41,010,786 draws<br>0 black wins<br>Mirror (colors swapped): 559,482,724 positions, result reversed<br>Total: 1,118,965,448 positions',
        },
        {
          endgame: 'K + N + P + P vs K',
          white: 'KNPP',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '428,741,846 positions<br>426,336,930 white wins<br>2,404,916 draws<br>0 black wins<br>Mirror (colors swapped): 428,741,846 positions, result reversed<br>Total: 857,483,692 positions',
        },
        {
          endgame: 'K + P + P + P vs K',
          white: 'KPPP',
          black: 'k',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '108,900,840 positions<br>108,513,838 white wins<br>387,002 draws<br>0 black wins<br>Mirror (colors swapped): 108,900,840 positions, result reversed<br>Total: 217,801,680 positions',
        },
        {
          endgame: 'K + Q + Q vs K + Q',
          white: 'KQQ',
          black: 'kq',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '447,942,356 positions<br>355,451,208 white wins<br>90,721,676 draws<br>1,769,472 black wins<br>Mirror (colors swapped): 447,942,356 positions, result reversed<br>Total: 895,884,712 positions',
        },
        {
          endgame: 'K + Q + Q vs K + R',
          white: 'KQQ',
          black: 'kr',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '501,560,536 positions<br>500,468,260 white wins<br>654,572 draws<br>437,704 black wins<br>Mirror (colors swapped): 501,560,536 positions, result reversed<br>Total: 1,003,121,072 positions',
        },
        {
          endgame: 'K + Q + Q vs K + B',
          white: 'KQQ',
          black: 'kb',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '531,591,740 positions<br>531,412,220 white wins<br>179,520 draws<br>0 black wins<br>Mirror (colors swapped): 531,591,740 positions, result reversed<br>Total: 1,063,183,480 positions',
        },
        {
          endgame: 'K + Q + Q vs K + N',
          white: 'KQQ',
          black: 'kn',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '551,450,080 positions<br>551,112,800 white wins<br>337,280 draws<br>0 black wins<br>Mirror (colors swapped): 551,450,080 positions, result reversed<br>Total: 1,102,900,160 positions',
        },
        {
          endgame: 'K + Q + Q vs K + P',
          white: 'KQQ',
          black: 'kp',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '431,474,324 positions<br>429,489,622 white wins<br>1,951,686 draws<br>33,016 black wins<br>Mirror (colors swapped): 431,474,324 positions, result reversed<br>Total: 862,948,648 positions',
        },
        {
          endgame: 'K + Q + R vs K + Q',
          white: 'KQR',
          black: 'kq',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '970,350,976 positions<br>708,740,160 white wins<br>127,437,800 draws<br>134,173,016 black wins<br>Mirror (colors swapped): 970,350,976 positions, result reversed<br>Total: 1,940,701,952 positions',
        },
        {
          endgame: 'K + Q + R vs K + R',
          white: 'KQR',
          black: 'kr',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,077,587,336 positions<br>960,107,856 white wins<br>115,691,840 draws<br>1,787,640 black wins<br>Mirror (colors swapped): 1,077,587,336 positions, result reversed<br>Total: 2,155,174,672 positions',
        },
        {
          endgame: 'K + Q + R vs K + B',
          white: 'KQR',
          black: 'kb',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,137,649,744 positions<br>1,054,678,768 white wins<br>82,970,976 draws<br>0 black wins<br>Mirror (colors swapped): 1,137,649,744 positions, result reversed<br>Total: 2,275,299,488 positions',
        },
        {
          endgame: 'K + Q + R vs K + N',
          white: 'KQR',
          black: 'kn',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '1,177,366,424 positions<br>1,118,577,556 white wins<br>58,787,388 draws<br>1,480 black wins<br>Mirror (colors swapped): 1,177,366,424 positions, result reversed<br>Total: 2,354,732,848 positions',
        },
        {
          endgame: 'K + Q + R vs K + P',
          white: 'KQR',
          black: 'kp',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '918,446,956 positions<br>908,543,782 white wins<br>8,117,234 draws<br>1,785,940 black wins<br>Mirror (colors swapped): 918,446,956 positions, result reversed<br>Total: 1,836,893,912 positions',
        },
        {
          endgame: 'K + Q + B vs K + Q',
          white: 'KQB',
          black: 'kq',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,015,733,560 positions<br>301,082,220 white wins<br>546,795,572 draws<br>167,855,768 black wins<br>Mirror (colors swapped): 1,015,733,560 positions, result reversed<br>Total: 2,031,467,120 positions',
        },
        {
          endgame: 'K + Q + B vs K + R',
          white: 'KQB',
          black: 'kr',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,122,969,920 positions<br>935,966,936 white wins<br>182,369,608 draws<br>4,633,376 black wins<br>Mirror (colors swapped): 1,122,969,920 positions, result reversed<br>Total: 2,245,939,840 positions',
        },
        {
          endgame: 'K + Q + B vs K + B',
          white: 'KQB',
          black: 'kb',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,183,032,328 positions<br>1,040,908,392 white wins<br>142,110,200 draws<br>13,736 black wins<br>Mirror (colors swapped): 1,183,032,328 positions, result reversed<br>Total: 2,366,064,656 positions',
        },
        {
          endgame: 'K + Q + B vs K + N',
          white: 'KQB',
          black: 'kn',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,222,749,008 positions<br>1,094,331,624 white wins<br>128,415,920 draws<br>1,464 black wins<br>Mirror (colors swapped): 1,222,749,008 positions, result reversed<br>Total: 2,445,498,016 positions',
        },
        {
          endgame: 'K + Q + B vs K + P',
          white: 'KQB',
          black: 'kp',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '952,703,484 positions<br>862,411,432 white wins<br>84,421,802 draws<br>5,870,250 black wins<br>Mirror (colors swapped): 952,703,484 positions, result reversed<br>Total: 1,905,406,968 positions',
        },
        {
          endgame: 'K + Q + N vs K + Q',
          white: 'KQN',
          black: 'kq',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,047,105,552 positions<br>274,802,800 white wins<br>588,182,200 draws<br>184,120,552 black wins<br>Mirror (colors swapped): 1,047,105,552 positions, result reversed<br>Total: 2,094,211,104 positions',
        },
        {
          endgame: 'K + Q + N vs K + R',
          white: 'KQN',
          black: 'kr',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,154,341,912 positions<br>953,699,036 white wins<br>181,030,584 draws<br>19,612,292 black wins<br>Mirror (colors swapped): 1,154,341,912 positions, result reversed<br>Total: 2,308,683,824 positions',
        },
        {
          endgame: 'K + Q + N vs K + B',
          white: 'KQN',
          black: 'kb',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,214,404,320 positions<br>1,064,342,628 white wins<br>150,060,956 draws<br>736 black wins<br>Mirror (colors swapped): 1,214,404,320 positions, result reversed<br>Total: 2,428,808,640 positions',
        },
        {
          endgame: 'K + Q + N vs K + N',
          white: 'KQN',
          black: 'kn',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,254,121,000 positions<br>1,117,079,816 white wins<br>137,039,608 draws<br>1,576 black wins<br>Mirror (colors swapped): 1,254,121,000 positions, result reversed<br>Total: 2,508,242,000 positions',
        },
        {
          endgame: 'K + Q + N vs K + P',
          white: 'KQN',
          black: 'kp',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '975,845,016 positions<br>874,523,494 white wins<br>89,873,848 draws<br>11,447,674 black wins<br>Mirror (colors swapped): 975,845,016 positions, result reversed<br>Total: 1,951,690,032 positions',
        },
        {
          endgame: 'K + Q + P vs K + Q',
          white: 'KQP',
          black: 'kq',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '809,024,138 positions<br>328,448,866 white wins<br>334,558,990 draws<br>146,016,282 black wins<br>Mirror (colors swapped): 809,024,138 positions, result reversed<br>Total: 1,618,048,276 positions',
        },
        {
          endgame: 'K + Q + P vs K + R',
          white: 'KQP',
          black: 'kr',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '888,698,374 positions<br>760,350,500 white wins<br>31,216,672 draws<br>97,131,202 black wins<br>Mirror (colors swapped): 888,698,374 positions, result reversed<br>Total: 1,777,396,748 positions',
        },
        {
          endgame: 'K + Q + P vs K + B',
          white: 'KQP',
          black: 'kb',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '933,896,430 positions<br>843,757,156 white wins<br>90,132,410 draws<br>6,864 black wins<br>Mirror (colors swapped): 933,896,430 positions, result reversed<br>Total: 1,867,792,860 positions',
        },
        {
          endgame: 'K + Q + P vs K + N',
          white: 'KQP',
          black: 'kn',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '963,114,746 positions<br>891,331,820 white wins<br>71,780,702 draws<br>2,224 black wins<br>Mirror (colors swapped): 963,114,746 positions, result reversed<br>Total: 1,926,229,492 positions',
        },
        {
          endgame: 'K + Q + P vs K + P',
          white: 'KQP',
          black: 'kp',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '748,914,164 positions (4,239,870 with en passant)<br>701,403,004 white wins<br>32,683,732 draws<br>14,827,428 black wins<br>Mirror (colors swapped): 748,914,164 positions, result reversed<br>Total: 1,497,828,328 positions',
        },
        {
          endgame: 'K + R + R vs K + Q',
          white: 'KRR',
          black: 'kq',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '527,037,532 positions<br>177,942,064 white wins<br>194,328,836 draws<br>154,766,632 black wins<br>Mirror (colors swapped): 527,037,532 positions, result reversed<br>Total: 1,054,075,064 positions',
        },
        {
          endgame: 'K + R + R vs K + R',
          white: 'KRR',
          black: 'kr',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '580,655,712 positions<br>468,406,156 white wins<br>110,777,252 draws<br>1,472,304 black wins<br>Mirror (colors swapped): 580,655,712 positions, result reversed<br>Total: 1,161,311,424 positions',
        },
        {
          endgame: 'K + R + R vs K + B',
          white: 'KRR',
          black: 'kb',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '610,686,916 positions<br>529,037,232 white wins<br>81,649,684 draws<br>0 black wins<br>Mirror (colors swapped): 610,686,916 positions, result reversed<br>Total: 1,221,373,832 positions',
        },
        {
          endgame: 'K + R + R vs K + N',
          white: 'KRR',
          black: 'kn',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '630,545,256 positions<br>573,535,264 white wins<br>57,008,160 draws<br>1,832 black wins<br>Mirror (colors swapped): 630,545,256 positions, result reversed<br>Total: 1,261,090,512 positions',
        },
        {
          endgame: 'K + R + R vs K + P',
          white: 'KRR',
          black: 'kp',
          status: 'pending',
          result: 'White wins',
          rule: '',
          coverage:
            '490,390,160 positions<br>470,302,760 white wins<br>17,072,442 draws<br>3,014,958 black wins<br>Mirror (colors swapped): 490,390,160 positions, result reversed<br>Total: 980,780,320 positions',
        },
        {
          endgame: 'K + R + B vs K + Q',
          white: 'KRB',
          black: 'kq',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,113,712,096 positions<br>237,557,976 white wins<br>412,062,016 draws<br>464,092,104 black wins<br>Mirror (colors swapped): 1,113,712,096 positions, result reversed<br>Total: 2,227,424,192 positions',
        },
        {
          endgame: 'K + R + B vs K + R',
          white: 'KRB',
          black: 'kr',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,220,948,456 positions<br>267,442,348 white wins<br>947,696,348 draws<br>5,809,760 black wins<br>Mirror (colors swapped): 1,220,948,456 positions, result reversed<br>Total: 2,441,896,912 positions',
        },
        {
          endgame: 'K + R + B vs K + B',
          white: 'KRB',
          black: 'kb',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,281,010,864 positions<br>1,048,967,920 white wins<br>232,023,584 draws<br>19,360 black wins<br>Mirror (colors swapped): 1,281,010,864 positions, result reversed<br>Total: 2,562,021,728 positions',
        },
        {
          endgame: 'K + R + B vs K + N',
          white: 'KRB',
          black: 'kn',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,320,727,544 positions<br>1,133,858,140 white wins<br>186,864,756 draws<br>4,648 black wins<br>Mirror (colors swapped): 1,320,727,544 positions, result reversed<br>Total: 2,641,455,088 positions',
        },
        {
          endgame: 'K + R + B vs K + P',
          white: 'KRB',
          black: 'kp',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,025,542,664 positions<br>904,938,472 white wins<br>106,008,692 draws<br>14,595,500 black wins<br>Mirror (colors swapped): 1,025,542,664 positions, result reversed<br>Total: 2,051,085,328 positions',
        },
        {
          endgame: 'K + R + N vs K + Q',
          white: 'KRN',
          black: 'kq',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,144,447,688 positions<br>223,881,768 white wins<br>353,907,780 draws<br>566,658,140 black wins<br>Mirror (colors swapped): 1,144,447,688 positions, result reversed<br>Total: 2,288,895,376 positions',
        },
        {
          endgame: 'K + R + N vs K + R',
          white: 'KRN',
          black: 'kr',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,251,684,048 positions<br>240,691,704 white wins<br>989,913,788 draws<br>21,078,556 black wins<br>Mirror (colors swapped): 1,251,684,048 positions, result reversed<br>Total: 2,503,368,096 positions',
        },
        {
          endgame: 'K + R + N vs K + B',
          white: 'KRN',
          black: 'kb',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,311,746,456 positions<br>1,067,501,336 white wins<br>244,244,080 draws<br>1,040 black wins<br>Mirror (colors swapped): 1,311,746,456 positions, result reversed<br>Total: 2,623,492,912 positions',
        },
        {
          endgame: 'K + R + N vs K + N',
          white: 'KRN',
          black: 'kn',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,351,463,136 positions<br>1,160,064,952 white wins<br>191,393,632 draws<br>4,552 black wins<br>Mirror (colors swapped): 1,351,463,136 positions, result reversed<br>Total: 2,702,926,272 positions',
        },
        {
          endgame: 'K + R + N vs K + P',
          white: 'KRN',
          black: 'kp',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,048,192,024 positions<br>912,040,354 white wins<br>109,116,046 draws<br>27,035,624 black wins<br>Mirror (colors swapped): 1,048,192,024 positions, result reversed<br>Total: 2,096,384,048 positions',
        },
        {
          endgame: 'K + R + P vs K + Q',
          white: 'KRP',
          black: 'kq',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '887,030,700 positions<br>187,195,698 white wins<br>85,676,504 draws<br>614,158,498 black wins<br>Mirror (colors swapped): 887,030,700 positions, result reversed<br>Total: 1,774,061,400 positions',
        },
        {
          endgame: 'K + R + P vs K + R',
          white: 'KRP',
          black: 'kr',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '966,704,936 positions<br>442,473,998 white wins<br>423,911,044 draws<br>100,319,894 black wins<br>Mirror (colors swapped): 966,704,936 positions, result reversed<br>Total: 1,933,409,872 positions',
        },
        {
          endgame: 'K + R + P vs K + B',
          white: 'KRP',
          black: 'kb',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,011,902,992 positions<br>820,194,920 white wins<br>191,698,396 draws<br>9,676 black wins<br>Mirror (colors swapped): 1,011,902,992 positions, result reversed<br>Total: 2,023,805,984 positions',
        },
        {
          endgame: 'K + R + P vs K + N',
          white: 'KRP',
          black: 'kn',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,041,121,308 positions<br>889,708,210 white wins<br>151,408,286 draws<br>4,812 black wins<br>Mirror (colors swapped): 1,041,121,308 positions, result reversed<br>Total: 2,082,242,616 positions',
        },
        {
          endgame: 'K + R + P vs K + P',
          white: 'KRP',
          black: 'kp',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '806,856,106 positions (4,552,202 with en passant)<br>730,388,106 white wins<br>30,767,730 draws<br>45,700,270 black wins<br>Mirror (colors swapped): 806,856,106 positions, result reversed<br>Total: 1,613,712,212 positions',
        },
        {
          endgame: 'K + B + B vs K + Q',
          white: 'KBB',
          black: 'kq',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '579,760,028 positions<br>48,724,736 white wins<br>69,729,124 draws<br>461,306,168 black wins<br>Mirror (colors swapped): 579,760,028 positions, result reversed<br>Total: 1,159,520,056 positions',
        },
        {
          endgame: 'K + B + B vs K + R',
          white: 'KBB',
          black: 'kr',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '633,378,208 positions<br>55,627,584 white wins<br>573,383,668 draws<br>4,366,956 black wins<br>Mirror (colors swapped): 633,378,208 positions, result reversed<br>Total: 1,266,756,416 positions',
        },
        {
          endgame: 'K + B + B vs K + B',
          white: 'KBB',
          black: 'kb',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '663,409,412 positions<br>52,909,016 white wins<br>610,470,864 draws<br>29,532 black wins<br>Mirror (colors swapped): 663,409,412 positions, result reversed<br>Total: 1,326,818,824 positions',
        },
        {
          endgame: 'K + B + B vs K + N',
          white: 'KBB',
          black: 'kn',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '683,267,752 positions<br>275,600,248 white wins<br>407,665,376 draws<br>2,128 black wins<br>Mirror (colors swapped): 683,267,752 positions, result reversed<br>Total: 1,366,535,504 positions',
        },
        {
          endgame: 'K + B + B vs K + P',
          white: 'KBB',
          black: 'kp',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '530,117,452 positions<br>214,013,670 white wins<br>277,938,476 draws<br>38,165,306 black wins<br>Mirror (colors swapped): 530,117,452 positions, result reversed<br>Total: 1,060,234,904 positions',
        },
        {
          endgame: 'K + B + N vs K + Q',
          white: 'KBN',
          black: 'kq',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,199,873,136 positions<br>167,359,524 white wins<br>51,473,672 draws<br>981,039,940 black wins<br>Mirror (colors swapped): 1,199,873,136 positions, result reversed<br>Total: 2,399,746,272 positions',
        },
        {
          endgame: 'K + B + N vs K + R',
          white: 'KBN',
          black: 'kr',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,307,109,496 positions<br>180,584,580 white wins<br>1,100,948,672 draws<br>25,576,244 black wins<br>Mirror (colors swapped): 1,307,109,496 positions, result reversed<br>Total: 2,614,218,992 positions',
        },
        {
          endgame: 'K + B + N vs K + B',
          white: 'KBN',
          black: 'kb',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,367,171,904 positions<br>176,118,364 white wins<br>1,191,027,308 draws<br>26,232 black wins<br>Mirror (colors swapped): 1,367,171,904 positions, result reversed<br>Total: 2,734,343,808 positions',
        },
        {
          endgame: 'K + B + N vs K + N',
          white: 'KBN',
          black: 'kn',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,406,888,584 positions<br>239,247,420 white wins<br>1,167,636,068 draws<br>5,096 black wins<br>Mirror (colors swapped): 1,406,888,584 positions, result reversed<br>Total: 2,813,777,168 positions',
        },
        {
          endgame: 'K + B + N vs K + P',
          white: 'KBN',
          black: 'kp',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,089,945,392 positions<br>822,493,016 white wins<br>164,223,618 draws<br>103,228,758 black wins<br>Mirror (colors swapped): 1,089,945,392 positions, result reversed<br>Total: 2,179,890,784 positions',
        },
        {
          endgame: 'K + B + P vs K + Q',
          white: 'KBP',
          black: 'kq',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '930,195,230 positions<br>112,300,698 white wins<br>71,297,936 draws<br>746,596,596 black wins<br>Mirror (colors swapped): 930,195,230 positions, result reversed<br>Total: 1,860,390,460 positions',
        },
        {
          endgame: 'K + B + P vs K + R',
          white: 'KBP',
          black: 'kr',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,009,869,466 positions<br>177,831,738 white wins<br>708,079,358 draws<br>123,958,370 black wins<br>Mirror (colors swapped): 1,009,869,466 positions, result reversed<br>Total: 2,019,738,932 positions',
        },
        {
          endgame: 'K + B + P vs K + B',
          white: 'KBP',
          black: 'kb',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,055,067,522 positions<br>284,738,750 white wins<br>770,279,176 draws<br>49,596 black wins<br>Mirror (colors swapped): 1,055,067,522 positions, result reversed<br>Total: 2,110,135,044 positions',
        },
        {
          endgame: 'K + B + P vs K + N',
          white: 'KBP',
          black: 'kn',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,084,285,838 positions<br>446,558,042 white wins<br>637,717,648 draws<br>10,148 black wins<br>Mirror (colors swapped): 1,084,285,838 positions, result reversed<br>Total: 2,168,571,676 positions',
        },
        {
          endgame: 'K + B + P vs K + P',
          white: 'KBP',
          black: 'kp',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '839,467,794 positions (4,766,844 with en passant)<br>603,310,334 white wins<br>145,497,580 draws<br>90,659,880 black wins<br>Mirror (colors swapped): 839,467,794 positions, result reversed<br>Total: 1,678,935,588 positions',
        },
        {
          endgame: 'K + N + N vs K + Q',
          white: 'KNN',
          black: 'kq',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '617,529,076 positions<br>22,816 white wins<br>163,973,616 draws<br>453,532,644 black wins<br>Mirror (colors swapped): 617,529,076 positions, result reversed<br>Total: 1,235,058,152 positions',
        },
        {
          endgame: 'K + N + N vs K + R',
          white: 'KNN',
          black: 'kr',
          status: 'pending',
          result: 'Draw',
          rule: '',
          coverage:
            '671,147,256 positions<br>37,848 white wins<br>649,432,044 draws<br>21,677,364 black wins<br>Mirror (colors swapped): 671,147,256 positions, result reversed<br>Total: 1,342,294,512 positions',
        },
        {
          endgame: 'K + N + N vs K + B',
          white: 'KNN',
          black: 'kb',
          status: 'pending',
          result: 'Draw',
          rule: '',
          coverage:
            '701,178,460 positions<br>84,424 white wins<br>701,092,756 draws<br>1,280 black wins<br>Mirror (colors swapped): 701,178,460 positions, result reversed<br>Total: 1,402,356,920 positions',
        },
        {
          endgame: 'K + N + N vs K + N',
          white: 'KNN',
          black: 'kn',
          status: 'pending',
          result: 'Draw',
          rule: '',
          coverage:
            '721,036,800 positions<br>313,752 white wins<br>720,720,256 draws<br>2,792 black wins<br>Mirror (colors swapped): 721,036,800 positions, result reversed<br>Total: 1,442,073,600 positions',
        },
        {
          endgame: 'K + N + N vs K + P',
          white: 'KNN',
          black: 'kp',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '557,914,624 positions<br>121,611,024 white wins<br>391,982,718 draws<br>44,320,882 black wins<br>Mirror (colors swapped): 557,914,624 positions, result reversed<br>Total: 1,115,829,248 positions',
        },
        {
          endgame: 'K + N + P vs K + Q',
          white: 'KNP',
          black: 'kq',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '959,388,312 positions<br>100,060,062 white wins<br>74,650,838 draws<br>784,677,412 black wins<br>Mirror (colors swapped): 959,388,312 positions, result reversed<br>Total: 1,918,776,624 positions',
        },
        {
          endgame: 'K + N + P vs K + R',
          white: 'KNP',
          black: 'kr',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,039,062,548 positions<br>157,230,172 white wins<br>716,444,946 draws<br>165,387,430 black wins<br>Mirror (colors swapped): 1,039,062,548 positions, result reversed<br>Total: 2,078,125,096 positions',
        },
        {
          endgame: 'K + N + P vs K + B',
          white: 'KNP',
          black: 'kb',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,084,260,604 positions<br>276,946,506 white wins<br>807,285,590 draws<br>28,508 black wins<br>Mirror (colors swapped): 1,084,260,604 positions, result reversed<br>Total: 2,168,521,208 positions',
        },
        {
          endgame: 'K + N + P vs K + N',
          white: 'KNP',
          black: 'kn',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '1,113,478,920 positions<br>398,629,746 white wins<br>714,832,424 draws<br>16,750 black wins<br>Mirror (colors swapped): 1,113,478,920 positions, result reversed<br>Total: 2,226,957,840 positions',
        },
        {
          endgame: 'K + N + P vs K + P',
          white: 'KNP',
          black: 'kp',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '860,925,974 positions (4,875,898 with en passant)<br>550,017,084 white wins<br>179,917,494 draws<br>130,991,396 black wins<br>Mirror (colors swapped): 860,925,974 positions, result reversed<br>Total: 1,721,851,948 positions',
        },
        {
          endgame: 'K + P + P vs K + Q',
          white: 'KPP',
          black: 'kq',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '370,473,528 positions<br>34,832,442 white wins<br>29,704,666 draws<br>305,936,420 black wins<br>Mirror (colors swapped): 370,473,528 positions, result reversed<br>Total: 740,947,056 positions',
        },
        {
          endgame: 'K + P + P vs K + R',
          white: 'KPP',
          black: 'kr',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '399,903,920 positions<br>88,840,392 white wins<br>76,778,288 draws<br>234,285,240 black wins<br>Mirror (colors swapped): 399,903,920 positions, result reversed<br>Total: 799,807,840 positions',
        },
        {
          endgame: 'K + P + P vs K + B',
          white: 'KPP',
          black: 'kb',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '416,854,768 positions<br>167,157,362 white wins<br>249,672,858 draws<br>24,548 black wins<br>Mirror (colors swapped): 416,854,768 positions, result reversed<br>Total: 833,709,536 positions',
        },
        {
          endgame: 'K + P + P vs K + N',
          white: 'KPP',
          black: 'kn',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '427,535,504 positions<br>219,470,548 white wins<br>208,018,820 draws<br>46,136 black wins<br>Mirror (colors swapped): 427,535,504 positions, result reversed<br>Total: 855,071,008 positions',
        },
        {
          endgame: 'K + P + P vs K + P',
          examples: ['8/8/3k4/P4p2/3K1P2/8/8/8 w - - 0 1'],
          white: 'KPP',
          black: 'kp',
          status: 'pending',
          result: 'Depends',
          rule: '',
          coverage:
            '330,182,780 positions (3,657,860 with en passant)<br>214,590,816 white wins<br>48,673,220 draws<br>66,918,744 black wins<br>Mirror (colors swapped): 330,182,780 positions, result reversed<br>Total: 660,365,560 positions',
        },
      ],
    },
    {
      level: '6 pieces',
      collapsed: true,
      items: [],
    },
    {
      level: '7 pieces',
      collapsed: true,
      items: [],
    },
  ],
}

export default LOG
