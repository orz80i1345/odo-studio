/**
 * HomePage — 首頁。
 * 依一般訪客的閱讀順序排列：
 *   1. Hero：這是什麼地方、立即預約
 *   2. 空間：有哪些空間、長什麼樣、多少錢
 *   3. 預約方式：三個步驟
 *   4. 地點、營業時間與常見問題
 *   5. 收尾：查看空檔
 */
import { useEffect, useMemo } from 'react'
import { addMonths, format } from 'date-fns'
import { Link } from 'react-router'
import { availabilityApi, queryKeys, type Scene } from '@studio/shared'
import { useStudios } from '../hooks/useStudios'
import { useScenes } from '../hooks/useScenes'
import { useScenePrices, useStudioBuyoutPrice } from '../hooks/usePricing'
import { SmartImage } from '../components/ui/SmartImage'
import { SunArc } from '../components/ui/SunArc'
import { MediaPlaceholder } from '../components/ui/MediaPlaceholder'
import { Disclosure } from '../components/ui/Disclosure'
import { ButtonLink, buttonClass } from '../components/ui/ButtonLink'
import { api, queryClient } from '../lib'
import { isLineInAppBrowser } from '../utils/browser'

const homeFaqs = [
  { q: '取消政策為何？', a: '預約 7 天前取消可全額退款，7 天內取消退還 50%，24 小時內取消不予退款。' },
  { q: '可以自備道具或器材嗎？', a: '可以。請於備註中告知大型器材需求，方便我們預留電源與空間。' },
  { q: '寵物可以入場嗎？', a: '可以，但請自備寵物墊與清潔用品，離場前請恢復原狀。' },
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
  const heroImage = sceneItems.find((scene) => scene.coverUrl)?.coverUrl
  const priceBySceneId = useMemo(
    () => new Map((scenePrices ?? []).map((price) => [price.sceneId, price.hourlyPrice])),
    [scenePrices],
  )
  const bookHref = studioId ? `/book/${studioId}` : '/spaces'
  const minHours = studio ? studio.minBookingMinutes / 60 : undefined

  useEffect(() => {
    if (!studioId || lineWebView) return
    const timer = window.setTimeout(() => {
      const currentMonth = format(new Date(), 'yyyy-MM')
      const nextMonth = format(addMonths(new Date(), 1), 'yyyy-MM')
      for (const yearMonth of [currentMonth, nextMonth]) {
        void queryClient.prefetchQuery({
          queryKey: queryKeys.studios.availability(studioId, yearMonth),
          queryFn: () => availabilityApi.getMonthAvailability(api, studioId, yearMonth),
          staleTime: 60_000,
        })
      }
    }, 3_000)
    return () => window.clearTimeout(timer)
  }, [lineWebView, studioId])

  return (
    <div className="pb-24 md:pb-32">
      {/* 1. Hero */}
      <section className="px-2 md:px-4">
        <div className="hero-frame relative isolate flex min-h-[min(46rem,calc(100svh-5rem))] flex-col justify-end overflow-hidden rounded-[var(--radius-media)] bg-ink md:min-h-[calc(100svh-5.5rem)]">
          <div className="hero-media absolute inset-0 -z-10">
            {lineWebView ? (
              heroImage && <SmartImage src={heroImage} alt="" priority />
            ) : (
              <video
                className="size-full object-cover"
                src="/media/adobestock_1155955252.mp4"
                poster={heroImage}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-hidden="true"
              />
            )}
          </div>
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(18_22_25/0.72),rgb(18_22_25/0.25)_50%,rgb(18_22_25/0.08))]" />

          <div className="grid gap-10 px-5 pb-6 pt-28 md:grid-cols-[minmax(0,1fr)_18rem] md:items-end md:px-10 md:pb-10 lg:px-14 lg:pb-14">
            <div>
              <h1 className="text-[2.75rem] font-normal leading-[1.04] tracking-[-0.035em] text-white sm:text-6xl md:text-[5.25rem] lg:text-[6.5rem]">
                <span className="hero-line" style={{ '--line-index': 0 } as React.CSSProperties}><span>淡水河畔的</span></span>
                <span className="hero-line" style={{ '--line-index': 1 } as React.CSSProperties}><span>自然光攝影棚</span></span>
              </h1>
              <p className="hero-fade mt-5 max-w-[30rem] text-base leading-relaxed text-white/85 md:mt-7 md:text-lg">
                北向大窗，全天柔光。
                {sceneItems.length > 0 ? `${sceneItems.length} 個空間可單獨預約或包場` : '空間可單獨預約或包場'}
                {minHours ? `，${minHours} 小時起租。` : '。'}
              </p>
              <div className="hero-fade mt-7 flex flex-wrap gap-3" style={{ '--fade-delay': '1050ms' } as React.CSSProperties}>
                <ButtonLink to={bookHref} variant="inverse" size="lg">查看空檔並預約</ButtonLink>
                <Link
                  to="/spaces"
                  className={buttonClass('ghost', 'lg', 'border border-white/40 text-white hover:bg-white/10')}
                >
                  看空間照片
                </Link>
              </div>
            </div>
            <SunArc className="hero-fade hidden md:block" />
          </div>
        </div>
        <SunArc tone="dark" className="hero-fade mx-auto mt-6 max-w-[17rem] px-2 md:hidden" />
      </section>

      <div className="mx-auto max-w-[1200px] px-5 md:px-8">
        {/* 2. 空間 */}
        <section aria-labelledby="home-spaces" className="pt-20 md:pt-32">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="home-spaces" className="text-3xl font-normal leading-tight text-ink md:text-5xl">
                {sceneItems.length > 0 ? `${sceneItems.length} 個空間，各自不同的光` : '空間'}
              </h2>
              <p className="mt-3 max-w-xl text-ink-2 md:text-lg">選一個空間單獨預約；選兩個以上會自動改為包場，保留整層樓。</p>
            </div>
            <Link to="/spaces" className="text-[0.9375rem] font-medium text-ink underline decoration-line-strong underline-offset-[6px] transition-colors hover:decoration-ink">
              所有空間介紹
            </Link>
          </div>

          <div className="mt-10 grid gap-x-6 gap-y-12 md:mt-14 md:grid-cols-2">
            {sceneItems.map((scene, index) => (
              <SpaceCard
                key={scene.id}
                scene={scene}
                price={priceBySceneId.get(scene.id) ?? studio?.defaultHourlyPrice}
                priority={index < 2}
              />
            ))}
            {sceneItems.length === 0 && [0, 1].map((key) => (
              <div key={key} aria-hidden="true">
                <div className="aspect-[4/5] animate-pulse rounded-[var(--radius-media)] bg-sunken" />
                <div className="mt-5 h-6 w-1/3 rounded-full bg-sunken" />
              </div>
            ))}
          </div>

          {studio && (
            <div className="mt-10 flex flex-col gap-5 rounded-2xl bg-surface p-6 md:mt-14 md:flex-row md:items-center md:justify-between md:p-8">
              <div>
                <h3 className="text-xl font-medium text-ink">包場</h3>
                <p className="mt-1 text-ink-2">
                  保留全部空間，適合多組場景或大型團隊。
                  <span className="whitespace-nowrap font-medium text-ink">
                    NT$ {(buyoutPrice?.hourlyPrice ?? studio.defaultHourlyPrice).toLocaleString()} / 小時
                  </span>
                </p>
              </div>
              <ButtonLink
                to={sceneIds.length > 1 ? `${bookHref}?scenes=${sceneIds.join(',')}` : bookHref}
                variant="secondary"
                className="w-full md:w-auto"
              >
                預約包場
              </ButtonLink>
            </div>
          )}
        </section>

        {/* 3. 預約方式 */}
        <section aria-labelledby="home-steps" className="pt-24 md:pt-36">
          <h2 id="home-steps" className="text-3xl font-normal leading-tight text-ink md:text-5xl">線上預約，三個步驟</h2>
          <ol className="mt-10 grid gap-8 md:mt-14 md:grid-cols-3 md:gap-6">
            <Step n={1} title="選日期與時段">
              月曆即時顯示每天的空檔{minHours ? `，最少預約 ${minHours} 小時` : ''}。需要器材可以一起加選。
            </Step>
            <Step n={2} title="填寫資料並付款">
              送出預約後，依頁面指示完成付款。付款確認後，預約即成立。
            </Step>
            <Step n={3} title="收到門鎖密碼">
              拍攝前一天，門鎖密碼會寄到你的信箱，當天直接上樓入場。
            </Step>
          </ol>
        </section>

        {/* 4. 地點與常見問題 */}
        <section aria-label="地點與常見問題" className="grid gap-12 pt-24 md:grid-cols-[1fr_1.15fr] md:gap-20 md:pt-36">
          <div>
            <dl className="divide-y divide-line border-y border-line">
              <InfoRow term="地址">新北市三重區河邊北街 60-1 號 2 樓</InfoRow>
              <InfoRow term="營業時間">24 小時營業</InfoRow>
              <InfoRow term="停車">無專用車位，附近有環河快速道路停車場</InfoRow>
              <InfoRow term="聯絡">
                <a href="https://line.me/R/ti/p/@odestudio" target="_blank" rel="noreferrer" className="underline decoration-line-strong underline-offset-4 hover:decoration-ink">LINE @odestudio</a>
                <span className="text-ink-3">（當週檔期建議用 LINE）</span>
              </InfoRow>
            </dl>
          </div>
          <div>
            <h3 className="sr-only">常見問題</h3>
            <div className="divide-y divide-line border-y border-line">
              {homeFaqs.map((faq) => (
                <Disclosure key={faq.q} question={faq.q}>{faq.a}</Disclosure>
              ))}
            </div>
            <Link to="/faq" className="mt-6 inline-block text-[0.9375rem] font-medium text-ink underline decoration-line-strong underline-offset-[6px] hover:decoration-ink">
              查看全部問題
            </Link>
          </div>
        </section>

        {/* 5. 收尾 */}
        <section className="mt-24 overflow-hidden rounded-[var(--radius-media)] bg-ink px-6 py-14 text-ink-on md:mt-36 md:px-14 md:py-20">
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="max-w-xl text-3xl font-normal leading-tight md:text-5xl">看看這個月還有哪些空檔</h2>
              <p className="mt-4 max-w-md text-ink-on/70">登入會員後即可選日期、時段與空間，送出前都能修改。</p>
            </div>
            <ButtonLink to={bookHref} variant="inverse" size="lg" className="w-full md:w-auto">查看空檔並預約</ButtonLink>
          </div>
        </section>
      </div>
    </div>
  )
}

function SpaceCard({ scene, price, priority }: { scene: Scene; price?: number; priority: boolean }) {
  return (
    <article>
      <Link to={`/spaces/${scene.id}`} className="media-zoom group block" aria-label={`${scene.name}，查看空間照片`}>
        <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-media)] bg-sunken">
          {scene.coverUrl
            ? <SmartImage src={scene.coverUrl} alt={scene.name} priority={priority} />
            : <MediaPlaceholder label="照片整理中" />}
        </div>
        <div className="mt-5 flex items-baseline justify-between gap-4">
          <h3 className="text-2xl font-normal text-ink">{scene.name}</h3>
          {price !== undefined && (
            <p className="shrink-0 text-ink-2"><span className="font-medium text-ink">NT$ {price.toLocaleString()}</span> / 小時</p>
          )}
        </div>
      </Link>
      {scene.tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="空間特色">
          {scene.tags.map((tag) => (
            <li key={tag} className="rounded-full bg-sunken px-3 py-1 text-sm text-ink-2">{tag}</li>
          ))}
        </ul>
      )}
    </article>
  )
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="border-t border-ink pt-5">
      <span className="text-sm tabular-nums text-ink-3">步驟 {n}</span>
      <h3 className="mt-2 text-xl font-normal text-ink md:text-2xl">{title}</h3>
      <p className="mt-3 max-w-sm text-ink-2">{children}</p>
    </li>
  )
}

function InfoRow({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-4 sm:grid-cols-[6rem_1fr] sm:gap-4">
      <dt className="text-ink-3">{term}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  )
}
