/**
 * SunArc — 取自 Logo 的日弧。顯示台北此刻太陽在一天中的位置，
 * 以及棚內大概的光線狀態，提醒自然光攝影棚的「光會變」。
 */
import { useEffect, useState, type CSSProperties } from 'react'
import { cn } from '@studio/shared'

const ARC = 'M8 88 A104 78 0 0 1 216 88'

function taipeiClock(now: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Taipei',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now)
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0) % 24
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0)
  return { hour, minute, label: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}` }
}

function describeLight(hour: number) {
  if (hour >= 5 && hour < 8) return '晨光，低而柔'
  if (hour >= 8 && hour < 11) return '上午，窗光均勻'
  if (hour >= 11 && hour < 14) return '正午，室內最亮'
  if (hour >= 14 && hour < 17) return '下午斜光，影子拉長'
  if (hour >= 17 && hour < 19) return '黃昏，色溫轉暖'
  return '夜間，可以先預約明天的光'
}

export function SunArc({ className, tone = 'light' }: { className?: string; tone?: 'light' | 'dark' }) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const { hour, minute, label } = taipeiClock(now)
  const fractional = hour + minute / 60
  const progress = Math.min(1, Math.max(0, (fractional - 6) / 12))
  const daylight = fractional >= 6 && fractional <= 18

  // 橢圓弧上的點：中心 (112, 88)，半徑 (104, 78)
  const theta = Math.PI * (1 - progress)
  const dotX = 112 + 104 * Math.cos(theta)
  const dotY = 88 - 78 * Math.sin(theta)

  const style = {
    '--arc-length': 1,
    '--arc-offset': 1 - progress,
  } as CSSProperties

  return (
    <figure className={cn(tone === 'light' ? 'text-white' : 'text-ink', className)} aria-label={`台北時間 ${label}，${describeLight(hour)}`}>
      <svg viewBox="0 0 224 96" className="w-full overflow-visible" aria-hidden="true">
        <path d={ARC} fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" strokeDasharray={daylight ? undefined : '2 4'} />
        {daylight && (
          <path
            d={ARC}
            pathLength={1}
            fill="none"
            stroke="var(--sun)"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="sun-arc-progress"
            style={style}
          />
        )}
        <line x1="0" y1="88" x2="224" y2="88" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" />
        {daylight && (
          <g className="sun-dot">
            <circle cx={dotX} cy={dotY} r="9" fill="var(--sun)" fillOpacity="0.25" />
            <circle cx={dotX} cy={dotY} r="4.5" fill="var(--sun)" />
          </g>
        )}
      </svg>
      <figcaption className="mt-3 flex items-baseline justify-between gap-4 text-sm">
        <span className={cn('shrink-0 tabular-nums', tone === 'light' ? 'text-white/70' : 'text-ink-3')}>台北 {label}</span>
        <span className="text-right">{describeLight(hour)}</span>
      </figcaption>
    </figure>
  )
}
