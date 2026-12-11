'use client'

import { AlertTriangle, Home, RotateCcw } from 'lucide-react'
import { Button, ButtonLink, EmptyState } from '@/design-system'

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="grid min-h-[60vh] w-full place-items-center px-4 pb-16 pt-24">
      <EmptyState
        tone="error"
        size="lg"
        className="w-full max-w-xl"
        icon={<AlertTriangle />}
        title="Có trục trặc trên đường bay"
        description={
          <>
            Trang này gặp lỗi khi hiển thị. Bạn thử tải lại nhé — nếu vẫn lỗi, quay về trang chủ và thử lại sau.
            {error?.message ? (
              <span className="mt-3 block font-mono text-[11px] text-ds-subtle">{error.message}</span>
            ) : null}
          </>
        }
        action={
          <>
            <Button variant="primary" onClick={reset}>
              <RotateCcw />
              Thử lại
            </Button>
            <ButtonLink href="/" variant="secondary">
              <Home />
              Về trang chủ
            </ButtonLink>
          </>
        }
      />
    </div>
  )
}
