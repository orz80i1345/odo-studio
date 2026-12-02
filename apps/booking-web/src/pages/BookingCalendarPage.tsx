/**
 * BookingCalendarPage — 預約流程第 1 步：選日期 + 時段
 *
 * 路徑：/book/:studioId（需登入；ProtectedRoute 已包覆）
 *
 * 流程：
 *   1. 讀 studio → 取得 minBookingMinutes 與名稱
 *   2. 月曆呈現 availability（useMonthAvailability）
 *   3. 點日期 → 下方展開 TimeSlotPicker
 *   4. 選時段 → navigate 到 /book/:studioId/confirm?start=<ISO>&end=<ISO>
 *
 * 月份切換：狀態內建 yearMonth（預設當月），MonthCalendar 呼叫 onChangeMonth 更新。
 */
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Spinner, cn, isPastIsoDateTime, taipeiDateString, type ID } from '@studio/shared'
import { useStudio } from '../hooks/useStudios'
import { useScenes } from '../hooks/useScenes'
import { useScenePrices, useStudioBuyoutPrice } from '../hooks/usePricing'
import { MonthCalendar } from '../components/Calendar/MonthCalendar'
import { TimeSlotPicker } from '../components/Calendar/TimeSlotPicker'
import { PageHeader } from '../components/ui/PageHeader'
import { BookingSteps } from '../components/Booking/BookingSteps'
import { ChevronLeft } from 'lucide-react'

export function BookingCalendarPage() {
  const { studioId } = useParams<{ studioId: string }>()
  const nav = useNavigate()
  const [params] = useSearchParams()

  const studioIdNum = studioId ? Number(studioId) : undefined
  const { data: studio, isLoading } = useStudio(studioIdNum)
  const { data: scenes } = useScenes(studioIdNum)
  const sceneIds = scenes?.items.map((scene) => scene.id) ?? []
  const { data: scenePrices } = useScenePrices(sceneIds)
  const { data: buyoutPrice } = useStudioBuyoutPrice(studioIdNum)
  const scenePriceById = useMemo(
    () => new Map((scenePrices ?? []).map((price) => [price.sceneId, price.hourlyPrice])),
    [scenePrices],
  )

  // ?date=yyyy-MM-dd：從首頁「近 14 天空檔」點進來時預先選好日期（只影響前端狀態）
  const initialDate = parseInitialDate(params.get('date'))
  const [yearMonth, setYearMonth] = useState(() => (initialDate ?? taipeiDateString()).slice(0, 7))
  const [selectedDate, setSelectedDate] = useState<string | null>(initialDate)
  const [selectedSceneIds, setSelectedSceneIds] = useState<ID[]>(() => parseInitialSceneIds(params.get('scenes')))
  const [forceBuyout, setForceBuyout] = useState(false)

  const bookingMode = forceBuyout || selectedSceneIds.length >= 2 ? 'buyout' : 'scenes'

  if (isLoading) return <div className="py-16 text-center"><Spinner /></div>
  if (!studio) return <p className="py-16 text-center text-ink-2">找不到攝影棚。</p>

  function onSlotConfirm({ startAt, endAt, sceneIds, bookingMode }: { startAt: string; endAt: string; sceneIds: number[]; bookingMode: 'scenes' | 'buyout' }) {
    if (isPastIsoDateTime(startAt)) return
    const qs = new URLSearchParams({
      start: startAt,
      end: endAt,
      scenes: sceneIds.join(','),
      mode: bookingMode,
    }).toString()
    nav(`/book/${studioIdNum}/confirm?${qs}`)
  }

  return (
    <div className="space-y-10 md:space-y-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link to="/spaces" className="-ml-1 inline-flex items-center gap-1 text-[0.9375rem] text-ink-2 transition-colors hover:text-ink">
          <ChevronLeft className="size-4" aria-hidden="true" />
          空間介紹
        </Link>
        <BookingSteps current={0} />
      </div>
      <PageHeader
        eyebrow={studio.name}
        title="選擇日期與時段"
        subtitle="先在月曆選一天，再選開始與結束時間和空間。下一步會確認聯絡資料。"
      />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12">
        <div className="min-w-0 space-y-8">
          <MonthCalendar
            studioId={studio.id}
            yearMonth={yearMonth}
            onChangeMonth={(next) => {
              setYearMonth(next)
              setSelectedDate(null)      // 換月時清掉已選日期
            }}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
          />
          {selectedDate && (
            <TimeSlotPicker
              studioId={studio.id}
              date={selectedDate}
              minBookingMinutes={studio.minBookingMinutes}
              scenes={scenes?.items ?? []}
              scenePrices={scenePrices ?? []}
              buyoutHourlyPrice={buyoutPrice?.hourlyPrice}
              fallbackHourlyPrice={studio.defaultHourlyPrice}
              selectedSceneIds={selectedSceneIds}
              onChangeSelectedSceneIds={setSelectedSceneIds}
              forceBuyout={forceBuyout}
              onChangeForceBuyout={setForceBuyout}
              mobileBookingModePanel={(
                <BookingModePanel
                  className="sm:hidden"
                  bookingMode={bookingMode}
                  buyoutHourlyPrice={buyoutPrice?.hourlyPrice}
                  scenes={scenes?.items ?? []}
                  scenePriceById={scenePriceById}
                  fallbackHourlyPrice={studio.defaultHourlyPrice}
                  selectedSceneIds={selectedSceneIds}
                  onSelectScenes={() => {
                    setForceBuyout(false)
                    if (selectedSceneIds.length >= 2) setSelectedSceneIds([])
                  }}
                  onSelectBuyout={() => {
                    setForceBuyout(true)
                    setSelectedSceneIds(sceneIds)
                  }}
                />
              )}
              onConfirm={onSlotConfirm}
            />
          )}
        </div>

        {/* 側欄：預約方式 */}
        <BookingModePanel
          className="hidden sm:block"
          bookingMode={bookingMode}
          buyoutHourlyPrice={buyoutPrice?.hourlyPrice}
          scenes={scenes?.items ?? []}
          scenePriceById={scenePriceById}
          fallbackHourlyPrice={studio.defaultHourlyPrice}
          selectedSceneIds={selectedSceneIds}
          onSelectScenes={() => {
            setForceBuyout(false)
            if (selectedSceneIds.length >= 2) setSelectedSceneIds([])
          }}
          onSelectBuyout={() => {
            setForceBuyout(true)
            setSelectedSceneIds(sceneIds)
          }}
        />
      </div>
    </div>
  )
}

function BookingModePanel({
  className,
  bookingMode,
  buyoutHourlyPrice,
  scenes,
  scenePriceById,
  fallbackHourlyPrice,
  selectedSceneIds,
  onSelectScenes,
  onSelectBuyout,
}: {
  className?: string
  bookingMode: 'scenes' | 'buyout'
  buyoutHourlyPrice?: number
  scenes: Array<{ id: ID; name: string }>
  scenePriceById: Map<ID, number>
  fallbackHourlyPrice: number
  selectedSceneIds: ID[]
  onSelectScenes: () => void
  onSelectBuyout: () => void
}) {
  return (
    <aside className={cn('h-fit lg:sticky lg:top-24', className)}>
      <div className="rounded-2xl bg-surface p-5 md:p-6">
        <h2 className="text-lg font-medium text-ink">預約方式</h2>
        <div role="radiogroup" aria-label="預約方式" className="mt-4 grid gap-2">
          <ModeCard
            active={bookingMode === 'scenes'}
            title="單一空間"
            description="只保留你選的空間，其他空間同時段仍可被預約。"
            onClick={onSelectScenes}
          />
          <ModeCard
            active={bookingMode === 'buyout'}
            title="包場"
            description={`保留所有空間${buyoutHourlyPrice ? `，NT$ ${buyoutHourlyPrice.toLocaleString()} / 小時` : ''}`}
            onClick={onSelectBuyout}
          />
        </div>
        {scenes.length > 0 && (
          <dl className="mt-5 space-y-2 border-t border-line pt-5 text-[0.9375rem]">
            {scenes.map((scene) => (
              <div key={scene.id} className="flex items-baseline justify-between gap-4">
                <dt className="min-w-0 truncate text-ink-2">{scene.name}</dt>
                <dd className="shrink-0 tabular-nums text-ink">
                  NT$ {(scenePriceById.get(scene.id) ?? fallbackHourlyPrice).toLocaleString()} / 小時
                </dd>
              </div>
            ))}
          </dl>
        )}
        <p className="mt-5 border-t border-line pt-5 text-sm text-ink-2">
          {bookingMode === 'buyout'
            ? '目前為包場，保留全部空間。'
            : `目前為單一空間，已選 ${selectedSceneIds.length} 個。`}
          選 2 個以上空間會自動以包場計價。
        </p>
      </div>
    </aside>
  )
}

function parseInitialSceneIds(value: string | null): ID[] {
  if (!value) return []
  return [...new Set(value.split(',').map(Number).filter((id) => Number.isInteger(id) && id > 0))]
}

function ModeCard({
  active,
  title,
  description,
  onClick,
}: {
  active: boolean
  title: string
  description: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        'flex w-full gap-3 rounded-xl border p-4 text-left transition-colors duration-200',
        active
          ? 'border-ink bg-raised text-ink'
          : 'border-line bg-transparent text-ink-2 hover:border-line-strong hover:text-ink',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'mt-0.5 inline-flex size-[1.125rem] shrink-0 items-center justify-center rounded-full border transition-colors',
          active ? 'border-ink' : 'border-line-strong',
        )}
      >
        <span className={cn('size-2 rounded-full bg-ink transition-transform duration-200', active ? 'scale-100' : 'scale-0')} />
      </span>
      <span>
        <span className="block font-medium">{title}</span>
        <span className="mt-0.5 block text-sm text-ink-2">{description}</span>
      </span>
    </button>
  )
}

function parseInitialDate(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  return value >= taipeiDateString() ? value : null
}
