/**
 * NotFoundPage.tsx — 404 找不到頁面
 */
import { ButtonLink } from '../components/ui/ButtonLink'

export function NotFoundPage() {
  return (
    <section className="py-16 md:py-28">
      <p className="text-ink-3">404</p>
      <h1 className="mt-2 text-4xl font-extrabold text-ink md:text-6xl">找不到這個頁面</h1>
      <p className="mt-4 max-w-md text-ink-2 md:text-lg">網址可能打錯了，或頁面已經移除。可以從首頁或空間介紹重新開始。</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink to="/">回到首頁</ButtonLink>
        <ButtonLink to="/spaces" variant="secondary">看空間</ButtonLink>
      </div>
    </section>
  )
}
