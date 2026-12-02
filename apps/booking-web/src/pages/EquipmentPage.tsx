import { ButtonLink } from '../components/ui/ButtonLink'
import { PackageOpen } from 'lucide-react'
import { Spinner } from '@studio/shared'
import { useEquipmentItems } from '../hooks/useEquipment'
import { PageHeader } from '../components/ui/PageHeader'
import { SmartImage } from '../components/ui/SmartImage'

export function EquipmentPage() {
  const { data, isLoading, isError } = useEquipmentItems()
  const items = data?.items ?? []

  return (
    <div className="space-y-12 md:space-y-16">
      <PageHeader
        title="器材租借"
        subtitle="在確認預約頁可以一起加選器材；實際能否租借，會依你選的時段即時確認。"
      />

      {isLoading && <div className="py-20 text-center"><Spinner /></div>}

      {isError && (
        <div className="rounded-2xl bg-danger-subtle p-8 text-center text-sm text-danger-subtle-ink">
          器材資料暫時無法載入，請稍後再試。
        </div>
      )}

      {!isLoading && !isError && items.length === 0 && (
        <div className="rounded-2xl bg-surface p-10 text-center">
          <PackageOpen className="mx-auto size-8 text-ink-3" />
          <h2 className="mt-4 text-2xl font-extrabold text-ink">目前沒有開放租借的器材</h2>
          <p className="mt-2 text-sm text-ink-2">器材上架後會自動顯示在這裡。</p>
        </div>
      )}

      {items.length > 0 && (
        <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, index) => (
            <article key={item.id}>
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-sunken">
                {item.imageUrl ? (
                  <SmartImage
                    src={item.imageUrl}
                    alt={item.name}
                    priority={index < 3}
                  />
                ) : (
                  <div className="flex size-full items-center justify-center">
                    <PackageOpen className="size-10 text-ink-3/60" />
                  </div>
                )}
              </div>
              <div className="mt-4 flex items-baseline justify-between gap-4">
                <h2 className="text-xl font-medium text-ink">{item.name}</h2>
                <p className="shrink-0 tabular-nums text-ink">NT$ {item.unitPrice.toLocaleString()}</p>
              </div>
              {item.description && <p className="mt-1.5 text-ink-2">{item.description}</p>}
            </article>
          ))}
        </div>
      )}

      <section className="flex flex-col gap-5 rounded-2xl bg-surface p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
        <div>
          <h2 className="text-xl font-medium text-ink">和場地一起預約</h2>
          <p className="mt-1 text-ink-2">選好日期與時段後，在確認預約頁加入還有庫存的器材。</p>
        </div>
        <ButtonLink to="/spaces" className="w-full sm:w-auto">開始預約</ButtonLink>
      </section>
    </div>
  )
}
