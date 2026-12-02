/**
 * AuthLayout（demo2）— 登入 / 註冊：桌機左側為觀景窗影像，右側表單；手機只顯示表單。
 */
import { ChevronLeft } from 'lucide-react'
import { Link, Outlet } from 'react-router'
import { BrandLogo } from '../components/ui/BrandLogo'
import { Viewfinder } from '../components/ui/Viewfinder'
import { isLineInAppBrowser } from '../utils/browser'

export function AuthLayout() {
  const lineWebView = isLineInAppBrowser()
  return (
    <div className="sun-glow grid min-h-screen bg-canvas bg-no-repeat lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden p-8 lg:flex lg:flex-col">
        <Link to="/" className="w-fit border-b border-dashed border-ink pb-0.5 text-sm font-bold text-ink">回到首頁</Link>
        <div className="flex flex-1 items-center justify-center py-10">
          <Viewfinder rec className="aspect-[4/5] w-full max-w-md bg-sunken">
            {!lineWebView && (
              <video
                className="size-full object-cover"
                src="/media/adobestock_589454568.mp4"
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-hidden="true"
              />
            )}
          </Viewfinder>
        </div>
        <p className="max-w-md text-3xl font-extrabold leading-tight tracking-[-0.04em] text-ink">登入後就能查看空檔、預約時段，並管理每一筆預約。</p>
      </aside>

      <div className="flex flex-col px-5 pb-10 pt-4 md:px-10">
        <div className="flex h-12 items-center justify-between lg:justify-end">
          <Link to="/" aria-label="返回首頁" className="-ml-2 inline-flex size-11 items-center justify-center text-ink-2 hover:text-ink lg:hidden">
            <ChevronLeft className="size-5" />
          </Link>
          <Link to="/" aria-label="河日 Ode Studio 首頁" className="logo-cream">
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
