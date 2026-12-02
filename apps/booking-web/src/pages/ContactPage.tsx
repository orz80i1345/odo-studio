/**
 * ContactPage — 聯絡資訊。純靜態內容。
 */
import { PageHeader } from '../components/ui/PageHeader'

const channels = [
  {
    title: 'LINE 官方帳號',
    value: '@odestudio',
    note: '當週檔期或時間敏感的問題，LINE 回覆最快。',
    href: 'https://line.me/R/ti/p/@odestudio',
    action: '開啟 LINE',
  },
  {
    title: 'Email',
    value: 'odestudio.co@gmail.com',
    note: '通常在 1 個工作日內回覆。',
    href: 'mailto:odestudio.co@gmail.com',
    action: '寫信給我們',
  },
]

export function ContactPage() {
  return (
    <div>
      <PageHeader
        title="聯絡我們"
        subtitle="攝影棚 24 小時營業，任何時段都可以預約與入場。訊息通常在 1 個工作日內回覆。"
      />

      <div className="mt-12 grid gap-4 md:mt-16 md:grid-cols-2">
        {channels.map((channel) => (
          <a
            key={channel.title}
            href={channel.href}
            target="_blank"
            rel="noreferrer"
            className="group flex flex-col rounded-2xl bg-surface p-6 transition-colors hover:bg-raised md:p-8"
          >
            <span className="text-ink-3">{channel.title}</span>
            <span className="mt-2 break-all text-2xl font-medium text-ink md:text-3xl">{channel.value}</span>
            <span className="mt-3 text-ink-2">{channel.note}</span>
            <span className="mt-8 text-[0.9375rem] font-medium text-ink underline decoration-line-strong underline-offset-[6px] transition-colors group-hover:decoration-ink">
              {channel.action}
            </span>
          </a>
        ))}
      </div>

      <section className="mt-16 grid gap-4 border-t border-ink pt-8 md:mt-24 md:grid-cols-[14rem_1fr] md:gap-10">
        <h2 className="text-xl font-medium text-ink">地址</h2>
        <div>
          <p className="text-2xl font-medium text-ink">新北市三重區河邊北街 60-1 號 2 樓</p>
          <p className="mt-3 text-ink-2">沒有專用停車位，附近有環河快速道路停車場。入場門鎖密碼會在拍攝前一天寄到你的信箱。</p>
          <a
            href="https://www.google.com/maps/search/?api=1&query=%E6%96%B0%E5%8C%97%E5%B8%82%E4%B8%89%E9%87%8D%E5%8D%80%E6%B2%B3%E9%82%8A%E5%8C%97%E8%A1%9760-1%E8%99%9F"
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-block text-[0.9375rem] font-medium text-ink underline decoration-line-strong underline-offset-[6px] hover:decoration-ink"
          >
            在 Google 地圖開啟
          </a>
        </div>
      </section>
    </div>
  )
}
