export const stories = [
  {
    id: 1,
    title: "棋盤從哪裡來",
    lessons: [1],
    talk: "棋的早期形式通常追溯到約六世紀的印度，後來進入波斯，在伊斯蘭世界流傳，再傳到歐洲。不同地方的棋手也替棋子換了名字、造型和走法。",
    activity: "把「印度、波斯、歐洲」三張地名卡排一排，請孩子猜哪種棋子換了身份，再出示故事 02。",
    sources: [
      { label: "大都會藝術博物館《The Art of Chess》", url: "https://www.metmuseum.org/ja/-/media/files/learn/family%20map%20and%20guides/the%20art%20of%20chess.pdf" },
    ],
  },
  {
    id: 2,
    title: "主教以前是一頭象",
    lessons: [1],
    talk: "在一些古棋規裡，今天主教的位置是一頭象。象斜跳到第二格，可以越過正中間那格。現代主教則可以走較長的斜線，沿路的格都要暢通。",
    activity: "從 c1 到 e3，在 d2 放一個棋子。兩人輪流表演古象和現代主教，再換另一條斜線。",
    sources: [
      { label: "Digital Ludeme Project 規則史料", url: "https://ludii.games/data.php?gameId=1278" },
      { label: "大都會藝術博物館棋子專文", url: "https://www.metmuseum.org/exhibitions/listings/2011/the-game-of-kings-medieval-ivory-chessmen-from-the-isle-of-lewis/exhibition-blog/game-of-kings/blog/all-aboard" },
      { label: "FIDE 棋規第 3 條", url: "https://handbook.fide.com/chapter/E012023" },
    ],
  },
  {
    id: 3,
    title: "皇后怎麼從一小步走到滿盤",
    lessons: [1],
    talk: "早期棋盤上王身旁是軍師。歐洲中世紀的皇后通常斜走一格。十五世紀末，皇后和主教都獲得長線走法。現代皇后能合用車的橫直和主教的斜線，活動範圍大了很多。把這次改動與伊莎貝拉女王連在一起，是後來的一種推測。",
    activity: "把皇后放在空盤 e4。先畫四個斜鄰格，再把八條線都畫出來，一起核對現代皇后的 27 個落點。",
    sources: [
      { label: "大都會藝術博物館棋子專文", url: "https://www.metmuseum.org/exhibitions/listings/2011/the-game-of-kings-medieval-ivory-chessmen-from-the-isle-of-lewis/exhibition-blog/game-of-kings/blog/all-aboard" },
      { label: "美國西洋棋協會皇后與主教規則史", url: "https://new.uschess.org/news/evolution-modern-chess-rules-enter-queen-and-bishop" },
      { label: "FIDE 棋規第 3 條", url: "https://handbook.fide.com/chapter/E012023" },
    ],
  },
  {
    id: 4,
    title: "有一枚車正在咬盾牌",
    lessons: [1,3],
    talk: "蘇格蘭國家博物館有一枚十二世紀末的路易斯棋子。它戴頭盔、拿著劍，還咬著盾牌。這枚守衛在那副棋裡擔任今天的車，材質是海象牙。",
    activity: "先看館藏照片猜它站在哪裡，再把它放在起始棋盤的角落。",
    sources: [
      { label: "蘇格蘭國家博物館館藏", url: "https://www.nms.ac.uk/collections/search/object?entry=21739" },
    ],
  },
  {
    id: 5,
    title: "大家如今都認得的棋子",
    lessons: [1],
    talk: "史丹頓式棋子在 1849 年登記設計。這種棋組後來廣泛用於比賽，用不同輪廓區分棋子，讓棋手容易讀出盤面。",
    activity: "給三種造型的照片和實物，請孩子先找出車、馬和主教，再指出自己靠哪個特徵認出來。",
    sources: [
      { label: "世界西洋棋名人堂展覽", url: "https://worldchesshof.org/program/the-staunton-standard-evolution-of-the-modern-chess-set/" },
    ],
  },
  {
    id: 6,
    title: "還沒五歲就抓到馬走錯",
    lessons: [2],
    talk: "古巴棋手卡帕布蘭卡在自傳裡回憶，他還沒滿五歲時，看見爸爸把馬從一個白格走到另一個白格。他觀察了幾天，就發現那一步有問題。",
    activity: "黑王 h8、白王 h1、白馬 d4。比較 e5、e4、f5。先查顏色，再比 L 形，確認只有 f5 是合法的馬步。",
    sources: [
      { label: "卡帕布蘭卡《My Chess Career》第一章", url: "https://en.wikisource.org/wiki/My_Chess_Career/Chapter_1" },
      { label: "FIDE 棋規第 3 條", url: "https://handbook.fide.com/chapter/E012023" },
    ],
  },
  {
    id: 7,
    title: "歐拉請馬走遍棋盤",
    lessons: [2,6],
    talk: "數學家歐拉研究讓馬每格只到訪一次的路線。這篇研究在 1759 年提出，1766 年出版。馬每次還是照平常的 L 形移動。",
    activity: "先挑戰 b1 起跳，連走三步且每次去新格。請同伴用小圓片把經過的格留下來。",
    sources: [
      { label: "Euler Archive 原文與英譯", url: "https://scholarlycommons.pacific.edu/euler-works/309/" },
    ],
  },
  {
    id: 8,
    title: "七百多年前的人也會畫棋圖",
    lessons: [7],
    talk: "卡斯提亞國王阿方索十世推動編成一本收錄棋類、骰子、盤類遊戲的手稿。書在 1283 年於塞維亞完成，現在可以看見書裡的棋桌與盤面插圖。",
    activity: "先看圖找出坐在棋桌旁的人，再讓孩子把自己留下逃生格的局面畫給下一組重擺。",
    sources: [
      { label: "埃斯科里亞爾皇家圖書館館藏", url: "https://rbme.patrimonionacional.es/s/rbme-expo/page/cod15" },
    ],
  },
  {
    id: 9,
    title: "印刷書留下了現代西洋棋的早期樣子",
    lessons: [7],
    talk: "Lucena 的棋書約在十五世紀末印行。西班牙國家圖書館指出，書中留下現代棋子起始排法的早期印刷棋圖。五百多年後，我們仍能用圖重擺棋。",
    activity: "同桌只給起始棋圖，請另一人重擺兩王一后並標記輪到哪一方，再交換。",
    sources: [
      { label: "美國國會圖書館 Lucena 原書", url: "https://www.loc.gov/item/49030823/" },
      { label: "西班牙國家圖書館書目說明", url: "https://www.bne.es/es/colecciones/incunables/incunables-espanoles/repeticion-amores-arte-ajedrez" },
    ],
  },
  {
    id: 10,
    title: "十五歲的特級大師",
    lessons: [6,8],
    talk: "茱蒂特・波爾加在 1991 年、十五歲時取得特級大師頭銜，當時刷新了費雪的最年輕紀錄。她把從小學棋與比賽的經驗收入自述棋書，讓讀者也能回顧當時的盤面。",
    activity: "請孩子挑一手自己原本看漏、後來看懂的棋，給自己的復盤卡寫一句解說。",
    sources: [
      { label: "FIDE 茱蒂特・波爾加傳記", url: "https://wom.fide.com/judit-polgar/" },
      { label: "波爾加自述棋書試閱", url: "https://www.qualitychess.co.uk/ebooks/HowIBeatFischersRecordExcerpt.pdf" },
    ],
  },
  {
    id: 11,
    title: "救王任務什麼時候結束",
    lessons: [3],
    talk: "正式西洋棋只要一方用合法走法將死對手，棋局就結束了。被將軍的一方只要還有合法一步能讓王安全，棋局就繼續。",
    activity: "一人喊將軍，另一人把「移王、吃子、擋線」卡放桌上，實際試到一個解除威脅的方法。",
    sources: [
      { label: "FIDE 棋規第 1、5 條", url: "https://handbook.fide.com/chapter/E012023" },
    ],
  },
  {
    id: 12,
    title: "以前逼和有時反而算贏",
    lessons: [4],
    talk: "英國早期曾用過「被逼和的一方勝」的規則。依今天 FIDE 棋規，輪到的一方沒有合法走法，自己的王也沒有被將軍，結果就是和棋。",
    activity: "輪到黑方。黑王放 a8、白王放 c7。白皇后分別放 b6 與 b7，請孩子先投票，再說哪個條件使結果改變。",
    sources: [
      { label: "美國西洋棋協會逼和規則史", url: "https://new.uschess.org/news/evolution-modern-chess-rules-stalemate" },
      { label: "FIDE 棋規第 1、5 條", url: "https://handbook.fide.com/chapter/E012023" },
    ],
  },
  {
    id: 13,
    title: "王車易位曾經有好幾種停法",
    lessons: [5],
    talk: "十九世紀初，義大利與德國部分地區仍有「自由易位」，王和車的停處可以在一定範圍內選擇。標準棋的易位現在有固定走法，王先移兩格，車到王剛跨過的那格。",
    activity: "白王 e1、白車 h1、黑王 a8。做完易位再歸位。加黑車 f8，圈出王會經過的受攻擊格。",
    sources: [
      { label: "美國西洋棋協會易位規則史", url: "https://new.uschess.org/news/evolution-modern-chess-rules-castling" },
      { label: "FIDE 棋規第 3 條", url: "https://handbook.fide.com/chapter/E012023" },
    ],
  },
  {
    id: 14,
    title: "兵走兩格之後的特別一手",
    lessons: [5],
    talk: "早期不同棋規對兵能走兩格及吃過路兵的做法曾有分歧。現在如果對手的兵從起點走兩格、停在你的兵旁邊，你可以在緊接的那一手，照它只走一格的方式斜吃。",
    activity: "用 5C 重演黑兵 d7 到 d5。孩子把白兵走到 d6，提起 d5 的黑兵，再重擺一次。",
    sources: [
      { label: "美國西洋棋協會吃過路兵規則史", url: "https://new.uschess.org/news/evolution-modern-chess-rules-en-passant" },
      { label: "FIDE 棋規第 3 條", url: "https://handbook.fide.com/chapter/E012023" },
    ],
  },
  {
    id: 15,
    title: "一方可以多一枚皇后",
    lessons: [5],
    talk: "兵走到底排，當場換成同色的皇后、車、主教或馬。可以選棋盤上已經有的棋種，因此原先的皇后還在時，兵仍可升成另一枚皇后。",
    activity: "每人從同一盤選一種升變，把新棋放到格子上，再指一格它現在可以攻擊的位置。",
    sources: [
      { label: "FIDE 棋規第 3 條", url: "https://handbook.fide.com/chapter/E012023" },
    ],
  },
  {
    id: 16,
    title: "棋子擺得一樣也要查輪到誰",
    lessons: [4,8],
    talk: "判斷是否重複同一局面時，要核對棋子位置、輪到誰和雙方的合法走法。正式棋規對三次重複可申請和棋、五次重複直接和棋有不同規定。",
    activity: "出示兩張棋圖，只改「白走、黑走」的小標，讓孩子先找出哪裡有差異。進階再比對易位權。",
    sources: [
      { label: "FIDE 棋規第 9 條", url: "https://handbook.fide.com/chapter/E012023" },
    ],
  },
  {
    id: 17,
    title: "下棋機器的櫃子裡有誰",
    lessons: [8],
    talk: "1770 年，一台叫作「土耳其人」的裝置讓觀眾以為機器會自己下棋。它的棋步其實由藏在櫃內的人操作，當時留下的版畫可以用來找線索。",
    activity: "看圖猜棋子怎麼移動，再請一人藏起寫有走法的小卡，由另一人照著指令走一步。",
    sources: [
      { label: "電腦歷史博物館 1789 年版畫", url: "https://www.computerhistory.org/chess/stl-431e1a07e7e40/" },
    ],
  },
  {
    id: 18,
    title: "電腦真的下贏世界冠軍",
    lessons: [8],
    talk: "IBM 的 Deep Blue 在 1997 年與當時的世界冠軍卡斯帕羅夫交手，六局總比分 3.5 比 2.5 獲勝。現在我們也可以用棋譜回頭看人和電腦怎麼選擇。",
    activity: "雙方先各選一步說理由，再看老師準備的另一手，把兩種走法都擺一次。",
    sources: [
      { label: "IBM Deep Blue 專史", url: "https://www.ibm.com/history/deep-blue" },
    ],
  },
  {
    id: 19,
    title: "每下一手可以多幾秒",
    lessons: [8],
    talk: "費雪在 1980 年代申請的數位棋鐘，可以在每手或數手後調整用時。課堂可示範每次走完替下棋的人加固定秒數，讓孩子感受計時規則怎麼影響決定。",
    activity: "用紙寫兩人的剩餘秒數，只演兩次「用掉、加回、換人」。先讓每組熟悉記法，再決定是否計時。",
    sources: [
      { label: "費雪數位棋鐘專利原件", url: "https://patentimages.storage.googleapis.com/52/84/0b/9959ceaba113e6/US4884255.pdf" },
    ],
  },
  {
    id: 20,
    title: "960 種起始擺法",
    lessons: [8],
    talk: "Chess960 讓後排棋子換位置，兩枚主教必須分占不同顏色，王放在兩枚車中間，黑方與白方的後排位置對應。符合這些條件的起始排法共有 960 種。",
    activity: "把白方後排弄亂，請兩人只排一列。先驗證兩枚主教的顏色和王車順序，再排黑方。",
    sources: [
      { label: "FIDE 棋規準則 II", url: "https://handbook.fide.com/chapter/E012023" },
    ],
  },
];
