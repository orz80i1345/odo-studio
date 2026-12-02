/**
 * FAQPage — 常見問題。純靜態內容。
 */
import { Link } from 'react-router'
import { PageHeader } from '../components/ui/PageHeader'
import { Disclosure } from '../components/ui/Disclosure'

const faqs: { q: string; a: string }[] = [
  {
    q: '如何預約？',
    a: '選擇空間 → 挑選日期與時段 → 填寫聯絡資料 → 收到付款資訊。完成全額付款後我們會於一個工作日內確認。',
  },
  {
    q: '取消政策為何？',
    a: '預約 7 天前取消可全額退款，7 天內取消退還 50%，24 小時內取消不予退款。',
  },
  {
    q: '可以自備道具或器材嗎？',
    a: '可以。請於備註中告知我們大型器材需求，方便我們預留電源與空間。',
  },
  {
    q: '寵物可以入場嗎？',
    a: '可以，但請自備寵物墊與清潔用品，離場前請恢復原狀。',
  },
  {
    q: '是否提供停車？',
    a: '無提供車位停車，附近有環快停車場。',
  },
]

export function FAQPage() {
  return (
    <div className="grid gap-12 lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-20">
      <div>
        <PageHeader title="常見問題" />
        <p className="mt-4 max-w-sm text-ink-2 md:text-lg">
          沒有找到答案？到<Link to="/contact" className="text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">聯絡我們</Link>頁，用 LINE 或 Email 直接詢問。
        </p>
      </div>
      <div className="divide-y divide-line border-y border-line lg:mt-3">
        {faqs.map((f) => (
          <Disclosure key={f.q} question={f.q}>
            <p className="whitespace-pre-line">{f.a}</p>
          </Disclosure>
        ))}
      </div>
    </div>
  )
}
