/**
 * TimeSlotPicker — 選定日期後的時段挑選。
 * 支援「選一個起點 → 再點一個結束」的區間選取（含首尾）。
 * 若第二次點的比第一次早，就當作重選起點。
 * 中間如果有 booked 就阻擋選取。
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Spinner, cn, isPastTaipeiSlot, taipeiDateMinuteToIso, type ID, type TimeSlot } from '@studio/shared'
import { useDaySlots } from '../../hooks/useAvailability'
import { formatMinuteRange } from '../../utils/time'
import { api } from '../../lib'
import { liveAvailabilityQueryPolicy } from '../../queryPolicy'
import type { Scene, ScenePrice } from '@studio/shared'

interface Props {
  studioId: ID
  date: string
  /** 攝影棚要求的最小預約分鐘 */
  minBookingMinutes: number
  scenes: Scene[]
  scenePrices: ScenePrice[]
  buyoutHourlyPrice?: number
  fallbackHourlyPrice: number
  selectedSceneIds: ID[]
  onChangeSelectedSceneIds: (sceneIds: ID[]) => void
  forceBuyout: boolean
  onChangeForceBuyout: (value: boolean) => void
  /** Mobile 流程中插在「下一步」操作區塊前的預約方式面板。 */
  mobileBookingModePanel?: ReactNode
  onConfirm: (payload: { startAt: string; endAt: string; sceneIds: ID[]; bookingMode: 'scenes' | 'buyout' }) => void
}

interface RawBookingSceneTimeSlot {
  id: ID
  booking_id: ID
  scene_id: ID
  time_slot_id: ID
}

export function TimeSlotPicker({
  studioId,
  date,
  minBookingMinutes,
  scenes,
  scenePrices,
  buyoutHourlyPrice,
  fallbackHourlyPrice,
  selectedSceneIds,
  onChangeSelectedSceneIds,
  forceBuyout,
  onChangeForceBuyout,
  mobileBookingModePanel,
  onConfirm,
}: Props) {
  const { data, isLoading, isError } = useDaySlots(studioId, date)
  const [range, setRange] = useState<{ startIdx: number; endIdx: number } | null>(null)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  const slots = data?.slots ?? []
  const priceBySceneId = useMemo(
    () => new Map(scenePrices.map((price) => [price.sceneId, price.hourlyPrice])),
    [scenePrices],
  )
  const occupiedQuery = useQuery({
    queryKey: ['booking-scene-time-slots', studioId, date, slots.map((slot) => slot.id).join(',')],
    queryFn: async () => {
      const res = await api.get<{ data: RawBookingSceneTimeSlot[] }>('/public/booking_scene_time_slots', {
        pageSize: 300,
        filter: [
          `time_slot_id,in,${slots.map((slot) => slot.id).join(',')}`,
          'status,eq,active',
        ],
      })
      return res.data ?? []
    },
    enabled: slots.length > 0,
    ...liveAvailabilityQueryPolicy,
  })
  const occupiedSceneIdsBySlotId = useMemo(() => {
    const map = new Map<ID, Set<ID>>()
    for (const item of occupiedQuery.data ?? []) {
      const set = map.get(item.time_slot_id) ?? new Set<ID>()
      set.add(item.scene_id)
      map.set(item.time_slot_id, set)
    }
    return map
  }, [occupiedQuery.data])
  const occupiedSlotIds = useMemo(
    () => new Set((occupiedQuery.data ?? []).map((item) => item.time_slot_id)),
    [occupiedQuery.data],
  )
  const selectableSlotIds = useMemo(
    () => new Set(
      slots
        .filter((slot) => (
          slot.status === 'available'
          && !occupiedSlotIds.has(slot.id)
          && !isPastTaipeiSlot(date, slot.startMinute, now)
        ))
        .map((slot) => slot.id),
    ),
    [date, now, occupiedSlotIds, slots],
  )

  const bookingMode = forceBuyout || selectedSceneIds.length >= 2 ? 'buyout' : 'scenes'
  const effectiveSceneIds = bookingMode === 'buyout' ? scenes.map((scene) => scene.id) : selectedSceneIds

  const summary = useMemo(() => {
    if (!range || slots.length === 0) return null
    const first = slots[range.startIdx]
    const last = slots[range.endIdx]
    if (!first || !last) return null
    const minutes = last.endMinute - first.startMinute
    const selectedSlots = slots.slice(range.startIdx, range.endIdx + 1)
    const hourlyPrice = bookingMode === 'buyout'
      ? buyoutHourlyPrice ?? fallbackHourlyPrice
      : selectedSceneIds.reduce((sum, sceneId) => sum + (priceBySceneId.get(sceneId) ?? fallbackHourlyPrice), 0)
    const unavailableSceneIds = effectiveSceneIds.filter((sceneId) =>
      selectedSlots.some((slot) => occupiedSceneIdsBySlotId.get(slot.id)?.has(sceneId)))
    return {
      startAt: taipeiDateMinuteToIso(date, first.startMinute),
      endAt: taipeiDateMinuteToIso(date, last.endMinute),
      minutes,
      hourlyPrice,
      unavailableSceneIds,
      hasPastSlot: selectedSlots.some((slot) => !selectableSlotIds.has(slot.id)),
      totalPrice: Math.round(hourlyPrice * (minutes / 60)),
    }
  }, [bookingMode, buyoutHourlyPrice, date, effectiveSceneIds, fallbackHourlyPrice, occupiedSceneIdsBySlotId, priceBySceneId, range, selectableSlotIds, selectedSceneIds, slots])

  const sceneAvailability = useMemo(() => {
    const selectedSlots = range ? slots.slice(range.startIdx, range.endIdx + 1) : []
    return scenes.map((scene) => {
      const unavailable = selectedSlots.length > 0 && selectedSlots.some((slot) => occupiedSceneIdsBySlotId.get(slot.id)?.has(scene.id))
      return { scene, unavailable }
    })
  }, [occupiedSceneIdsBySlotId, range, scenes, slots])

  function toggleScene(sceneId: ID) {
    onChangeForceBuyout(false)
    onChangeSelectedSceneIds(selectedSceneIds.includes(sceneId)
      ? selectedSceneIds.filter((id) => id !== sceneId)
      : [...selectedSceneIds, sceneId])
  }

  function toggle(idx: number) {
    const s = slots[idx]
    if (!s || !selectableSlotIds.has(s.id)) return
    if (!range) return setRange({ startIdx: idx, endIdx: idx })
    // 已經選出一段區間後，再點任何可用時段都視為重新選起點。
    if (range.endIdx > range.startIdx) return setRange({ startIdx: idx, endIdx: idx })
    // 已有起點
    if (idx < range.startIdx) return setRange({ startIdx: idx, endIdx: idx })
    // 檢查中間全部是 available
    const blocked = slots.slice(range.startIdx, idx + 1).some((x) => !selectableSlotIds.has(x.id))
    if (blocked) return setRange({ startIdx: idx, endIdx: idx })
    setRange({ startIdx: range.startIdx, endIdx: idx })
  }

  function selectStart(value: string) {
    if (!value) return setRange(null)
    const idx = Number(value)
    const slot = slots[idx]
    if (!slot || !selectableSlotIds.has(slot.id)) return
    setRange({ startIdx: idx, endIdx: idx })
  }

  function selectEnd(value: string) {
    if (!range || !value) return
    const idx = Number(value)
    const blocked = slots.slice(range.startIdx, idx + 1).some((slot) => !selectableSlotIds.has(slot.id))
    if (idx < range.startIdx || blocked) return
    setRange({ startIdx: range.startIdx, endIdx: idx })
  }

  const startOptions = slots
    .map((slot, idx) => ({ slot, idx }))
    .filter(({ slot }) => selectableSlotIds.has(slot.id))
  const endOptions = range
    ? slots
      .map((slot, idx) => ({ slot, idx }))
      .filter(({ slot, idx }) => {
        if (idx < range.startIdx || !selectableSlotIds.has(slot.id)) return false
        return !slots.slice(range.startIdx, idx + 1).some((item) => !selectableSlotIds.has(item.id))
      })
    : []

  if (isLoading || occupiedQuery.isLoading) {
    return (
      <div className="flex items-center justify-center gap-3 rounded-2xl bg-surface py-12 text-ink-2">
        <Spinner /> 載入時段中…
      </div>
    )
  }
  if (isError || !data) {
    return (
      <div role="alert" className="rounded-2xl bg-danger-subtle px-6 py-10 text-center text-danger-subtle-ink">
        時段載入失敗。請重新整理頁面，或換一個日期再試。
      </div>
    )
  }
  if (data.isClosed) {
    return (
      <div className="rounded-2xl bg-surface px-6 py-10 text-center text-ink-2">
        這天公休，請選擇其他日期。
      </div>
    )
  }

  const buyoutUnavailable = effectiveSceneIds.length > 0 && summary
    ? summary.unavailableSceneIds.length > 0
    : false
  const hasSelection = effectiveSceneIds.length > 0
  const meetsMin = summary && summary.minutes >= minBookingMinutes && hasSelection && !buyoutUnavailable && !summary.hasPastSlot
  const hint = !summary
    ? '先選擇開始時間'
    : !hasSelection
      ? '再選一個空間'
      : summary.minutes < minBookingMinutes
        ? `最少需預約 ${minBookingMinutes / 60} 小時`
        : null

  const confirm = () => summary && onConfirm({ startAt: summary.startAt, endAt: summary.endAt, sceneIds: effectiveSceneIds, bookingMode })

  return (
    <div className="space-y-8 pb-28 sm:pb-0">
      <section className="rounded-2xl bg-surface p-5 md:p-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 className="text-lg font-medium text-ink md:text-xl">選擇時段</h2>
          <p className="text-sm text-ink-3">
            <span className="sm:hidden">選開始與結束時間</span>
            <span className="hidden sm:inline">點選開始時段，再點結束時段</span>
            ，最少 {minBookingMinutes / 60} 小時
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:hidden">
          <label className="block">
            <span className="mb-1.5 block text-sm text-ink-2">開始</span>
            <select
              value={range?.startIdx ?? ''}
              onChange={(event) => selectStart(event.target.value)}
              className="h-12 w-full appearance-none rounded-xl border border-line bg-raised px-4 text-base tabular-nums text-ink outline-none focus:border-river focus:ring-4 focus:ring-river/15"
            >
              <option value="">請選擇</option>
              {startOptions.map(({ slot, idx }) => (
                <option key={slot.id} value={idx}>
                  {formatMinuteRange(slot.startMinute, slot.endMinute).split('–')[0]}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm text-ink-2">結束</span>
            <select
              value={range?.endIdx ?? ''}
              onChange={(event) => selectEnd(event.target.value)}
              disabled={!range}
              className="h-12 w-full appearance-none rounded-xl border border-line bg-raised px-4 text-base tabular-nums text-ink outline-none focus:border-river focus:ring-4 focus:ring-river/15 disabled:bg-sunken disabled:text-ink-3"
            >
              <option value="">請選擇</option>
              {endOptions.map(({ slot, idx }) => (
                <option key={slot.id} value={idx}>
                  {formatMinuteRange(slot.startMinute, slot.endMinute).split('–')[1]}
                </option>
              ))}
            </select>
          </label>
        </div>

        <ul className="mt-5 hidden gap-2 sm:grid sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6">
          {slots.map((s, i) => (
            <SlotCell
              key={s.id}
              slot={s}
              selected={!!range && i >= range.startIdx && i <= range.endIdx}
              isEnd={!!range && (i === range.startIdx || i === range.endIdx)}
              disabled={!selectableSlotIds.has(s.id)}
              onClick={() => toggle(i)}
            />
          ))}
        </ul>
      </section>

      {mobileBookingModePanel}

      <section className="rounded-2xl bg-surface p-5 md:p-6">
        <h2 className="text-lg font-medium text-ink md:text-xl">選擇空間</h2>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {sceneAvailability.map(({ scene, unavailable }) => {
            const selected = effectiveSceneIds.includes(scene.id)
            const disabled = unavailable || forceBuyout
            return (
              <button
                key={scene.id}
                type="button"
                disabled={disabled}
                aria-pressed={selected && !unavailable}
                onClick={() => toggleScene(scene.id)}
                className={cn(
                  'press-feedback flex min-h-16 items-center justify-between gap-4 rounded-xl border px-4 py-3 text-left transition-colors duration-200',
                  selected && !unavailable && 'border-ink bg-raised text-ink',
                  !selected && !unavailable && 'border-line text-ink hover:border-line-strong',
                  unavailable && 'cursor-not-allowed border-transparent bg-sunken text-ink-3',
                  disabled && !unavailable && 'cursor-not-allowed',
                )}
              >
                <span>
                  <span className={cn('block font-medium', unavailable && 'line-through')}>{scene.name}</span>
                  <span className="mt-0.5 block text-sm text-ink-2">
                    {unavailable ? '這個時段已被預約' : `NT$ ${(priceBySceneId.get(scene.id) ?? fallbackHourlyPrice).toLocaleString()} / 小時`}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    'inline-flex size-5 shrink-0 items-center justify-center rounded-md border text-xs transition-colors',
                    selected && !unavailable ? 'border-ink bg-ink text-ink-on' : 'border-line-strong text-transparent',
                  )}
                >
                  ✓
                </span>
              </button>
            )
          })}
        </div>
        {selectedSceneIds.length >= 2 && !forceBuyout && (
          <p className="mt-3 text-sm text-ink-2">已選 2 個以上空間，會自動以包場計價並保留所有空間。</p>
        )}
      </section>

      {/* 摘要 + 確認（桌機在內容中；手機固定於底部） */}
      <div className="dock-in pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line bg-canvas/95 px-5 pt-3 backdrop-blur-lg line-webview-no-backdrop sm:static sm:z-auto sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none sm:[animation:none]">
        <div className="flex items-center justify-between gap-4 sm:rounded-2xl sm:bg-ink sm:p-5 sm:text-ink-on md:p-6">
          <div className="min-w-0 text-sm sm:text-base" aria-live="polite">
            {summary ? (
              <>
                <p className="tabular-nums text-ink sm:text-ink-on">
                  {formatMinuteRange(slots[range!.startIdx].startMinute, slots[range!.endIdx].endMinute)}
                  <span className="ml-2 text-ink-3 sm:text-ink-on/60">{summary.minutes / 60} 小時</span>
                </p>
                {hasSelection && (
                  <p className="mt-0.5 text-ink-2 sm:text-ink-on/70">
                    {bookingMode === 'buyout' ? '包場' : '單一空間'}，合計
                    <span className="ml-1 font-medium tabular-nums text-ink sm:text-lg sm:text-ink-on">NT$ {summary.totalPrice.toLocaleString()}</span>
                  </p>
                )}
                {buyoutUnavailable && <p className="mt-0.5 text-danger sm:text-[#a33a2a]">所選時段已有空間被預約，無法包場。</p>}
                {summary.hasPastSlot && <p className="mt-0.5 text-danger sm:text-[#a33a2a]">所選時段已經過，請重新選擇。</p>}
                {!buyoutUnavailable && !summary.hasPastSlot && hint && <p className="mt-0.5 text-ink-3 sm:text-ink-on/60">{hint}</p>}
              </>
            ) : (
              <p className="text-ink-3 sm:text-ink-on/70">{hint}</p>
            )}
          </div>
          <button
            type="button"
            disabled={!meetsMin}
            onClick={confirm}
            className={cn(
              'inline-flex h-11 shrink-0 items-center justify-center rounded-full px-5 text-[0.9375rem] font-medium transition-[background-color,color,transform] duration-200 active:scale-[0.98] sm:h-12 sm:px-6',
              meetsMin
                ? 'bg-ink text-ink-on hover:bg-brand-hover sm:bg-raised sm:text-ink sm:hover:bg-surface'
                : 'cursor-not-allowed bg-sunken text-ink-3 sm:bg-ink-on/10 sm:text-ink-on/40',
            )}
          >
            確認資料
          </button>
        </div>
      </div>
    </div>
  )
}

function SlotCell({
  slot, selected, isEnd, disabled, onClick,
}: { slot: TimeSlot; selected: boolean; isEnd: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={disabled ? undefined : onClick}
        disabled={disabled}
        aria-pressed={selected}
        className={cn(
          'press-feedback h-11 w-full rounded-full text-sm tabular-nums transition-colors duration-200',
          disabled && 'cursor-not-allowed text-ink-3/70 line-through',
          !disabled && !selected && 'border border-line bg-raised text-ink hover:border-ink',
          !disabled && selected && !isEnd && 'bg-river-subtle text-ink',
          !disabled && isEnd && 'bg-ink text-ink-on',
        )}
      >
        {formatMinuteRange(slot.startMinute, slot.endMinute)}
      </button>
    </li>
  )
}
