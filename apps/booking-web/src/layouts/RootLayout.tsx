/**
 * RootLayout（demo2 暗房觀景窗）— header + 內容 + footer。
 *
 * 閱讀順序：左上品牌 → 右上導覽與「預約」。目前頁面以虛線底線標示。
 * Mobile：品牌、預約、選單按鈕；選單展開為整頁面板。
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

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'border-b border-dashed py-1 text-sm font-bold transition-colors duration-200',
    isActive ? 'border-ink text-ink' : 'border-transparent text-ink-2 hover:text-ink',
  )

export function RootLayout() {
  const { user, isAuthenticated, logout } = useAuth()
  const location = useLocation()
  const { data: studios } = useStudios()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const lineWebView = isLineInAppBrowser()
  const isHome = location.pathname === '/'
  const studioId = studios?.items[0]?.id
  const bookHref = studioId ? `/book/${studioId}` : '/spaces'
  const loginHref = `/login?next=${encodeURIComponent(location.pathname + location.search)}`

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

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
    <div className={cn('flex min-h-screen flex-col bg-canvas', !isHome && 'sun-glow bg-no-repeat')}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-ink-on"
      >
        跳到主要內容
      </a>

      <header
        className={cn(
          'line-webview-no-backdrop top-0 z-30 w-full transition-[background-color] duration-300',
          isHome ? 'fixed' : 'sticky',
          // 選單開啟時不可使用 backdrop-filter：它會讓 fixed 的選單面板以 header 為定位容器。
          menuOpen
            ? 'bg-canvas'
            : scrolled
              ? lineWebView ? 'bg-canvas' : 'bg-canvas/70 backdrop-blur-md'
              : 'bg-transparent',
        )}
      >
        <div className="mx-auto flex h-16 w-full items-center gap-8 px-5 md:h-[4.5rem] md:px-10">
          <Link to="/" aria-label="河日 Ode Studio 首頁" className="logo-cream inline-flex shrink-0 items-center">
            <BrandLogo variant="full" className="w-[64px] md:w-[72px]" />
          </Link>

          <div className="ml-auto flex items-center gap-6">
            <nav aria-label="主要導覽" className="hidden items-center gap-6 lg:flex">
              {navItems.map((item) => (
                <NavLink key={item.to} to={item.to} className={navLinkClass}>{item.label}</NavLink>
              ))}
              {isAuthenticated ? (
                <>
                  <NavLink to="/my-bookings" className={navLinkClass}>我的預約</NavLink>
                  <NavLink to="/account" className={(state) => cn(navLinkClass(state), 'max-w-[9rem] truncate')}>
                    {user?.displayName ?? '會員資料'}
                  </NavLink>
                  <button type="button" onClick={signOut} className="py-1 text-sm font-bold text-ink-3 transition-colors hover:text-ink">
                    登出
                  </button>
                </>
              ) : (
                <Link to={loginHref} className="py-1 text-sm font-bold text-ink-2 transition-colors hover:text-ink">登入</Link>
              )}
            </nav>

            <Link to={bookHref} className={buttonClass('primary', 'sm', 'font-bold md:h-10 md:px-5')}>
              預約時段
            </Link>

            <button
              type="button"
              aria-label={menuOpen ? '關閉選單' : '開啟選單'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((value) => !value)}
              className="relative -mr-2 inline-flex size-11 items-center justify-center lg:hidden"
            >
              <span className={cn('absolute h-[1.5px] w-5 bg-ink transition-transform duration-300', menuOpen ? 'rotate-45' : '-translate-y-[4px]')} />
              <span className={cn('absolute h-[1.5px] w-5 bg-ink transition-transform duration-300', menuOpen ? '-rotate-45' : 'translate-y-[4px]')} />
            </button>
          </div>
        </div>

        <div
          id="mobile-menu"
          aria-hidden={!menuOpen}
          {...(!menuOpen ? { inert: '' } : {})}
          className={cn(
            'sun-glow fixed inset-x-0 bottom-0 top-16 z-20 flex flex-col overflow-y-auto bg-canvas px-5 pb-8 pt-6 transition-[opacity,visibility] duration-300 motion-reduce:transition-none md:top-[4.5rem] lg:hidden',
            menuOpen ? 'visible opacity-100' : 'invisible opacity-0',
          )}
        >
          <nav aria-label="行動版導覽" className="grid gap-1">
            {navItems.map((item, index) => (
              <NavLink
                key={item.to}
                to={item.to}
                style={{ transitionDelay: menuOpen ? `${60 + index * 45}ms` : '0ms' }}
                className={({ isActive }) =>
                  cn(
                    'w-fit py-1.5 text-[2.5rem] font-extrabold leading-tight tracking-[-0.04em] transition-[opacity,transform,color] duration-500 ease-[var(--ease-out-soft)] motion-reduce:transition-none',
                    menuOpen ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
                    isActive ? 'text-ink' : 'text-ink-3',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-10 grid gap-3 border-t border-dashed border-line-strong pt-6 text-base font-bold">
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

      <footer className="overflow-hidden border-t border-dashed border-line-strong">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-x-6 gap-y-10 px-5 pb-10 pt-14 text-[0.9375rem] md:grid-cols-4 md:px-10 md:pt-20">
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
          <FooterColumn title="聯絡" className="col-span-2">
            <li className="text-ink-2">新北市三重區河邊北街 60-1 號 2 樓</li>
            <li className="text-ink-2">24 小時營業</li>
            <li><a href="https://line.me/R/ti/p/@odestudio" target="_blank" rel="noreferrer" className="text-ink-2 hover:text-ink">LINE @odestudio</a></li>
            <li><a href="mailto:odestudio.co@gmail.com" className="break-all text-ink-2 hover:text-ink">odestudio.co@gmail.com</a></li>
          </FooterColumn>
        </div>
        <div className="mx-auto max-w-[1440px] px-5 md:px-10">
          <p aria-hidden="true" className="select-none whitespace-nowrap text-[17vw] font-extrabold leading-[0.8] tracking-[-0.06em] text-ink/90 md:text-[15.5vw]">
            ODE STUDIO
          </p>
        </div>
        <div className="mx-auto flex max-w-[1440px] flex-wrap justify-between gap-2 px-5 py-6 text-sm text-ink-3 md:px-10">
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
      <h2 className="text-sm font-bold tracking-normal text-ink">{title}</h2>
      <ul className="mt-4 space-y-2.5">{children}</ul>
    </div>
  )
}

function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <li>
      <Link to={to} className="text-ink-2 transition-colors hover:text-ink">{children}</Link>
    </li>
  )
}
