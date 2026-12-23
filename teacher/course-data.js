// Generated from the public site by scripts/sync-course.mjs.
export const course = {
  "lessons": [
    {
      "number": 1,
      "title": "棋盤送貨員",
      "topic": "車、主教、皇后",
      "intro": "先走車的橫直線，再走主教的斜線。皇后兩種方向都能走。",
      "exercises": [
        "1A",
        "1B",
        "1C"
      ]
    },
    {
      "number": 2,
      "title": "跳馬和三兵渡河",
      "topic": "王、馬、兵",
      "intro": "先練王走一格。馬用「兩格再轉一格」找落點，最後玩三兵渡河和課末小題。",
      "exercises": [
        "2A",
        "2B",
        "2C",
        "2D",
        "2E",
        "2F",
        "2G",
        "2H",
        "2I"
      ]
    },
    {
      "number": 3,
      "title": "救王小隊",
      "topic": "將軍和救王",
      "intro": "先找出誰在將軍，再想能不能移王、吃掉攻擊的棋子，或擋住攻擊線。",
      "exercises": [
        "3A",
        "3B",
        "3C"
      ]
    },
    {
      "number": 4,
      "title": "將死和逼和",
      "topic": "一盤棋怎麼結束",
      "intro": "先看王有沒有被將軍，再看輪到的一方還有沒有棋能走。",
      "exercises": [
        "4A",
        "4B",
        "4C"
      ]
    },
    {
      "number": 5,
      "title": "特殊走法與第一盤",
      "topic": "易位、升變、開局",
      "intro": "實作易位和升變，用小題查吃過路兵。開局先看看哪一步能影響中心。",
      "exercises": [
        "5A",
        "5B",
        "5C",
        "5D"
      ]
    },
    {
      "number": 6,
      "title": "先看威脅再找馬叉",
      "topic": "一步攻擊兩枚棋",
      "intro": "先看對手在攻擊誰，再找一步能同時攻擊兩枚棋的馬叉。",
      "exercises": [
        "6W",
        "6A",
        "6B"
      ]
    },
    {
      "number": 7,
      "title": "王和皇后收尾",
      "topic": "三子殘局",
      "intro": "皇后把對方國王的房間變小，自己的王靠近支援。每一步都留意逼和。",
      "exercises": [
        "7A",
        "7B"
      ]
    },
    {
      "number": 8,
      "title": "對弈和復盤",
      "topic": "自己下棋和回看",
      "intro": "兩人共用棋盤，從標準盤面對弈。再挑一步回看，說出當時為什麼選那一步。",
      "exercises": [
        "8A"
      ]
    }
  ],
  "exercises": [
    {
      "id": "1A",
      "title": "車的送貨路線",
      "fen": "7k/8/8/8/8/8/3R4/K7 w - - 0 1",
      "focus": "d6",
      "answer": "d2 到 d6",
      "explain": "送到了。白車沿著 d 欄走到 d6。"
    },
    {
      "id": "1B",
      "title": "主教的斜線捷徑",
      "fen": "7k/8/8/8/8/8/4p3/KB2R3 w - - 0 1",
      "focus": "e4",
      "answer": "b1 到 e4",
      "explain": "送到了。白主教沿斜線走到 e4，避開擋路的黑兵。"
    },
    {
      "id": "1C",
      "title": "皇后走斜線",
      "fen": "7k/8/8/8/8/8/2Q1P3/K7 w - - 0 1",
      "focus": "f5",
      "answer": "c2 到 f5",
      "explain": "送到了。皇后沿斜線從 c2 走到 f5。"
    },
    {
      "id": "2A",
      "title": "王的安全格",
      "fen": "5r1k/8/8/8/8/8/4K3/8 w - - 0 1",
      "focus": "d3",
      "answer": "e2 到 d3",
      "explain": "d3 是安全的相鄰格。f3 在黑車的攻擊線上。"
    },
    {
      "id": "2B",
      "title": "中央的馬有幾個落點",
      "fen": "7k/8/8/8/3N4/8/8/7K w - - 0 1",
      "focus": "d4",
      "answer": "b3、b5、c2、c6、e2、e6、f3、f5",
      "explain": "找齊了。中央這匹馬有八個落點。"
    },
    {
      "id": "2C",
      "title": "角落還能跳到哪裡",
      "fen": "7k/8/8/8/8/8/8/N6K w - - 0 1",
      "focus": "a1",
      "answer": "b3、c2",
      "explain": "角落的馬可以跳到 b3 或 c2。"
    },
    {
      "id": "2D",
      "title": "跳過障礙",
      "fen": "7k/8/8/8/3NPP2/8/8/7K w - - 0 1",
      "focus": "f5",
      "answer": "d4 到 f5",
      "explain": "馬跳過障礙，直接從 d4 落到 f5。"
    },
    {
      "id": "2E",
      "title": "馬的落點能不能去",
      "fen": "7k/8/8/5P2/3NP3/5p2/8/7K w - - 0 1",
      "focus": "d4",
      "answer": "d4 到 f3",
      "explain": "馬吃掉 f3 的黑兵。f5 上有自己的兵，所以不能落在那裡。"
    },
    {
      "id": "2F",
      "title": "兵的第一步",
      "fen": "7k/8/8/8/8/8/4P3/K7 w - - 0 1",
      "focus": "e4",
      "answer": "e2 到 e4",
      "explain": "白兵沿 e 欄從 e2 走到了 e4。"
    },
    {
      "id": "2G",
      "title": "兵的斜吃",
      "fen": "7k/8/8/4p3/3P4/8/8/K7 w - - 0 1",
      "focus": "d4",
      "answer": "d4 到 e5",
      "explain": "白兵從 d4 斜走到 e5，吃掉了黑兵。"
    },
    {
      "id": "2H",
      "title": "王和皇后在哪一格",
      "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      "answer": "d1、e1",
      "explain": "白皇后在 d1，白王在 e1。輪到白方先走。"
    },
    {
      "id": "2I",
      "title": "馬的課末小題",
      "fen": "7k/8/8/8/8/P7/3p4/1N5K w - - 0 1",
      "focus": "b1",
      "answer": "c3、d2",
      "explain": "c3 是空格，d2 可以吃黑兵。a3 是自己的兵。"
    },
    {
      "id": "3A",
      "title": "擋住將軍",
      "fen": "4r2k/8/8/8/8/8/4K3/2B5 w - - 0 1",
      "focus": "c1",
      "answer": "c1 到 e3",
      "explain": "白主教擋住黑車，王解圍了。"
    },
    {
      "id": "3B",
      "title": "吃掉黑車",
      "fen": "7k/8/8/7b/8/8/1R2r3/4K3 w - - 0 1",
      "focus": "b2",
      "answer": "b2 到 e2",
      "explain": "白車吃掉了將軍的棋子，白王安全了。"
    },
    {
      "id": "3C",
      "title": "躲開馬的將軍",
      "fen": "7k/8/8/8/5n2/8/4K3/8 w - - 0 1",
      "answer": "e2 到 e3；e2 到 f3；e2 到 f2；e2 到 f1；e2 到 e1；e2 到 d1；e2 到 d2",
      "explain": "白王安全了。遇到馬的將軍，可以移王或吃掉馬。"
    },
    {
      "id": "4A",
      "title": "一步將死",
      "fen": "7k/8/5KQ1/8/8/8/8/8 w - - 0 1",
      "focus": "g6",
      "answer": "g6 到 g7",
      "explain": "將死。皇后攻擊黑王，白王守著皇后的落點。"
    },
    {
      "id": "4B",
      "title": "這一局怎麼結束",
      "fen": "7k/5K2/6Q1/8/8/8/8/8 b - - 0 1",
      "answer": "逼和",
      "explain": "是逼和，平手。黑王沒有被將軍，可是輪到黑方，一步都不能走。"
    },
    {
      "id": "4C",
      "title": "換一個局面再判斷",
      "fen": "7k/6Q1/5K2/8/8/8/8/8 b - - 0 1",
      "answer": "將死",
      "explain": "是將死，白方贏。這一次黑王正被將軍，而且逃不掉。"
    },
    {
      "id": "5A",
      "title": "王車易位",
      "fen": "k7/8/8/8/8/8/8/4K2R w K - 0 1",
      "focus": "e1",
      "answer": "e1 到 g1",
      "explain": "王走兩格到 g1，車也到 f1。這兩個動作算同一步。"
    },
    {
      "id": "5B",
      "title": "兵升變成皇后",
      "fen": "7k/P7/8/8/8/8/8/7K w - - 0 1",
      "focus": "a7",
      "answer": "a7 到 a8，升成皇后",
      "explain": "白兵升成了皇后，升變在落地的這一步完成。"
    },
    {
      "id": "5C",
      "title": "吃過路兵",
      "fen": "7k/8/8/3pP3/8/8/8/7K w - d6 0 2",
      "focus": "e5",
      "answer": "e5 到 d6",
      "explain": "白兵落到 d6，原本在 d5 的黑兵被吃掉了。"
    },
    {
      "id": "5D",
      "title": "開局把馬帶出來",
      "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      "focus": "g1",
      "answer": "g1 到 f3",
      "explain": "馬到了 f3，現在攻擊 d4 和 e5。這就是讓棋子影響中心的一種方式。"
    },
    {
      "id": "6W",
      "title": "先看黑車的威脅",
      "fen": "6k1/2r5/8/8/8/2B4N/8/K7 w - - 0 1",
      "answer": "c3",
      "explain": "黑車正在攻擊 c3 的白主教。先看威脅，再想自己的下一步。"
    },
    {
      "id": "6A",
      "title": "第一個馬叉",
      "fen": "5k2/2r5/8/8/3N4/8/8/K7 w - - 0 1",
      "focus": "d4",
      "answer": "d4 到 e6",
      "explain": "馬叉成功。e6 的白馬同時攻擊 f8 的王和 c7 的車。"
    },
    {
      "id": "6B",
      "title": "吃子再馬叉",
      "fen": "8/5r1k/8/6p1/8/5N2/8/K7 w - - 0 1",
      "focus": "f3",
      "answer": "f3 到 g5",
      "explain": "馬吃掉 g5 的黑兵，同時攻擊 h7 的王和 f7 的車。"
    },
    {
      "id": "7A",
      "title": "王靠近再將死",
      "fen": "7k/8/8/4K1Q1/8/8/8/8 w - - 0 1",
      "focus": "e5",
      "answer": "白方 e5 到 f6，黑方 h8 到 h7，白方 g5 到 g7",
      "explain": "將死。皇后攻擊黑王，白王守著 g7，兩枚棋合力收尾。"
    },
    {
      "id": "7B",
      "title": "留一個格子給黑王",
      "fen": "7k/5K2/8/8/5Q2/8/8/8 w - - 0 1",
      "focus": "f4",
      "answer": "f4 到 g4",
      "explain": "皇后到 g4，黑王還能走到 h7，這局可以繼續。"
    },
    {
      "id": "8A",
      "title": "雙人對弈棋盤",
      "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      "answer": ""
    }
  ]
};
