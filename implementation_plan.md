# Flight Price Tracker (機票低價追蹤器) - 實作計劃

A premium, interactive web application built with **Next.js (App Router)** and **Supabase (PostgreSQL)** that lets users set target flight routes, search dates, cabin classes, and budget thresholds. The app features a beautiful dashboard with historical price trend charts, instant manual check capabilities, and automated cron scraping via the SerpAPI Google Flights engine. When flight prices drop below the user-specified threshold, automatic rich notifications are fired to channels like **Discord Webhooks** or **Telegram Bots**.

---

## 🛠️ 所需準備與 API 金鑰 (User Review Required)

> [!IMPORTANT]
> **API 帳號與金鑰準備：**
> 1. **SerpAPI 帳號：** 註冊 SerpAPI 免費帳戶可獲得 **每月 250 次免費查詢額度**。如果您每天只監控 5 個航班組合，這完全是免費的（5 航班 × 30 天 = 150 次請求/月）。
> 2. **Supabase 資料庫：** 免費的 Supabase PostgreSQL 專案非常適合儲存航班監控清單、價格歷史紀錄以及設定檔。
> 3. **降價通知管道：** 您可以填入 **Discord Webhook URL**（極力推薦，可在您的 Discord 伺服器上 10 秒免費建立）或 **Telegram Bot Token & Chat ID** 或 **Line Notify Token**。

> [!TIP]
> **部署與排程：**
> 專案設計為隨時可免費部署至 **Vercel**。自動化價格爬取與通知可透過 **Vercel Cron Jobs**（免費且設定簡單）或 **GitHub Actions** 定期觸發。

---

## 📐 系統架構圖 (Architecture)

```mermaid
graph TD
    User([使用者]) <--> NextApp[Next.js 網頁前端 Dashboard UI]
    NextApp <--> Supabase[(Supabase PostgreSQL 資料庫)]
    
    Cron[排程工作 Vercel Cron / Github Actions] -- GET /api/cron/check-prices --> NextAPI[後端 API 路由 /api/cron/check-prices]
    NextAPI --> Supabase
    NextAPI -- 呼叫 API 撈取最新票價 --> SerpAPI[SerpAPI Google Flights]
    SerpAPI -- 回傳 JSON 票價與航班資料 --> NextAPI
    
    NextAPI -- 比對目標價並儲存歷史紀錄 --> NextAPI
    NextAPI -- "若最新票價 <= 目標價" --> NotificationEngine[通知引擎]
    NotificationEngine -- 發送精美降價訊息 --> Discord[Discord 頻道]
    NotificationEngine -- 發送通知 --> Telegram[Telegram 機器人]
```

---

## 🗃️ 資料庫 schema 設計 (Supabase)

我們將在 Supabase 內建立三個主要資料表。我們會在專案中提供 `schema.sql` 檔，您只需要將內容複製貼入 Supabase 網頁的 **SQL Editor** 執行即可。

### 1. `watchlists` (機票監控清單)
儲存使用者想要監控的航線、日期與目標價。
- `id` (uuid, 主鍵, 預設 `gen_random_uuid()`)
- `departure_id` (text, 例如 "TPE")
- `arrival_id` (text, 例如 "NRT")
- `outbound_date` (date, 格式 `YYYY-MM-DD`)
- `return_date` (date, 可選, 格式 `YYYY-MM-DD`)
- `cabin_class` (text, 預設 "economy")
- `target_price` (integer, 目標價，低於此價格將發送通知)
- `current_price` (integer, 目前撈到的最低票價)
- `last_checked_at` (timestamptz, 上次檢查時間)
- `is_active` (boolean, 是否啟用監控, 預設 true)
- `created_at` (timestamptz, 建立時間, 預設 `now()`)

### 2. `price_history` (價格歷史紀錄)
儲存每次爬取的價格，用於在網頁上繪製精美的 SVG 歷史票價走勢圖表。
- `id` (uuid, 主鍵)
- `watchlist_id` (uuid, 外鍵關聯 `watchlists.id` ON DELETE CASCADE)
- `price` (integer, 票價)
- `airline` (text, 航空公司名稱)
- `flight_number` (text, 航班號碼)
- `departure_time` (text, 出發時間)
- `arrival_time` (text, 抵達時間)
- `checked_at` (timestamptz, 預設 `now()`)

### 3. `system_settings` (系統設定)
安全地儲存 API 金鑰與通知 Webhook，讓背景 API 隨時可以動態讀取。
- `key` (text, 主鍵) - 例如：`'serpapi_key'`, `'discord_webhook_url'`, `'telegram_token'`, `'telegram_chat_id'`
- `value` (text, 設定內容)
- `updated_at` (timestamptz, 預設 `now()`)

---

## 🛠️ 預計新增與修改的檔案

專案資料夾：`C:\Users\呂承佑\.gemini\antigravity\scratch\sky-radar`

### 1. [NEW] [schema.sql](file:///C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/schema.sql)
定義資料庫結構、時間更新 Trigger 以及安全說明的 SQL 指令檔。

### 2. [NEW] [.env.local](file:///C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/.env.local)
儲存 Supabase 連線資訊與 Cron 安全金鑰。
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `CRON_SECRET` (防止他人隨意觸發您的監控 API)

### 3. [NEW] [src/lib/supabase.ts](file:///C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/src/lib/supabase.ts)
初始化 Supabase client，支援客戶端與伺服器端環境。

### 4. [NEW] [src/lib/notifications.ts](file:///C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/src/lib/notifications.ts)
封裝 Discord / Telegram 等通知模組，編排精美的 Markdown Rich Message。

### 5. [NEW] [src/app/api/cron/check-prices/route.ts](file:///C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/src/app/api/cron/check-prices/route.ts)
核心票價爬蟲 API：
1. 從 Supabase 讀取所有啟用中的監控航線。
2. 以對應參數打給 SerpAPI Google Flights。
3. 取得當前最低票價、航空公司、時刻表與 Google Flights 連結。
4. 寫入價格歷史紀錄，並更新監控清單的當前票價與時間。
5. 若最新票價 <= 目標價，立即觸發 `notifications.ts` 發送通知。

### 6. [NEW] [src/app/page.tsx](file:///C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/src/app/page.tsx)
票價監控儀表板主介面：
- **頂部統計卡片**：監控航線數、已省下的價差、上次全局掃描時間。
- **動態航線卡片**：顯示航點 (如 TPE ➔ NRT)、出發/回程日期、目標價 vs 當前價的精緻進度條（綠色代表已低於目標價！）。
- **歷史票價趨勢圖 (Modal)**：點擊任一航線即可彈出視窗，利用自製輕量 SVG 渲染流暢的價格起伏曲線，同時顯示上次撈到的航班時間與航空公司。
- **新增監控彈窗 (Add Watchlist Modal)**：支援智慧型驗證的出發/回程日期選取表單。
- **設定區塊 (Settings)**：可直接在網頁上填入並儲存 SerpAPI Key、Discord Webhook URL、Telegram Bot 設定（安全儲存於 Supabase 資料表）。
- **一鍵即時更新 (Check Now)**：每張卡片皆有「立即檢查」按鈕，前端手動觸發單次 API 抓取，免等排程，體驗順暢。

---

## 🧪 驗證與測試計劃

1. **資料庫連線測試**：首頁載入時測試是否能讀寫 Supabase `watchlists`。
2. **手動測試 API 爬取**：建立一個監控航線後，點擊「立即檢查」按鈕，確認是否能成功透過 SerpAPI 取得正確票價並寫入資料庫。
3. **通知管道測試**：在設定頁面提供「發送測試通知」按鈕，驗證 Discord Webhook 或 Telegram Bot 能否正常在您的手機/電腦上收到格式精美的訊息。
4. **SVG 折線圖渲染**：建立多筆價格資料，驗證折線圖是否能自適應完美繪製價格起伏。
