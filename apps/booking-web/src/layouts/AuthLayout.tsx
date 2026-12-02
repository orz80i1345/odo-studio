/**
 * AuthLayout — 登入 / 註冊：桌機左側為棚內影像，右側表單；手機只顯示表單。
 */
import { ChevronLeft } from 'lucide-react'
import { Link, Outlet } from 'react-router'
import { BrandLogo } from '../components/ui/BrandLogo'
import { isLineInAppBrowser } from '../utils/browser'

export function AuthLayout() {
  const lineWebView = isLineInAppBrowser()
  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[1.05fr_1fr]">
      {/* 左側意象（桌機） */}
      <aside className="relative hidden p-4 lg:block">
        <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[var(--radius-media)] bg-ink p-10 text-ink-on">
          {!lineWebView && (
            <video
              className="absolute inset-0 -z-0 size-full object-cover opacity-80"
              src="/media/adobestock_589454568.mp4"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-hidden="true"
            />
          )}
          <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_top,rgb(18_22_25/0.7),rgb(18_22_25/0.1)_60%)]" />
          <Link to="/" className="relative w-fit rounded-full bg-raised/90 px-4 py-2 text-sm text-ink transition-colors hover:bg-raised">
            回到首頁
          </Link>
          <div className="relative">
            <p className="max-w-md text-3xl font-medium leading-snug tracking-[-0.02em]">登入後即可查看空檔、預約時段，並管理你的每一筆預約。</p>
            <p className="mt-4 text-ink-on/70">新北市三重區河邊北街 60-1 號 2 樓</p>
          </div>
        </div>
      </aside>

      {/* 右側表單 */}
      <div className="flex flex-col px-5 pb-10 pt-4 md:px-10">
        <div className="flex h-12 items-center justify-between lg:justify-end">
          <Link to="/" aria-label="返回首頁" className="-ml-2 inline-flex size-11 items-center justify-center rounded-full text-ink-2 hover:text-ink lg:hidden">
            <ChevronLeft className="size-5" />
          </Link>
          <Link to="/" aria-label="河日 Ode Studio 首頁">
            <BrandLogo variant="full" className="w-16" />
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[24rem]">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  )
}
