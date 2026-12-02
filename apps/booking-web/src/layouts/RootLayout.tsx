/**
 * RootLayout（demo3 校隊）— header + 內容 + footer。
 *
 * Header：左側台北現在時間與導覽、中間品牌、右側登入與萊姆綠「預約時段」。
 * 24 小時營業，所以「現在幾點」本身就是有用的資訊。
 * Footer：欄位連結，底部一排河岸色票。
 */
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { useEffect, useState } from 'react'
import { cn } from '@studio/shared'
import { useAuth } from '../auth/AuthContext'
import { isLineInAppBrowser } from '../utils/browser'
import { BrandLogo } from '../components/ui/BrandLogo'
import { buttonClass } from '../components/ui/ButtonLink'
import { useStudios } from '../hooks/useStudios'

const navItems = [
  { to: '/spaces', label: '空間' },
  { to: '/pricing', label: '價格' },
  { to: '/equipment', label: '器材' },
  { to: '/faq', label: '常見問題' },
  { to: '/contact', label: '聯絡我們' },
]

const swatches = ['var(--lime)', 'var(--magenta)', 'var(--pink)', 'var(--mist)', 'var(--khaki)', 'var(--vermil)', 'var(--olive)', 'var(--umber)', 'var(--blush)']

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'py-1 text-sm transition-colors duration-200',
    isActive ? 'text-ink underline decoration-1 underline-offset-[6px]' : 'text-ink-2 hover:text-ink',
  )

export function TaipeiClock({ className }: { className?: string }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000)
    return () => window.clearInterval(timer)
  }, [])
  const date = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', month: 'long', day: 'numeric', weekday: 'short' }).format(now)
  const time = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit', hour12: false }).format(now)
  return (
    <p className={cn('text-xs leading-tight text-ink', className)}>
      <span className="block">{date}</span>
      <time className="block tabular-nums">台北 {time}</time>
    </p>
  )
}

export function RootLayout() {
  const { user, isAuthenticated, logout } = useAuth()
  const location = useLocation()
  const { data: studios } = useStudios()
  const [menuOpen, setMenuOpen] = useState(false)
  const lineWebView = isLineInAppBrowser()
  const studioId = studios?.items[0]?.id
  const bookHref = studioId ? `/book/${studioId}` : '/spaces'
  const loginHref = `/login?next=${encodeURIComponent(location.pathname + location.search)}`
  const isHome = location.pathname === '/'

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    if (!menuOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [menuOpen])

  function signOut() {
    logout()
    setMenuOpen(false)
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-ink-on"
      >
        跳到主要內容
      </a>

      <header
        className={cn(
          'line-webview-no-backdrop sticky top-0 z-30 w-full border-b border-line',
          menuOpen || lineWebView ? 'bg-canvas' : 'bg-canvas/90 backdrop-blur-md',
        )}
      >
        <div className="mx-auto grid h-16 w-full grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 md:h-[4.5rem] md:px-6">
          <div className="hidden items-center gap-8 sm:flex">
            <TaipeiClock />
            <nav aria-label="主要導覽" className="hidden items-center gap-6 xl:flex">
              {navItems.map((item) => (
                <NavLink key={item.to} to={item.to} className={navLinkClass}>{item.label}</NavLink>
              ))}
            </nav>
          </div>

          <Link to="/" aria-label="河日 Ode Studio 首頁" className="col-start-1 row-start-1 inline-flex items-center justify-self-start sm:col-start-2 sm:justify-self-center">
            <BrandLogo variant="full" className="w-[68px] md:w-[76px]" />
          </Link>

          <div className="col-start-3 row-start-1 flex items-center justify-end gap-5">
            <div className="hidden items-center gap-5 xl:flex">
              {isAuthenticated ? (
                <>
                  <NavLink to="/my-bookings" className={navLinkClass}>我的預約</NavLink>
                  <NavLink to="/account" className={(state) => cn(navLinkClass(state), 'max-w-[8rem] truncate')}>
                    {user?.displayName ?? '會員資料'}
                  </NavLink>
                  <button type="button" onClick={signOut} className="py-1 text-sm text-ink-3 transition-colors hover:text-ink">登出</button>
                </>
              ) : (
                <Link to={loginHref} className="py-1 text-sm text-ink-2 transition-colors hover:text-ink">登入</Link>
              )}
            </div>

            <Link to={bookHref} className={buttonClass('lime', 'sm', 'md:h-10 md:px-5')}>
              預約時段
            </Link>

            <button
              type="button"
              aria-label={menuOpen ? '關閉選單' : '開啟選單'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((value) => !value)}
              className="relative -mr-2 inline-flex size-11 items-center justify-center text-ink xl:hidden"
            >
              <span className={cn('absolute h-[1.5px] w-6 bg-current transition-transform duration-300', menuOpen ? 'rotate-45' : '-translate-y-[4px]')} />
              <span className={cn('absolute h-[1.5px] w-6 bg-current transition-transform duration-300', menuOpen ? '-rotate-45' : 'translate-y-[4px]')} />
            </button>
          </div>
        </div>

        <div
          id="mobile-menu"
          aria-hidden={!menuOpen}
          {...(!menuOpen ? { inert: '' } : {})}
          className={cn(
            'fixed inset-x-0 bottom-0 top-16 z-20 flex flex-col overflow-y-auto bg-canvas px-4 pb-8 pt-2 transition-[opacity,visibility] duration-300 motion-reduce:transition-none md:top-[4.5rem] xl:hidden',
            menuOpen ? 'visible opacity-100' : 'invisible opacity-0',
          )}
        >
          <nav aria-label="行動版導覽" className="divide-y divide-line border-b border-line">
            {navItems.map((item, index) => (
              <NavLink
                key={item.to}
                to={item.to}
                style={{ transitionDelay: menuOpen ? `${60 + index * 45}ms` : '0ms' }}
                className={({ isActive }) =>
                  cn(
                    'flex items-center justify-between py-4 font-serif text-[2rem] leading-tight transition-[opacity,transform] duration-500 ease-[var(--ease-out-soft)] motion-reduce:transition-none',
                    menuOpen ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
                    isActive ? 'text-ink' : 'text-ink-2',
                  )
                }
              >
                {item.label}
                <span aria-hidden="true" className="font-sans text-base">→</span>
              </NavLink>
            ))}
          </nav>

          <div className="mt-8 grid gap-3 text-base">
            {isAuthenticated ? (
              <>
                <Link to="/my-bookings" className="py-1 text-ink">我的預約</Link>
                <Link to="/account" className="py-1 text-ink-2">{user?.displayName ? `${user.displayName} 的會員資料` : '會員資料'}</Link>
                <button type="button" onClick={signOut} className="py-1 text-left text-ink-3">登出</button>
              </>
            ) : (
              <Link to={loginHref} className="py-1 text-ink">登入或註冊會員</Link>
            )}
          </div>

          <div className="mt-auto pt-10 text-sm text-ink-3">
            <TaipeiClock className="mb-3 text-ink-3" />
            <p>新北市三重區河邊北街 60-1 號 2 樓</p>
            <p>24 小時營業</p>
          </div>
        </div>
      </header>

      <main
        id="main"
        className={cn(
          'w-full grow',
          !isHome && 'mx-auto max-w-[1240px] px-5 pb-24 pt-10 md:px-10 md:pb-32 md:pt-16',
        )}
      >
        <Outlet />
      </main>

      <ScrollRestoration />

      <footer className="border-t border-line bg-canvas">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-4 pb-14 pt-16 md:grid-cols-[1.2fr_2fr] md:px-6 md:pt-24">
          <div>
            <p className="font-serif text-3xl leading-tight text-ink md:text-[2.5rem]">想拍的那天，<br />還有空檔嗎？</p>
            <Link to={bookHref} className={buttonClass('lime', 'md', 'mt-6')}>查看空檔並預約</Link>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 text-[0.9375rem] sm:grid-cols-3">
            <FooterColumn title="空間與價格">
              <FooterLink to="/spaces">空間介紹</FooterLink>
              <FooterLink to="/pricing">價格</FooterLink>
              <FooterLink to="/equipment">器材租借</FooterLink>
            </FooterColumn>
            <FooterColumn title="說明">
              <FooterLink to="/faq">常見問題</FooterLink>
              <FooterLink to="/privacy">隱私權政策</FooterLink>
              <FooterLink to="/terms">使用條款</FooterLink>
            </FooterColumn>
            <FooterColumn title="聯絡" className="col-span-2 sm:col-span-1">
              <li className="text-ink-2">新北市三重區河邊北街 60-1 號 2 樓</li>
              <li className="text-ink-2">24 小時營業</li>
              <li><a href="https://line.me/R/ti/p/@odestudio" target="_blank" rel="noreferrer" className="text-ink-2 hover:text-ink">LINE @odestudio</a></li>
              <li><a href="mailto:odestudio.co@gmail.com" className="break-all text-ink-2 hover:text-ink">odestudio.co@gmail.com</a></li>
            </FooterColumn>
          </div>
        </div>
        <div aria-hidden="true" className="grid h-10 grid-cols-9 md:h-14">
          {swatches.map((color) => <span key={color} style={{ background: color }} />)}
        </div>
        <div className="mx-auto flex max-w-[1440px] flex-wrap justify-between gap-2 px-4 py-5 text-xs text-ink-3 md:px-6">
          <span>© {new Date().getFullYear()} 河日 Ode Studio</span>
          <span>淡水河畔的自然光攝影棚</span>
        </div>
      </footer>
    </div>
  )
}

function FooterColumn({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h2 className="font-sans text-xs font-medium tracking-normal text-ink-3">{title}</h2>
      <ul className="mt-4 space-y-2.5">{children}</ul>
    </div>
  )
}

function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <li>
      <Link to={to} className="text-ink transition-colors hover:text-ink-3">{children}</Link>
    </li>
  )
}
