# 資工島 · 政策島校園版

![校園全景](preview.png)

前端只有 index.html。以支援 WebGL 的瀏覽器開啟即可試玩，需要網路連線取得 Three.js 0.160.0。網址加上 `?lang=en` 可切換英文。場景幾何、圖案與圖示均由程式產生。

## 資料範圍

[資訊電機學院](https://coiee.fcu.edu.tw/) 連結的 [資工系教師名錄](https://www.iecs.fcu.edu.tw/teacher/) 提供師資姓名與專長。採專任、兼任、榮譽分類，另參照 [陳星百老師的介紹](https://www.iecs.fcu.edu.tw/teacher/陳星百)。楊晴雯老師的公開頁未列專長。自介為摘要。角色外觀、分島、活動、獲獎、數字、協作關係及其等級皆屬模擬，沒有代表系方背書的意涵。

## 在 nfucsie 啟用統計

1. 在 Vercel 的 nfucsie 專案確認 Git 來源為 kuoyichen/abctest，使用 main 分支和根目錄，預設靜態網站設定即可。不要把輸出目錄設成 api。
2. 連接 Upstash Redis，將 UPSTASH_REDIS_REST_URL 及 UPSTASH_REDIS_REST_TOKEN 設為伺服器端環境變數。也支援 KV_REST_API_URL 與 KV_REST_API_TOKEN。使用可寫入的 REST token，勿放入 HTML 或 Git。
3. 部署後開啟「說明 → 參訪紀錄」。同一瀏覽器重新載入兩次應增加兩次造訪，新增訪客至多一位。另用無痕視窗可測試新增訪客。

本機直接開 HTML 不會寫入資料庫。API 以台北時間歸戶至首次載入日，提供累計與最近 30 日。每次載入算一次，頁面可見時間每 30 秒及離開時回傳，單次上限 24 小時。斷線或強制關閉可能漏計。瀏覽器代碼存於 localStorage，清除或禁用儲存會影響去重。Redis 保存代碼雜湊集合及彙總，單次紀錄兩日後過期。公開統計僅供展示，可能受自動流量干擾。正式使用前宜設定流量限制及資料保存期限。

[Upstash REST API](https://upstash.com/docs/redis/features/restapi) · [Vercel Node.js Functions](https://vercel.com/docs/functions/runtimes/node-js)
