# WoW 大秘境實戰學習誌（wow-mplus-study）

基於真實《魔獸世界》高層大秘境戰鬥紀錄（Combat Log）製作的繁體中文教學與復盤網站。

首篇收錄：**+18 兇殺路（Murder Row）** 三大 DPS 實戰拆解：
- **星逝若雲** — 懲戒聖騎士（烈日先驅）
- **Cohang** — 秘法法師（日怒）
- **Moscowblue** — 暗影牧師（執政官）

## 功能特色
- **純靜態網頁**：無需打包工具或後端，本機直接雙擊 `index.html` 即可開啟，也能一鍵部署到 **GitHub Pages**。
- **互動式傷害占比圖表**：支援即時切換「全程 / Boss 單體 / 小怪 AoE」排序與數據檢視。
- **真實施法起手序列**：從 Combat Log 抽出的實戰單體王戰與大波小怪起手流程與中文解析。
- **練習檢核清單**：內建 `localStorage` 記錄，邊練循環邊打勾。

## 如何推送到自己的 GitHub 並開啟教學網站（GitHub Pages）

1. 在 GitHub 建立一個新的公開儲存庫（例如 `wow-mplus-study`），**不要**勾選自動建立 README。
2. 在本資料夾開啟終端機並執行：
   ```bash
   git branch -M main
   git remote add origin https://github.com/<你的GitHub帳號>/wow-mplus-study.git
   git push -u origin main
   ```
3. 到 GitHub 該專案的 **Settings → Pages**：
   - **Source** 選擇 `Deploy from a branch`
   - **Branch** 選擇 `main`、資料夾選擇 `/ (root)` → 點擊 **Save**
4. 等約 1 分鐘即可透過 `https://<你的GitHub帳號>.github.io/wow-mplus-study/` 瀏覽與分享！

## 專案結構
```text
wow-mplus-study/
├── index.html             # 網站主頁結構
├── styles.css             # 深色魔獸風格介面樣式
├── app.js                 # 圖表、分頁切換與互動邏輯
├── data/
│   └── murder-row-18.js   # +18 兇殺路實戰數據集（後續可擴充更多場次）
└── README.md
```
