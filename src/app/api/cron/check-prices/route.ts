import { NextRequest, NextResponse } from 'next/server'
import { supabase, getSystemSetting } from '@/lib/supabase'
import { dispatchAlertNotifications } from '@/lib/notifications'

// 限制時間，避免 Vercel Serverless Function 逾時
export const maxDuration = 60 

/**
 * 艙等文字映射至 SerpAPI 參數
 */
function getSerpApiCabinClass(cabin: string): string {
  switch (cabin.toLowerCase()) {
    case 'economy':
      return '1'
    case 'premium_economy':
      return '2'
    case 'business':
      return '3'
    case 'first':
      return '4'
    default:
      return '1'
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const watchlistIdParam = searchParams.get('watchlist_id')
    const secretParam = searchParams.get('secret')

    // 1. 安全性檢查：驗證 Cron Secret (同時支援資料庫自訂金鑰與環境變數雙重比對)
    const dbCronSecret = await getSystemSetting('cron_secret')
    const localCronSecret = process.env.CRON_SECRET

    if (dbCronSecret || localCronSecret) {
      // 支援 Header 的 Bearer Token 或 Query Parameter 的 ?secret=
      const authHeader = request.headers.get('authorization')
      const token = authHeader ? authHeader.replace('Bearer ', '') : null

      const isAuthorized = 
        (dbCronSecret && (token === dbCronSecret || secretParam === dbCronSecret)) ||
        (localCronSecret && (token === localCronSecret || secretParam === localCronSecret))

      if (!isAuthorized) {
        return NextResponse.json({ error: 'Unauthorized: Invalid cron secret' }, { status: 401 })
      }
    }

    // 2. 獲取 SerpAPI 金鑰
    const serpapiKey = await getSystemSetting('serpapi_key')
    if (!serpapiKey || serpapiKey === 'YOUR_SERPAPI_API_KEY_HERE') {
      return NextResponse.json(
        { error: 'SerpAPI Key is missing. Please configure it in Settings.' },
        { status: 400 }
      )
    }

    // 3. 獲取需要監控的航線資料
    let query = supabase.from('watchlists').select('*').eq('is_active', true)

    // 支援手動觸發單一航線更新 (一鍵立即檢查)
    if (watchlistIdParam) {
      query = query.eq('id', watchlistIdParam)
    }

    const { data: watchlists, error: fetchError } = await query
    if (fetchError) {
      return NextResponse.json({ error: 'Fetch watchlists failed', details: fetchError }, { status: 500 })
    }

    if (!watchlists || watchlists.length === 0) {
      return NextResponse.json({ message: 'No active watchlists found', count: 0 })
    }

    const results = []

    // 4. 逐個監控航線調用 SerpAPI
    for (const watchlist of watchlists) {
      const {
        id,
        departure_id,
        arrival_id,
        outbound_date,
        return_date,
        cabin_class,
        target_price,
        current_price: prevPrice,
        max_stops,
        preferred_airlines,
        locked_flight_number
      } = watchlist

      try {
        // 建構 SerpAPI 參數
        const cabinCode = getSerpApiCabinClass(cabin_class)
        const params: Record<string, string> = {
          engine: 'google_flights',
          departure_id,
          arrival_id,
          outbound_date,
          travel_class: cabinCode,
          currency: 'TWD',
          api_key: serpapiKey
        }

        if (return_date) {
          params.return_date = return_date
          params.type = '1' // 來回票
        } else {
          params.type = '2' // 單程票
        }

        // 進階篩選：直飛與轉機次數限制
        if (max_stops === 1) {
          params.stops = '1' // 直飛
        } else if (max_stops === 2) {
          params.stops = '2' // 轉機 1 次以內
        }

        // 進階篩選：指定航空公司 (如 BR,CI)
        if (preferred_airlines && preferred_airlines.trim()) {
          const formattedAirlines = preferred_airlines
            .split(',')
            .map((s: string) => s.trim().toUpperCase())
            .filter(Boolean)
            .join(',')
          if (formattedAirlines) {
            params.include_airlines = formattedAirlines
          }
        }

        const queryUrl = `https://serpapi.com/search.json?${new URLSearchParams(params).toString()}`
        
        // 呼叫 SerpAPI
        const res = await fetch(queryUrl, { next: { revalidate: 0 } })
        if (!res.ok) {
          throw new Error(`SerpAPI error: ${res.status} ${res.statusText}`)
        }

        const data = await res.json()

        // 提取票價與航班細節
        let lowestPrice = null
        let selectedFlight = null

        // 進階鎖定：特定航班編號 (如 CI100)
        if (locked_flight_number && locked_flight_number.trim()) {
          const targetFlightNum = locked_flight_number.replace(/\s+/g, '').toUpperCase()
          
          // 合併所有可用的航班方案
          const allOptions = [
            ...(data.best_flights || []),
            ...(data.other_flights || [])
          ]

          // 尋找任一航段包含目標航班編號的方案
          const matchingOptions = allOptions.filter((option: any) => {
            return option.flights?.some((leg: any) => {
              const legNum = leg.flight_number ? leg.flight_number.replace(/\s+/g, '').toUpperCase() : ''
              return legNum === targetFlightNum
            })
          })

          if (matchingOptions.length > 0) {
            // 按照價格從低到高排序，取最划算的一個
            matchingOptions.sort((a: any, b: any) => (a.price || 999999) - (b.price || 999999))
            selectedFlight = matchingOptions[0]
            lowestPrice = selectedFlight.price || null
          } else {
            // 若該特定航班不存在，則此處 lowestPrice 為 null，代表今日沒有這班飛機
            console.warn(`未在 SerpAPI 回傳結果中找到指定的鎖定航班: ${locked_flight_number}`)
          }
        } else {
          // 預設邏輯：抓取全網最低票價
          lowestPrice = data.price_insights?.lowest_price || null

          const bestFlight = data.best_flights?.[0]
          if (!lowestPrice && bestFlight?.price) {
            lowestPrice = bestFlight.price
          }

          // 如果連最佳航班都沒有，試試 other_flights
          if (!lowestPrice && data.other_flights?.[0]?.price) {
            lowestPrice = data.other_flights[0].price
          }

          selectedFlight = bestFlight || data.other_flights?.[0] || null
        }

        if (lowestPrice === null) {
          results.push({ id, departure_id, arrival_id, success: false, error: 'No matching flight found or flight sold out' })
          continue
        }

        // 解析航班時刻與詳情
        const firstLeg = selectedFlight?.flights?.[0]
        const lastLeg = selectedFlight?.flights?.[selectedFlight.flights.length - 1]

        const airline = firstLeg?.airline || null
        const flightNumber = firstLeg?.flight_number || null
        const departureTime = firstLeg?.departure_airport?.time || null
        const arrivalTime = lastLeg?.arrival_airport?.time || null

        // 5. 寫入價格歷史紀錄
        const { error: historyError } = await supabase
          .from('price_history')
          .insert({
            watchlist_id: id,
            price: lowestPrice,
            airline,
            flight_number: flightNumber,
            departure_time: departureTime,
            arrival_time: arrivalTime
          })

        if (historyError) {
          console.error('寫入 price_history 失敗:', historyError)
        }

        // 6. 發送通知！現在改為不論是否低於目標價，每次檢查皆發送通知
        const isBelowTarget = lowestPrice <= target_price
        
        let notificationDispatched = true
        let notificationResults = null

        notificationResults = await dispatchAlertNotifications({
          departureId: departure_id,
          arrivalId: arrival_id,
          outboundDate: outbound_date,
          returnDate: return_date || undefined,
          cabinClass: cabin_class,
          targetPrice: target_price,
          currentPrice: lowestPrice,
          airline: airline || undefined,
          flightNumber: flightNumber || undefined,
          departureTime: departureTime || undefined,
          arrivalTime: arrivalTime || undefined,
          isBelowTarget: isBelowTarget // 傳入此欄位以決定是否 tag (discord) 與套用降價綠色樣式
        })

        // 7. 更新 watchlists 當前狀態
        const { error: updateError } = await supabase
          .from('watchlists')
          .update({
            current_price: lowestPrice,
            last_checked_at: new Date().toISOString()
          })
          .eq('id', id)

        if (updateError) {
          console.error('更新 watchlist 狀態失敗:', updateError)
        }

        results.push({
          id,
          route: `${departure_id}➔${arrival_id}`,
          success: true,
          previousPrice: prevPrice,
          newPrice: lowestPrice,
          targetPrice: target_price,
          notificationSent: notificationDispatched,
          notificationDetails: notificationResults
        })

        // 在迴圈間稍微等待 150 毫秒，避免被 SerpAPI 或資料庫限流
        await new Promise((resolve) => setTimeout(resolve, 150))

      } catch (innerErr: any) {
        console.error(`更新航線 [${departure_id}➔${arrival_id}] 失敗:`, innerErr)
        results.push({
          id,
          route: `${departure_id}➔${arrival_id}`,
          success: false,
          error: innerErr.message || 'Scraping error'
        })
      }
    }

    return NextResponse.json({
      message: 'Scraping process finished',
      processedCount: watchlists.length,
      results
    })

  } catch (err: any) {
    console.error('Scraper Cron Endpoint Error:', err)
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
