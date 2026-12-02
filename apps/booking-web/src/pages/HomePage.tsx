/**
 * HomePage（demo3 晴空・預約優先）
 * 依一般訪客的閱讀順序：
 *   1. Hero：滿版影像「起飛」露出天空藍，一句話說明這裡是什麼
 *   2. 最近 14 天的空檔：直接點日期進入預約（全站最重要的操作放在第二屏）
 *   3. 空間：照片拼貼 + 價格 + 預約
 *   4. 價格一覽（滿版影像上的規格清單）
 *   5. 預約流程：可切換的步驟清單
 *   6. 地點資訊與常見問題
 */
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { addDays, addMonths, format, parseISO } from 'date-fns'
import { Link } from 'react-router'
import { CalendarDays, CreditCard, DoorOpen, KeyRound } from 'lucide-react'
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
  { icon: CalendarDays, title: '選日期與時段', body: '月曆即時顯示每天的空檔，選好開始與結束時間，器材可以一起加選。' },
  { icon: CreditCard, title: '確認資料並付款', body: '確認聯絡資料後依頁面指示付款，付款確認後預約即成立。' },
  { icon: KeyRound, title: '收到門鎖密碼', body: '拍攝前一天，門鎖密碼會寄到你的信箱；綁定 LINE 也能直接收到。' },
  { icon: DoorOpen, title: '自助入場拍攝', body: '24 小時營業，依預約時間直接上樓入場，結束後恢復場地即可離開。' },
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

  return (
    <div className="bg-sky">
      {/* 1. Hero */}
      <section className="relative h-svh min-h-[36rem] [--hero-inset:0.5rem] [--hero-round:2rem] md:[--hero-inset:0.75rem] md:[--hero-round:3.5rem]">
        <div className="hero-frame absolute inset-0 overflow-hidden bg-ink">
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
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(14_22_32/0.42),rgb(14_22_32/0.12)_70%),linear-gradient(to_bottom,rgb(14_22_32/0.35),transparent_30%,rgb(14_22_32/0.5))]" />
          <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
            <h1 className="text-[3.5rem] font-medium leading-[1] tracking-[-0.04em] text-canvas sm:text-7xl md:text-[7rem]">
              <span className="hero-line" style={{ '--line-index': 0 } as CSSProperties}><span>河邊的光，</span></span>
              <span className="hero-line" style={{ '--line-index': 1 } as CSSProperties}><span>隨時預約。</span></span>
            </h1>
            <div className="hero-fade mt-8 flex flex-wrap justify-center gap-3" style={{ '--fade-delay': '1300ms' } as CSSProperties}>
              <ButtonLink to={bookHref} variant="paper" size="lg">查看空檔並預約</ButtonLink>
              <ButtonLink to="/spaces" variant="outline-light" size="lg">看空間</ButtonLink>
            </div>
          </div>
          <p className="hero-fade absolute bottom-8 left-5 max-w-[17rem] border-l border-white/70 pl-4 text-[0.9375rem] leading-snug text-white md:bottom-10 md:left-10 md:max-w-xs md:text-lg" style={{ '--fade-delay': '1600ms' } as CSSProperties}>
            淡水河畔的自然光攝影棚，24 小時營業，線上選時段、付款即成立。
          </p>
        </div>
      </section>

      {/* 2. 最近 14 天的空檔 */}
      <NextTwoWeeks studioId={studioId} bookHref={bookHref} />

      <div className="relative z-10 rounded-[2rem] bg-canvas md:rounded-[3.5rem]">
        {/* 3. 空間 */}
        <section aria-labelledby="home-spaces" className="mx-auto max-w-[1440px] px-5 pb-8 pt-20 md:px-8 md:pt-32">
          <div className="grid gap-4 md:grid-cols-[12rem_1fr]">
            <p className="text-sm text-ink-3 md:sticky md:top-28 md:self-start">空間</p>
            <div>
              <h2 id="home-spaces" className="max-w-3xl text-[2.25rem] font-medium leading-[1.08] tracking-[-0.03em] text-ink md:text-6xl">
                {sceneItems.length > 0 ? `${sceneItems.length} 個空間` : '空間'}，可以單獨預約，也能包場。
              </h2>
            </div>
          </div>

          <div className="mt-16 space-y-24 md:mt-24 md:space-y-36">
            {sceneItems.map((scene, index) => (
              <SpaceFeature
                key={scene.id}
                scene={scene}
                flip={index % 2 === 1}
                price={priceBySceneId.get(scene.id) ?? studio?.defaultHourlyPrice}
                priority={index < 2}
              />
            ))}
            {sceneItems.length === 0 && <div aria-hidden="true" className="mx-auto aspect-[4/5] w-full max-w-md animate-pulse rounded-[var(--radius-media)] bg-sunken" />}
          </div>
        </section>

        {/* 4. 價格一覽 */}
        {studio && sceneItems.length > 0 && (
          <section aria-labelledby="home-pricing" className="px-2 pt-24 md:px-3 md:pt-36">
            <div className="relative overflow-hidden rounded-[2rem] bg-ink md:rounded-[3.5rem]">
              {!lineWebView && (
                <video
                  className="absolute inset-0 size-full object-cover opacity-80"
                  src="/media/adobestock_589454568.mp4"
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  aria-hidden="true"
                />
              )}
              <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_right,rgb(14_22_32/0.75),rgb(14_22_32/0.2))]" />
              <div className="relative grid min-h-[36rem] items-center gap-12 px-6 py-16 md:min-h-[44rem] md:grid-cols-[1.3fr_1fr] md:px-14">
                <div>
                  <h2 id="home-pricing" className="text-[2.5rem] font-medium leading-[1.05] tracking-[-0.03em] text-canvas md:text-6xl">
                    以小時計費，<br />價格先看清楚。
                  </h2>
                  <ButtonLink to="/pricing" variant="paper" className="mt-8">計費說明</ButtonLink>
                </div>
                <dl className="space-y-5 border-l border-white/60 pl-6 text-white md:justify-self-end">
                  {sceneItems.map((scene) => (
                    <PriceLine key={scene.id} term={scene.name} value={priceBySceneId.get(scene.id) ?? studio.defaultHourlyPrice} />
                  ))}
                  <PriceLine term="包場" value={buyoutPrice?.hourlyPrice ?? studio.defaultHourlyPrice} />
                  <div className="pt-1 text-sm text-white/75">
                    最短 {minHours} 小時，以 {studio.bookingIncrementMinutes} 分鐘為單位
                  </div>
                </dl>
              </div>
            </div>
          </section>
        )}

        {/* 5. 預約流程 */}
        <StepsExplorer />

        {/* 6. 地點與常見問題 */}
        <section aria-label="地點與常見問題" className="mx-auto grid max-w-[1440px] gap-12 px-5 pb-24 pt-24 md:grid-cols-[12rem_1fr_1.1fr] md:gap-10 md:px-8 md:pb-36 md:pt-36">
          <p className="text-sm text-ink-3">到棚資訊</p>
          <dl className="divide-y divide-line border-y border-line">
            <InfoRow term="地址">新北市三重區河邊北街 60-1 號 2 樓</InfoRow>
            <InfoRow term="營業時間">24 小時營業</InfoRow>
            <InfoRow term="停車">無專用車位，附近有環河快速道路停車場</InfoRow>
            <InfoRow term="聯絡">
              <a href="https://line.me/R/ti/p/@odestudio" target="_blank" rel="noreferrer" className="text-sky underline underline-offset-4">LINE @odestudio</a>
              <span className="block text-sm text-ink-3">當週檔期建議用 LINE 詢問</span>
            </InfoRow>
          </dl>
          <div>
            <h3 className="sr-only">常見問題</h3>
            <div className="divide-y divide-line border-y border-line">
              {homeFaqs.map((faq) => (
                <Disclosure key={faq.q} question={faq.q}>{faq.a}</Disclosure>
              ))}
            </div>
            <Link to="/faq" className="mt-6 inline-block text-[0.9375rem] text-ink underline underline-offset-4">查看全部問題</Link>
            <div className="mt-10 md:hidden">
              <ButtonLink to={buyoutHref} variant="secondary" className="w-full">預約包場</ButtonLink>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function NextTwoWeeks({ studioId, bookHref }: { studioId?: number; bookHref: string }) {
  const today = taipeiDateString()
  const dates = useMemo(() => {
    const start = parseISO(today)
    return Array.from({ length: 14 }, (_, i) => format(addDays(start, i), 'yyyy-MM-dd'))
  }, [today])
  const firstMonth = dates[0].slice(0, 7)
  const lastMonth = dates[dates.length - 1].slice(0, 7)
  const { data: monthA, isLoading: loadingA } = useMonthAvailability(studioId, firstMonth)
  const { data: monthB, isLoading: loadingB } = useMonthAvailability(lastMonth !== firstMonth ? studioId : undefined, lastMonth)
  const byDate = useMemo(() => {
    const map = new Map<string, DayAvailability>()
    for (const day of [...(monthA?.days ?? []), ...(monthB?.days ?? [])]) map.set(day.date, day)
    return map
  }, [monthA, monthB])
  const loading = !studioId || loadingA || (lastMonth !== firstMonth && loadingB)
  const openDays = dates.filter((date) => {
    const day = byDate.get(date)
    return day && !day.isClosed && day.availableCount > 0
  }).length

  return (
    <section aria-labelledby="home-next" className="mx-auto max-w-[1440px] px-5 pb-20 pt-16 text-white md:px-8 md:pb-28 md:pt-24">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2 id="home-next" className="text-[2.5rem] font-medium leading-[1.02] tracking-[-0.035em] text-canvas md:text-7xl">
            最近 14 天的空檔
          </h2>
          <p className="mt-4 text-white/85 md:text-lg" aria-live="polite">
            {loading ? '正在讀取空檔…' : openDays > 0 ? `其中 ${openDays} 天還能預約。點日期直接選時段。` : '這兩週已經滿檔，可以往後查看其他日期。'}
          </p>
        </div>
        <ButtonLink to={bookHref} variant="outline-light">查看完整月曆</ButtonLink>
      </div>

      <ol className="no-scrollbar -mx-5 mt-10 flex snap-x gap-2.5 overflow-x-auto px-5 pb-2 md:mx-0 md:mt-14 md:grid md:grid-cols-7 md:gap-3 md:overflow-visible md:px-0">
        {dates.map((date) => {
          const day = byDate.get(date)
          const d = parseISO(date)
          const isToday = date === today
          const open = !!day && !day.isClosed && day.availableCount > 0
          const status = loading ? '讀取中' : !day ? '未開放' : day.isClosed ? '公休' : day.availableCount === 0 ? '已滿' : `${day.availableCount} 個時段`
          const label = `${format(d, 'M 月 d 日')} 星期${WEEKDAYS[d.getDay()]}，${status}`
          const content = (
            <>
              <span className="flex items-center justify-between text-sm">
                <span>週{WEEKDAYS[d.getDay()]}</span>
                {isToday && <span className="rounded-full bg-sun px-2 py-0.5 text-xs text-white">今天</span>}
              </span>
              <span className="mt-3 block text-4xl font-medium tabular-nums tracking-[-0.03em] md:text-5xl">
                {format(d, 'd')}
                <span className="ml-1 text-base font-normal tracking-normal opacity-70">{format(d, 'M')}月</span>
              </span>
              <span className={cn('mt-4 flex items-center gap-1.5 text-sm', open ? 'text-ink' : 'opacity-70')}>
                <span aria-hidden="true" className={cn('size-2 rounded-full', open ? 'bg-sky' : 'bg-current opacity-50')} />
                {status}
              </span>
            </>
          )
          return (
            <li key={date} className="w-[8.5rem] shrink-0 snap-start md:w-auto">
              {open && studioId ? (
                <Link
                  to={`/book/${studioId}?date=${date}`}
                  aria-label={`${label}，選擇時段`}
                  className="block h-full rounded-2xl bg-canvas p-4 text-ink transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] md:p-5"
                >
                  {content}
                </Link>
              ) : (
                <div aria-label={label} className={cn('h-full rounded-2xl border border-white/35 p-4 text-white md:p-5', loading && 'animate-pulse')}>
                  {content}
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function SpaceFeature({ scene, flip, price, priority }: { scene: Scene; flip: boolean; price?: number; priority: boolean }) {
  const second = scene.images.find((img) => img.url !== scene.coverUrl)
  return (
    <article className={cn('grid items-end gap-8 md:grid-cols-[12rem_minmax(0,1.1fr)_minmax(0,0.9fr)] md:gap-10', flip && 'md:[&>*:nth-child(2)]:order-3 md:[&>*:nth-child(3)]:order-2')}>
      <div className="hidden md:block">
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-sunken">
          {second ? <SmartImage src={second.url} alt={second.altText ?? ''} /> : <MediaPlaceholder label="" />}
        </div>
      </div>
      <Link to={`/spaces/${scene.id}`} aria-label={`查看 ${scene.name} 的照片`} className="media-zoom relative block aspect-[4/5] overflow-hidden rounded-[var(--radius-media)] bg-sunken">
        {scene.coverUrl ? <SmartImage src={scene.coverUrl} alt={scene.name} priority={priority} /> : <MediaPlaceholder />}
      </Link>
      <div className="pb-2">
        <h3 className="text-4xl font-medium tracking-[-0.03em] text-ink md:text-5xl">{scene.name}</h3>
        {scene.description && <p className="mt-4 max-w-sm text-ink-2">{scene.description}</p>}
        {scene.tags.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="空間特色">
            {scene.tags.map((tag) => (
              <li key={tag} className="rounded-full bg-sunken px-3 py-1 text-sm text-ink-2">{tag}</li>
            ))}
          </ul>
        )}
        {price !== undefined && (
          <p className="mt-6 text-ink-2">
            <span className="text-2xl font-medium tabular-nums text-ink">NT$ {price.toLocaleString()}</span> / 小時
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <ButtonLink to={`/book/${scene.studioId}?scenes=${scene.id}`}>預約這個空間</ButtonLink>
          <Link to={`/spaces/${scene.id}`} className="text-[0.9375rem] text-ink underline underline-offset-4">看照片</Link>
        </div>
      </div>
    </article>
  )
}

function StepsExplorer() {
  const [active, setActive] = useState(0)
  const step = steps[active]
  const Icon = step.icon
  return (
    <section aria-labelledby="home-steps" className="mx-auto grid max-w-[1440px] gap-10 px-5 pt-24 md:grid-cols-[12rem_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,0.9fr)] md:items-center md:gap-10 md:px-8 md:pt-36">
      <h2 id="home-steps" className="text-sm font-medium tracking-normal text-ink-3 md:self-start">預約流程</h2>
      <ol className="grid gap-1">
        {steps.map((item, index) => (
          <li key={item.title}>
            <button
              type="button"
              aria-pressed={active === index}
              onClick={() => setActive(index)}
              className={cn(
                'relative w-full py-1.5 pl-5 text-left text-2xl font-medium tracking-[-0.02em] transition-colors md:text-[1.75rem]',
                active === index ? 'text-ink' : 'text-ink-3/60 hover:text-ink-2',
              )}
            >
              {active === index && <span aria-hidden="true" className="absolute left-0 top-1/2 size-2 -translate-y-1/2 rounded-full bg-ink" />}
              {item.title}
            </button>
          </li>
        ))}
      </ol>
      <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-[var(--radius-media)] bg-sky-pale md:aspect-[4/5]">
        <span aria-hidden="true" className="absolute left-6 top-5 text-[7rem] font-medium leading-none tracking-[-0.05em] text-sky/25 md:text-[9rem]">{active + 1}</span>
        <Icon key={active} aria-hidden="true" strokeWidth={1.25} className="dock-in size-24 text-sky md:size-28" />
      </div>
      <div aria-live="polite">
        <p className="text-sm text-ink-3">第 {active + 1} 步，共 {steps.length} 步</p>
        <p className="mt-3 text-xl font-medium tracking-[-0.01em] text-ink">{step.title}</p>
        <p className="mt-2 max-w-sm text-ink-2">{step.body}</p>
      </div>
    </section>
  )
}

function PriceLine({ term, value }: { term: string; value: number }) {
  return (
    <div className="flex items-baseline justify-between gap-10">
      <dt className="text-white/85">{term}</dt>
      <dd className="text-xl font-medium tabular-nums">NT$ {value.toLocaleString()}<span className="ml-1 text-sm font-normal text-white/75">/ 時</span></dd>
    </div>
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
