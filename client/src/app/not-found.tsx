import { Compass, Home, Route } from 'lucide-react'
import { ButtonLink, CosmicBackdrop } from '@/design-system'

export const metadata = {
  title: 'Không tìm thấy trang',
}

export default function NotFound() {
  return (
    <main className="relative isolate flex min-h-[100dvh] items-center justify-center overflow-hidden px-4 pb-24 pt-28">
      <CosmicBackdrop variant="page" grid />
      <div className="relative mx-auto max-w-xl text-center">
        <p className="ds-eyebrow mb-5">Lỗi 404 · Lạc quỹ đạo</p>
        <p
          className="font-display text-[clamp(5rem,18vw,9rem)] font-semibold leading-none tracking-[-0.06em] text-gradient-aurora"
          aria-hidden
        >
          404
        </p>
        <h1 className="mt-4 font-display text-display-md text-ds-text">Trang này đã trôi vào hố đen</h1>
        <p className="mx-auto mt-4 max-w-md text-ds-muted">
          Đường dẫn không tồn tại hoặc đã được di chuyển. Hãy quay về trạm chính hoặc tiếp tục khám phá vũ trụ.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <ButtonLink href="/" variant="primary" size="lg">
            <Home />
            Về trang chủ
          </ButtonLink>
          <ButtonLink href="/explore" variant="glass" size="lg">
            <Compass />
            Khám phá 3D
          </ButtonLink>
          <ButtonLink href="/tutorial" variant="ghost" size="lg">
            <Route />
            Lộ trình học
          </ButtonLink>
        </div>
      </div>
    </main>
  )
}
