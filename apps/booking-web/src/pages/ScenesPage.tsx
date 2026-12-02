/**
 * ScenesPage — 空間介紹。
 * 每個空間固定「照片 → 名稱與價格 → 說明 → 操作」的順序，桌機左圖右文、手機上圖下文。
 */
import { useMemo } from 'react'
import { Link } from 'react-router'
import { Spinner, type Scene } from '@studio/shared'
import { PageHeader } from '../components/ui/PageHeader'
import { SmartImage } from '../components/ui/SmartImage'
import { MediaPlaceholder } from '../components/ui/MediaPlaceholder'
import { ButtonLink } from '../components/ui/ButtonLink'
import { useScenes } from '../hooks/useScenes'
import { useStudios } from '../hooks/useStudios'
import { useScenePrices, useStudioBuyoutPrice } from '../hooks/usePricing'

export function ScenesPage() {
  const { data, isLoading } = useScenes()
  const { data: studios } = useStudios()
  const studio = studios?.items[0]
  const scenes = data?.items ?? []
  const sceneIds = scenes.map((scene) => scene.id)
  const { data: scenePrices } = useScenePrices(sceneIds)
  const { data: buyoutPrice } = useStudioBuyoutPrice(studio?.id)
  const priceBySceneId = useMemo(
    () => new Map((scenePrices ?? []).map((price) => [price.sceneId, price.hourlyPrice])),
    [scenePrices],
  )

  return (
    <div>
      <PageHeader
        title="空間介紹"
        subtitle="每個空間有不同的光線、材質與比例。可以只預約其中一個，也可以包場保留整層樓。"
      />

      {isLoading && <div className="py-20 text-center"><Spinner /></div>}

      <div className="mt-12 space-y-16 md:mt-16 md:space-y-24">
        {scenes.map((scene, index) => (
          <SceneRow
            key={scene.id}
            scene={scene}
            price={priceBySceneId.get(scene.id) ?? studio?.defaultHourlyPrice}
            priority={index < 2}
          />
        ))}
      </div>

      {studio && scenes.length > 1 && (
        <section className="mt-20 grid gap-6 border-t border-ink pt-8 md:mt-28 md:grid-cols-12">
          <div className="md:col-span-7">
            <h2 className="text-3xl font-normal text-ink md:text-4xl">包場</h2>
            <p className="mt-3 max-w-lg text-ink-2 md:text-lg">
              保留全部 {scenes.length} 個空間，適合需要完整動線、多組場景切換或大型團隊的拍攝。
            </p>
          </div>
          <div className="flex flex-col gap-4 md:col-span-5 md:items-start">
            <p className="text-ink-2">
              <span className="text-2xl font-medium tabular-nums text-ink">NT$ {(buyoutPrice?.hourlyPrice ?? studio.defaultHourlyPrice).toLocaleString()}</span> / 小時
            </p>
            <ButtonLink to={`/book/${studio.id}?scenes=${sceneIds.join(',')}`} className="w-full sm:w-auto">預約包場</ButtonLink>
          </div>
        </section>
      )}
    </div>
  )
}

function SceneRow({ scene, price, priority }: { scene: Scene; price?: number; priority: boolean }) {
  const photoCount = scene.images.length
  return (
    <article className="grid gap-6 md:grid-cols-12 md:items-center md:gap-10">
      <Link
        to={`/spaces/${scene.id}`}
        aria-label={`查看 ${scene.name} 的照片`}
        className="media-zoom block md:col-span-7"
      >
        <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-media)] bg-sunken">
          {scene.coverUrl
            ? <SmartImage src={scene.coverUrl} alt={scene.name} priority={priority} />
            : <MediaPlaceholder label="照片整理中" />}
          {photoCount > 1 && (
            <span className="absolute bottom-4 left-4 rounded-full bg-raised/90 px-3 py-1 text-sm text-ink">
              {photoCount} 張照片
            </span>
          )}
        </div>
      </Link>

      <div className="md:col-span-5">
        <div className="flex items-baseline justify-between gap-4 md:block">
          <h2 className="text-3xl font-normal text-ink md:text-[2.75rem] md:leading-[1.1]">{scene.name}</h2>
          {price !== undefined && (
            <p className="shrink-0 text-ink-2 md:mt-3">
              <span className="font-medium tabular-nums text-ink md:text-xl">NT$ {price.toLocaleString()}</span> / 小時
            </p>
          )}
        </div>
        {scene.description && <p className="mt-4 max-w-md text-ink-2 md:text-[1.0625rem]">{scene.description}</p>}
        {scene.tags.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="空間特色">
            {scene.tags.map((tag) => (
              <li key={tag} className="rounded-full bg-sunken px-3 py-1 text-sm text-ink-2">{tag}</li>
            ))}
          </ul>
        )}
        <div className="mt-7 grid grid-cols-2 gap-3 sm:flex">
          <ButtonLink to={`/book/${scene.studioId}?scenes=${scene.id}`}>預約這個空間</ButtonLink>
          <ButtonLink to={`/spaces/${scene.id}`} variant="secondary">查看照片</ButtonLink>
        </div>
      </div>
    </article>
  )
}
