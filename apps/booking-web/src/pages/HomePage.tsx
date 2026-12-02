/**
 * HomePage（demo2 暗房觀景窗）
 * 依一般訪客的閱讀順序：
 *   1. Hero：觀景窗裡的棚內影像夾在「自然光／攝影棚」大字之間；捲動時觀景窗展開成滿版
 *   2. 空間：以雜誌封面呈現，名稱、價格、預約
 *   3. 24 小時營業與自助入場
 *   4. 預約三步驟
 *   5. 規格比較表（價格）
 *   6. 地點資訊與常見問題
 *   7. 收尾 CTA
 */
import { useEffect, useMemo, type CSSProperties } from 'react'
import { addMonths, format } from 'date-fns'
import { Link } from 'react-router'
import { availabilityApi, queryKeys, type Scene } from '@studio/shared'
import { useStudios } from '../hooks/useStudios'
import { useScenes } from '../hooks/useScenes'
import { useScenePrices, useStudioBuyoutPrice } from '../hooks/usePricing'
import { SmartImage } from '../components/ui/SmartImage'
import { MediaPlaceholder } from '../components/ui/MediaPlaceholder'
import { Viewfinder } from '../components/ui/Viewfinder'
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
  const buyoutHref = sceneIds.length > 1 ? `${bookHref}?scenes=${sceneIds.join(',')}` : bookHref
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
    <div>
      {/* 1. Hero */}
      <section className="hero-track relative">
        <div className="sun-glow sticky top-0 flex h-svh min-h-[44rem] flex-col items-center justify-center overflow-hidden px-5 [--frame-h:min(38svh,24rem)] [--frame-w:min(72vw,20rem)] md:min-h-[40rem] md:[--frame-h:min(56svh,27rem)] md:[--frame-w:min(24vw,21rem)]">
          <h1 className="relative z-0 flex flex-col items-center text-center font-extrabold leading-[0.9] tracking-[-0.06em] text-ink md:flex-row md:gap-[clamp(1rem,2.5vw,3rem)]">
            <span className="scroll-fade-out absolute -top-8 left-0 text-base font-bold tracking-normal text-ink-2 md:-top-12 md:text-xl">
              <span className="hero-line" style={{ '--line-index': 0 } as CSSProperties}><span>淡水河畔的</span></span>
            </span>
            <span className="hero-line text-[19vw] md:text-[clamp(4rem,9.5vw,10.5rem)]" style={{ '--line-index': 1 } as CSSProperties}><span>自然光</span></span>
            <span aria-hidden="true" className="my-5 block h-[var(--frame-h)] w-[var(--frame-w)] shrink-0 md:my-0" />
            <span className="hero-line text-[19vw] md:text-[clamp(4rem,9.5vw,10.5rem)]" style={{ '--line-index': 2 } as CSSProperties}><span>攝影棚</span></span>
          </h1>

          {/* 觀景窗：絕對置中，捲動時展開成滿版 */}
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <Viewfinder
              rec
              label="河邊北街 60-1 號 2F"
              className="hero-frame-in scroll-open h-[var(--frame-h)] w-[var(--frame-w)] bg-sunken"
            >
              <div className="hero-focus absolute inset-0">
                {lineWebView ? (
                  heroImage ? <SmartImage src={heroImage} alt="" priority /> : <MediaPlaceholder />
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
            </Viewfinder>
          </div>

          <div className="scroll-fade-out absolute bottom-6 z-20 flex w-full max-w-[1360px] flex-col items-center gap-4 px-5 md:bottom-10 md:flex-row md:items-end md:justify-between">
            <div className="hero-fade flex flex-col items-center gap-4 text-center md:items-start md:text-left" style={{ '--fade-delay': '1100ms' } as CSSProperties}>
              <p className="max-w-sm text-sm text-ink-2 md:text-base">
                北向大窗，全天柔光。{sceneItems.length > 0 ? `${sceneItems.length} 個空間` : '空間'}可單獨預約或包場
                {minHours ? `，${minHours} 小時起。` : '。'}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <ButtonLink to={bookHref} className="font-bold">查看空檔並預約</ButtonLink>
                <ButtonLink to="/spaces" variant="secondary" className="font-bold">看空間</ButtonLink>
              </div>
            </div>
            <a href="#spaces" className="hero-fade hidden items-center gap-2 text-sm font-bold text-ink md:flex" style={{ '--fade-delay': '1400ms' } as CSSProperties}>
              <span aria-hidden="true" className="inline-flex size-7 items-center justify-center rounded-full border border-dashed border-ink">
                <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 4.5 6 7.5 9 4.5" /></svg>
              </span>
              往下看空間
            </a>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1360px] px-5 md:px-10">
        {/* 2. 空間：雜誌封面 */}
        <section id="spaces" aria-labelledby="home-spaces" className="scroll-mt-20 pt-24 md:pt-36">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h2 id="home-spaces" className="text-[2.5rem] font-extrabold leading-[1] tracking-[-0.045em] text-ink md:text-7xl">
                {sceneItems.length > 0 ? `${sceneItems.length} 個空間，` : ''}選一個
              </h2>
              <p className="mt-4 max-w-lg text-ink-2 md:text-lg">每個空間都能單獨預約；選兩個以上會自動以包場計價，保留整層樓。</p>
            </div>
            <Link to="/spaces" className="border-b border-dashed border-ink pb-0.5 text-sm font-bold text-ink">所有空間介紹</Link>
          </div>

          <div className="mt-12 grid gap-14 md:mt-16 md:grid-cols-2 md:gap-10">
            {sceneItems.map((scene, index) => (
              <SpaceCover
                key={scene.id}
                scene={scene}
                issue={index + 1}
                price={priceBySceneId.get(scene.id) ?? studio?.defaultHourlyPrice}
                priority={index < 2}
              />
            ))}
            {sceneItems.length === 0 && [0, 1].map((key) => (
              <div key={key} aria-hidden="true" className="aspect-[3/4] animate-pulse bg-surface" />
            ))}
          </div>
        </section>
      </div>

      {/* 3. 24 小時 */}
      <section aria-labelledby="home-allday" className="relative mt-24 overflow-hidden md:mt-36">
        <div className="relative mx-2 min-h-[34rem] overflow-hidden bg-sunken md:mx-4 md:min-h-[44rem]">
          {!lineWebView && (
            <video
              className="absolute inset-0 size-full object-cover opacity-70"
              src="/media/adobestock_589454568.mp4"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-hidden="true"
            />
          )}
          <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_top,rgb(26_21_18/0.85),rgb(26_21_18/0.15)_60%)]" />
          <div className="relative flex min-h-[34rem] flex-col justify-end p-6 md:min-h-[44rem] md:p-12">
            <h2 id="home-allday" className="text-[26vw] font-extrabold leading-[0.82] tracking-[-0.07em] text-ink md:text-[16vw]">
              24 小時
            </h2>
            <p className="mt-6 max-w-md text-lg font-bold text-ink md:text-xl">
              24 小時營業。自助入場，門鎖密碼會在拍攝前一天寄到你的信箱。
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1360px] px-5 md:px-10">
        {/* 4. 預約三步驟 */}
        <section aria-labelledby="home-steps" className="pt-24 md:pt-36">
          <h2 id="home-steps" className="text-[2.5rem] font-extrabold leading-[1] tracking-[-0.045em] text-ink md:text-7xl">預約，三步</h2>
          <ol className="mt-12 grid gap-4 md:mt-16 md:grid-cols-3">
            <Step n={1} title="選日期與時段">
              月曆即時顯示每天的空檔{minHours ? `，最少 ${minHours} 小時` : ''}。器材可以一起加選。
            </Step>
            <Step n={2} title="填資料並付款">
              送出預約後依頁面指示付款，付款確認後預約即成立。
            </Step>
            <Step n={3} title="收門鎖密碼">
              拍攝前一天，門鎖密碼寄到信箱。當天直接上樓入場。
            </Step>
          </ol>
        </section>

        {/* 5. 規格比較 */}
        {studio && sceneItems.length > 0 && (
          <section aria-labelledby="home-compare" className="pt-24 md:pt-36">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <h2 id="home-compare" className="text-[2.5rem] font-extrabold leading-[1] tracking-[-0.045em] text-ink md:text-7xl">比較方案</h2>
              <Link to="/pricing" className="border-b border-dashed border-ink pb-0.5 text-sm font-bold text-ink">計費說明</Link>
            </div>
            <div className="no-scrollbar -mx-5 mt-12 overflow-x-auto px-5 md:mx-0 md:mt-16 md:px-0">
              <table className="w-full min-w-[40rem] border-collapse text-left">
                <thead>
                  <tr>
                    <th scope="col" className="w-[24%] pb-6 align-bottom text-sm font-bold text-ink-3">方案</th>
                    {sceneItems.map((scene) => (
                      <th key={scene.id} scope="col" className="pb-6 align-bottom text-2xl font-extrabold tracking-[-0.03em] text-ink md:text-3xl">{scene.name}</th>
                    ))}
                    <th scope="col" className="pb-6 align-bottom text-2xl font-extrabold tracking-[-0.03em] text-ink md:text-3xl">包場</th>
                  </tr>
                </thead>
                <tbody className="text-[0.9375rem]">
                  <SpecRow label="每小時">
                    {sceneItems.map((scene) => (
                      <td key={scene.id} className="py-4 text-xl font-bold tabular-nums text-ink">NT$ {(priceBySceneId.get(scene.id) ?? studio.defaultHourlyPrice).toLocaleString()}</td>
                    ))}
                    <td className="py-4 text-xl font-bold tabular-nums text-ink">NT$ {(buyoutPrice?.hourlyPrice ?? studio.defaultHourlyPrice).toLocaleString()}</td>
                  </SpecRow>
                  <SpecRow label="保留空間">
                    {sceneItems.map((scene) => <td key={scene.id} className="py-4 text-ink-2">只有{scene.name}</td>)}
                    <td className="py-4 text-ink-2">全部 {sceneItems.length} 個空間</td>
                  </SpecRow>
                  <SpecRow label="最短預約">
                    {[...sceneItems, null].map((scene, i) => <td key={scene?.id ?? `all-${i}`} className="py-4 text-ink-2">{minHours} 小時</td>)}
                  </SpecRow>
                  <SpecRow label="時間單位">
                    {[...sceneItems, null].map((scene, i) => <td key={scene?.id ?? `all-${i}`} className="py-4 text-ink-2">{studio.bookingIncrementMinutes} 分鐘</td>)}
                  </SpecRow>
                  <tr>
                    <td className="pt-6" />
                    {sceneItems.map((scene) => (
                      <td key={scene.id} className="pt-6">
                        <Link to={`${bookHref}?scenes=${scene.id}`} className={buttonClass('secondary', 'sm', 'font-bold')}>預約{scene.name}</Link>
                      </td>
                    ))}
                    <td className="pt-6"><Link to={buyoutHref} className={buttonClass('primary', 'sm', 'font-bold')}>預約包場</Link></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 6. 地點與常見問題 */}
        <section aria-label="地點與常見問題" className="grid gap-12 pt-24 md:grid-cols-[1fr_1.15fr] md:gap-20 md:pt-36">
          <dl className="divide-y divide-dashed divide-line-strong border-y border-dashed border-line-strong">
            <InfoRow term="地址">新北市三重區河邊北街 60-1 號 2 樓</InfoRow>
            <InfoRow term="營業時間">24 小時營業</InfoRow>
            <InfoRow term="停車">無專用車位，附近有環河快速道路停車場</InfoRow>
            <InfoRow term="聯絡">
              <a href="https://line.me/R/ti/p/@odestudio" target="_blank" rel="noreferrer" className="border-b border-dashed border-ink">LINE @odestudio</a>
              <span className="text-ink-3">（當週檔期建議用 LINE）</span>
            </InfoRow>
          </dl>
          <div>
            <h3 className="sr-only">常見問題</h3>
            <div className="divide-y divide-dashed divide-line-strong border-y border-dashed border-line-strong">
              {homeFaqs.map((faq) => (
                <Disclosure key={faq.q} question={faq.q}>{faq.a}</Disclosure>
              ))}
            </div>
            <Link to="/faq" className="mt-6 inline-block border-b border-dashed border-ink pb-0.5 text-sm font-bold text-ink">查看全部問題</Link>
          </div>
        </section>

        {/* 7. 收尾 */}
        <section className="py-24 text-center md:py-40">
          <h2 className="text-[3rem] font-extrabold leading-[0.95] tracking-[-0.05em] text-ink md:text-[7.5rem]">
            這個月<br />還有空檔
          </h2>
          <ButtonLink to={bookHref} size="lg" className="mt-10 font-bold">查看空檔並預約</ButtonLink>
        </section>
      </div>
    </div>
  )
}

function SpaceCover({ scene, issue, price, priority }: { scene: Scene; issue: number; price?: number; priority: boolean }) {
  return (
    <article>
      <Link to={`/spaces/${scene.id}`} aria-label={`${scene.name}，查看空間照片`} className="media-zoom group block">
        <Viewfinder reticle={false} className="aspect-[3/4] bg-sunken">
          {scene.coverUrl
            ? <SmartImage src={scene.coverUrl} alt={scene.name} priority={priority} />
            : <MediaPlaceholder />}
          <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(26_21_18/0.55),transparent_35%,transparent_60%,rgb(26_21_18/0.75))]" />
          <div className="absolute inset-0 flex flex-col justify-between p-5 md:p-7">
            <div>
              <p className="font-cover text-[clamp(3.5rem,11vw,7.5rem)] leading-[0.88] text-cream">{scene.name}</p>
              <p className="mt-3 text-right font-cover text-sm text-cream/85">河日 ODE STUDIO</p>
            </div>
            <div className="flex items-end justify-between gap-4">
              <span className="inline-flex size-20 items-center justify-center rounded-full border border-cream/80 font-cover text-cream md:size-24">
                <span className="text-sm">No.</span><span className="text-4xl md:text-5xl">{issue}</span>
              </span>
              <div className="text-right text-cream">
                {price !== undefined && <p className="font-cover text-2xl tabular-nums md:text-3xl">NT$ {price.toLocaleString()}</p>}
                <p className="text-xs font-bold">每小時</p>
              </div>
            </div>
          </div>
        </Viewfinder>
      </Link>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        {scene.tags.length > 0 ? (
          <ul className="flex flex-wrap gap-2" aria-label="空間特色">
            {scene.tags.map((tag) => (
              <li key={tag} className="rounded-full border border-dashed border-line-strong px-3 py-1 text-sm text-ink-2">{tag}</li>
            ))}
          </ul>
        ) : <span />}
        <ButtonLink to={`/book/${scene.studioId}?scenes=${scene.id}`} size="sm" className="font-bold">預約這個空間</ButtonLink>
      </div>
    </article>
  )
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="border border-dashed border-line-strong p-6 md:p-8">
      <span className="block text-7xl font-extrabold leading-none tracking-[-0.06em] text-ink md:text-8xl">{n}</span>
      <h3 className="mt-6 text-xl font-bold text-ink md:text-2xl">{title}</h3>
      <p className="mt-2 text-ink-2">{children}</p>
    </li>
  )
}

function SpecRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <tr className="border-t border-dashed border-line-strong">
      <th scope="row" className="py-4 pr-4 text-sm font-bold text-ink-3">{label}</th>
      {children}
    </tr>
  )
}

function InfoRow({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-4 sm:grid-cols-[6rem_1fr] sm:gap-4">
      <dt className="text-sm font-bold text-ink-3">{term}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  )
}
