'use client'

import React, { useState } from 'react'
import { verifyPassword } from './actions'
import { ShieldAlert, Lock, ArrowRight, Plane, CheckCircle2 } from 'lucide-react'

export default function LockPage() {
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [success, setSuccess] = useState(false)
  const [isShaking, setIsShaking] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password.trim()) {
      triggerError('請輸入防護密碼')
      return
    }

    setLoading(true)
    setErrorMsg('')

    try {
      const result = await verifyPassword(password)

      if (result.success) {
        setSuccess(true)
        // 使用 window.location.href 可確保整頁重新載入，讓 Middleware 與 Next.js 頁面完全更新快取
        setTimeout(() => {
          window.location.href = '/'
        }, 800)
      } else {
        triggerError(result.error || '驗證失敗')
      }
    } catch (err: any) {
      triggerError('系統發生錯誤，請稍後再試')
    } finally {
      setLoading(false)
    }
  }

  const triggerError = (msg: string) => {
    setErrorMsg(msg)
    setIsShaking(true)
    // 播放震動動畫後重置狀態
    setTimeout(() => {
      setIsShaking(false)
    }, 500)
  }

  return (
    <main className="min-h-screen w-full flex items-center justify-center p-4 relative overflow-hidden bg-[#0b0f19]">
      {/* 嵌入自訂震動與漸變動畫的 Style Block */}
      <style jsx global>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          15%, 45%, 75% { transform: translateX(-6px); }
          30%, 60%, 90% { transform: translateX(6px); }
        }
        .animate-shake {
          animation: shake 0.5s cubic-bezier(.36,.07,.19,.97) both;
        }
        
        @keyframes pulse-glow-indigo {
          0%, 100% { transform: scale(1); opacity: 0.15; filter: blur(120px); }
          50% { transform: scale(1.1); opacity: 0.25; filter: blur(140px); }
        }
        .bg-glow-orb-1 {
          animation: pulse-glow-indigo 6s infinite ease-in-out;
        }
      `}</style>

      {/* 背景深邃光暈 (Glowing background shapes) */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-600 rounded-full bg-glow-orb-1 pointer-events-none z-0"></div>
      <div className="absolute top-[10%] left-[10%] w-[300px] h-[300px] bg-emerald-500/5 rounded-full filter blur-[100px] pointer-events-none z-0"></div>

      {/* 鎖屏主體卡片 */}
      <div 
        className={`w-full max-w-md glass-panel p-8 sm:p-10 rounded-[32px] relative z-10 border border-white/10 shadow-2xl transition-all duration-300 ${
          isShaking ? 'animate-shake border-rose-500/40 shadow-rose-950/20' : ''
        } ${success ? 'scale-95 opacity-90 border-emerald-500/40' : ''}`}
      >
        {/* 頂部飛機與專案 LOGO */}
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-2 bg-gradient-to-tr from-indigo-600 to-indigo-700 rounded-xl shadow-lg shadow-indigo-600/20">
              <Plane className="w-5 h-5 text-white" />
            </div>
            <span className="text-sm font-extrabold tracking-widest text-slate-400">SKY RADAR</span>
          </div>
          
          <h1 className="text-2xl font-black tracking-tight text-white mb-2">
            系統安全防護中
          </h1>
          <p className="text-xs text-slate-400 max-w-[280px]">
            此系統為私人專用機票價格監控平台，請輸入訪問密碼以解鎖儀表板。
          </p>
        </div>

        {/* 密碼驗證狀態圖示 */}
        <div className="flex justify-center mb-8">
          <div className={`p-5 rounded-full transition-all duration-500 relative ${
            success 
              ? 'bg-emerald-500/20 text-emerald-400 ring-4 ring-emerald-500/10' 
              : errorMsg 
                ? 'bg-rose-500/20 text-rose-400 ring-4 ring-rose-500/10 animate-bounce' 
                : 'bg-slate-900/80 text-indigo-400 border border-indigo-500/20 ring-4 ring-indigo-500/5'
          }`}>
            {success ? (
              <CheckCircle2 className="w-10 h-10 transition-transform duration-300 scale-110" />
            ) : errorMsg ? (
              <ShieldAlert className="w-10 h-10" />
            ) : (
              <Lock className="w-10 h-10" />
            )}
            
            {/* 呼吸微光環 */}
            {!success && !errorMsg && (
              <span className="absolute inset-0 rounded-full border border-indigo-500/30 glow-active pointer-events-none scale-110"></span>
            )}
          </div>
        </div>

        {/* 驗證表單 */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5 relative">
            <input 
              type="password"
              placeholder="請輸入防護密碼..."
              disabled={loading || success}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                if (errorMsg) setErrorMsg('')
              }}
              className={`w-full px-5 py-4 bg-slate-950 border rounded-2xl text-sm text-slate-200 outline-none transition-all duration-300 pr-12 ${
                errorMsg 
                  ? 'border-rose-500/60 focus:border-rose-500 shadow-lg shadow-rose-950/20' 
                  : 'border-slate-800 focus:border-indigo-500 focus:shadow-[0_0_15px_rgba(99,102,241,0.15)]'
              }`}
            />
            {/* 卡片內部小鎖 */}
            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600">
              <Lock className="w-4 h-4" />
            </div>
          </div>

          {/* 錯誤資訊顯示 */}
          {errorMsg && (
            <div className="text-xs font-semibold text-rose-400 text-center flex items-center justify-center gap-1.5 py-1 animate-in fade-in slide-in-from-top-1">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-rose-500"></span>
              {errorMsg}
            </div>
          )}

          {/* 提交按鈕 */}
          <button
            type="submit"
            disabled={loading || success}
            className={`w-full py-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 transition-all duration-300 shadow-lg active:scale-98 ${
              success
                ? 'bg-emerald-600 text-white shadow-emerald-900/10 cursor-default'
                : 'bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white shadow-indigo-600/15'
            }`}
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>安全驗證中...</span>
              </span>
            ) : success ? (
              <span className="flex items-center gap-1.5">
                <span>驗證成功，正在登入</span>
                <span className="inline-flex gap-0.5">
                  <span className="w-1 h-1 bg-white rounded-full animate-bounce"></span>
                  <span className="w-1 h-1 bg-white rounded-full animate-bounce [animation-delay:0.2s]"></span>
                  <span className="w-1 h-1 bg-white rounded-full animate-bounce [animation-delay:0.4s]"></span>
                </span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <span>驗證解鎖</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </span>
            )}
          </button>
        </form>
      </div>
    </main>
  )
}
