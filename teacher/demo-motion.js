// Demonstrations replay legal moves from the course positions. Lesson 4 compares two independent boards.
export const demoMotion = {
  "1": {
    "title": "車沿直線找落點",
    "frames": [
      {
        "fen": "7k/8/8/8/8/8/3R4/K7 w - - 0 1",
        "caption": "白車在 d2。同一欄的 d6 能到嗎？先沿著路看一遍。",
        "marks": [
          "d2",
          "d6"
        ]
      },
      {
        "fen": "7k/8/3R4/8/8/8/8/K7 b - - 1 1",
        "from": "d2",
        "to": "d6",
        "caption": "沿 d 欄確認中途都是空格，車就能走到 d6。"
      }
    ]
  },
  "2": {
    "title": "馬跳過旁邊的兵",
    "frames": [
      {
        "fen": "7k/8/8/8/3NPP2/8/8/7K w - - 0 1",
        "caption": "白馬在 d4，先找相隔兩欄、一列的 f5。",
        "marks": [
          "d4",
          "f5"
        ]
      },
      {
        "fen": "7k/8/8/5N2/4PP2/8/8/7K b - - 1 1",
        "from": "d4",
        "to": "f5",
        "caption": "馬直接跳到 f5，旁邊的白兵留在原位。"
      }
    ]
  },
  "3": {
    "title": "用主教擋住將軍",
    "frames": [
      {
        "fen": "4r2k/8/8/8/8/8/4K3/2B5 w - - 0 1",
        "caption": "黑車沿 e 欄攻擊白王。找一枚能擋在中間的棋。",
        "marks": [
          "e8",
          "e2"
        ]
      },
      {
        "fen": "4r2k/8/8/8/8/4B3/4K3/8 b - - 1 1",
        "from": "c1",
        "to": "e3",
        "caption": "白主教到 e3，把黑車到白王的路線擋住。"
      }
    ]
  },
  "4": {
    "title": "比較逼和與將死",
    "frames": [
      {
        "fen": "7k/5K2/6Q1/8/8/8/8/8 b - - 0 1",
        "caption": "局面甲。黑王沒有被將軍，卻一步都不能走，結果是逼和。",
        "marks": [
          "h8"
        ]
      },
      {
        "fen": "7k/6Q1/5K2/8/8/8/8/8 b - - 0 1",
        "caption": "局面乙。白皇后正在將軍，黑王沒有解法，結果是將死。",
        "marks": [
          "g7",
          "h8"
        ]
      }
    ]
  },
  "5": {
    "title": "王車易位一起走",
    "frames": [
      {
        "fen": "k7/8/8/8/8/8/8/4K2R w K - 0 1",
        "caption": "王在 e1、車在 h1，這個局面符合短易位條件。",
        "marks": [
          "e1",
          "h1"
        ]
      },
      {
        "fen": "k7/8/8/8/8/8/8/5RK1 b - - 1 1",
        "from": "e1",
        "to": "g1",
        "caption": "王走到 g1，車同一步移到 f1。",
        "marks": [
          "g1",
          "f1"
        ]
      }
    ]
  },
  "6": {
    "title": "一步同時攻擊王和車",
    "frames": [
      {
        "fen": "5k2/2r5/8/8/3N4/8/8/K7 w - - 0 1",
        "caption": "觀察 f8 的黑王和 c7 的黑車，找白馬能同時攻擊這兩格的落點。",
        "marks": [
          "f8",
          "c7"
        ]
      },
      {
        "fen": "5k2/2r5/4N3/8/8/8/8/K7 b - - 1 1",
        "from": "d4",
        "to": "e6",
        "caption": "白馬落到 e6，同時攻擊黑王與黑車。",
        "marks": [
          "f8",
          "c7"
        ]
      }
    ]
  },
  "7": {
    "title": "王靠近再將死",
    "frames": [
      {
        "fen": "7k/8/8/4K1Q1/8/8/8/8 w - - 0 1",
        "caption": "白皇后限制了黑王的空間，白王再靠近一步。",
        "marks": [
          "e5",
          "h8"
        ]
      },
      {
        "fen": "7k/8/5K2/6Q1/8/8/8/8 b - - 1 1",
        "from": "e5",
        "to": "f6",
        "caption": "白王到 f6，準備保護 g7。",
        "marks": [
          "g7"
        ]
      },
      {
        "fen": "8/7k/5K2/6Q1/8/8/8/8 w - - 2 2",
        "from": "h8",
        "to": "h7",
        "caption": "黑王退到 h7，輪到白方。"
      },
      {
        "fen": "8/6Qk/5K2/8/8/8/8/8 b - - 3 2",
        "from": "g5",
        "to": "g7",
        "caption": "白皇后到 g7 將死，白王守著皇后的落點。",
        "marks": [
          "f6",
          "h7"
        ]
      }
    ]
  },
  "8": {
    "title": "回看開局的兩步",
    "frames": [
      {
        "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        "caption": "從起始盤面開始，白方先走。"
      },
      {
        "fen": "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1",
        "from": "e2",
        "to": "e4",
        "caption": "白兵前進到 e4，換黑方走。"
      },
      {
        "fen": "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
        "from": "e7",
        "to": "e5",
        "caption": "黑兵到 e5。按上一步，可以回看黑方走之前的盤面。"
      }
    ]
  }
};
