'use client'

import { useEffect } from 'react'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[应用错误]', error)
  }, [error])

  return (
    <html lang="zh-CN">
      <body className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="max-w-lg w-full mx-4 text-center space-y-6">
          <div className="space-y-3">
            <div className="text-5xl">😵</div>
            <h1 className="text-xl font-bold text-gray-900">应用加载出错</h1>
            <p className="text-sm text-gray-500 leading-relaxed">
              抱歉，页面加载时发生了意外错误。这可能是由于浏览器缓存或数据兼容性问题。
            </p>
          </div>

          {/* 显示具体错误信息（帮助调试） */}
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-left">
            <p className="text-xs font-medium text-red-700 mb-1">错误详情：</p>
            <pre className="text-xs text-red-600 whitespace-pre-wrap break-all font-mono">
              {error.message}
              {error.stack ? '\n\n' + error.stack : ''}
            </pre>
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              onClick={reset}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
            >
              重试加载
            </button>
            <button
              onClick={() => {
                if (typeof window !== 'undefined') {
                  localStorage.clear()
                  location.reload()
                }
              }}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              清除缓存重试
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
