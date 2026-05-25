# Sky Radar (機票低價追蹤器) - 專案交付指南 (Walkthrough)

恭喜！**Sky Radar (天際票價追蹤雷達)** 專案已經成功完成開發，且已通過 Next.js 生產環境的完整編譯測試，100% 零錯誤！🚀

本專案整合了 **Next.js (App Router)**、**Supabase (PostgreSQL)** 與 **Tailwind CSS v4**，打造了一個兼具視覺美感與極致性能的個人票價監控中心。當航班票價跌破您設定的預算時，它會發送極其精美的圖文 Rich Message 至您指定的通訊軟體！

---

## 📂 建立與編寫的專案檔案

專案根目錄位於：`C:\Users\呂承佑\.gemini\antigravity\scratch\sky-radar`

1. **[schema.sql](file:///C:/Users/呂承佑/C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/schema.sql)**：
   資料庫 Schema 檔案。包含 `watchlists`、`price_history` 與 `system_settings` 資料表的完整 DDL 與時間觸發器 (Trigger)，以及設定檔範本初始化 SQL。
   *✨ 支援最新進階篩選欄位：`max_stops` (直飛/轉機)、`preferred_airlines` (指定航空)、`locked_flight_number` (鎖定航班)。*
2. **[.env.local](file:///C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/.env.local)**：
   環境變數設定檔範本。儲存 Supabase 連線資訊與 Cron Secret 驗證金鑰。
3. **[src/lib/supabase.ts](file:///C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/src/lib/supabase.ts)**：
   初始化並導出 Supabase Client，並提供 `getSystemSetting` / `setSystemSetting` 便捷儲存設定函式。
4. **[src/lib/notifications.ts](file:///C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/src/lib/notifications.ts)**：
   通知引擎。支援將票價降價特報格式化為漂亮的 HTML/Markdown Rich Message，並推送至 **Discord Webhook**、**Telegram Bot** 與 **Line Notify**。
5. **[src/app/api/cron/check-prices/route.ts](file:///C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/src/app/api/cron/check-prices/route.ts)**：
   機票爬蟲核心 API 端點。連接 SerpAPI Google Flights，自動抓取最低票價並執行閾值比對與通知發送，並支持單一航線一鍵即時檢查。
   *✨ 支援進階篩選邏輯：如果設定直飛/轉機或指定航空，將直接傳送給 SerpAPI 過濾；如果鎖定特定航班，將自動在結果中尋找對應航班號並鎖定該票價！*
6. **[src/app/page.tsx](file:///C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/src/app/page.tsx)**：
   採用極致毛玻璃微光美學 (Glassmorphism) 設計的 Dashboard 儀表板，支援 SVG 折線趨勢圖繪製、新增/刪除監控、背景手動同步、以及通知測試發送。
   *✨ 支援在新增監控時設定轉機次數、指定航空與鎖定特定航班，並在監控卡片中渲染亮眼的彩色 Badge。*
7. **[src/app/globals.css](file:///C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/src/app/globals.css)**：
   定義全域漸層背景、動畫、自訂滾動條、玻璃擬態面板樣式與加載 Google Fonts (`Outfit` + `Inter`)。

---

## 🚀 3 分鐘快速啟用與設定步驟

### 第一步：Supabase 資料庫設定
1. 前往 [Supabase 官網](https://supabase.com/) 免費建立一個 PostgreSQL 專案。
2. 進入您專案網頁左側選單的 **SQL Editor** ➔ 點擊 **New query**。
3. 打開專案下的 **[schema.sql](file:///C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/schema.sql)**，複製所有內容並貼入 SQL Editor 中，點擊右下角的 **Run**。這將會在一秒內為您建立好所有需要的資料表與排程觸發器，並同時關閉 RLS 權限與配置新版篩選欄位。
   > 💡 **重要升級提示**：如果您是使用舊版 schema 且已有舊資料的用戶，請直接在 SQL Editor 中執行以下升級語句：
   > ```sql
   > ALTER TABLE watchlists ADD COLUMN IF NOT EXISTS max_stops INTEGER DEFAULT NULL;
   > ALTER TABLE watchlists ADD COLUMN IF NOT EXISTS preferred_airlines VARCHAR(100) DEFAULT NULL;
   > ALTER TABLE watchlists ADD COLUMN IF NOT EXISTS locked_flight_number VARCHAR(50) DEFAULT NULL;
   > ```

### 第二步：配置環境變數 `.env.local`
1. 打開專案下的 **[.env.local](file:///C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/.env.local)** 檔案。
2. 填入您的 Supabase 連線資訊：
   - `NEXT_PUBLIC_SUPABASE_URL`：可在 Supabase Project Settings ➔ API ➔ Project URL 中取得。
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`：可在同頁面的 Project API Keys ➔ `anon` `public` 欄位取得。
   - `CRON_SECRET`：自訂一個隨機的安全代碼（例如：`sky-radar-cron-token-1234`），用於保護排程 API。

### 第三步：啟動本機開發伺服器
1. 在您的終端機切換至本專案資料夾下，執行：
   ```bash
   npm run dev
   ```
2. 打開瀏覽器瀏覽：`http://localhost:3000`

### 第四步：配置 API 與通知金鑰 (透過網頁設定)
1. 進入首頁後，點擊右上角的 **「金鑰與通知設定」**。
2. 填入您的 **SerpAPI Key** (每月 250 次免費額度)。
3. 在下方填入您的推播通道（支援 Discord Webhook、Telegram Bot Token / Chat ID、或 Line Notify）。
4. 點擊 **「儲存設定」**。
5. *(可選)* 點擊 **「發送測試通知」**，確認您的手機或電腦能順利收到來自 Sky Radar 的測試推播！

---

## ✈️ 進階篩選與鎖定功能指南

當您在儀表板點擊 **「新增監控」** 時，在表單底部會看見全新的 **「進階篩選與特定鎖定 (選填)」** 區塊：

1.  **轉機次數限制 (Dropdown)**：
    *   `不限轉機次數`：預設，獲取全網最便宜的機票方案。
    *   `僅限直飛航班 (Non-stop)`：發送 `stops=1` 給 SerpAPI，只撈取沒有轉機的直飛航線。
    *   `轉機 1 次以內`：發送 `stops=2` 給 SerpAPI，只允許直飛或只轉機一次的方案。
2.  **指定航空 (Preferred Airlines)**：
    *   請輸入航空公司的 **2 碼 IATA 代碼**（如長榮 `BR`、華航 `CI`、星宇 `JX`，多個請用逗號 `,` 分隔）。
    *   系統會自動將其送往 SerpAPI `include_airlines` 參數，強制僅檢索這些航空公司的航班。
3.  **鎖定特定航班號 (Locked Flight Number)**：
    *   如果您每天只想搭特定的航班（例如：出發只想坐 `BR198` 或 `CI100`），請在此欄位直接輸入該航班號。
    *   後端 Scraper 抓回數據後，會**自動在數十班飛機中搜尋與您航班號相符的班次**，並鎖定該班次的票價！當「特定那一班飛機」降價時，您才會收到推播，不再被其他便宜航班干擾！
