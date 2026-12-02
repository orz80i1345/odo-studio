import { Spinner } from '@studio/shared'
import { useMemo } from 'react'
import { PageHeader } from '../components/ui/PageHeader'
import { ButtonLink } from '../components/ui/ButtonLink'
import { useScenePrices, useStudioBuyoutPrice } from '../hooks/usePricing'
import { useScenes } from '../hooks/useScenes'
import { useStudios } from '../hooks/useStudios'

export function PricingPage() {
  const { data: studios, isLoading } = useStudios()
  const studio = studios?.items[0]
  const { data: scenes, isLoading: isScenesLoading } = useScenes(studio?.id)
  const sceneIds = scenes?.items.map((scene) => scene.id) ?? []
  const { data: scenePrices, isLoading: isScenePricesLoading } = useScenePrices(sceneIds)
  const { data: buyoutPrice, isLoading: isBuyoutLoading } = useStudioBuyoutPrice(studio?.id)
  const scenePriceById = useMemo(
    () => new Map((scenePrices ?? []).map((price) => [price.sceneId, price.hourlyPrice])),
    [scenePrices],
  )
  const loadingPrices = isLoading || isScenesLoading || isScenePricesLoading || isBuyoutLoading

  return (
    <div>
      <PageHeader
        title="價格"
        subtitle="以小時計費。可預約單一空間，或包場保留整層樓；選擇 2 個以上空間會自動以包場價格計算。"
      />
      {loadingPrices && <div className="py-20 text-center"><Spinner /></div>}

      {!loadingPrices && studio && (
        <>
          <section aria-label="價格表" className="mt-12 border-t border-ink md:mt-16">
            <PriceRow
              title="包場"
              description="保留所有空間，適合需要完整動線、多人團隊或多組場景切換的拍攝。"
              price={buyoutPrice?.hourlyPrice ?? studio.defaultHourlyPrice}
              href={`/book/${studio.id}${sceneIds.length > 1 ? `?scenes=${sceneIds.join(',')}` : ''}`}
              actionLabel="預約包場"
            />
            {scenes?.items.map((scene) => (
              <PriceRow
                key={scene.id}
                title={scene.name}
                description={scene.description || '單一空間預約；同時段其他空間仍可能開放給其他人預約。'}
                price={scenePriceById.get(scene.id) ?? studio.defaultHourlyPrice}
                href={`/book/${studio.id}?scenes=${scene.id}`}
                actionLabel="預約"
              />
            ))}
          </section>

          <dl className="mt-10 grid gap-px overflow-hidden rounded-2xl bg-line sm:grid-cols-2">
            <div className="bg-surface p-6">
              <dt className="text-ink-3">最短預約</dt>
              <dd className="mt-1 text-2xl font-medium text-ink">{formatMinutes(studio.minBookingMinutes)}</dd>
            </div>
            <div className="bg-surface p-6">
              <dt className="text-ink-3">時間單位</dt>
              <dd className="mt-1 text-2xl font-medium text-ink">{studio.bookingIncrementMinutes} 分鐘</dd>
            </div>
          </dl>
        </>
      )}

      <section className="mt-16 grid gap-4 md:mt-24 md:grid-cols-[14rem_1fr] md:gap-10">
        <h2 className="text-xl font-medium text-ink">計費說明</h2>
        <ul className="max-w-2xl list-disc space-y-3 pl-5 text-ink-2 marker:text-ink-3">
          <li>這裡顯示目前開放的空間與包場價格；特定日期或時段若有調整，以選擇時段時顯示的金額為準。</li>
          <li>預約總金額依實際選取的時段加總。</li>
          <li>需全額付款，實際應付金額以預約完成頁顯示為準。</li>
        </ul>
      </section>
    </div>
  )
}

function formatMinutes(minutes: number): string {
  if (minutes % 60 === 0) return `${minutes / 60} 小時`
  return `${minutes} 分鐘`
}

function PriceRow({
  title,
  description,
  price,
  href,
  actionLabel,
}: {
  title: string
  description: string
  price: number
  href: string
  actionLabel: string
}) {
  return (
    <article className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-3 border-b border-line py-7 md:grid-cols-[minmax(0,1fr)_13rem_7rem] md:items-center md:gap-8">
      <div className="col-span-2 md:col-span-1">
        <h2 className="text-2xl font-extrabold text-ink md:text-3xl">{title}</h2>
        <p className="mt-2 max-w-xl text-ink-2">{description}</p>
      </div>
      <p className="self-center text-ink-2 md:text-right">
        <span className="text-2xl font-medium tabular-nums text-ink">NT$ {price.toLocaleString()}</span> / 小時
      </p>
      <ButtonLink to={href} variant="secondary" size="sm" className="self-center justify-self-end">{actionLabel}</ButtonLink>
    </article>
  )
}
