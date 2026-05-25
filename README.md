# 📡 Sky Radar (天際票價追蹤雷達)

Sky Radar 是一款專為機票愛好者打造的 **智能票價監控 & 降價秒級推送** Web 應用程式。整合了 **Next.js (App Router) + Supabase (PostgreSQL) + Tailwind CSS v4** 與 **SerpAPI (Google Flights Engine)**。

您可以在直觀美觀的毛玻璃（Glassmorphism）儀表板中管理需要監控的航班，透過動態 SVG 圖表追蹤票價歷史起伏。當票價跌破您的理想預算時，系統會自動在您指定的 **Discord**、**Telegram** 或 **Line** 頻道發送圖文並茂的精美降價特報！

---

## 🧭 開發與指引文件導航

為了方便您快速查閱，所有相關的開發規劃、任務與交付手冊都已完整儲存於 Repository 內：

*   **[🎯 專案實作計劃 (implementation_plan.md)](file:///C:/Users/呂承佑/C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/implementation_plan.md)**：包含本專案的系統架構圖、詳細資料庫 Schema (ERD 設計) 與系統擴展策略。
*   **[✅ 任務清單與進度 (task.md)](file:///C:/Users/呂承佑/C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/task.md)**：記錄了 7 大開發步驟的實作進度（本專案已 100% 開發並通過生產編譯）。
*   **[🚀 交付與部署指南 (walkthrough.md)](file:///C:/Users/呂承佑/C:/Users/呂承佑/.gemini/antigravity/scratch/sky-radar/walkthrough.md)**：**強烈推薦首讀！** 內含 3 分鐘快速啟用步驟（Supabase SQL 貼上指引、本地執行代碼及 Vercel 免費排程 Cron 的配置方法）。

---

## ⚡ 快速開始 (Quick Start)

### 1. 安裝與執行
在您的專案根目錄下，執行以下指令安裝依賴並啟動本地開發伺服器：

```bash
# 安裝完成後啟動本地伺服器
npm run dev
```

啟動後，在瀏覽器打開 [http://localhost:3000](http://localhost:3000) 即可瀏覽您的專案。

### 2. 環境變數配置
請複製並修改根目錄下的 `.env.local` 檔案，填入您的 Supabase 連線 API 金鑰及 Cron 安全金鑰：

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-supabase-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key-here
CRON_SECRET=super-secret-cron-token-12345
```

### 3. 資料庫 Schema 初始化
本專案會使用到 Supabase 來儲存您的監控清單與價格歷史，請直接將根目錄下的 `schema.sql` 檔案中的內容複製，貼入您的 Supabase 專案中的 **SQL Editor** 執行即可！

---

## ✨ 核心特色
*   **毛玻璃精精緻面板**：頂級暗色調微光擬物設計，自適應 RWD 完美適配手機與電腦。
*   **SVG 動態價格折線圖**：零外部套件負擔，純 SVG 向量代碼渲染出完美流暢的歷史票價走勢與最低點標註。
*   **三管道降價特報**：同時支援 **Discord Webhook**、**Telegram Bot** 及 **Line Notify** 發送精美 Markdown 圖文推播。
*   **一鍵同步票價**：內建「立即檢查」功能，前端手動觸發單次 API 抓取，免等 Cron 背景排程。
