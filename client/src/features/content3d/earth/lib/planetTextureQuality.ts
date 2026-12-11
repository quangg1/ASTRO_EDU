import { useEffect, useRef, useState, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { getKtx2Loader } from '@/features/content3d/showcase/lib/gltfAssetCache'

/**
 * Hành tinh trong app là **mesh hình cầu + ảnh 2D** (JPG/PNG) bọc quanh — không phải model 3D sculpt.
 * Khi zoom gần, độ nét phụ thuộc độ phân giải file + nén + bộ lọc GPU.
 * Bật anisotropic filtering + mipmaps chuẩn giúp góc nhìn xiên (và cockpit) sắc hơn rõ rệt.
 */
export function applyGlobeTextureQuality(
  map: THREE.Texture,
  gl: THREE.WebGLRenderer,
  options?: {
    /** Mặc định clamp — Mặt Trời dùng repeat */
    wrap?: 'clamp' | 'repeat'
  }
): void {
  map.colorSpace = THREE.SRGBColorSpace
  if (options?.wrap === 'repeat') {
    map.wrapS = map.wrapT = THREE.RepeatWrapping
  } else {
    map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping
  }
  if ((map as THREE.CompressedTexture).isCompressedTexture) {
    // KTX2: mip có sẵn trong file, GPU không tự sinh được; ảnh không lật theo flipY nên lật bằng UV.
    map.generateMipmaps = false
    map.minFilter = map.mipmaps && map.mipmaps.length > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter
    map.repeat.set(1, -1)
    map.offset.set(0, 1)
  } else {
    map.generateMipmaps = true
    map.minFilter = THREE.LinearMipmapLinearFilter
  }
  map.magFilter = THREE.LinearFilter
  const max =
    typeof gl.capabilities.getMaxAnisotropy === 'function'
      ? gl.capabilities.getMaxAnisotropy()
      : 1
  map.anisotropy = Math.min(24, max)
  map.needsUpdate = true
}

// ---------------------------------------------------------------------------
// KTX2 cho texture hành tinh, có dự phòng JPG.
//
// Quy ước file (cạnh file JPG gốc, chỉ thêm file mới):
//   <prefix>/textures/8k_mars.jpg       bản gốc (dự phòng)
//   <prefix>/textures/8k_mars.ktx2      KTX2 UASTC bản đầy đủ (dùng khi camera gần)
//   <prefix>/textures/8k_mars.lo.ktx2   KTX2 UASTC bản thấp (2k hoặc 1k, dùng khi xa)
//   <prefix>/textures/ktx2-manifest.json  {"textures":["8k_mars", ...]}
// Manifest không có (404) hoặc ktx2 lỗi thì dùng JPG như trước. shortcut: manifest chỉ đọc một lần mỗi
// phiên trang; upload ktx2 xong cần tải lại trang.
// ---------------------------------------------------------------------------

export type GlobeTextureVariant = 'hi' | 'lo'

const TEXTURE_URL_RE = /^(.*\/textures\/)([^/?#]+)\.(?:jpe?g|png)(?:\?.*)?$/i
const manifestCache = new Map<string, Promise<Set<string>>>()

function loadKtx2Manifest(prefix: string): Promise<Set<string>> {
  let p = manifestCache.get(prefix)
  if (!p) {
    p = fetch(`${prefix}ktx2-manifest.json`, { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => new Set<string>(Array.isArray(j?.textures) ? (j.textures as string[]) : []))
      .catch(() => new Set<string>())
    manifestCache.set(prefix, p)
  }
  return p
}

/** URL .ktx2 tương ứng với URL JPG/PNG, hoặc null nếu manifest không liệt kê. */
export async function resolveKtx2Url(url: string, variant: GlobeTextureVariant): Promise<string | null> {
  if (typeof window === 'undefined') return null
  const m = TEXTURE_URL_RE.exec(url)
  if (!m) return null
  const [, prefix, name] = m
  const manifest = await loadKtx2Manifest(prefix)
  if (!manifest.has(name)) return null
  return `${prefix}${name}${variant === 'lo' ? '.lo' : ''}.ktx2`
}

async function loadKtx2Texture(
  url: string,
  gl: THREE.WebGLRenderer,
  variant: GlobeTextureVariant,
  wrap?: 'clamp' | 'repeat',
): Promise<THREE.Texture | null> {
  const k = await resolveKtx2Url(url, variant)
  if (!k) return null
  try {
    const tex = await getKtx2Loader(gl).loadAsync(k)
    applyGlobeTextureQuality(tex, gl, { wrap })
    return tex
  } catch (e) {
    console.warn('[globe-texture] KTX2 lỗi, dùng JPG:', k, e)
    return null
  }
}

/**
 * Cạnh dài tối đa của texture JPG/PNG đưa lên GPU. Ảnh CMS thường 8192×4096: giải mã + upload + sinh mipmap
 * một lần chặn luồng chính ~0,6 s (đổi thiên thể bị khựng) và tốn ~170 MB VRAM. 4096 vẫn sắc ở tầm nhìn
 * địa danh; máy ít RAM thì 2048. Không vượt maxTextureSize của GPU.
 */
function jpgMaxEdge(gl: THREE.WebGLRenderer): number {
  const mem = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory : undefined
  const wanted = mem !== undefined && mem <= 4 ? 2048 : 4096
  return Math.min(wanted, gl.capabilities.maxTextureSize || wanted)
}

// --- Worker giải mã (textureDecode.worker.ts) -------------------------------------------------
let decodeWorker: Worker | null | undefined
let decodeSeq = 0
const decodePending = new Map<number, (bitmap: ImageBitmap | null) => void>()

function getDecodeWorker(): Worker | null {
  if (decodeWorker !== undefined) return decodeWorker
  decodeWorker = null
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return null
  try {
    const w = new Worker(new URL('./textureDecode.worker.ts', import.meta.url))
    w.onmessage = (e: MessageEvent<{ id: number; bitmap?: ImageBitmap; error?: string }>) => {
      const done = decodePending.get(e.data.id)
      decodePending.delete(e.data.id)
      done?.(e.data.bitmap ?? null)
    }
    w.onerror = () => {
      // Worker hỏng (CSP, bundler…) → mọi yêu cầu đang chờ rơi về đường luồng chính.
      for (const done of decodePending.values()) done(null)
      decodePending.clear()
      decodeWorker = null
    }
    decodeWorker = w
  } catch {
    decodeWorker = null
  }
  return decodeWorker
}

function decodeInWorker(url: string, maxEdge: number): Promise<ImageBitmap | null> | null {
  const w = getDecodeWorker()
  if (!w) return null
  const id = ++decodeSeq
  return new Promise((resolve) => {
    decodePending.set(id, resolve)
    w.postMessage({ id, url, maxEdge })
  })
}

function bitmapToTexture(bitmap: ImageBitmap): THREE.Texture {
  const tex = new THREE.Texture(bitmap as unknown as HTMLImageElement)
  // ImageBitmap không theo flipY của WebGL — đã lật khi giải mã.
  tex.flipY = false
  return tex
}

/**
 * Tạo Texture từ ảnh đã giải mã + thu nhỏ NGOÀI luồng chính: ưu tiên Web Worker (OffscreenCanvas);
 * không có thì createImageBitmap trên luồng chính với resizeQuality 'low' (giải mã vẫn ở luồng phụ).
 * null nếu không làm được → gọi nơi dùng TextureLoader.
 */
async function loadBitmapTexture(url: string, gl: THREE.WebGLRenderer): Promise<THREE.Texture | null> {
  if (typeof createImageBitmap !== 'function' || typeof fetch !== 'function') return null
  const maxEdge = jpgMaxEdge(gl)
  const viaWorker = decodeInWorker(url, maxEdge)
  if (viaWorker) {
    const bitmap = await viaWorker
    if (bitmap) return bitmapToTexture(bitmap)
  }
  try {
    const res = await fetch(url, { mode: 'cors', credentials: 'omit' })
    if (!res.ok) return null
    const blob = await res.blob()
    // Đọc kích thước gốc (rẻ — chỉ header) để giữ tỉ lệ khi thu nhỏ.
    const probe = await createImageBitmap(blob)
    const { width, height } = probe
    probe.close()
    const scale = Math.min(1, maxEdge / Math.max(width, height))
    const bitmap = await createImageBitmap(blob, {
      imageOrientation: 'flipY',
      // 'high'/'medium' thu nhỏ trên luồng chính (~200 ms với ảnh 8k); 'low' ~65 ms.
      ...(scale < 1
        ? { resizeWidth: Math.round(width * scale), resizeHeight: Math.round(height * scale), resizeQuality: 'low' as const }
        : {}),
    })
    return bitmapToTexture(bitmap)
  } catch {
    return null
  }
}

/** JPG/PNG như trước (kèm thử lại có cache-bust). */
export function loadJpgGlobeTexture(
  resolvedUrl: string,
  gl: THREE.WebGLRenderer,
  wrap?: 'clamp' | 'repeat',
): Promise<THREE.Texture | null> {
  if (!resolvedUrl) return Promise.resolve(null)
  const absolute = /^https?:\/\//i.test(resolvedUrl) ? resolvedUrl : null
  if (absolute && typeof window !== 'undefined') {
    return loadBitmapTexture(absolute, gl).then((tex) => {
      if (tex) {
        applyGlobeTextureQuality(tex, gl, { wrap })
        return tex
      }
      return loadJpgGlobeTextureClassic(resolvedUrl, gl, wrap)
    })
  }
  return loadJpgGlobeTextureClassic(resolvedUrl, gl, wrap)
}

/** Đường cũ: TextureLoader (giải mã khi upload). Dùng cho URL tương đối hoặc khi createImageBitmap không dùng được. */
function loadJpgGlobeTextureClassic(
  resolvedUrl: string,
  gl: THREE.WebGLRenderer,
  wrap?: 'clamp' | 'repeat',
): Promise<THREE.Texture | null> {
  return new Promise((resolve) => {
    let finished = false
    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin('anonymous')
    const assetVersion = (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_ASSET_VERSION) || ''
    const base =
      /^https?:\/\//i.test(resolvedUrl) || resolvedUrl.startsWith('http')
        ? resolvedUrl
        : assetVersion
          ? `${resolvedUrl}${resolvedUrl.includes('?') ? '&' : '?'}v=${encodeURIComponent(assetVersion)}`
          : resolvedUrl
    const done = (tex: THREE.Texture | null) => {
      if (finished) {
        tex?.dispose()
        return
      }
      finished = true
      if (tex) applyGlobeTextureQuality(tex, gl, { wrap })
      resolve(tex)
    }
    loader.load(
      base,
      (t) => done(t),
      undefined,
      () => {
        loader.load(
          `${resolvedUrl}${resolvedUrl.includes('?') ? '&' : '?'}cb=${Date.now()}`,
          (t2) => done(t2),
          undefined,
          () => {
            console.error('[ShowcaseDiffuseGlobe] Texture load failed:', resolvedUrl)
            done(null)
          },
        )
      },
    )
  })
}

/** KTX2 theo `variant` nếu có, không thì JPG. */
export async function loadGlobeTexture(
  resolvedUrl: string,
  gl: THREE.WebGLRenderer,
  variant: GlobeTextureVariant = 'hi',
  wrap?: 'clamp' | 'repeat',
): Promise<THREE.Texture | null> {
  if (!resolvedUrl) return null
  const k = await loadKtx2Texture(resolvedUrl, gl, variant, wrap)
  return k ?? loadJpgGlobeTexture(resolvedUrl, gl, wrap)
}

// ---------------------------------------------------------------------------
// Nạp theo khoảng cách: bản thấp khi xa, bản cao khi camera gần, bỏ bản cao khi rời.
// ---------------------------------------------------------------------------

/** Đường kính quả cầu trên màn hình, tính bằng pixel canvas. */
export function globeScreenPx(
  gl: THREE.WebGLRenderer,
  camera: THREE.Camera,
  worldPos: THREE.Vector3,
  worldRadius: number,
): number {
  const cam = camera as THREE.PerspectiveCamera
  if (!cam.isPerspectiveCamera) return 0
  const d = Math.max(1e-6, cam.position.distanceTo(worldPos))
  return (worldRadius * gl.domElement.height) / (d * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2))
}

/**
 * Cần bản cao khi lớp thấp bị phóng quá ~0.9 texel/pixel; bỏ khi nhỏ hơn 0.6 lần ngưỡng đó (tránh nháy qua lại).
 * `loWidth` = chiều rộng bản thấp (px). Bản thấp phủ cả vòng 360°, nên nửa nhìn thấy có loWidth/2 texel.
 */
export function hiLodDecision(px: number, loWidth: number, hiLoaded: boolean): 'load' | 'drop' | 'keep' {
  const on = (loWidth / 2) * 0.9
  if (!hiLoaded && px > on) return 'load'
  if (hiLoaded && px < on * 0.6) return 'drop'
  return 'keep'
}

type GlobeTexRes = { status: 'pending' | 'ok' | 'err'; promise: Promise<void>; lo: THREE.Texture | null; canHi: boolean; err?: unknown }
const resCache = new Map<string, GlobeTexRes>()

function readGlobeTexture(url: string, gl: THREE.WebGLRenderer, wrap: 'clamp' | 'repeat'): GlobeTexRes {
  const key = `${wrap}|${url}`
  let r = resCache.get(key)
  if (!r) {
    const res: GlobeTexRes = { status: 'pending', promise: Promise.resolve(), lo: null, canHi: false }
    res.promise = (async () => {
      const lo = await loadKtx2Texture(url, gl, 'lo', wrap)
      if (lo) {
        res.lo = lo
        res.canHi = true
        return
      }
      // Không có KTX2 lo: JPG gốc (như trước Đợt 2), không LOD.
      res.lo = await loadJpgGlobeTexture(url, gl, wrap)
      if (!res.lo) throw new Error(`Could not load ${url}`)
    })().then(
      () => { res.status = 'ok' },
      (e) => { res.status = 'err'; res.err = e },
    )
    resCache.set(key, res)
    r = res
  }
  return r
}

/**
 * Thay `useLoader(TextureLoader, url)` cho hành tinh/Mặt Trời. Suspense cho tới khi bản thấp (hoặc JPG) sẵn sàng.
 * Bản cao tự nạp khi quả cầu trên màn hình đủ lớn và tự giải phóng khi nhỏ lại; bản thấp được giữ (nhỏ).
 */
export function useDistanceGlobeTexture(
  url: string,
  objectRef: RefObject<THREE.Object3D | null>,
  radius: number,
  wrap: 'clamp' | 'repeat' = 'clamp',
): THREE.Texture {
  const gl = useThree((s) => s.gl)
  const res = readGlobeTexture(url, gl, wrap)
  if (res.status === 'pending') throw res.promise
  if (res.status === 'err' || !res.lo) throw res.err ?? new Error(`Could not load ${url}`)

  const [hi, setHi] = useState<THREE.Texture | null>(null)
  const state = useRef({ loading: false, failed: false, tick: 0, alive: true })
  const tmp = useRef(new THREE.Vector3())
  const scl = useRef(new THREE.Vector3())

  useEffect(() => {
    state.current.alive = true
    return () => { state.current.alive = false }
  }, [])
  useEffect(() => () => { hi?.dispose() }, [hi])

  useFrame(({ camera }) => {
    const obj = objectRef.current
    const s = state.current
    if (!res.canHi || !obj || s.loading || s.failed || (++s.tick & 7) !== 0) return
    obj.getWorldPosition(tmp.current)
    obj.getWorldScale(scl.current)
    const px = globeScreenPx(gl, camera, tmp.current, radius * scl.current.x)
    const loW = (res.lo?.image as { width?: number } | undefined)?.width ?? 2048
    const act = hiLodDecision(px, loW, hi !== null)
    if (act === 'drop') {
      setHi(null)
    } else if (act === 'load') {
      s.loading = true
      void loadKtx2Texture(url, gl, 'hi', wrap).then((t) => {
        s.loading = false
        if (!t) {
          s.failed = true
          return
        }
        if (s.alive) setHi(t)
        else t.dispose()
      })
    }
  })

  return hi ?? res.lo
}
