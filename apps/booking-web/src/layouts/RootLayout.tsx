/**
 * RootLayout — 前台外殼：header + 內容 + footer。
 *
 * 閱讀順序：左上品牌 → 主導覽 → 右上帳號與「預約」主要操作。
 * Mobile：品牌、預約、選單按鈕；選單展開為整頁面板。
 * 首頁（/）由頁面自行控制寬度，其餘頁面套用統一內容寬度。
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
    <div className="flex min-h-screen flex-col bg-canvas">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-ink-on"
      >
        跳到主要內容
      </a>

      <header
        className={cn(
          'line-webview-no-backdrop sticky top-0 z-30 transition-[background-color,box-shadow] duration-300',
          // 選單開啟時不可使用 backdrop-filter：它會讓 fixed 的選單面板以 header 為定位容器。
          menuOpen
            ? 'bg-canvas'
            : scrolled
              ? lineWebView ? 'bg-canvas shadow-[0_1px_0_var(--line)]' : 'bg-canvas/85 shadow-[0_1px_0_var(--line)] backdrop-blur-lg'
              : 'bg-canvas',
        )}
      >
        <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center gap-8 px-5 md:h-[4.5rem] md:px-8">
          <Link to="/" aria-label="河日 Ode Studio 首頁" className="inline-flex shrink-0 items-center">
            <BrandLogo variant="full" className="w-[68px] md:w-[76px]" />
          </Link>

          <nav aria-label="主要導覽" className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'rounded-full px-3.5 py-2 text-[0.9375rem] transition-colors duration-200',
                    isActive ? 'bg-ink/[0.06] text-ink' : 'text-ink-2 hover:text-ink',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <div className="hidden items-center gap-1 lg:flex">
              {isAuthenticated ? (
                <>
                  <NavLink
                    to="/my-bookings"
                    className={({ isActive }) =>
                      cn('rounded-full px-3.5 py-2 text-[0.9375rem] transition-colors', isActive ? 'text-ink' : 'text-ink-2 hover:text-ink')
                    }
                  >
                    我的預約
                  </NavLink>
                  <NavLink
                    to="/account"
                    className={({ isActive }) =>
                      cn('max-w-[10rem] truncate rounded-full px-3.5 py-2 text-[0.9375rem] transition-colors', isActive ? 'text-ink' : 'text-ink-2 hover:text-ink')
                    }
                  >
                    {user?.displayName ?? '會員資料'}
                  </NavLink>
                  <button
                    type="button"
                    onClick={signOut}
                    className="rounded-full px-3.5 py-2 text-[0.9375rem] text-ink-3 transition-colors hover:text-ink"
                  >
                    登出
                  </button>
                </>
              ) : (
                <Link to={loginHref} className="rounded-full px-3.5 py-2 text-[0.9375rem] text-ink-2 transition-colors hover:text-ink">
                  登入
                </Link>
              )}
            </div>

            <Link to={bookHref} className={buttonClass('primary', 'sm', 'md:h-10 md:px-5')}>
              預約時段
            </Link>

            <button
              type="button"
              aria-label={menuOpen ? '關閉選單' : '開啟選單'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((value) => !value)}
              className="relative -mr-2 inline-flex size-11 items-center justify-center rounded-full lg:hidden"
            >
              <span
                className={cn(
                  'absolute h-[1.5px] w-5 bg-ink transition-transform duration-300 ease-[var(--ease-out-soft)]',
                  menuOpen ? 'rotate-45' : '-translate-y-[4px]',
                )}
              />
              <span
                className={cn(
                  'absolute h-[1.5px] w-5 bg-ink transition-transform duration-300 ease-[var(--ease-out-soft)]',
                  menuOpen ? '-rotate-45' : 'translate-y-[4px]',
                )}
              />
            </button>
          </div>
        </div>

        {/* Mobile 選單：整頁面板 */}
        <div
          id="mobile-menu"
          aria-hidden={!menuOpen}
          {...(!menuOpen ? { inert: '' } : {})}
          className={cn(
            'fixed inset-x-0 bottom-0 top-16 z-20 flex flex-col overflow-y-auto bg-canvas px-5 pb-8 pt-4 transition-[opacity,transform,visibility] duration-400 ease-[var(--ease-out-soft)] motion-reduce:transition-none md:top-[4.5rem] lg:hidden',
            menuOpen ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-3 opacity-0',
          )}
        >
          <nav aria-label="行動版導覽" className="grid">
            {navItems.map((item, index) => (
              <NavLink
                key={item.to}
                to={item.to}
                style={{ transitionDelay: menuOpen ? `${80 + index * 40}ms` : '0ms' }}
                className={({ isActive }) =>
                  cn(
                    'flex items-center justify-between border-b border-line py-4 text-[1.75rem] font-medium tracking-[-0.02em] transition-[opacity,transform,color] duration-500 ease-[var(--ease-out-soft)] motion-reduce:transition-none',
                    menuOpen ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0',
                    isActive ? 'text-ink' : 'text-ink-2',
                  )
                }
              >
                {item.label}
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

          <div className="mt-auto pt-10 text-sm leading-relaxed text-ink-3">
            <p>新北市三重區河邊北街 60-1 號 2 樓</p>
            <p>24 小時營業</p>
          </div>
        </div>
      </header>

      <main
        id="main"
        className={cn(
          'w-full grow',
          !isHome && 'mx-auto max-w-[1200px] px-5 pb-24 pt-8 md:px-8 md:pb-32 md:pt-14',
        )}
      >
        <Outlet />
      </main>

      <ScrollRestoration />

      <footer className="bg-surface">
        <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-x-6 gap-y-10 px-5 py-12 text-[0.9375rem] md:grid-cols-[1.6fr_1fr_1fr_1.3fr] md:px-8 md:py-20">
          <div className="col-span-2 md:col-span-1">
            <BrandLogo variant="full" className="w-24 md:w-32" />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-ink-2">
              淡水河畔的自然光攝影棚，線上即可查詢空檔與預約。
            </p>
          </div>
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
          <FooterColumn title="聯絡" className="col-span-2 md:col-span-1">
            <li className="text-ink-2">新北市三重區河邊北街 60-1 號 2 樓</li>
            <li><a href="https://line.me/R/ti/p/@odestudio" target="_blank" rel="noreferrer" className="text-ink-2 hover:text-ink">LINE @odestudio</a></li>
            <li><a href="mailto:odestudio.co@gmail.com" className="break-all text-ink-2 hover:text-ink">odestudio.co@gmail.com</a></li>
          </FooterColumn>
        </div>
        <div className="mx-auto flex max-w-[1400px] flex-wrap justify-between gap-2 border-t border-line px-5 py-6 text-sm text-ink-3 md:px-8">
          <span>© {new Date().getFullYear()} 河日 Ode Studio</span>
          <span>24 小時營業</span>
        </div>
      </footer>
    </div>
  )
}

function FooterColumn({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h2 className="text-sm font-medium tracking-normal text-ink">{title}</h2>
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
