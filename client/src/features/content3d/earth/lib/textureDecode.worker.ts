/// <reference lib="webworker" />
/**
 * Tải + giải mã + thu nhỏ ảnh texture NGOÀI luồng chính. Trên Chrome, `createImageBitmap(blob, {resizeWidth})`
 * giải mã ở luồng phụ nhưng bước thu nhỏ chạy trên luồng chính (~200 ms với ảnh 8k) — đổi thiên thể bị khựng.
 * Ở đây thu nhỏ bằng OffscreenCanvas trong worker, trả ImageBitmap (transferable) đã lật theo trục Y.
 */
type DecodeRequest = { id: number; url: string; maxEdge: number }
type DecodeResponse = { id: number; bitmap?: ImageBitmap; error?: string }

const ctx = self as unknown as DedicatedWorkerGlobalScope

ctx.onmessage = async (event: MessageEvent<DecodeRequest>) => {
  const { id, url, maxEdge } = event.data
  try {
    const res = await fetch(url, { mode: 'cors', credentials: 'omit' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const full = await createImageBitmap(await res.blob(), { imageOrientation: 'flipY' })
    const scale = Math.min(1, maxEdge / Math.max(full.width, full.height))
    let bitmap = full
    if (scale < 1) {
      const w = Math.round(full.width * scale)
      const h = Math.round(full.height * scale)
      const canvas = new OffscreenCanvas(w, h)
      const g = canvas.getContext('2d')
      if (!g) throw new Error('no 2d context')
      g.imageSmoothingEnabled = true
      g.imageSmoothingQuality = 'high'
      g.drawImage(full, 0, 0, w, h)
      full.close()
      bitmap = canvas.transferToImageBitmap()
    }
    const out: DecodeResponse = { id, bitmap }
    ctx.postMessage(out, [bitmap])
  } catch (err) {
    const out: DecodeResponse = { id, error: String((err as Error)?.message || err) }
    ctx.postMessage(out)
  }
}

export {}
