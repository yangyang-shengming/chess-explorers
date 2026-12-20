# 棋盤探險隊

依照西洋棋入門課綱 v4 製作的八堂課。第一堂依序練車、主教、皇后，第二堂依序練王、馬、兵。可點棋子再點落點、看提示、重試，最後與同伴共用棋盤對弈和復盤。

- [學生闖關](https://yangyang-shengming.github.io/chess-explorers/)
- [教師備課](https://yangyang-shengming.github.io/chess-explorers/teacher/)
- [直接開第 3A 題](https://yangyang-shengming.github.io/chess-explorers/#3A)
- [從第 2 堂開始](https://yangyang-shengming.github.io/chess-explorers/#lesson-2)
- [第 8 堂雙人棋盤、班內 Elo 與對局庫](https://yangyang-shengming.github.io/chess-explorers/#8A)
- [直接打開班級登記工具](https://yangyang-shengming.github.io/chess-explorers/#class-records)
- [學生版六題闖關講義](https://yangyang-shengming.github.io/chess-explorers/student-handout.pdf)

`teacher/` 是同一個網站的備課區，提供 60／90 分鐘排課、動畫、提示和解答，並連到教學區的闖關與班級登記。兩區共用根目錄的故事資料和圖解。第一堂另有可逐題揭曉的雙語破冰投影，以及無投影時的口語稿與實體擺棋。

## 教師入口與互動教室

[教師入口](teacher/) 分成「準備一堂課」「用棋盤示範」「講一個故事」，下方可直達講義、課堂工具與學生闖關。選[示範棋盤](teacher/#boards)後，再決定用傳統 2D、立體 3D 或魔法對戰。圖卡使用為本專案生成的插畫，進入互動教室之前不載入 3D 引擎。

初次使用可從[入口新手導覽](teacher/#tour)認識各張卡片，或直接進入[棋盤實作導覽](teacher/3d/?view=flat&tour=1#start)。點金框裡的棋子或按鈕就能練習。提示上方的選單可以跳到想學的單元。從正在示範的棋局開啟導覽時，按 ×、Esc 或完成導覽就能恢復原棋局、視角和回放紀錄。課前規劃另有[備課導覽](teacher/#guide)。

從各堂備課包也能直接開啟指定題目。例題 [3A 擋住將軍](teacher/3d/#3A) 可以先按「踏上棋盤」，請全班站在白王的位置找出黑車，再切回「3D 全景」或「2D 俯視」試走白主教。按「提示」才會標出課程題的走法。自由探索與 8A 選棋時會直接標出合法落點。

- 全景可拖曳旋轉，用滾輪、雙指或加減按鈕縮放。先點棋子再進第一人稱，就能站到該棋子的格子。
- 第一人稱可拖曳環顧，點棋盤、小地圖或按方向鍵、WASD 移動。按 Esc 回全景。移動視角不會移動棋子。
- 俯視模式可用方向鍵選格，按 Enter 或空白鍵走棋。無法使用 WebGL 時自動切換至此模式。
- 用「上一步／下一步」退棋和重播。走出不同的一手會清掉後續棋步。「上一題／下一題」用來換題。
- [全場攻擊線](teacher/3d/?fx=1&coverage=1#start)保留目前的 3D、第一人稱或 2D 視角。藍線代表白方，橘線代表黑方。點棋子看攻擊和保護，點空格查哪些棋子控制它。第一人稱可點小地圖查詢。再點一次取消聚焦，按「回到走棋」關閉攻擊線。
- 白方走棋時是藍色晨光，黑方走棋時是橘紅暮色。天色、國王盾牌與回合文字一起更新，棋盤方向保持不變。自由探索會解釋每步走法，嘗試走到不合法的格子時保留原本選取的棋子。
- 從「課程地圖」下方進入「小兵練習」。在[正面相遇](teacher/3d/?fx=1#block)點 d4 再點 d5，討論為什麼不能直吃。換到[左右斜吃](teacher/3d/?fx=1#flank)，再試 c5 或 e5。進入[吃過路兵](teacher/3d/?fx=1#pass)，黑方 d7 衝到 d5，白方必須立刻從 e5 斜走到 d6 才能攔截。
- [將軍示範](teacher/3d/?view=flat#check)可以只看「將軍線」。請學生移動黑后擋住白后的攻擊。
- 上方「魔法動畫」可切換盔甲造型。看[小兵衝刺](teacher/3d/?fx=1&piece=walk#demo)或[盾守正前方、劍刺斜前方](teacher/3d/?fx=1&piece=p#demo)，也可在示範中切換其他棋子。播放時可暫停、繼續或跳過。立體棋子待命時各自呼吸。若裝置設定減少動態效果，仍顯示造型，棋子直接就位。
- [白馬出擊](teacher/3d/?fx=1#demo) 借用第六堂 6B 的局面。白馬吃掉黑兵後，請學生指出受攻擊的黑王和黑車。「回原棋盤」可接續示範前的局面。
- 同一頁切換視角和題目會保留各題進度。重新載入或離開頁面後會清除。教師示範不寫入學生紀錄或班級分數，正式對局與復盤請用[學生版 8A](./#8A)。

互動教室直接讀取 `course.js` 與 `rules.js`。題目的起始視角及口頭提問在 `teacher/3d/lookouts.js`。棋子和棋盤由 `pieces.js` 和 `board.js` 建模。背景 `realm.webp` 為本專案生成的場景圖。3D 頁面按需載入與 [昆蟲教案](https://github.com/yangyang-shengming/insect-classroom) 相同的 Three.js r160 套件（[MIT 授權](vendor/three.LICENSE.txt)），不需建置或外部 CDN。

## 編輯題目

- `course.js` 放八堂課的順序、課堂玩法及新增題目。課堂可透過 `#lesson-2` 連到第二堂，個別題目可透過 `#3A` 開啟。
- `puzzles.js` 放最初六題，與原有紙本的題號和起始棋局對應。
- `game.js` 控制點棋、切換題目、雙人對弈和復盤。通關紀錄儲存在目前的瀏覽器。
- `rules.js` 用 chess.js 檢查走法是否合法，接著檢查是否完成題目的指定動作。
- `index.html` 和 `styles.css` 控制畫面。棋盤使用原生按鈕，可用方向鍵移動焦點，按 Enter 或空白鍵選格。
- `assets/pieces/` 是學生棋盤與教師棋圖共用的 12 張原創棋子。輪廓、配色與 Canvas 繪圖來源在 `scripts/piece-design.js`。

修改棋局時，`solution` 記下通關的一步，`hint.squares` 決定按提示時要亮起的格子。特定錯法的回饋可填在 `feedback`，以起點和終點組成鍵值，例如 `e2e1`。

找格題可用 `mark.from` 由棋規算出合法落點，或用 `mark.squares` 指定答案。判斷棋局題使用 `choice`。像 7A 的連續練習用 `line` 依序標出答題走法與黑方回應。省略 FEN 時使用標準起始局面。

## 第 8 堂雙人棋盤

點棋子即可看到合法落點，可取消勾選「標示合法落點」。選「班內計分局」並輸入雙方代號後，已完成的棋局才計分。首筆賽果以 200 分、K 值 24 起算，未有賽果顯示未定級，新手前四局的分數標為暫定。

對弈完成後會儲存棋譜。將死和棋規判定的和局會自動登記，認輸或協議和棋可手動結束本局。對局庫可搜尋選手，從起始位置逐步復盤，也可點走法跳到指定局面。用「登記平時對局」補錄站外賽果時，可一併貼入一局 PGN。補登、更正或刪除後，依對局時間重算分數和里程碑。

棋局結束後，復盤可按「分析本局」，由瀏覽器內的 Stockfish 逐步標記走法，並按白、黑方統計評語。選取一步可看建議的另一個走法，或手動標記（例如 `!!` 妙手與 `!?` 有意思）。手動標記存在原瀏覽器，班級備份以棋譜與成績為主。分析分類是本網站用於教學的估計。[引擎授權與對應原始碼](vendor/stockfish/README.md)。

有棋譜的計分局可解鎖第一次王車易位、吃過路兵、升變、逼和、將死。棋譜、選手名單和賽果保存在目前瀏覽器的 IndexedDB。

「備份與成績」可匯出 JSON、將另一台裝置的備份匯入合併，或下載依分數排列的成績 CSV。相同編號且內容不同的賽果會列為衝突，保留先存的那一局。「班級登記工具」的選手名單可改名、合併或刪除沒有對局的選手。改名及合併會一併更新對局並重算成績。

走棋後會暫存棋譜。重開未完成的棋局會先確認，重新整理後可在雙人棋盤接續上一局。棋局成功存入對局庫後會移除暫存。

- `elo.js` 計算分數與每位選手的首次成就。
- `game-log.js` 解析 PGN、重建局面並找出棋規里程碑。
- `game-db.js` 讀寫名單和對局紀錄，`elo-ui.js` 處理登記、查詢和成就介面。

## 預覽與測試

在專案根目錄啟動任一靜態 HTTP 伺服器。例如有 Python 時執行 `python -m http.server 8000`，再開 `http://localhost:8000`。

執行 `node --test` 驗證題目、合法走法、棋譜復盤及 Elo。chess.js 1.4.0 隨網站附上，授權檔位於 `vendor/chess-LICENSE.txt`。

更新題目後執行 `node scripts/sync-course.mjs` 同步教師版棋圖與解答。`node scripts/sync-course.mjs --check` 可核對是否一致。

## 用 Claude Code 編輯和部署

在 Claude Code 連結 GitHub 後，選擇 `yangyang-shengming/chess-explorers`。把修改留在分支，預覽並執行測試後，開 Pull Request 合併到 `main`。

GitHub Pages 的發佈來源是 `main` 根目錄。合併後 GitHub 會重新部署，試玩網址維持相同。
