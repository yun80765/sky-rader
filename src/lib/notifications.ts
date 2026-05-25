import { getSystemSetting } from './supabase'

interface FlightAlertData {
  departureId: string
  arrivalId: string
  outboundDate: string
  returnDate?: string
  cabinClass: string
  targetPrice: number
  currentPrice: number
  airline?: string
  flightNumber?: string
  departureTime?: string
  arrivalTime?: string
  isBelowTarget?: boolean
}

/**
 * 格式化艙等名稱為中文
 */
function formatCabinClass(cabin: string): string {
  switch (cabin.toLowerCase()) {
    case 'economy':
      return '經濟艙'
    case 'premium_economy':
      return '豪華經濟艙'
    case 'business':
      return '商務艙'
    case 'first':
      return '頭等艙'
    default:
      return cabin
  }
}

/**
 * 產生 Google Flights 的搜尋網址深層連結
 */
function generateGoogleFlightsLink(data: FlightAlertData): string {
  const { departureId, arrivalId, outboundDate, returnDate, cabinClass } = data
  
  // 艙等代碼對照：economy -> e, premium_economy -> p, business -> b, first -> f
  let cabinCode = 'e'
  if (cabinClass.includes('premium')) cabinCode = 'p'
  else if (cabinClass.includes('business')) cabinCode = 'b'
  else if (cabinClass.includes('first')) cabinCode = 'f'

  const base = 'https://www.google.com/travel/flights'
  if (returnDate) {
    return `${base}?q=Flights%20to%20${arrivalId}%20from%20${departureId}%20on%20${outboundDate}%20through%20${returnDate}%20class%20${cabinCode}`
  } else {
    return `${base}?q=Flights%20to%20${arrivalId}%20from%20${departureId}%20on%20${outboundDate}%20oneway%20class%20${cabinCode}`
  }
}

/**
 * 發送 Discord Webhook 通知
 */
export async function sendDiscordNotification(webhookUrl: string, data: FlightAlertData): Promise<boolean> {
  if (!webhookUrl) return false

  try {
    const savings = data.targetPrice - data.currentPrice
    const cabinChinese = formatCabinClass(data.cabinClass)
    const googleFlightsUrl = generateGoogleFlightsLink(data)

    const isBelow = data.isBelowTarget ?? (data.currentPrice <= data.targetPrice)
    const content = isBelow 
      ? '🔔 **【低價震撼彈！】** <@everyone> 票價已跌破您的目標價！'
      : '📢 **【日常票價回報】** 最新票價更新'

    const embed = {
      title: isBelow ? '✈️ Sky Radar 票價降價特報！' : '✈️ Sky Radar 定時票價回報',
      description: isBelow 
        ? `🎉 您監控的航線價格已低於設定目標！\n[🔗 點此前往 Google Flights 訂票](${googleFlightsUrl})`
        : `📊 票價目前尚未低於目標，我們將持續為您監控。\n[🔗 點此前往 Google Flights 查看](${googleFlightsUrl})`,
      color: isBelow ? 3066993 : 3447003, // 降價綠色(3066993 / #2ecc71)，一般藍色(3447003 / #3498db)
      fields: [
        { name: '出發地 ➔ 目的地', value: `**${data.departureId} ➔ ${data.arrivalId}**`, inline: true },
        { name: '艙等', value: cabinChinese, inline: true },
        { name: '行程日期', value: data.returnDate ? `📅 ${data.outboundDate} ~ ${data.returnDate}` : `📅 ${data.outboundDate} (單程)`, inline: false },
        { name: '目標價格', value: `💵 NT$ ${data.targetPrice.toLocaleString()}`, inline: true },
        { name: '當前最低價', value: `🔥 **NT$ ${data.currentPrice.toLocaleString()}**`, inline: true }
      ] as any[],
      footer: {
        text: `Sky Radar 降價監控系統 • 推薦航班: ${data.airline || '未知'}${data.flightNumber ? ` (${data.flightNumber})` : ''}`,
      },
      timestamp: new Date().toISOString()
    }

    if (savings > 0) {
      embed.fields.push({ name: '為您省下', value: `🤑 **NT$ ${savings.toLocaleString()}**`, inline: true })
    } else {
      embed.fields.push({ name: '目前差額', value: `📊 NT$ +${Math.abs(savings).toLocaleString()}`, inline: true })
    }

    if (data.departureTime && data.arrivalTime) {
      embed.fields.push(
        { name: '推薦航班時刻', value: `🕒 ${data.departureTime} ➔ ${data.arrivalTime}`, inline: false }
      )
    }

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'Sky Radar 票價特搜',
        avatar_url: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&q=80&w=200',
        content,
        embeds: [embed]
      })
    })

    return response.ok
  } catch (err) {
    console.error('Discord Webhook 發送失敗:', err)
    return false
  }
}

/**
 * 發送 Telegram Bot 通知
 */
export async function sendTelegramNotification(token: string, chatId: string, data: FlightAlertData): Promise<boolean> {
  if (!token || !chatId) return false

  try {
    const savings = data.targetPrice - data.currentPrice
    const cabinChinese = formatCabinClass(data.cabinClass)
    const googleFlightsUrl = generateGoogleFlightsLink(data)

    const isBelow = data.isBelowTarget ?? (data.currentPrice <= data.targetPrice)
    let message = isBelow 
      ? `<b>✈️ Sky Radar 票價降價特報！</b>\n\n🎉 您監控的航線價格已低於設定目標！\n\n`
      : `<b>✈️ Sky Radar 定時票價回報</b>\n\n📊 最新價格更新通知：\n\n`

    message += `📍 <b>航線：</b> ${data.departureId} ➔ ${data.arrivalId}\n`
    message += `💺 <b>艙等：</b> ${cabinChinese}\n`
    message += `📅 <b>日期：</b> ${data.returnDate ? `${data.outboundDate} 至 ${data.returnDate}` : `${data.outboundDate} (單程)`}\n`
    message += `💵 <b>目標價格：</b> NT$ ${data.targetPrice.toLocaleString()}\n`
    message += `🔥 <b>當前最低價格：</b> <b>NT$ ${data.currentPrice.toLocaleString()}</b>\n`
    
    if (savings > 0) {
      message += `🤑 <b>為您省下：</b> <b>NT$ ${savings.toLocaleString()}</b>\n`
    } else {
      message += `📊 <b>目前差額：</b> <b>NT$ +${Math.abs(savings).toLocaleString()}</b>\n`
    }

    if (data.airline) {
      message += `✈️ <b>推薦航班：</b> ${data.airline} ${data.flightNumber ? `(${data.flightNumber})` : ''}\n`
    }
    if (data.departureTime && data.arrivalTime) {
      message += `🕒 <b>推薦航班時刻：</b> ${data.departureTime} 至 ${data.arrivalTime}\n`
    }

    message += `\n<a href="${googleFlightsUrl}">🔗 點我直接在 Google Flights 查看與訂票</a>`

    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML',
        disable_web_page_preview: false
      })
    })

    return response.ok
  } catch (err) {
    console.error('Telegram 通知發送失敗:', err)
    return false
  }
}

/**
 * 發送 Line Notify 通知
 */
export async function sendLineNotification(token: string, data: FlightAlertData): Promise<boolean> {
  if (!token) return false

  try {
    const savings = data.targetPrice - data.currentPrice
    const cabinChinese = formatCabinClass(data.cabinClass)
    const googleFlightsUrl = generateGoogleFlightsLink(data)

    const isBelow = data.isBelowTarget ?? (data.currentPrice <= data.targetPrice)
    let message = isBelow 
      ? `\n✈️ Sky Radar 降價特報！🔥\n`
      : `\n✈️ Sky Radar 定時票價回報 📊\n`

    message += `-------------------------\n`
    message += `📍 航線：${data.departureId} ➔ ${data.arrivalId}\n`
    message += `💺 艙等：${cabinChinese}\n`
    message += `📅 日期：${data.returnDate ? `${data.outboundDate} ~ ${data.returnDate}` : `${data.outboundDate} (單程)`}\n`
    message += `💵 目標價格：NT$ ${data.targetPrice.toLocaleString()}\n`
    message += `🔥 當前最低價：NT$ ${data.currentPrice.toLocaleString()}\n`
    
    if (savings > 0) {
      message += `🤑 省下金額：NT$ ${savings.toLocaleString()}\n`
    } else {
      message += `📊 目前差額：NT$ +${Math.abs(savings).toLocaleString()}\n`
    }

    if (data.airline) {
      message += `✈️ 推薦航班：${data.airline} ${data.flightNumber || ''}\n`
    }
    if (data.departureTime && data.arrivalTime) {
      message += `🕒 時刻：${data.departureTime} ➔ ${data.arrivalTime}\n`
    }
    
    message += `-------------------------\n`
    message += `🔗 訂票網址：${googleFlightsUrl}`

    const response = await fetch('https://notify-api.line.me/api/notify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Bearer ${token}`
      },
      body: `message=${encodeURIComponent(message)}`
    })

    return response.ok
  } catch (err) {
    console.error('Line Notify 發送失敗:', err)
    return false
  }
}

/**
 * 主分發函式：自動從 Supabase 系統設定中取得金鑰，並將降價資訊發送至所有設定好的通知管道
 * @param data 票價降價資料
 */
export async function dispatchAlertNotifications(data: FlightAlertData): Promise<{
  discord: boolean
  telegram: boolean
  line: boolean
}> {
  const results = { discord: false, telegram: false, line: false }

  // 1. 取得設定
  const discordWebhook = await getSystemSetting('discord_webhook_url')
  const telegramToken = await getSystemSetting('telegram_token')
  const telegramChatId = await getSystemSetting('telegram_chat_id')
  const lineToken = await getSystemSetting('line_token')

  // 2. 分發 Discord
  if (discordWebhook) {
    results.discord = await sendDiscordNotification(discordWebhook, data)
  }

  // 3. 分發 Telegram
  if (telegramToken && telegramChatId) {
    results.telegram = await sendTelegramNotification(telegramToken, telegramChatId, data)
  }

  // 4. 分發 Line
  if (lineToken) {
    results.line = await sendLineNotification(lineToken, data)
  }

  return results
}
