/**
 * MonthCalendar — 月曆本體。
 * - 顯示一整個月，週日起。
 * - 依 useMonthAvailability 的結果標示：可預約／已滿／公休。
 * - 點日格 → onSelectDate(iso)；父層負責在下方渲染時段。
 * - 週工作日 header 走 ink-3；今日 ring-brand；週末底 sunken。
 */
import { useEffect, useState } from 'react'
import { addMonths, format, startOfMonth, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn, isPastTaipeiDate, taipeiDateString, type DayAvailability, type ID } from '@studio/shared'
import { useMonthAvailability } from '../../hooks/useAvailability'

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

interface Props {
  studioId: ID
  /** yyyy-MM */
  yearMonth: string
  onChangeMonth: (yearMonth: string) => void
  selectedDate: string | null
  onSelectDate: (date: string) => void
}

export function MonthCalendar({ studioId, yearMonth, onChangeMonth, selectedDate, onSelectDate }: Props) {
  const { data, isLoading } = useMonthAvailability(studioId, yearMonth)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  const [y, m] = yearMonth.split('-').map(Number)
  const monthStart = new Date(y, m - 1, 1)
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 })

  const dayMap = new Map<string, DayAvailability>()
  data?.days.forEach((d) => dayMap.set(d.date, d))

  const cells: (Date | null)[] = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart)
    d.setDate(gridStart.getDate() + i)
    cells.push(d)
  }
  // 只顯示到「包含當月最後一日的那一週」為止
  const trimmed = cells.slice(
    0,
    cells.findIndex(
      (d) => d && d.getMonth() !== monthStart.getMonth() && d > monthStart && d.getDay() === 0,
    ) || 42,
  )

  const goto = (delta: number) => {
    const next = format(addMonths(startOfMonth(monthStart), delta), 'yyyy-MM')
    onChangeMonth(next)
  }

  return (
    <div className="rounded-2xl bg-surface p-3 sm:p-5 md:p-6">
      {/* header：月份切換 */}
      <div className="flex items-center justify-between px-1 pb-4 sm:pb-5">
        <h2 className="text-xl font-extrabold tabular-nums text-ink md:text-2xl" aria-live="polite">
          {format(monthStart, 'yyyy 年 M 月')}
        </h2>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => goto(-1)}
            className="inline-flex size-10 items-center justify-center rounded-full border border-line text-ink transition-colors hover:border-ink"
            aria-label="上個月"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => goto(1)}
            className="inline-flex size-10 items-center justify-center rounded-full border border-line text-ink transition-colors hover:border-ink"
            aria-label="下個月"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      {/* 週工作日列 */}
      <div className="grid grid-cols-7 pb-2 text-center text-sm text-ink-3">
        {WEEKDAYS.map((w) => (
          <div key={w} aria-hidden="true">{w}</div>
        ))}
      </div>

      {/* 日格 */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {trimmed.map((d, i) => {
          if (!d) return <div key={i} />
          const iso = format(d, 'yyyy-MM-dd')
          const inMonth = d.getMonth() === monthStart.getMonth()
          const day = dayMap.get(iso)
          const isToday = iso === taipeiDateString(now)
          const isPast = isPastTaipeiDate(iso, now)
          const isWeekend = d.getDay() === 0 || d.getDay() === 6
          const selected = selectedDate === iso

          const disabled =
            isLoading || !data || !inMonth || isPast || !day || day.isClosed || day.availableCount === 0

          return (
            <DayCell
              key={iso}
              iso={iso}
              dayNumber={d.getDate()}
              inMonth={inMonth}
              isToday={isToday}
              isPast={isPast}
              isWeekend={isWeekend}
              selected={selected}
              disabled={!!disabled}
              loading={isLoading}
              day={day}
              onClick={() => onSelectDate(iso)}
            />
          )
        })}
      </div>

      {/* 圖例 */}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-sm text-ink-3">
        <Legend swatch="bg-river" label="有空檔" />
        <Legend swatch="bg-line-strong" label="已滿或公休" />
        <Legend swatch="bg-sun" label="今天" ring />
      </div>
    </div>
  )
}

function Legend({ swatch, label, ring }: { swatch: string; label: string; ring?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={cn('inline-block size-2 rounded-full', swatch, ring && 'ring-2 ring-sun/30')} />
      {label}
    </span>
  )
}

interface DayCellProps {
  iso: string
  dayNumber: number
  inMonth: boolean
  isToday: boolean
  isPast: boolean
  isWeekend: boolean
  selected: boolean
  disabled: boolean
  loading: boolean
  day?: DayAvailability
  onClick: () => void
}

function DayCell({
  iso, dayNumber, inMonth, isToday, isPast, selected, disabled, loading, day, onClick,
}: DayCellProps) {
  const available = !!day && !day.isClosed && day.availableCount > 0 && !isPast
  const status = loading
    ? '載入中'
    : isPast
      ? '已過'
      : !day
        ? ''
        : day.isClosed
          ? '公休'
          : day.availableCount === 0
            ? '已滿'
            : `剩 ${day.availableCount}`
  const holiday = !!day && !day.isClosed && !!day.priceMultiplier && day.priceMultiplier > 1

  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={`${iso}${status ? `，${status}` : ''}${holiday ? '，假日價' : ''}`}
      className={cn(
        'press-feedback relative flex aspect-square min-h-11 flex-col items-center justify-center rounded-xl text-center transition-colors duration-200 sm:aspect-auto sm:h-20 sm:items-start sm:justify-between sm:p-2.5 sm:text-left md:h-24',
        !inMonth && 'invisible',
        selected && 'bg-ink text-ink-on',
        !selected && available && 'bg-raised text-ink hover:bg-river-subtle',
        !selected && !available && 'text-ink-3/70',
        disabled ? 'cursor-not-allowed' : 'cursor-pointer',
      )}
    >
      <span className={'relative text-base tabular-nums sm:text-lg'}>
        {dayNumber}
        {isToday && (
          <span aria-hidden="true" className="absolute -right-2 top-0 size-1.5 rounded-full bg-sun" />
        )}
      </span>
      {/* 手機：以圓點表示有空檔；平板以上：顯示文字狀態 */}
      <span
        aria-hidden="true"
        className={cn(
          'mt-1 size-1 rounded-full sm:hidden',
          available ? (selected ? 'bg-ink-on' : 'bg-river') : 'bg-transparent',
        )}
      />
      <span aria-hidden="true" className={cn('hidden text-xs sm:block', selected ? 'text-ink-on/80' : available ? 'text-river' : 'text-ink-3')}>
        {status}{holiday ? '，假日' : ''}
      </span>
    </button>
  )
}
