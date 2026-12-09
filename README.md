# 《你買對了嗎？》樂齡肢體認知互動網頁遊戲（RWD）

專為銀髮族設計的坐姿體感與認知訓練互動網頁遊戲，結合 **MediaPipe Pose 骨架偵測**、**現實導向治療（ROT）**、**台灣傳統菜市場三大買菜攤位** 與 **國語語音播報（Web Speech API）**，支援平板（1024×768）與電腦（1920×1080）單頁無捲動 RWD 排版。

---

## 核心特色

1. **階段一：現時導向熱身（ROT）**
   - 自動抓取電腦當下真實時間，動態生成 2 題現時導向題（今日星期、目前月份、時段或生活常識）。
   - 舉左手或右手觸碰左右選項框停留 1.5 秒（附進度條動畫）即可作答，並提供正向語音鼓勵與 Web Audio API 合成音效。
2. **階段二：三大攤位買菜任務（動靜交替、坐姿防跌）**
   - **第一攤：水果攤**：左右輪流伸手摘果（高度限制於肩膀與眉毛之間，保護肩關節）。
   - **第二攤：青菜攤**：胸前雙手開合抱菜（偵測雙手張開大於肩寬 → 合攏小於 0.6 倍肩寬）。
   - **第三攤：雜貨魚肉攤**：坐姿身體左右微傾接食材（雙手放下休息，由鼻子 X 軸控制底部菜籃移動）。
3. **三種難度分級**
   - **簡單版（引導計數）**：無干擾項、即時語音報數，買夠自動過關。
   - **中等版（記憶結帳）**：自行默數數量，完成後「雙手高舉過肩停留 1.5 秒」請老闆核對結帳。
   - **困難版（雙品項混合＋記憶結帳）**：同時混合兩種目標品項，分別計數後再舉雙手結帳。
4. **測試防呆模式**
   - 右上角提供「滑鼠模擬測試開關」，無攝影機或權限受阻時也能用滑鼠游標完整體驗所有關卡。

---

## 本機開發啟動

```bash
cd market-game
npm install
npm run dev
```

> 若在 Windows PowerShell 遇到 `npm.ps1` 執行原則限制，請改用 `npm.cmd install` 與 `npm.cmd run dev`。

---

## 部署到公開網址

### 方案 A：部署到 Vercel（最推薦，免費且自動支援 HTTPS）
1. 將 `market-game` 資料夾上傳至你的 GitHub Repository。
2. 前往 [Vercel](https://vercel.com/) 登入並點擊 **Add New Project**，匯入該 Repository。
3. Framework Preset 選擇 **Vite**，Root Directory 若非根目錄請指定為 `market-game`。
4. Build Command 保持 `npm run build`，Output Directory 保持 `dist`，點擊 **Deploy** 即可取得公開 `https://...vercel.app` 網址（攝影機權限必須在 HTTPS 環境下才能正常啟用）。

### 方案 B：部署到 GitHub Pages
本專案已在 `vite.config.js` 設定 `base: './'`，可直接相容 GitHub Pages 子路徑：
1. 執行建置指令：
   ```bash
   npm run build
   ```
2. 將產生的 `dist/` 資料夾內容推送至 GitHub Repository 的 `gh-pages` 分支（或於 Repository Settings → Pages 選擇對應來源）。
3. 稍候 1–2 分鐘即可透過 `https://<你的帳號>.github.io/<專案名稱>/` 開啟遊玩。
