-- ====================================================================
-- Sky Radar (機票低價追蹤器) - Database Schema
-- 請將此檔案內容複製，貼入您的 Supabase 專案中 SQL Editor 執行即可。
-- ====================================================================

-- 1. 啟用 UUID 擴充功能（預設通常已啟用）
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. 建立機票監控清單資料表 (watchlists)
CREATE TABLE IF NOT EXISTS watchlists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    departure_id VARCHAR(10) NOT NULL,                    -- 出發機場代碼，例如 "TPE"
    arrival_id VARCHAR(10) NOT NULL,                      -- 抵達機場代碼，例如 "NRT"
    outbound_date DATE NOT NULL,                          -- 出發日期 YYYY-MM-DD
    return_date DATE,                                     -- 回程日期 YYYY-MM-DD (單程則為 NULL)
    cabin_class VARCHAR(30) DEFAULT 'economy',            -- 艙等: economy, premium_economy, business, first
    target_price INTEGER NOT NULL,                        -- 目標價格 (低於此價則通知)
    current_price INTEGER,                                -- 當前撈到的最低票價
    last_checked_at TIMESTAMPTZ,                          -- 上次爬取檢查的時間
    max_stops INTEGER DEFAULT NULL,                       -- 直飛/轉機限制: NULL 代表不限, 1 代表直飛, 2 代表轉機1次以內
    preferred_airlines VARCHAR(100) DEFAULT NULL,         -- 指定航空公司代碼 (IATA), 如 "CI,BR"
    locked_flight_number VARCHAR(50) DEFAULT NULL,        -- 鎖定特定航班號, 如 "CI100"
    is_active BOOLEAN DEFAULT TRUE,                       -- 是否啟用監控
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 建立索引以提升檢索效能
CREATE INDEX IF NOT EXISTS idx_watchlists_active ON watchlists(is_active);

-- 3. 建立價格歷史紀錄資料表 (price_history) - 用於繪製折線圖
CREATE TABLE IF NOT EXISTS price_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    watchlist_id UUID NOT NULL REFERENCES watchlists(id) ON DELETE CASCADE,
    price INTEGER NOT NULL,                               -- 當時最低價格
    airline VARCHAR(100),                                 -- 航空公司名稱
    flight_number VARCHAR(50),                            -- 航班號
    departure_time VARCHAR(50),                           -- 出發時刻
    arrival_time VARCHAR(50),                             -- 抵達時刻
    checked_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_price_history_watchlist ON price_history(watchlist_id);
CREATE INDEX IF NOT EXISTS idx_price_history_checked ON price_history(checked_at DESC);

-- 4. 建立系統設定資料表 (system_settings) - 儲存 API key、Webhook 等
CREATE TABLE IF NOT EXISTS system_settings (
    key VARCHAR(100) PRIMARY KEY,                         -- 設定項名稱
    value TEXT NOT NULL,                                  -- 設定值
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. 自動更新 updated_at 的 Trigger
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_system_settings_modtime
    BEFORE UPDATE ON system_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_column();

-- ====================================================================
-- 預設寫入設定項範本 (可用於系統初始配置)
-- ====================================================================
INSERT INTO system_settings (key, value) VALUES
('serpapi_key', 'YOUR_SERPAPI_API_KEY_HERE')
ON CONFLICT (key) DO NOTHING;

INSERT INTO system_settings (key, value) VALUES
('discord_webhook_url', '')
ON CONFLICT (key) DO NOTHING;

INSERT INTO system_settings (key, value) VALUES
('telegram_token', '')
ON CONFLICT (key) DO NOTHING;

INSERT INTO system_settings (key, value) VALUES
('telegram_chat_id', '')
ON CONFLICT (key) DO NOTHING;

INSERT INTO system_settings (key, value) VALUES
('line_token', '')
ON CONFLICT (key) DO NOTHING;

INSERT INTO system_settings (key, value) VALUES
('cron_secret', 'super-secret-cron-token-12345')
ON CONFLICT (key) DO NOTHING;

INSERT INTO system_settings (key, value) VALUES
('access_password', '')
ON CONFLICT (key) DO NOTHING;

-- ====================================================================
-- RLS (資料列安全防護) 設定
-- 由於這是個人開發的私有專案，為避免前端直接讀寫（透過 Anon key）時被 Supabase 預設的 RLS 原則擋下，
-- 我們可以直接關閉以下資料表的 RLS。請在 SQL Editor 中一併執行：
-- ====================================================================
ALTER TABLE watchlists DISABLE ROW LEVEL SECURITY;
ALTER TABLE price_history DISABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings DISABLE ROW LEVEL SECURITY;

-- ====================================================================
-- 升級腳本（適用於已建立舊資料表的用戶）：
-- 如果您之前已經建立了舊版的資料表，請在 SQL Editor 中執行以下指令來新增進階篩選欄位：
-- ====================================================================
-- ALTER TABLE watchlists ADD COLUMN IF NOT EXISTS max_stops INTEGER DEFAULT NULL;
-- ALTER TABLE watchlists ADD COLUMN IF NOT EXISTS preferred_airlines VARCHAR(100) DEFAULT NULL;
-- ALTER TABLE watchlists ADD COLUMN IF NOT EXISTS locked_flight_number VARCHAR(50) DEFAULT NULL;
