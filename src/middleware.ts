import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createClient } from '@supabase/supabase-js'

/**
 * 產生 SHA-256 雜湊值的輔助函式 (Edge Runtime 相容)
 */
async function getHash(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message)
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // 1. 排除不需要防護的路徑 (靜態資源、首頁鎖頁面、背景排程 Cron API、Favicon 等)
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/cron') || // Cron 排程 API 維持自身的 Token 驗證機制
    pathname === '/lock' ||
    pathname === '/favicon.ico' ||
    pathname.includes('.')
  ) {
    return NextResponse.next()
  }

  // 2. 獲取當前設定的防護密碼 (優先讀取環境變數，其次讀取 Supabase 資料庫)
  const envPassword = process.env.ACCESS_PASSWORD
  let dbPassword = ''

  if (!envPassword) {
    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
      if (supabaseUrl && supabaseAnonKey) {
        const supabase = createClient(supabaseUrl, supabaseAnonKey)
        const { data } = await supabase
          .from('system_settings')
          .select('value')
          .eq('key', 'access_password')
          .single()
        dbPassword = data?.value || ''
      }
    } catch (err) {
      console.error('首頁鎖 Middleware 讀取資料庫設定失敗:', err)
    }
  }

  const activePassword = envPassword || dbPassword

  // 如果雙重管道皆未設定密碼，則預設無鎖開放，不進行攔截
  if (!activePassword) {
    return NextResponse.next()
  }

  // 3. 驗證驗證憑證 Cookie 是否與當前密碼的 SHA-256 雜湊值吻合
  const authCookie = request.cookies.get('sky_radar_auth')?.value
  const expectedHash = await getHash(activePassword)

  if (authCookie === expectedHash) {
    return NextResponse.next()
  }

  // 4. 未驗證成功，導向至鎖屏畫面
  const lockUrl = new URL('/lock', request.url)
  return NextResponse.redirect(lockUrl)
}

export const config = {
  // 對所有路由套用此 Middleware，但透過內部邏輯排除靜態資源
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
