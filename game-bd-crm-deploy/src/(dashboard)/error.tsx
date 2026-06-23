'use client'

import { useEffect } from 'react'

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[Dashboard错误]', error)
  }, [error])

  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="max-w-md w-full mx-4 text-center space-y-5">
        <div className="text-4xl">⚠️</div>
        <h2 className="text-lg font-bold text-gray-900">页面加载出错</h2>

        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-left">
          <p className="text-xs font-medium text-red-700 mb-1">错误信息：</p>
          <pre className="text-xs text-red-600 whitespace-pre-wrap break-all font-mono">
            {error.message}
          </pre>
        </div>

        <div className="flex items-center justify-center gap-3">
          <button
            onClick={reset}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
          >
            重试
          </button>
          <button
            onClick={() => {
              try { localStorage.clear() } catch {}
              location.reload()
            }}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            清除数据重试
          </button>
        </div>
      </div>
    </div>
  )
}
