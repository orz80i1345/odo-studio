/**
 * HomePage（demo3 校隊・預約優先）
 * 依一般訪客的閱讀順序：
 *   1. Hero：棚內影像切成格子，每一格就是一個入口（空間、價格、器材…）
 *   2. 一句話說明這裡的特色，周圍散落關鍵字色票
 *   3. 最近 14 天的空檔：清單，點日期直接選時段
 *   4. 空間：堆疊的色卡，往下捲時一張蓋過一張
 *   5. 預約流程
 *   6. 到棚資訊與常見問題
 */
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { addDays, addMonths, format, parseISO } from 'date-fns'
import { Link } from 'react-router'
import { availabilityApi, cn, queryKeys, taipeiDateString, type DayAvailability, type Scene } from '@studio/shared'
import { useStudios } from '../hooks/useStudios'
import { useScenes } from '../hooks/useScenes'
import { useScenePrices, useStudioBuyoutPrice } from '../hooks/usePricing'
import { useMonthAvailability } from '../hooks/useAvailability'
import { SmartImage } from '../components/ui/SmartImage'
import { MediaPlaceholder } from '../components/ui/MediaPlaceholder'
import { Disclosure } from '../components/ui/Disclosure'
import { ButtonLink } from '../components/ui/ButtonLink'
import { api, queryClient } from '../lib'
import { isLineInAppBrowser } from '../utils/browser'

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

const homeFaqs = [
  { q: '取消政策為何？', a: '預約 7 天前取消可全額退款，7 天內取消退還 50%，24 小時內取消不予退款。' },
  { q: '可以自備道具或器材嗎？', a: '可以。請於備註中告知大型器材需求，方便我們預留電源與空間。' },
  { q: '寵物可以入場嗎？', a: '可以，但請自備寵物墊與清潔用品，離場前請恢復原狀。' },
]

const steps = [
  { title: '選日期與時段', body: '月曆即時顯示每天的空檔，選好開始與結束時間，器材可以一起加選。' },
  { title: '確認資料並付款', body: '確認聯絡資料後依頁面指示付款，付款確認後預約即成立。' },
  { title: '收到門鎖密碼', body: '拍攝前一天，門鎖密碼會寄到你的信箱；綁定 LINE 也能直接收到。' },
  { title: '自助入場拍攝', body: '依預約時間直接上樓入場，結束後恢復場地即可離開。' },
]

/** 色票：底色與在其上可讀的文字色 */
const chips = [
  { bg: 'var(--mist)', fg: 'var(--ink)' },
  { bg: 'var(--pink)', fg: 'var(--ink)' },
  { bg: 'var(--magenta)', fg: '#fff' },
  { bg: 'var(--khaki)', fg: 'var(--ink)' },
  { bg: 'var(--vermil)', fg: '#fff' },
  { bg: 'var(--lime)', fg: 'var(--ink)' },
  { bg: 'var(--olive)', fg: '#fff' },
  { bg: 'var(--blush)', fg: 'var(--ink)' },
]

/** 關鍵字在桌機上的散落位置（百分比） */
const chipSpots = [
  [6, 10], [24, 4], [46, 8], [70, 13], [88, 20], [4, 44], [14, 70], [30, 88],
  [56, 92], [78, 80], [91, 58], [80, 38],
]

const cards = [
  { bg: 'var(--olive)', fg: 'var(--mist)', body: '#f3f5ea' },
  { bg: 'var(--vermil)', fg: '#fbf1e6', body: '#fff7f1' },
  { bg: 'var(--umber)', fg: 'var(--blush)', body: '#fbefe6' },
]

export function HomePage() {
  const { data } = useStudios()
  const studio = data?.items[0]
  const studioId = studio?.id
  const { data: scenes } = useScenes(studioId)
  const sceneItems = scenes?.items ?? []
  const sceneIds = sceneItems.map((scene) => scene.id)
  const { data: scenePrices } = useScenePrices(sceneIds)
  const { data: buyoutPrice } = useStudioBuyoutPrice(studioId)
  const lineWebView = isLineInAppBrowser()
  const priceBySceneId = useMemo(
    () => new Map((scenePrices ?? []).map((price) => [price.sceneId, price.hourlyPrice])),
    [scenePrices],
  )
  const bookHref = studioId ? `/book/${studioId}` : '/spaces'
  const buyoutHref = sceneIds.length > 1 ? `${bookHref}?scenes=${sceneIds.join(',')}` : bookHref
  const minHours = studio ? studio.minBookingMinutes / 60 : undefined

  // 下個月的月曆在背景預先載入，讓使用者點進預約頁時更快
  useEffect(() => {
    if (!studioId || lineWebView) return
    const timer = window.setTimeout(() => {
      const nextMonth = format(addMonths(new Date(), 1), 'yyyy-MM')
      void queryClient.prefetchQuery({
        queryKey: queryKeys.studios.availability(studioId, nextMonth),
        queryFn: () => availabilityApi.getMonthAvailability(api, studioId, nextMonth),
        staleTime: 60_000,
      })
    }, 3_000)
    return () => window.clearTimeout(timer)
  }, [lineWebView, studioId])

  const keywords = [
    '自然光', '北向大窗', '淡水河畔', '24 小時營業', '自助入場', '門鎖密碼',
    minHours ? `${minHours} 小時起` : '以小時計費', ...sceneItems.map((scene) => scene.name),
    '包場', '器材租借', '寵物可入場', 'LINE 通知',
  ].slice(0, chipSpots.length)

  return (
    <div>
      {/* 1. Hero：影像格 */}
      <section aria-label="河日 Ode Studio" className="relative h-[calc(100svh-4rem)] min-h-[34rem] overflow-hidden bg-ink text-white md:h-[calc(100svh-4.5rem)]">
        <div className="hero-frame absolute inset-0">
          <div className="hero-media absolute inset-0">
            {lineWebView ? (
              sceneItems[0]?.coverUrl ? <SmartImage src={sceneItems[0].coverUrl} alt="" priority /> : <MediaPlaceholder />
            ) : (
              <video
                className="size-full object-cover"
                src="/media/adobestock_1155955252.mp4"
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-hidden="true"
              />
            )}
          </div>
          <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_top,rgb(20_20_20/0.72),rgb(20_20_20/0.3)_55%,rgb(20_20_20/0.35))]" />
        </div>

        {/* 格線 */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <span className="grid-line-v absolute inset-y-0 left-1/3 w-px bg-white/45" style={{ '--draw-delay': '300ms' } as CSSProperties} />
          <span className="grid-line-v absolute inset-y-0 left-2/3 w-px bg-white/45" style={{ '--draw-delay': '420ms' } as CSSProperties} />
          <span className="grid-line-h absolute inset-x-0 top-1/2 h-px bg-white/45" style={{ '--draw-delay': '560ms' } as CSSProperties} />
        </div>

        {/* 格子入口（桌機） */}
        <nav aria-label="快速入口" className="absolute inset-0 hidden grid-cols-3 grid-rows-2 md:grid">
          <HeroCell to="/spaces" label="空間" />
          <HeroCell to="/pricing" label="價格" />
          <HeroCell to="/equipment" label="器材" />
          <span />
          <HeroCell to="/faq" label="常見問題" />
          <HeroCell to="/contact" label="聯絡我們" />
        </nav>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 md:right-auto md:w-1/3 md:p-6">
          <h1 className="font-serif text-[3.25rem] font-semibold leading-[1.04] tracking-[-0.02em] text-white sm:text-6xl md:text-[clamp(2.75rem,4.4vw,4.75rem)]">
            <span className="hero-line" style={{ '--line-index': 0 } as CSSProperties}><span>淡水河畔的</span></span>
            <span className="hero-line" style={{ '--line-index': 1 } as CSSProperties}><span>自然光攝影棚</span></span>
          </h1>
          <div className="hero-fade pointer-events-auto mt-6 flex flex-wrap gap-3 md:hidden" style={{ '--fade-delay': '1200ms' } as CSSProperties}>
            <ButtonLink to={bookHref} variant="lime">查看空檔並預約</ButtonLink>
            <ButtonLink to="/spaces" variant="outline-light">看空間</ButtonLink>
          </div>
        </div>
      </section>

      {/* 2. 特色與關鍵字 */}
      <section aria-labelledby="home-statement" className="relative mx-auto max-w-[1440px] px-5 py-24 md:min-h-[44rem] md:py-0">
        <ul aria-label="關鍵字" className="mb-12 flex flex-wrap justify-center gap-2 md:mb-0 md:block">
          {keywords.map((word, index) => {
            const chip = chips[index % chips.length]
            const [x, y] = chipSpots[index]
            return (
              <li
                key={word}
                style={{ background: chip.bg, color: chip.fg, '--x': `${x}%`, '--y': `${y}%` } as CSSProperties}
                className="px-2 py-0.5 text-sm md:absolute md:left-[var(--x)] md:top-[var(--y)]"
              >
                {word}
              </li>
            )
          })}
        </ul>
        <div className="flex flex-col items-center text-center md:absolute md:inset-0 md:justify-center">
          <h2 id="home-statement" className="font-serif text-[2.5rem] font-semibold leading-[1.1] text-ink md:text-6xl">
            不用等營業時間，<br />想拍就預約。
          </h2>
          <p className="mt-6 max-w-md text-ink-2 md:text-lg">
            24 小時營業，自助入場。線上選好時段、完成付款，門鎖密碼會在拍攝前一天寄給你。
          </p>
        </div>
      </section>

      {/* 3. 最近 14 天的空檔 */}
      <NextTwoWeeks studioId={studioId} bookHref={bookHref} />

      {/* 4. 空間：堆疊色卡 */}
      {sceneItems.length > 0 && studio && (
        <section aria-labelledby="home-spaces" className="mx-auto max-w-[1440px] px-4 pt-24 md:px-6 md:pt-36">
          <h2 id="home-spaces" className="text-center font-serif text-[2.5rem] font-semibold leading-[1.1] text-ink md:text-6xl">
            {sceneItems.length} 個空間，<br />也可以整層包場
          </h2>
          <div className="mt-14 md:mt-20">
            {sceneItems.map((scene, index) => (
              <SpaceCard
                key={scene.id}
                scene={scene}
                index={index}
                tone={cards[index % cards.length]}
                price={priceBySceneId.get(scene.id) ?? studio.defaultHourlyPrice}
                bookTo={`/book/${scene.studioId}?scenes=${scene.id}`}
              />
            ))}
            {sceneItems.length > 1 && (
              <SpaceCard
                index={sceneItems.length}
                tone={cards[sceneItems.length % cards.length]}
                price={buyoutPrice?.hourlyPrice ?? studio.defaultHourlyPrice}
                bookTo={buyoutHref}
                buyout={{ count: sceneItems.length }}
              />
            )}
          </div>
        </section>
      )}

      {/* 5. 預約流程 */}
      <section aria-labelledby="home-steps" className="mx-auto max-w-[38rem] px-5 pt-24 md:pt-36">
        <h2 id="home-steps" className="font-serif text-4xl font-semibold text-ink md:text-5xl">預約流程</h2>
        <ol className="mt-10 space-y-6 text-ink-2 md:text-[1.0625rem]">
          {steps.map((step, index) => (
            <li key={step.title} className="grid grid-cols-[2rem_1fr] gap-2">
              <span className="font-serif text-xl text-ink">{index + 1}</span>
              <p><span className="text-ink">{step.title}。</span>{step.body}</p>
            </li>
          ))}
        </ol>
        <ButtonLink to={bookHref} variant="lime" className="mt-10">開始預約</ButtonLink>
      </section>

      {/* 6. 到棚資訊與常見問題 */}
      <section aria-label="到棚資訊與常見問題" className="mx-auto grid max-w-[1440px] gap-12 px-4 pb-24 pt-24 md:grid-cols-2 md:gap-10 md:px-6 md:pb-36 md:pt-36">
        <div>
          <h2 className="font-serif text-3xl font-semibold text-ink">到棚資訊</h2>
          <dl className="mt-6 divide-y divide-line border-y border-line">
            <InfoRow term="地址">新北市三重區河邊北街 60-1 號 2 樓</InfoRow>
            <InfoRow term="營業時間">24 小時營業</InfoRow>
            <InfoRow term="停車">無專用車位，附近有環河快速道路停車場</InfoRow>
            <InfoRow term="聯絡">
              <a href="https://line.me/R/ti/p/@odestudio" target="_blank" rel="noreferrer" className="underline underline-offset-4">LINE @odestudio</a>
              <span className="block text-sm text-ink-3">當週檔期建議用 LINE 詢問</span>
            </InfoRow>
          </dl>
        </div>
        <div>
          <h2 className="font-serif text-3xl font-semibold text-ink">常見問題</h2>
          <div className="mt-6 divide-y divide-line border-y border-line">
            {homeFaqs.map((faq) => (
              <Disclosure key={faq.q} question={faq.q}>{faq.a}</Disclosure>
            ))}
          </div>
          <Link to="/faq" className="mt-6 inline-block text-[0.9375rem] text-ink underline underline-offset-4">查看全部問題</Link>
        </div>
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function HeroCell({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="group relative flex items-end justify-between p-5 text-sm text-white transition-colors duration-300 hover:bg-white/10 md:p-6">
      <span>{label}</span>
      <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span>
    </Link>
  )
}

function NextTwoWeeks({ studioId, bookHref }: { studioId?: number; bookHref: string }) {
  const today = taipeiDateString()
  const dates = useMemo(() => {
    const start = parseISO(today)
    return Array.from({ length: 14 }, (_, i) => format(addDays(start, i), 'yyyy-MM-dd'))
  }, [today])
  const firstMonth = dates[0].slice(0, 7)
  const lastMonth = dates[dates.length - 1].slice(0, 7)
  const spansTwoMonths = lastMonth !== firstMonth
  const { data: monthA, isLoading: loadingA } = useMonthAvailability(studioId, firstMonth)
  const { data: monthB, isLoading: loadingB } = useMonthAvailability(spansTwoMonths ? studioId : undefined, lastMonth)
  const byDate = useMemo(() => {
    const map = new Map<string, DayAvailability>()
    for (const day of [...(monthA?.days ?? []), ...(monthB?.days ?? [])]) map.set(day.date, day)
    return map
  }, [monthA, monthB])
  const loading = !studioId || loadingA || (spansTwoMonths && loadingB)
  const [onlyOpen, setOnlyOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)

  const isOpen = (date: string) => {
    const day = byDate.get(date)
    return !!day && !day.isClosed && day.availableCount > 0
  }
  const openCount = dates.filter(isOpen).length
  const filtered = onlyOpen ? dates.filter(isOpen) : dates
  const visible = expanded ? filtered : filtered.slice(0, 7)

  return (
    <section aria-labelledby="home-next" className="pt-8 md:pt-16">
      <div className="mx-auto max-w-[1440px] px-4 md:px-6">
        <h2 id="home-next" className="text-center font-serif text-[2.5rem] font-semibold leading-[1.1] text-ink md:text-6xl">
          最近 14 天的空檔
        </h2>
        <p className="mt-4 text-center text-ink-2" aria-live="polite">
          {loading ? '正在讀取空檔…' : openCount > 0 ? `其中 ${openCount} 天還能預約，點日期直接選時段。` : '這兩週已經滿檔，可以查看完整月曆找其他日期。'}
        </p>
      </div>

      <div className="mt-12 border-y border-line md:mt-16">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-4 py-3 md:px-6">
          <div className="flex gap-1" role="group" aria-label="篩選日期">
            <FilterButton pressed={!onlyOpen} onClick={() => setOnlyOpen(false)}>全部日期</FilterButton>
            <FilterButton pressed={onlyOpen} onClick={() => setOnlyOpen(true)}>只看有空檔</FilterButton>
          </div>
          <Link to={bookHref} className="text-sm text-ink underline underline-offset-4">完整月曆</Link>
        </div>
      </div>

      <ol className="mx-auto max-w-[1240px] divide-y divide-line border-b border-line px-4 md:px-6">
        {visible.map((date) => {
          const day = byDate.get(date)
          const d = parseISO(date)
          const open = isOpen(date)
          const status = loading ? '讀取中' : !day ? '未開放' : day.isClosed ? '公休' : day.availableCount === 0 ? '已滿' : `剩 ${day.availableCount} 個時段`
          const row = (
            <>
              <span className="flex items-baseline gap-3">
                <span className="font-serif text-2xl text-ink md:text-3xl">{format(d, 'M 月 d 日')}</span>
                <span className="text-sm text-ink-3">週{WEEKDAYS[d.getDay()]}{date === dates[0] ? '・今天' : ''}</span>
              </span>
              <span className={cn('text-sm md:text-[0.9375rem]', open ? 'text-ink' : 'text-ink-3')}>
                {open && <span aria-hidden="true" className="mr-2 inline-block size-2 bg-lime align-middle" />}
                {status}
              </span>
              <span aria-hidden="true" className={cn('justify-self-end text-lg', open ? 'text-ink' : 'text-transparent')}>↗</span>
            </>
          )
          const rowClass = 'grid grid-cols-[1fr_auto_1.5rem] items-center gap-4 py-5 md:grid-cols-[1fr_1fr_2rem] md:py-6'
          return (
            <li key={date}>
              {open && studioId ? (
                <Link to={`/book/${studioId}?date=${date}`} className={cn(rowClass, '-mx-4 px-4 transition-colors hover:bg-lime/25 md:-mx-6 md:px-6')}>
                  {row}
                </Link>
              ) : (
                <div className={cn(rowClass, loading && 'animate-pulse')}>{row}</div>
              )}
            </li>
          )
        })}
        {!loading && visible.length === 0 && (
          <li className="py-10 text-center text-ink-2">這兩週沒有可預約的日期。</li>
        )}
      </ol>

      {filtered.length > 7 && (
        <div className="mt-6 text-center">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
            className="text-sm text-ink underline underline-offset-4"
          >
            {expanded ? '收合' : `再顯示 ${filtered.length - 7} 天`}
          </button>
        </div>
      )}
    </section>
  )
}

function FilterButton({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn('h-9 px-3 text-sm transition-colors', pressed ? 'bg-ink text-white' : 'text-ink-2 hover:bg-ink/5')}
    >
      {children}
    </button>
  )
}

function SpaceCard({
  scene,
  index,
  tone,
  price,
  bookTo,
  buyout,
}: {
  scene?: Scene
  index: number
  tone: { bg: string; fg: string; body: string }
  price: number
  bookTo: string
  buyout?: { count: number }
}) {
  const name = scene?.name ?? '包場'
  return (
    <article
      style={{ background: tone.bg, color: tone.body, top: `calc(5rem + ${index * 3.25}rem)` } as CSSProperties}
      className="sticky mb-6 flex min-h-[34rem] flex-col p-5 md:mb-10 md:min-h-[38rem] md:p-8"
    >
      <h3 className="font-serif text-[4.5rem] font-semibold leading-[0.95] md:text-[9rem]" style={{ color: tone.fg }}>{name}</h3>
      <div className="mt-auto grid gap-8 pt-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:items-end md:gap-10">
        <div>
          {scene?.description && <p className="max-w-md">{scene.description}</p>}
          {buyout && <p className="max-w-md">保留全部 {buyout.count} 個空間，適合需要完整動線、多組場景切換或大型團隊的拍攝。</p>}
          {scene && scene.tags.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="空間特色">
              {scene.tags.map((tag) => (
                <li key={tag} className="border border-current/40 px-2 py-0.5 text-sm">{tag}</li>
              ))}
            </ul>
          )}
          <p className="mt-6"><span className="font-serif text-3xl tabular-nums">NT$ {price.toLocaleString()}</span> / 小時</p>
          <div className="mt-6 flex flex-wrap items-center gap-5">
            <ButtonLink to={bookTo} variant="paper">{buyout ? '預約包場' : '預約這個空間'}</ButtonLink>
            {scene && <Link to={`/spaces/${scene.id}`} className="text-[0.9375rem] underline underline-offset-4">看照片</Link>}
          </div>
        </div>
        {scene && (
          <Link to={`/spaces/${scene.id}`} aria-label={`查看 ${scene.name} 的照片`} className="media-zoom relative hidden aspect-[16/10] overflow-hidden bg-black/15 md:block">
            {scene.coverUrl ? <SmartImage src={scene.coverUrl} alt={scene.name} /> : <MediaPlaceholder />}
          </Link>
        )}
      </div>
    </article>
  )
}

function InfoRow({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-4 sm:grid-cols-[6rem_1fr] sm:gap-4">
      <dt className="text-sm text-ink-3">{term}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  )
}
