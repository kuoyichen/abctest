# 逢甲資工島 · 政策島

![預覽](og.png)

一座由 12 座六角形小島拼成的 3D 互動城市：逢甲大學資訊工程學系的大一、大二、大三、大四與研究生島民，在島上上課、做專題、比賽獲獎、休閒娛樂。37 位專任老師頭上都有名牌，點一下，老師會自我介紹研究專長。

- **單一檔案**：`index.html`（原生 ES Modules，Three.js 0.160.0 由 jsDelivr importmap 載入，不需建置）
- **資料驅動**：檔案頂端的 `DATA` 物件定義島、細項（含 `model` 模型種類）、老師、協作線、一天時段
- **固定種子**：所有隨機用 `mulberry32`，每次載入場景都一樣
- **參訪紀錄**：`api/track.js`、`api/stats.js`（Vercel Serverless Functions + Upstash Redis）

## 資料來源

- 逢甲大學資訊電機學院 <https://coiee.fcu.edu.tw/>
- 資訊工程學系 <https://iecs.fcu.edu.tw/>：師資（`/teacher/`）、本系介紹、實驗室、系所亮點（2026-12 擷取）
- 課程細節與標示「示意」的數字為示範內容，正式使用前請與系辦確認

## 操作

| 桌面 | 手機 |
|---|---|
| 拖曳旋轉、滾輪縮放、方向鍵旋轉、Esc 關閉卡片 | **一指平移**、**兩指旋轉與縮放** |

工具列：全景、清單、說明（說明視窗內有「📊 參訪紀錄」）。HUD：清晨／白天／黃昏／夜晚，以及名牌、搬運、協作線、暫停、鳥瞰、日誌。網址加 `?lang=en` 切換英文。

## 部署到 Vercel（專案 nfucsie）

1. 在 Vercel 匯入 GitHub repo `kuoyichen/abctest`，Project Name 設為 `nfucsie`，Framework Preset 選 **Other**，不需要 Build Command。
2. Vercel 專案 → **Storage** → **Create Database / Connect** → 選 **Upstash for Redis**（Marketplace），連結到 `nfucsie` 專案。
   會自動注入 `KV_REST_API_URL`、`KV_REST_API_TOKEN`；若是自己在 Upstash 建立資料庫，則在 Settings → Environment Variables 加入
   `UPSTASH_REDIS_REST_URL`、`UPSTASH_REDIS_REST_TOKEN`（兩組名稱都支援）。
3. 重新部署（Redeploy）讓環境變數生效。
4. 如果正式網址不是 `https://nfucsie.vercel.app/`，請修改 `index.html` 裡 `og:url`、`og:image`、`twitter:image` 的網址（社群預覽圖需要絕對網址）。

### 參訪紀錄的計算方式

| 指標 | 計算 |
|---|---|
| 來訪人次 | 每個瀏覽器分頁工作階段第一次載入 +1（`sessionStorage` 防止重新整理重複計算） |
| 不重複訪客 | 瀏覽器端產生匿名 ID 存在 `localStorage`，以 Redis HyperLogLog（`PFADD`/`PFCOUNT`）計數 |
| 平均停留時間 | 頁面可見時間（每 60 秒與離開時以 `sendBeacon` 回報）總和 ÷ 來訪人次 |
| 各日紀錄 | 以台北時間分日，保留約 400 天；參訪紀錄視窗顯示近 30 天長條圖與表格 |

Redis key 前綴：`csie-isles:`。本機預覽（localhost）不會送出紀錄。

## 本機預覽

```powershell
python -m http.server 5173
```

開啟 <http://localhost:5173/>。`?shot=1` 是產生分享預覽圖（`og.png`）用的無介面模式。

## 檔案

```
index.html           主程式（單一 HTML）
api/_redis.js        Upstash REST pipeline 小工具
api/track.js         POST 紀錄來訪 / 停留時間
api/stats.js         GET 參訪統計
favicon.svg, favicon-32.png, apple-touch-icon.png, og.png
vercel.json, package.json
```
