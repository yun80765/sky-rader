'use client'

import React, { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { 
  Plane, 
  Plus, 
  Trash2, 
  Settings, 
  RefreshCw, 
  TrendingUp, 
  Bell, 
  AlertCircle, 
  CheckCircle2, 
  Calendar, 
  Briefcase, 
  ExternalLink,
  ChevronRight,
  Info,
  Sliders,
  DollarSign
} from 'lucide-react'

// 定義航線資料結構
interface Watchlist {
  id: string
  departure_id: string
  arrival_id: string
  outbound_date: string
  return_date: string | null
  cabin_class: string
  target_price: number
  current_price: number | null
  last_checked_at: string | null
  max_stops: number | null
  preferred_airlines: string | null
  locked_flight_number: string | null
  is_active: boolean
  created_at: string
}

// 定義價格歷史結構
interface PriceHistory {
  id: string
  price: number
  airline: string | null
  flight_number: string | null
  departure_time: string | null
  arrival_time: string | null
  checked_at: string
}

export default function Dashboard() {
  const [watchlists, setWatchlists] = useState<Watchlist[]>([])
  const [activeTab, setActiveTab] = useState<'dashboard' | 'settings'>('dashboard')
  const [loading, setLoading] = useState(true)
  const [checkingId, setCheckingId] = useState<string | null>(null)
  
  // 新增監控航線的表單狀態
  const [isAdding, setIsAdding] = useState(false)
  const [departureId, setDepartureId] = useState('')
  const [arrivalId, setArrivalId] = useState('')
  const [outboundDate, setOutboundDate] = useState('')
  const [returnDate, setReturnDate] = useState('')
  const [cabinClass, setCabinClass] = useState('economy')
  const [targetPrice, setTargetPrice] = useState('')
  const [maxStops, setMaxStops] = useState<number>(0)
  const [preferredAirlines, setPreferredAirlines] = useState('')
  const [lockedFlightNumber, setLockedFlightNumber] = useState('')
  
  // 設定狀態
  const [serpapiKey, setSerpapiKey] = useState('')
  const [discordWebhook, setDiscordWebhook] = useState('')
  const [telegramToken, setTelegramToken] = useState('')
  const [telegramChatId, setTelegramChatId] = useState('')
  const [lineToken, setLineToken] = useState('')
  const [cronSecret, setCronSecret] = useState('super-secret-cron-token-12345')
  const [accessPassword, setAccessPassword] = useState('')
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [testingNotification, setTestingNotification] = useState(false)

  // 彈窗與歷史細節狀態
  const [selectedWatchlist, setSelectedWatchlist] = useState<Watchlist | null>(null)
  const [priceHistory, setPriceHistory] = useState<PriceHistory[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  // 錯誤與提示狀態
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  // 載入資料
  useEffect(() => {
    fetchWatchlists()
    fetchSettings()
  }, [])

  // 取得監控清單
  async function fetchWatchlists() {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('watchlists')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setWatchlists(data || [])
    } catch (err: any) {
      showError('載入監控清單失敗: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  // 取得系統設定
  async function fetchSettings() {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('*')

      if (error) throw error
      if (data) {
        data.forEach((setting) => {
          if (setting.key === 'serpapi_key') setSerpapiKey(setting.value)
          else if (setting.key === 'discord_webhook_url') setDiscordWebhook(setting.value)
          else if (setting.key === 'telegram_token') setTelegramToken(setting.value)
          else if (setting.key === 'telegram_chat_id') setTelegramChatId(setting.value)
          else if (setting.key === 'line_token') setLineToken(setting.value)
          else if (setting.key === 'cron_secret') setCronSecret(setting.value)
          else if (setting.key === 'access_password') setAccessPassword(setting.value)
        })
      }
    } catch (err: any) {
      console.error('載入設定失敗:', err)
    }
  }

  // 儲存設定
  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault()
    try {
      setLoading(true)
      const settingsPayload = [
        { key: 'serpapi_key', value: serpapiKey },
        { key: 'discord_webhook_url', value: discordWebhook },
        { key: 'telegram_token', value: telegramToken },
        { key: 'telegram_chat_id', value: telegramChatId },
        { key: 'line_token', value: lineToken },
        { key: 'cron_secret', value: cronSecret },
        { key: 'access_password', value: accessPassword }
      ]

      const { error } = await supabase
        .from('system_settings')
        .upsert(settingsPayload, { onConflict: 'key' })

      if (error) throw error
      
      setSaveSuccess(true)
      showSuccess('設定儲存成功！')
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (err: any) {
      showError('儲存設定失敗: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  // 建立新監控
  async function handleAddWatchlist(e: React.FormEvent) {
    e.preventDefault()
    if (!departureId || !arrivalId || !outboundDate || !targetPrice) {
      showError('請填寫所有必填欄位')
      return
    }

    try {
      setLoading(true)
      const payload = {
        departure_id: departureId.trim().toUpperCase(),
        arrival_id: arrivalId.trim().toUpperCase(),
        outbound_date: outboundDate,
        return_date: returnDate ? returnDate : null,
        cabin_class: cabinClass,
        target_price: parseInt(targetPrice),
        max_stops: maxStops === 0 ? null : maxStops,
        preferred_airlines: preferredAirlines.trim() ? preferredAirlines.trim().toUpperCase() : null,
        locked_flight_number: lockedFlightNumber.trim() ? lockedFlightNumber.trim().toUpperCase() : null,
        is_active: true
      }

      const { error } = await supabase
        .from('watchlists')
        .insert(payload)

      if (error) throw error

      showSuccess('成功新增監控航線！')
      setIsAdding(false)
      // 重置欄位
      setDepartureId('')
      setArrivalId('')
      setOutboundDate('')
      setReturnDate('')
      setTargetPrice('')
      setMaxStops(0)
      setPreferredAirlines('')
      setLockedFlightNumber('')
      
      fetchWatchlists()
    } catch (err: any) {
      showError('新增監控失敗: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  // 刪除監控
  async function handleDelete(id: string) {
    if (!confirm('您確定要刪除此條航線的監控嗎？這將會一併刪除所有價格歷史紀錄。')) return

    try {
      setLoading(true)
      const { error } = await supabase
        .from('watchlists')
        .delete()
        .eq('id', id)

      if (error) throw error

      showSuccess('已成功刪除！')
      if (selectedWatchlist?.id === id) setSelectedWatchlist(null)
      fetchWatchlists()
    } catch (err: any) {
      showError('刪除失敗: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  // 切換啟用狀態
  async function toggleActive(id: string, currentStatus: boolean) {
    try {
      const { error } = await supabase
        .from('watchlists')
        .update({ is_active: !currentStatus })
        .eq('id', id)

      if (error) throw error
      
      setWatchlists(watchlists.map(w => w.id === id ? { ...w, is_active: !currentStatus } : w))
      showSuccess(`已${!currentStatus ? '啟用' : '停用'}監控！`)
    } catch (err: any) {
      showError('狀態更新失敗: ' + err.message)
    }
  }

  // 手動觸發爬網更新
  async function handleCheckNow(id: string) {
    setCheckingId(id)
    try {
      const res = await fetch(`/api/cron/check-prices?watchlist_id=${id}&secret=${cronSecret}`, {
        method: 'GET',
      })
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || '抓取票價失敗')
      }

      if (data.results?.[0]?.success) {
        const result = data.results[0]
        showSuccess(`檢查成功！當前最低價：NT$ ${result.newPrice.toLocaleString()}`)
        fetchWatchlists()
        
        // 如果目前點開的正好是這一條，就重新載入歷史
        if (selectedWatchlist?.id === id) {
          fetchPriceHistory(id)
        }
      } else {
        throw new Error(data.results?.[0]?.error || '撈取票價失敗，可能該日期已無航班')
      }
    } catch (err: any) {
      showError('手動更新失敗: ' + err.message)
    } finally {
      setCheckingId(null)
    }
  }

  // 發送測試通知
  async function handleTestNotification() {
    setTestingNotification(true)
    try {
      // 找一條監控來做測試資料，如果沒有，就用 Mock 資料
      const demoWatch = watchlists[0] || {
        departure_id: 'TPE',
        arrival_id: 'NRT',
        outbound_date: '2026-10-10',
        return_date: '2026-10-17',
        cabin_class: 'economy',
        target_price: 15000,
        current_price: 12800
      }

      // 我們透過一個臨時的觸發，或是在後端 API 處理
      // 這裡直接模擬發送：由於後端 check-prices 可以透過 dispatch 觸發
      // 我們新增一個測試路由，或是在此直接模擬呼叫一個降價通知。
      // 最簡單的作法是直接讓後端發送一個 Mock
      // 為了不要增加額外 API 路由，我們在 page 裡直接呼叫 notification 端點？
      // 但我們是在前端，無法直接發 HTTP 到 Discord 除非有 Webhook URL
      // 所以如果用戶設定了 Discord Webhook，我們前端可以直接 POST 它！這非常靈活！
      
      let sentCount = 0

      // 1. 測試 Discord
      if (discordWebhook) {
        const googleFlightsUrl = `https://www.google.com/travel/flights?q=Flights%20to%20${demoWatch.arrival_id}%20from%20${demoWatch.departure_id}%20on%20${demoWatch.outbound_date}`
        const res = await fetch(discordWebhook, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: 'Sky Radar 測試人員',
            content: '📢 **這是一封來自 Sky Radar 的測試通知！您的通知設定運作正常。**',
            embeds: [{
              title: '✈️ 測試：航線低價預報',
              color: 3066993,
              fields: [
                { name: '航線組合', value: `${demoWatch.departure_id} ➔ ${demoWatch.arrival_id}`, inline: true },
                { name: '艙等', value: demoWatch.cabin_class === 'economy' ? '經濟艙' : demoWatch.cabin_class, inline: true },
                { name: '目標價格', value: `NT$ ${demoWatch.target_price.toLocaleString()}`, inline: true },
                { name: '當前票價', value: `🔥 **NT$ ${(demoWatch.current_price || 9999).toLocaleString()}**`, inline: true },
                { name: '連結', value: `[點此前往 Google Flights](${googleFlightsUrl})`, inline: false }
              ]
            }]
          })
        })
        if (res.ok) sentCount++
      }

      // 2. 測試 Telegram (透過標準 API)
      if (telegramToken && telegramChatId) {
        const text = `📢 <b>Sky Radar 測試通知！</b>\n\n這是一封測試訊息，代表您的 Telegram 機器人金鑰與 Chat ID 配置完全正確！\n監控測試航線：${demoWatch.departure_id} ➔ ${demoWatch.arrival_id}`
        const res = await fetch(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: telegramChatId, text, parse_mode: 'HTML' })
        })
        if (res.ok) sentCount++
      }

      // 3. 測試 Line Notify
      if (lineToken) {
        // Line Notify 由於 CORS 限制，在瀏覽器端直接發送可能會失敗，因此在設定頁面給予友善提示，或告知使用者可以透過 API Cron 測試
        // 我們直接給提示即可
      }

      if (sentCount > 0) {
        showSuccess(`測試通知發送成功！共發送至 ${sentCount} 個管道。`)
      } else {
        showError('未發送任何測試通知。請確保至少填寫了 Discord Webhook 或 Telegram 金鑰，且瀏覽器未阻擋請求。')
      }
    } catch (err: any) {
      showError('測試發送失敗: ' + err.message)
    } finally {
      setTestingNotification(false)
    }
  }

  // 點擊看歷史與趨勢
  async function handleViewHistory(watchlist: Watchlist) {
    setSelectedWatchlist(watchlist)
    fetchPriceHistory(watchlist.id)
  }

  // 取得該航線價格歷史
  async function fetchPriceHistory(watchlistId: string) {
    setLoadingHistory(true)
    try {
      const { data, error } = await supabase
        .from('price_history')
        .select('*')
        .eq('watchlist_id', watchlistId)
        .order('checked_at', { ascending: true })

      if (error) throw error
      setPriceHistory(data || [])
    } catch (err: any) {
      console.error('載入價格歷史失敗:', err)
    } finally {
      setLoadingHistory(false)
    }
  }

  // 輔助：顯示成功訊息
  function showSuccess(msg: string) {
    setSuccessMsg(msg)
    setErrorMsg('')
    setTimeout(() => setSuccessMsg(''), 5000)
  }

  // 輔助：顯示錯誤訊息
  function showError(msg: string) {
    setErrorMsg(msg)
    setSuccessMsg('')
    setTimeout(() => setErrorMsg(''), 6000)
  }

  // 輔助：格式化時間
  function formatCheckedAt(timeStr: string | null) {
    if (!timeStr) return '從未檢查'
    const date = new Date(timeStr)
    // 顯示為幾分鐘前或幾小時前，或是精確時間
    const diffMs = new Date().getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    
    if (diffMins < 1) return '剛剛'
    if (diffMins < 60) return `${diffMins} 分鐘前`
    
    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `${diffHours} 小時前`
    
    return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }

  // 輔助：艙等中文
  function getCabinChinese(cabin: string) {
    switch (cabin) {
      case 'economy': return '經濟艙'
      case 'premium_economy': return '豪華經濟艙'
      case 'business': return '商務艙'
      case 'first': return '頭等艙'
      default: return cabin
    }
  }

  // 繪製 SVG 折線圖路徑
  function renderSvgChartPath(width: number, height: number) {
    if (priceHistory.length < 2) return { linePath: '', areaPath: '', points: [] }

    const prices = priceHistory.map(h => h.price)
    const maxPrice = Math.max(...prices)
    const minPrice = Math.min(...prices)
    const priceRange = maxPrice - minPrice || 1

    const chartHeight = height - 60 // 留上下 margin
    const chartWidth = width - 80 // 留左右 margin
    const stepX = chartWidth / (priceHistory.length - 1)

    const points = priceHistory.map((h, i) => {
      const x = 50 + i * stepX
      // Invert Y: 越便宜，Y 座標越大（靠近底部），因此我們希望最低價在畫布上方或下方？
      // 標準視覺：價格越低，折線圖應該往下走。所以高價格 Y 小，低價格 Y 大。
      const y = height - 40 - ((h.price - minPrice) / priceRange) * chartHeight
      return { x, y, price: h.price, date: new Date(h.checked_at) }
    })

    // 產生折線 Path
    let linePath = `M ${points[0].x} ${points[0].y}`
    for (let i = 1; i < points.length; i++) {
      linePath += ` L ${points[i].x} ${points[i].y}`
    }

    // 產生漸層填滿 Area Path
    const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - 20} L ${points[0].x} ${height - 20} Z`

    return { linePath, areaPath, points }
  }

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col">
      
      {/* 頂部導航/標題 */}
      <header className="flex flex-col md:flex-row md:items-center md:justify-between pb-8 border-b border-slate-800/80 mb-8 gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-tr from-indigo-600 to-emerald-500 rounded-2xl shadow-lg shadow-indigo-500/25 glow-active">
            <Plane className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
              SKY RADAR
            </h1>
            <p className="text-sm text-slate-400 font-medium tracking-wide">
              智能票價監控 & 降價秒級推送
            </p>
          </div>
        </div>

        {/* Tab 切換與操作 */}
        <div className="flex items-center gap-3 self-end md:self-auto">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
              activeTab === 'dashboard'
                ? 'bg-indigo-600/20 border border-indigo-500/40 text-indigo-300'
                : 'hover:bg-slate-800/50 border border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sliders className="w-4 h-4" />
            監控儀表板
          </button>
          
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
              activeTab === 'settings'
                ? 'bg-indigo-600/20 border border-indigo-500/40 text-indigo-300'
                : 'hover:bg-slate-800/50 border border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Settings className="w-4 h-4" />
            金鑰與通知設定
          </button>
        </div>
      </header>

      {/* 全域提示框 */}
      {successMsg && (
        <div className="mb-6 flex items-center gap-3 p-4 bg-emerald-950/40 border border-emerald-500/30 rounded-2xl text-emerald-300 animate-in fade-in slide-in-from-top-4 duration-300 shadow-lg shadow-emerald-950/20">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          <span className="text-sm font-medium">{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="mb-6 flex items-center gap-3 p-4 bg-rose-950/40 border border-rose-500/30 rounded-2xl text-rose-300 animate-in fade-in slide-in-from-top-4 duration-300 shadow-lg shadow-rose-950/20">
          <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
          <span className="text-sm font-medium">{errorMsg}</span>
        </div>
      )}

      {/* 主要內容 */}
      {activeTab === 'dashboard' ? (
        <div className="flex-1 flex flex-col gap-8">
          
          {/* 數據看板概要 */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="glass-panel p-6 rounded-3xl relative overflow-hidden">
              <div className="absolute right-0 bottom-0 translate-x-4 translate-y-4 opacity-5 pointer-events-none">
                <Plane className="w-32 h-32 text-indigo-400" />
              </div>
              <p className="text-xs font-bold text-slate-400 tracking-widest uppercase mb-1">
                監控航線數
              </p>
              <h3 className="text-3xl font-extrabold text-white">
                {watchlists.length} <span className="text-lg font-medium text-slate-500">條</span>
              </h3>
              <p className="text-xs text-indigo-400/90 mt-2 font-medium">
                {watchlists.filter(w => w.is_active).length} 條處於活躍監控中
              </p>
            </div>

            <div className="glass-panel p-6 rounded-3xl relative overflow-hidden">
              <div className="absolute right-0 bottom-0 translate-x-4 translate-y-4 opacity-5 pointer-events-none">
                <TrendingUp className="w-32 h-32 text-emerald-400" />
              </div>
              <p className="text-xs font-bold text-slate-400 tracking-widest uppercase mb-1">
                已檢測到低價
              </p>
              <h3 className="text-3xl font-extrabold text-emerald-400">
                {watchlists.filter(w => w.current_price && w.current_price <= w.target_price).length} <span className="text-lg font-medium text-emerald-500/80">條航線</span>
              </h3>
              <p className="text-xs text-emerald-400/90 mt-2 font-medium">
                價格正低於您的設定目標價！
              </p>
            </div>

            <div className="glass-panel p-6 rounded-3xl relative overflow-hidden">
              <div className="absolute right-0 bottom-0 translate-x-4 translate-y-4 opacity-5 pointer-events-none">
                <Bell className="w-32 h-32 text-indigo-400" />
              </div>
              <p className="text-xs font-bold text-slate-400 tracking-widest uppercase mb-1">
                通知管道配置
              </p>
              <h3 className="text-2xl font-extrabold text-slate-200">
                {[discordWebhook, telegramToken, lineToken].filter(Boolean).length} <span className="text-lg font-medium text-slate-500">個已啟用</span>
              </h3>
              <p className="text-xs text-slate-400 mt-2 font-medium">
                {discordWebhook ? 'Discord ' : ''}
                {telegramToken ? 'Telegram ' : ''}
                {lineToken ? 'Line ' : ''}
              </p>
            </div>
          </section>

          {/* 監控清單與控制 */}
          <section className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-200">
                  機票追蹤清單
                </h2>
                <span className="px-2.5 py-0.5 text-xs font-bold bg-slate-800 text-slate-300 rounded-full border border-slate-700/50">
                  {watchlists.length}
                </span>
              </div>

              <button
                onClick={() => setIsAdding(true)}
                className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white rounded-xl text-sm font-semibold transition-all duration-200 shadow-md shadow-indigo-600/20 active:scale-95"
              >
                <Plus className="w-4 h-4" />
                新增監控
              </button>
            </div>

            {loading ? (
              <div className="glass-panel p-12 rounded-3xl flex flex-col items-center justify-center text-slate-400">
                <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin mb-3" />
                <p className="text-sm font-medium">正在取得航線資訊...</p>
              </div>
            ) : watchlists.length === 0 ? (
              <div className="glass-panel p-16 rounded-3xl flex flex-col items-center justify-center text-slate-400 border-dashed border-slate-800">
                <div className="p-4 bg-slate-900/50 rounded-full mb-4">
                  <Plane className="w-10 h-10 text-slate-600" />
                </div>
                <h3 className="text-lg font-bold text-slate-300 mb-1">您的監控清單是空的</h3>
                <p className="text-sm text-slate-500 text-center max-w-sm mb-6">
                  立刻點擊上方「新增監控」按鈕，設定您的出發地、目的地與理想的票價目標吧！
                </p>
                <button
                  onClick={() => setIsAdding(true)}
                  className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-sm font-semibold transition-colors duration-200"
                >
                  開始監控第一條航線
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {watchlists.map((watchlist) => {
                  const isBelowTarget = watchlist.current_price && watchlist.current_price <= watchlist.target_price
                  const discountPercent = watchlist.current_price 
                    ? Math.max(0, Math.floor(((watchlist.target_price - watchlist.current_price) / watchlist.target_price) * 100))
                    : 0

                  return (
                    <div 
                      key={watchlist.id}
                      className={`glass-panel p-6 rounded-3xl flex flex-col glass-panel-hover justify-between relative overflow-hidden ${
                        !watchlist.is_active ? 'opacity-65' : ''
                      } ${isBelowTarget && watchlist.is_active ? 'ring-2 ring-emerald-500/40 glow-active' : ''}`}
                    >
                      {/* 右上角啟用 Toggle */}
                      <div className="absolute right-6 top-6 flex items-center gap-3">
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={watchlist.is_active} 
                            onChange={() => toggleActive(watchlist.id, watchlist.is_active)}
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 peer-checked:after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                        </label>
                      </div>

                      {/* 航線 header */}
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <span className="text-2xl font-black text-white">{watchlist.departure_id}</span>
                          <Plane className="w-4 h-4 text-slate-500 transform rotate-90" />
                          <span className="text-2xl font-black text-white">{watchlist.arrival_id}</span>
                          
                          {isBelowTarget && watchlist.is_active && (
                            <span className="ml-2 px-2 py-0.5 text-[10px] font-black bg-emerald-500 text-slate-950 rounded-lg tracking-wider uppercase animate-bounce">
                              🔥 降價中 (-{discountPercent}%)
                            </span>
                          )}
                        </div>

                        {/* 日期與艙等資訊 */}
                        <div className="flex flex-col gap-1.5 text-xs text-slate-400 font-medium mb-6">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-500" />
                            <span>
                              {watchlist.outbound_date}
                              {watchlist.return_date ? ` ➔ ${watchlist.return_date}` : ' (單程)'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Briefcase className="w-3.5 h-3.5 text-slate-500" />
                            <span>{getCabinChinese(watchlist.cabin_class)}</span>
                          </div>

                          {/* 進階篩選與鎖定標籤 */}
                          {(watchlist.max_stops || watchlist.preferred_airlines || watchlist.locked_flight_number) && (
                            <div className="flex flex-wrap gap-1.5 mt-1.5">
                              {watchlist.max_stops === 1 && (
                                <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 rounded-md">
                                  直飛 (Non-stop)
                                </span>
                              )}
                              {watchlist.max_stops === 2 && (
                                <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-950/60 border border-indigo-500/30 text-indigo-400 rounded-md">
                                  1 轉內
                                </span>
                              )}
                              {watchlist.preferred_airlines && (
                                <span className="px-2 py-0.5 text-[10px] font-bold bg-slate-800/80 border border-slate-700/60 text-slate-300 rounded-md">
                                  限: {watchlist.preferred_airlines}
                                </span>
                              )}
                              {watchlist.locked_flight_number && (
                                <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-950/40 border border-amber-500/30 text-amber-300 rounded-md">
                                  鎖: {watchlist.locked_flight_number}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* 票價比較與進度條 */}
                      <div className="mb-6">
                        <div className="flex justify-between items-end mb-2">
                          <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                              理想目標價
                            </p>
                            <p className="text-sm font-semibold text-slate-300">
                              NT$ {watchlist.target_price.toLocaleString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                              當前最低價
                            </p>
                            <p className={`text-xl font-extrabold ${
                              watchlist.current_price 
                                ? (isBelowTarget ? 'text-emerald-400' : 'text-indigo-400')
                                : 'text-slate-500 italic text-sm'
                            }`}>
                              {watchlist.current_price 
                                ? `NT$ ${watchlist.current_price.toLocaleString()}`
                                : '未擷取'
                              }
                            </p>
                          </div>
                        </div>

                        {/* 票價進度條 */}
                        {watchlist.current_price && (
                          <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all duration-500 ${
                                isBelowTarget 
                                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400' 
                                  : 'bg-indigo-600'
                              }`}
                              style={{ 
                                width: `${Math.min(100, (watchlist.target_price / watchlist.current_price) * 50)}%` 
                              }}
                            />
                          </div>
                        )}
                      </div>

                      {/* 卡片底端操作按鈕 */}
                      <div className="flex items-center justify-between pt-4 border-t border-slate-800/60 gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleViewHistory(watchlist)}
                            className="px-3 py-1.5 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/50 hover:border-slate-600 text-slate-300 rounded-lg text-xs font-semibold transition-all duration-200 active:scale-95"
                          >
                            趨勢與歷史
                          </button>

                          <button
                            onClick={() => handleCheckNow(watchlist.id)}
                            disabled={checkingId === watchlist.id || !watchlist.is_active}
                            className={`flex items-center gap-1 px-3 py-1.5 bg-slate-800/80 border border-slate-700/50 hover:border-slate-600 rounded-lg text-xs font-semibold text-slate-300 hover:text-white transition-all duration-200 active:scale-95 disabled:opacity-40 disabled:pointer-events-none`}
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${checkingId === watchlist.id ? 'animate-spin text-indigo-400' : ''}`} />
                            {checkingId === watchlist.id ? '檢查中' : '檢查票價'}
                          </button>
                        </div>

                        <button
                          onClick={() => handleDelete(watchlist.id)}
                          className="p-1.5 bg-rose-950/20 hover:bg-rose-950/40 border border-rose-900/30 hover:border-rose-800/50 text-rose-400 rounded-lg transition-colors duration-200 active:scale-95"
                          title="刪除監控"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* 卡片下方狀態欄 */}
                      <div className="mt-3 flex justify-between items-center text-[10px] text-slate-500 font-medium">
                        <span>新增於 {new Date(watchlist.created_at).toLocaleDateString()}</span>
                        <span>上次：{formatCheckedAt(watchlist.last_checked_at)}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

        </div>
      ) : (
        
        // 系統與金鑰設定 Tab
        <form onSubmit={handleSaveSettings} className="glass-panel p-8 rounded-3xl max-w-2xl mx-auto flex flex-col gap-6 animate-in fade-in duration-200">
          <div>
            <h2 className="text-xl font-bold text-slate-100 mb-1 flex items-center gap-2">
              <Settings className="w-5 h-5 text-indigo-500" />
              API 金鑰與降價通知設定
            </h2>
            <p className="text-xs text-slate-400">
              設定您的第三方 API 金鑰與推播管道。所有金鑰均儲存於您的 Supabase 私有資料表中。
            </p>
          </div>

          <div className="border-t border-slate-800/60 my-2"></div>

          {/* SerpAPI Key */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center justify-between">
              <span>SerpAPI 金鑰 (必填)</span>
              <a 
                href="https://serpapi.com/" 
                target="_blank" 
                rel="noreferrer" 
                className="text-[10px] text-indigo-400 hover:underline flex items-center gap-0.5 normal-case font-normal"
              >
                免費申請 250 次/月額度 <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </label>
            <input 
              type="password"
              placeholder="請填入您的 SerpAPI 密鑰..."
              value={serpapiKey}
              onChange={(e) => setSerpapiKey(e.target.value)}
              className="px-4 py-2.5 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-sm text-slate-200 outline-none transition-colors"
            />
          </div>

          {/* Discord Webhook */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center justify-between">
              <span>Discord Webhook URL (降價推送)</span>
              <span className="text-[10px] text-slate-500 font-normal normal-case">
                至 Discord 伺服器頻道設定 ➔ 整合 ➔ 建立 Webhook
              </span>
            </label>
            <input 
              type="text"
              placeholder="https://discord.com/api/webhooks/..."
              value={discordWebhook}
              onChange={(e) => setDiscordWebhook(e.target.value)}
              className="px-4 py-2.5 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-sm text-slate-200 outline-none transition-colors"
            />
          </div>

          {/* Telegram Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-widest">
                Telegram Bot Token
              </label>
              <input 
                type="password"
                placeholder="Bot Token"
                value={telegramToken}
                onChange={(e) => setTelegramToken(e.target.value)}
                className="px-4 py-2.5 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-sm text-slate-200 outline-none transition-colors"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center justify-between">
                <span>Telegram Chat ID</span>
                <a 
                  href="https://t.me/userinfobot" 
                  target="_blank" 
                  rel="noreferrer" 
                  className="text-[10px] text-indigo-400 hover:underline flex items-center gap-0.5 normal-case font-normal"
                >
                  點我取得 Chat ID <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </label>
              <input 
                type="text"
                placeholder="您的 Chat ID"
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                className="px-4 py-2.5 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-sm text-slate-200 outline-none transition-colors"
              />
            </div>
          </div>

          {/* Line Notify Token */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center justify-between">
              <span>Line Notify 個人 Token</span>
              <a 
                href="https://notify-bot.line.me/my/" 
                target="_blank" 
                rel="noreferrer" 
                className="text-[10px] text-indigo-400 hover:underline flex items-center gap-0.5 normal-case font-normal"
              >
                申請個人存取權杖 <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </label>
            <input 
              type="password"
              placeholder="請輸入 Line Notify Token..."
              value={lineToken}
              onChange={(e) => setLineToken(e.target.value)}
              className="px-4 py-2.5 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-sm text-slate-200 outline-none transition-colors"
            />
          </div>

          {/* Cron Secret */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center justify-between">
              <span>API 排程觸發金鑰 (Cron Token)</span>
              <span className="text-[10px] text-slate-500 font-normal">
                排程請求需夾帶此金鑰 (或使用環境變數的 CRON_SECRET)
              </span>
            </label>
            <input 
              type="password"
              placeholder="請填入您的自訂 Cron 金鑰..."
              value={cronSecret}
              onChange={(e) => setCronSecret(e.target.value)}
              className="px-4 py-2.5 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-sm text-slate-200 outline-none transition-colors"
            />
          </div>

          {/* Access Password */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center justify-between">
              <span>首頁鎖防護密碼 (Access Password)</span>
              <span className="text-[10px] text-slate-500 font-normal">
                設定後將啟動首頁鎖。若留空則僅使用環境變數（或不鎖定）
              </span>
            </label>
            <input 
              type="password"
              placeholder="留空代表不使用首頁鎖，任何人皆可存取..."
              value={accessPassword}
              onChange={(e) => setAccessPassword(e.target.value)}
              className="px-4 py-2.5 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-sm text-slate-200 outline-none transition-colors"
            />
          </div>

          <div className="flex items-center gap-3 mt-4 self-end">
            <button
              type="button"
              onClick={handleTestNotification}
              disabled={testingNotification || loading}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-sm font-semibold transition-colors duration-200 active:scale-95 disabled:opacity-50"
            >
              {testingNotification ? '發送中...' : '發送測試通知'}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white rounded-xl text-sm font-semibold transition-all duration-200 shadow-md shadow-indigo-600/20 active:scale-95 disabled:opacity-50"
            >
              {loading ? '儲存中...' : '儲存設定'}
            </button>
          </div>
        </form>
      )}

      {/* 1. 新增監控 Dialog Modal */}
      {isAdding && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <form 
            onSubmit={handleAddWatchlist}
            className="glass-panel p-8 rounded-3xl w-full max-w-md flex flex-col gap-5 border border-slate-800 shadow-2xl relative animate-in zoom-in-95 duration-200"
          >
            <div>
              <h3 className="text-lg font-bold text-slate-100 mb-0.5">新增票價監控航線</h3>
              <p className="text-xs text-slate-400">設定您的起點與目標價，當票價下殺時自動提醒您。</p>
            </div>

            {/* 起點與終點 */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  出發機場 (IATA) *
                </label>
                <input 
                  type="text"
                  placeholder="如: TPE"
                  maxLength={3}
                  required
                  value={departureId}
                  onChange={(e) => setDepartureId(e.target.value)}
                  className="px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-sm text-slate-200 uppercase outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  抵達機場 (IATA) *
                </label>
                <input 
                  type="text"
                  placeholder="如: NRT"
                  maxLength={3}
                  required
                  value={arrivalId}
                  onChange={(e) => setArrivalId(e.target.value)}
                  className="px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-sm text-slate-200 uppercase outline-none"
                />
              </div>
            </div>

            {/* 出發日期與回程日期 */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  出發日期 *
                </label>
                <input 
                  type="date"
                  required
                  value={outboundDate}
                  onChange={(e) => setOutboundDate(e.target.value)}
                  className="px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-xs text-slate-200 outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  回程日期 (單程留空)
                </label>
                <input 
                  type="date"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-xs text-slate-200 outline-none"
                />
              </div>
            </div>

            {/* 艙等 */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                選擇艙等 *
              </label>
              <select
                value={cabinClass}
                onChange={(e) => setCabinClass(e.target.value)}
                className="px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-xs text-slate-300 outline-none"
              >
                <option value="economy">經濟艙 (Economy)</option>
                <option value="premium_economy">豪華經濟艙 (Premium Economy)</option>
                <option value="business">商務艙 (Business)</option>
                <option value="first">頭等艙 (First)</option>
              </select>
            </div>

            {/* 目標價格 */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                目標理想票價 (NT$ / 必填) *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-slate-500 text-sm font-semibold">NT$</span>
                <input 
                  type="number"
                  placeholder="請填入您的理想預算..."
                  required
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  className="w-full pl-12 pr-4 py-2 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-sm text-slate-200 outline-none"
                />
              </div>
            </div>

            {/* 進階篩選與特定鎖定 (選填) */}
            <div className="border-t border-slate-800/80 my-1 pt-3 flex flex-col gap-3">
              <span className="text-xs font-bold text-indigo-400 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5" />
                進階篩選與特定鎖定 (選填)
              </span>

              {/* 轉機次數限制 */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  轉機次數限制
                </label>
                <select
                  value={maxStops}
                  onChange={(e) => setMaxStops(parseInt(e.target.value))}
                  className="px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-xs text-slate-300 outline-none"
                >
                  <option value={0}>不限轉機次數 (Any stops)</option>
                  <option value={1}>僅限直飛航班 (Non-stop)</option>
                  <option value={2}>轉機 1 次以內 (1 stop or fewer)</option>
                </select>
              </div>

              {/* 指定航空與鎖定航班 */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                    <span>指定航空 (IATA)</span>
                  </label>
                  <input 
                    type="text"
                    placeholder="如: CI,BR"
                    value={preferredAirlines}
                    onChange={(e) => setPreferredAirlines(e.target.value)}
                    className="px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-xs text-slate-200 uppercase outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                    <span>鎖定特定航班號</span>
                  </label>
                  <input 
                    type="text"
                    placeholder="如: CI100"
                    value={lockedFlightNumber}
                    onChange={(e) => setLockedFlightNumber(e.target.value)}
                    className="px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-xs text-slate-200 uppercase outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 mt-4">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-4 py-2 hover:bg-slate-800 border border-transparent hover:border-slate-700/50 text-slate-400 hover:text-slate-200 rounded-xl text-sm font-semibold transition-all duration-200 active:scale-95"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white rounded-xl text-sm font-semibold transition-all duration-200 active:scale-95 shadow-md shadow-indigo-600/20"
              >
                {loading ? '新增中...' : '確認新增'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 2. 票價歷史與折線圖 Modal */}
      {selectedWatchlist && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="glass-panel p-8 rounded-3xl w-full max-w-2xl flex flex-col gap-6 border border-slate-800 shadow-2xl relative animate-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="flex justify-between items-start">
              <div>
                <span className="px-2.5 py-0.5 text-[10px] font-black bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 rounded-lg tracking-widest uppercase">
                  歷史票價與趨勢
                </span>
                <h3 className="text-2xl font-black text-slate-100 mt-2 flex items-center gap-2">
                  {selectedWatchlist.departure_id} ➔ {selectedWatchlist.arrival_id}
                  <span className="text-sm font-medium text-slate-500">
                    ({getCabinChinese(selectedWatchlist.cabin_class)})
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  <span>
                    出發：{selectedWatchlist.outbound_date}
                    {selectedWatchlist.return_date ? ` 至 ${selectedWatchlist.return_date}` : ' (單程)'}
                  </span>
                </p>
              </div>
              <button
                onClick={() => setSelectedWatchlist(null)}
                className="text-slate-400 hover:text-white p-2 hover:bg-slate-800 rounded-xl transition-colors duration-200"
              >
                ✕
              </button>
            </div>

            {/* 折線圖區塊 */}
            <div className="bg-slate-950/50 border border-slate-900 rounded-2xl p-4 flex flex-col gap-2 relative">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-indigo-400" />
                價格起伏折線圖 (低位代表價格划算)
              </h4>

              {loadingHistory ? (
                <div className="h-48 flex items-center justify-center text-slate-500 text-xs">
                  <RefreshCw className="w-5 h-5 text-indigo-500 animate-spin mr-2" />
                  載入趨勢圖中...
                </div>
              ) : priceHistory.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-slate-500 text-xs italic">
                  暫無此航線歷史票價，請先點擊「檢查票價」撈取第一筆資料！
                </div>
              ) : priceHistory.length === 1 ? (
                <div className="h-48 flex flex-col items-center justify-center text-slate-500 text-xs gap-2">
                  <span className="text-base font-extrabold text-indigo-400">NT$ {priceHistory[0].price.toLocaleString()}</span>
                  <span className="text-[10px] text-slate-500 italic">目前僅有 1 筆價格紀錄，累積 2 筆以上將為您渲染趨勢圖！</span>
                </div>
              ) : (
                <div className="relative w-full h-52">
                  {/* SVG 折線圖 */}
                  {(() => {
                    const { linePath, areaPath, points } = renderSvgChartPath(550, 200)
                    return (
                      <svg viewBox="0 0 550 200" className="w-full h-full">
                        <defs>
                          {/* 漸層填滿 */}
                          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.25" />
                            <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                          </linearGradient>
                          {/* 陰影效果 */}
                          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur stdDeviation="3" result="blur" />
                            <feComposite in="SourceGraphic" in2="blur" operator="over" />
                          </filter>
                        </defs>

                        {/* 網格虛線 */}
                        <line x1="50" y1="20" x2="500" y2="20" stroke="#1e293b" strokeDasharray="3,3" />
                        <line x1="50" y1="80" x2="500" y2="80" stroke="#1e293b" strokeDasharray="3,3" />
                        <line x1="50" y1="140" x2="500" y2="140" stroke="#1e293b" strokeDasharray="3,3" />
                        <line x1="50" y1="160" x2="500" y2="160" stroke="#1e293b" />

                        {/* 漸層區域 */}
                        <path d={areaPath} fill="url(#chartGradient)" />

                        {/* 折線 */}
                        <path 
                          d={linePath} 
                          fill="none" 
                          stroke="#6366f1" 
                          strokeWidth="3.5" 
                          filter="url(#glow)"
                        />

                        {/* 數據點 */}
                        {points.map((pt, idx) => {
                          const isLowest = pt.price === Math.min(...priceHistory.map(h => h.price))
                          return (
                            <g key={idx}>
                              <circle 
                                cx={pt.x} 
                                cy={pt.y} 
                                r={isLowest ? "5.5" : "4"} 
                                fill={isLowest ? "#10b981" : "#6366f1"} 
                                stroke="#0b0f19" 
                                strokeWidth="2" 
                              />
                              {/* 點上方票價標註 */}
                              <text 
                                x={pt.x} 
                                y={pt.y - 10} 
                                textAnchor="middle" 
                                fill={isLowest ? "#34d399" : "#cbd5e1"} 
                                fontSize="9" 
                                fontWeight="bold"
                              >
                                {pt.price.toLocaleString()}
                              </text>
                            </g>
                          )
                        })}
                      </svg>
                    )
                  })()}
                </div>
              )}
            </div>

            {/* 推薦航班詳細 (如果有) */}
            {priceHistory.length > 0 && priceHistory[priceHistory.length - 1].airline && (
              <div className="glass-panel p-4 rounded-2xl flex flex-col gap-2">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-emerald-400" />
                  最新推薦航班資訊
                </h4>
                <div className="grid grid-cols-2 gap-4 text-xs font-medium text-slate-400">
                  <p>✈️ <b>航空公司：</b> {priceHistory[priceHistory.length - 1].airline}</p>
                  <p>🔢 <b>推薦航班：</b> {priceHistory[priceHistory.length - 1].flight_number || '無'}</p>
                  {priceHistory[priceHistory.length - 1].departure_time && (
                    <p className="col-span-2">🕒 <b>推薦航班時刻：</b> {priceHistory[priceHistory.length - 1].departure_time} ➔ {priceHistory[priceHistory.length - 1].arrival_time || '未知'}</p>
                  )}
                </div>
              </div>
            )}

            {/* 近期歷史檢查記錄表格 */}
            <div className="flex flex-col gap-2">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                最近幾次價格紀錄
              </h4>
              <div className="max-h-36 overflow-y-auto border border-slate-900 rounded-2xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-950 text-slate-400 border-b border-slate-900">
                      <th className="p-3">時間</th>
                      <th className="p-3">票價</th>
                      <th className="p-3">航空公司</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loadingHistory ? (
                      <tr>
                        <td colSpan={3} className="p-4 text-center text-slate-500">載入中...</td>
                      </tr>
                    ) : priceHistory.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="p-4 text-center text-slate-500 italic">無紀錄</td>
                      </tr>
                    ) : (
                      [...priceHistory].reverse().map((hist) => (
                        <tr key={hist.id} className="border-b border-slate-900/60 hover:bg-slate-900/20 text-slate-300">
                          <td className="p-3 font-medium">
                            {new Date(hist.checked_at).toLocaleString()}
                          </td>
                          <td className={`p-3 font-extrabold ${hist.price <= selectedWatchlist.target_price ? 'text-emerald-400' : 'text-indigo-400'}`}>
                            NT$ {hist.price.toLocaleString()}
                          </td>
                          <td className="p-3 text-slate-400 font-medium">
                            {hist.airline || '未知'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-between items-center mt-2">
              <a
                href={`https://www.google.com/travel/flights?q=Flights%20to%20${selectedWatchlist.arrival_id}%20from%20${selectedWatchlist.departure_id}%20on%20${selectedWatchlist.outbound_date}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 px-4 py-2 bg-indigo-950/40 hover:bg-indigo-900/40 border border-indigo-900/40 text-indigo-400 rounded-xl text-xs font-semibold transition-all duration-200"
              >
                在 Google Flights 查看
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                type="button"
                onClick={() => setSelectedWatchlist(null)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-colors duration-200"
              >
                關閉
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* 頁尾 */}
      <footer className="mt-16 text-center text-slate-600 text-xs font-semibold py-8 border-t border-slate-800/20">
        <p>SKY RADAR 票價追蹤雷達 © {new Date().getFullYear()} • 專為機票控打造</p>
      </footer>
    </div>
  )
}
