import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '警告: NEXT_PUBLIC_SUPABASE_URL 或 NEXT_PUBLIC_SUPABASE_ANON_KEY 未設定，這將導致資料庫連線失敗。請檢查 .env.local 檔案。'
  )
}

// 建立 Supabase 客戶端
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

/**
 * 取得系統設定的便捷工具函式 (伺服器端或客戶端通用)
 * @param key 設定項名稱
 * @returns 設定值，若不存在則回傳空字串
 */
export async function getSystemSetting(key: string): Promise<string> {
  try {
    const { data, error } = await supabase
      .from('system_settings')
      .select('value')
      .eq('key', key)
      .single()

    if (error || !data) {
      return ''
    }
    return data.value
  } catch (err) {
    console.error(`讀取系統設定 [${key}] 失敗:`, err)
    return ''
  }
}

/**
 * 寫入/更新系統設定的工具函式
 * @param key 設定項名稱
 * @param value 設定值
 */
export async function setSystemSetting(key: string, value: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('system_settings')
      .upsert({ key, value }, { onConflict: 'key' })

    if (error) {
      throw error
    }
    return true
  } catch (err) {
    console.error(`寫入系統設定 [${key}] 失敗:`, err)
    return false
  }
}
