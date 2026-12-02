/**
 * ScenesPage（demo2）— 空間介紹。
 * 每個空間是一個大面板：觀景窗照片、空間名稱壓在畫面上；下方依序為價格、說明、特色與預約。
 */
import { useMemo } from 'react'
import { Link } from 'react-router'
import { Spinner, type Scene } from '@studio/shared'
import { PageHeader } from '../components/ui/PageHeader'
import { SmartImage } from '../components/ui/SmartImage'
import { MediaPlaceholder } from '../components/ui/MediaPlaceholder'
import { Viewfinder } from '../components/ui/Viewfinder'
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

      <div className="mt-14 space-y-20 md:mt-20 md:space-y-32">
        {scenes.map((scene, index) => (
          <ScenePanel
            key={scene.id}
            scene={scene}
            index={index}
            price={priceBySceneId.get(scene.id) ?? studio?.defaultHourlyPrice}
          />
        ))}
      </div>

      {studio && scenes.length > 1 && (
        <section className="mt-24 border border-dashed border-line-strong p-6 md:mt-32 md:flex md:items-end md:justify-between md:p-10">
          <div>
            <h2 className="text-5xl font-extrabold leading-none tracking-[-0.05em] text-ink md:text-7xl">包場</h2>
            <p className="mt-4 max-w-lg text-ink-2 md:text-lg">
              保留全部 {scenes.length} 個空間，適合需要完整動線、多組場景切換或大型團隊的拍攝。
            </p>
          </div>
          <div className="mt-8 flex flex-col gap-4 md:mt-0 md:items-end">
            <p className="text-ink-2">
              <span className="text-3xl font-extrabold tabular-nums text-ink">NT$ {(buyoutPrice?.hourlyPrice ?? studio.defaultHourlyPrice).toLocaleString()}</span> / 小時
            </p>
            <ButtonLink to={`/book/${studio.id}?scenes=${sceneIds.join(',')}`} className="w-full font-bold sm:w-auto">預約包場</ButtonLink>
          </div>
        </section>
      )}
    </div>
  )
}

function ScenePanel({ scene, index, price }: { scene: Scene; index: number; price?: number }) {
  return (
    <article>
      <Link to={`/spaces/${scene.id}`} aria-label={`查看 ${scene.name} 的照片`} className="media-zoom block">
        <Viewfinder label={`No.${index + 1}`} reticle={false} className="aspect-[4/5] bg-sunken md:aspect-[16/9]">
          {scene.coverUrl
            ? <SmartImage src={scene.coverUrl} alt={scene.name} priority={index < 2} />
            : <MediaPlaceholder />}
          <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_top,rgb(26_21_18/0.7),transparent_55%)]" />
          <p className="absolute bottom-10 left-5 text-[18vw] font-extrabold leading-[0.85] tracking-[-0.06em] text-cream md:bottom-12 md:left-8 md:text-[9vw]">
            {scene.name}
          </p>
        </Viewfinder>
      </Link>

      <div className="mt-8 grid gap-6 md:grid-cols-[1fr_1.2fr_auto] md:items-start md:gap-10">
        <p className="text-ink-2">
          <span className="text-3xl font-extrabold tabular-nums text-ink">{price !== undefined ? `NT$ ${price.toLocaleString()}` : ''}</span> / 小時
        </p>
        <div>
          <h2 className="sr-only">{scene.name}</h2>
          {scene.description && <p className="max-w-md text-ink-2">{scene.description}</p>}
          {scene.tags.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="空間特色">
              {scene.tags.map((tag) => (
                <li key={tag} className="rounded-full border border-dashed border-line-strong px-3 py-1 text-sm text-ink-2">{tag}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 md:flex">
          <ButtonLink to={`/book/${scene.studioId}?scenes=${scene.id}`} className="font-bold">預約這個空間</ButtonLink>
          <ButtonLink to={`/spaces/${scene.id}`} variant="secondary" className="font-bold">看照片</ButtonLink>
        </div>
      </div>
    </article>
  )
}
