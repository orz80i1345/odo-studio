/**
 * SceneDetailPage — 單一空間：照片為主，預約資訊固定在側欄（手機為底部操作列）。
 */
import { Link, useParams } from 'react-router'
import { ChevronLeft } from 'lucide-react'
import { Spinner } from '@studio/shared'
import { useScene } from '../hooks/useScenes'
import { useStudio } from '../hooks/useStudios'
import { useScenePrices } from '../hooks/usePricing'
import { SmartImage } from '../components/ui/SmartImage'
import { MediaPlaceholder } from '../components/ui/MediaPlaceholder'
import { ButtonLink } from '../components/ui/ButtonLink'

export function SceneDetailPage() {
  const { sceneSlug } = useParams<{ sceneSlug: string }>()
  const { data: scene, isLoading } = useScene(sceneSlug)
  const { data: studio } = useStudio(scene?.studioId)
  const { data: scenePrices } = useScenePrices(scene ? [scene.id] : undefined)

  if (isLoading) return <div className="py-20 text-center"><Spinner /></div>
  if (!scene) {
    return (
      <div className="py-20">
        <h1 className="text-3xl font-extrabold text-ink">找不到這個空間</h1>
        <p className="mt-3 text-ink-2">連結可能已失效，請回到空間列表重新選擇。</p>
        <ButtonLink to="/spaces" className="mt-8">回到空間介紹</ButtonLink>
      </div>
    )
  }

  const images = scene.images.length > 0
    ? scene.images
    : scene.coverUrl ? [{ id: 0, url: scene.coverUrl, altText: scene.name }] : []
  const price = scenePrices?.find((item) => item.sceneId === scene.id)?.hourlyPrice ?? studio?.defaultHourlyPrice
  const bookHref = `/book/${scene.studioId}?scenes=${scene.id}`
  const minHours = studio ? studio.minBookingMinutes / 60 : undefined

  return (
    <article className="pb-20 lg:pb-0">
      <Link to="/spaces" className="-ml-1 inline-flex items-center gap-1 text-[0.9375rem] text-ink-2 transition-colors hover:text-ink">
        <ChevronLeft className="size-4" aria-hidden="true" />
        所有空間
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
        <div className="min-w-0">
          <h1 className="text-[3rem] font-extrabold leading-[0.95] tracking-[-0.05em] text-ink md:text-[6rem]">{scene.name}</h1>
          {scene.description && <p className="mt-4 max-w-[38rem] text-ink-2 md:text-lg">{scene.description}</p>}

          <div className="mt-8 grid gap-3 md:mt-10 md:grid-cols-2 md:gap-4">
            {images.length === 0 && (
              <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-media)] md:col-span-2">
                <MediaPlaceholder label="這個空間的照片整理中" />
              </div>
            )}
            {images.map((img, index) => (
              <div
                key={img.id}
                className={
                  index === 0
                    ? 'relative aspect-[4/3] overflow-hidden bg-sunken md:col-span-2 md:aspect-[16/10]'
                    : 'relative aspect-[4/5] overflow-hidden rounded-[var(--radius-media)] bg-sunken'
                }
              >
                <SmartImage src={img.url} alt={img.altText ?? scene.name} priority={index === 0} />
              </div>
            ))}
          </div>
        </div>

        {/* 預約側欄（桌機） */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 border border-dashed border-line-strong p-6">
            {price !== undefined && (
              <p className="text-ink-2">
                <span className="text-3xl font-medium tabular-nums text-ink">NT$ {price.toLocaleString()}</span> / 小時
              </p>
            )}
            <dl className="mt-5 divide-y divide-line border-y border-line text-[0.9375rem]">
              {minHours !== undefined && <SideRow term="最短預約">{minHours} 小時</SideRow>}
              {studio && <SideRow term="時間單位">{studio.bookingIncrementMinutes} 分鐘</SideRow>}
              <SideRow term="付款">全額付款後成立</SideRow>
            </dl>
            {scene.tags.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-2" aria-label="空間特色">
                {scene.tags.map((tag) => (
                  <li key={tag} className="rounded-full border border-dashed border-line-strong px-3 py-1 text-sm text-ink-2">{tag}</li>
                ))}
              </ul>
            )}
            <ButtonLink to={bookHref} size="lg" className="mt-6 w-full">預約這個空間</ButtonLink>
            <p className="mt-3 text-center text-sm text-ink-3">下一步選擇日期與時段</p>
          </div>
        </aside>
      </div>

      {/* 底部操作列（手機、平板） */}
      <div className="dock-in pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line bg-canvas/95 px-5 pt-3 backdrop-blur-lg line-webview-no-backdrop lg:hidden">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-sm text-ink-2">{scene.name}</p>
            {price !== undefined && (
              <p className="text-ink"><span className="font-medium tabular-nums">NT$ {price.toLocaleString()}</span> / 小時</p>
            )}
          </div>
          <ButtonLink to={bookHref}>選擇時段</ButtonLink>
        </div>
      </div>
    </article>
  )
}

function SideRow({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-3">
      <dt className="text-ink-3">{term}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  )
}
