/**
 * Lưu "đã xem / đã khám phá" của Khám phá trong localStorage.
 * Tách khỏi showcaseLearningBridge để trang thường (dashboard, lộ trình, trang chủ)
 * đọc được mà không phải tải dữ liệu chòm sao và thư viện 3D.
 */
const BRIDGE_VISITED_PREFIX = 'showcase-bridge-visited-v2'
const LEGACY_BRIDGE_VISITED_KEY = 'showcase-bridge-visited-v1'
const BRIDGE_DISCOVERY_PREFIX = 'showcase-discovery-v2'
const LEGACY_BRIDGE_DISCOVERY_KEY = 'showcase-discovery-v1'

function bridgeVisitedStorageKey(userId?: string | null): string {
  const id = userId != null && String(userId).trim() ? String(userId).trim() : 'guest'
  return `${BRIDGE_VISITED_PREFIX}:${id}`
}

function bridgeDiscoveryStorageKey(userId?: string | null): string {
  const id = userId != null && String(userId).trim() ? String(userId).trim() : 'guest'
  return `${BRIDGE_DISCOVERY_PREFIX}:${id}`
}

function parseBooleanEntityRecord(raw: string | null): Record<string, boolean> {
  try {
    const data = raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
    const out: Record<string, boolean> = {}
    for (const [k, v] of Object.entries(data || {})) {
      if (!k || !v) continue
      out[String(k).trim()] = true
    }
    return out
  } catch {
    return {}
  }
}

function migrateLegacyBridgeMap(scopedKey: string, legacyKey: string): void {
  if (typeof window === 'undefined') return
  try {
    const current = parseBooleanEntityRecord(localStorage.getItem(scopedKey))
    if (Object.keys(current).length > 0) return
    const legacy = parseBooleanEntityRecord(localStorage.getItem(legacyKey))
    if (Object.keys(legacy).length === 0) return
    localStorage.setItem(scopedKey, JSON.stringify(legacy))
    localStorage.removeItem(legacyKey)
  } catch {
    /* ignore */
  }
}

/** @param userId — khi có user đăng nhập, lưu tách khỏi khách và tài khoản khác. */
export function loadBridgeVisitedEntityMap(userId?: string | null): Record<string, boolean> {
  if (typeof window === 'undefined') return {}
  const key = bridgeVisitedStorageKey(userId)
  migrateLegacyBridgeMap(key, LEGACY_BRIDGE_VISITED_KEY)
  return parseBooleanEntityRecord(localStorage.getItem(key))
}

export function saveBridgeVisitedEntityMap(map: Record<string, boolean>, userId?: string | null) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(bridgeVisitedStorageKey(userId), JSON.stringify(map))
  } catch {
    // ignore
  }
}

export function loadDiscoveryMap(userId?: string | null): Record<string, boolean> {
  if (typeof window === 'undefined') return {}
  const key = bridgeDiscoveryStorageKey(userId)
  migrateLegacyBridgeMap(key, LEGACY_BRIDGE_DISCOVERY_KEY)
  return parseBooleanEntityRecord(localStorage.getItem(key))
}

export function saveDiscoveryMap(map: Record<string, boolean>, userId?: string | null) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(bridgeDiscoveryStorageKey(userId), JSON.stringify(map))
  } catch {
    // ignore
  }
}
