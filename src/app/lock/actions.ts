'use server'

import { cookies } from 'next/headers'
import { getSystemSetting } from '@/lib/supabase'

/**
 * 產生 SHA-256 雜湊值的輔助函式 (伺服器端相容)
 */
async function getHash(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message)
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

/**
 * 驗證密碼並寫入 Session Cookie
 * @param password 使用者輸入的密碼
 */
export async function verifyPassword(password: string) {
  try {
    const envPassword = process.env.ACCESS_PASSWORD
    const dbPassword = await getSystemSetting('access_password')
    const activePassword = envPassword || dbPassword

    // 若未設定任何密碼，預設自動驗證成功
    if (!activePassword) {
      return { success: true }
    }

    if (password === activePassword) {
      const hash = await getHash(password)
      const cookieStore = await cookies()

      cookieStore.set('sky_radar_auth', hash, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30, // 保持登入 30 天
      })

      return { success: true }
    }

    return { success: false, error: '密碼錯誤，請重新輸入' }
  } catch (err: any) {
    console.error('密碼驗證錯誤:', err)
    return { success: false, error: '驗證系統錯誤，請稍後再試' }
  }
}
