/**
 * RootLayout（demo3 晴空）— header + 內容 + footer。
 *
 * 閱讀順序：左上品牌 → 中間導覽 → 右上登入與「預約時段」。
 * 首頁 header 疊在滿版影像上（紙色文字），捲動後變成紙色底。
 * Footer 為天空藍，底部以「天空→夜→夕陽」的色帶收尾。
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
  const overMedia = isHome && !scrolled && !menuOpen
  const studioId = studios?.items[0]?.id
  const bookHref = studioId ? `/book/${studioId}` : '/spaces'
  const loginHref = `/login?next=${encodeURIComponent(location.pathname + location.search)}`

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.6)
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

  const linkTone = overMedia ? 'text-white/85 hover:text-white' : 'text-ink-2 hover:text-ink'
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'relative py-1 text-[0.9375rem] transition-colors duration-200',
      isActive ? (overMedia ? 'text-white' : 'text-ink') : linkTone,
      isActive && "before:absolute before:-left-3 before:top-1/2 before:size-1.5 before:-translate-y-1/2 before:rounded-full before:bg-current before:content-['']",
    )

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
          'line-webview-no-backdrop top-0 z-30 w-full transition-[background-color,box-shadow] duration-300',
          isHome ? 'fixed' : 'sticky',
          // 選單開啟時不可使用 backdrop-filter：它會讓 fixed 的選單面板以 header 為定位容器。
          menuOpen
            ? 'bg-canvas'
            : overMedia
              ? 'bg-transparent'
              : lineWebView ? 'bg-canvas shadow-[0_1px_0_var(--line)]' : 'bg-canvas/85 shadow-[0_1px_0_var(--line)] backdrop-blur-md',
        )}
      >
        <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center gap-6 px-5 md:h-[4.5rem] md:px-8">
          <Link to="/" aria-label="河日 Ode Studio 首頁" className={cn('inline-flex shrink-0 items-center', overMedia && 'logo-light')}>
            <BrandLogo variant="full" className="w-[64px] md:w-[72px]" />
          </Link>

          <nav aria-label="主要導覽" className="mx-auto hidden items-center gap-8 lg:flex">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={navLinkClass}>{item.label}</NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-5 lg:ml-0">
            <div className="hidden items-center gap-5 lg:flex">
              {isAuthenticated ? (
                <>
                  <NavLink to="/my-bookings" className={navLinkClass}>我的預約</NavLink>
                  <NavLink to="/account" className={(state) => cn(navLinkClass(state), 'max-w-[8rem] truncate')}>
                    {user?.displayName ?? '會員資料'}
                  </NavLink>
                  <button type="button" onClick={signOut} className={cn('py-1 text-[0.9375rem] transition-colors', linkTone)}>登出</button>
                </>
              ) : (
                <Link to={loginHref} className={cn('py-1 text-[0.9375rem] transition-colors', linkTone)}>登入</Link>
              )}
            </div>

            <Link to={bookHref} className={buttonClass(overMedia ? 'paper' : 'primary', 'sm', 'md:h-10 md:px-5')}>
              預約時段
            </Link>

            <button
              type="button"
              aria-label={menuOpen ? '關閉選單' : '開啟選單'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((value) => !value)}
              className={cn('relative -mr-2 inline-flex size-11 items-center justify-center lg:hidden', overMedia ? 'text-white' : 'text-ink')}
            >
              <span className={cn('absolute h-[1.5px] w-5 bg-current transition-transform duration-300', menuOpen ? 'rotate-45' : '-translate-y-[4px]')} />
              <span className={cn('absolute h-[1.5px] w-5 bg-current transition-transform duration-300', menuOpen ? '-rotate-45' : 'translate-y-[4px]')} />
            </button>
          </div>
        </div>

        <div
          id="mobile-menu"
          aria-hidden={!menuOpen}
          {...(!menuOpen ? { inert: '' } : {})}
          className={cn(
            'fixed inset-x-0 bottom-0 top-16 z-20 flex flex-col overflow-y-auto bg-canvas px-5 pb-8 pt-6 transition-[opacity,visibility] duration-300 motion-reduce:transition-none md:top-[4.5rem] lg:hidden',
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
                    'w-fit py-1.5 text-[2.25rem] font-medium leading-tight tracking-[-0.03em] transition-[opacity,transform,color] duration-500 ease-[var(--ease-out-soft)] motion-reduce:transition-none',
                    menuOpen ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
                    isActive ? 'text-sky' : 'text-ink',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-10 grid gap-3 border-t border-line pt-6 text-base">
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
          !isHome && 'mx-auto max-w-[1240px] px-5 pb-24 pt-10 md:px-10 md:pb-32 md:pt-14',
        )}
      >
        <Outlet />
      </main>

      <ScrollRestoration />

      <footer className="relative overflow-hidden bg-sky text-white">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-5 pb-16 pt-16 md:grid-cols-[1fr_1.4fr] md:px-8 md:pt-24">
          <div className="flex flex-col justify-between gap-10">
            <Link to="/" aria-label="河日 Ode Studio 首頁" className="logo-light w-fit">
              <BrandLogo variant="full" className="w-28 md:w-32" />
            </Link>
            <div>
              <p className="text-2xl font-medium tracking-[-0.02em] md:text-3xl">想拍的那天，還有空檔嗎？</p>
              <Link to={bookHref} className={buttonClass('paper', 'md', 'mt-5')}>查看空檔並預約</Link>
            </div>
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
              <li className="text-white/85">新北市三重區河邊北街 60-1 號 2 樓</li>
              <li className="text-white/85">24 小時營業</li>
              <li><a href="https://line.me/R/ti/p/@odestudio" target="_blank" rel="noreferrer" className="text-white/85 hover:text-white">LINE @odestudio</a></li>
              <li><a href="mailto:odestudio.co@gmail.com" className="break-all text-white/85 hover:text-white">odestudio.co@gmail.com</a></li>
            </FooterColumn>
          </div>
        </div>
        <div className="mx-auto flex max-w-[1440px] flex-wrap justify-between gap-2 px-5 pb-8 text-sm text-white/70 md:px-8">
          <span>© {new Date().getFullYear()} 河日 Ode Studio</span>
          <span>淡水河畔的自然光攝影棚</span>
        </div>
        <SkyBands />
      </footer>
    </div>
  )
}

/** 天色色帶：天空藍 → 深藍 → 夕陽橘，以河面般的弧線交疊 */
function SkyBands() {
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 220" preserveAspectRatio="none" className="block h-28 w-full md:h-44">
      <rect width="1440" height="220" fill="var(--sky-deep)" />
      <path d="M0 110 C 420 150, 980 60, 1440 120 L1440 220 L0 220 Z" fill="var(--sun)" />
      <path d="M0 170 C 520 200, 1000 130, 1440 175 L1440 220 L0 220 Z" fill="var(--dusk)" />
      <path d="M1100 0 C 1250 40, 1360 110, 1440 60 L1440 0 Z" fill="var(--sky-pale)" />
    </svg>
  )
}

function FooterColumn({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h2 className="text-sm font-medium tracking-normal text-white/65">{title}</h2>
      <ul className="mt-4 space-y-2.5">{children}</ul>
    </div>
  )
}

function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <li>
      <Link to={to} className="text-white transition-colors hover:text-white/75">{children}</Link>
    </li>
  )
}
