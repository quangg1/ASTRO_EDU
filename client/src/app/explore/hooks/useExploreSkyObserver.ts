'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  parseObserverTimeParam,
  skyObserverFromLocation,
  formatObserverPlaceLabel,
  isObserverTimePinned,
  resolveSkyTimePreset,
  type SkyObserver,
  type SkyTimePreset,
  computeSkyEphemerisBodies,
  observerTimeLabel,
  defaultSkyLocation,
  loadStoredSkyLocation,
  resolveSkyLocationFromParams,
  sameSkyLocationCoords,
  type SkyLocation,
} from '@/features/explore/public'

type StoredState = { status: 'pending' } | { status: 'ready'; loc: SkyLocation | null }

/**
 * Nơi quan sát: URL (`site`/`lat`/`lon`/`bortle`/`tz`) → lựa chọn đã lưu (localStorage) → TP.HCM.
 * Không tự xin quyền vị trí — chỉ khi người dùng bấm “Vị trí của tôi” trong bộ chọn địa điểm.
 */
export function useExploreSkyObserver(
  searchParams: URLSearchParams | { get: (k: string) => string | null },
) {
  const locKey = ['site', 'lat', 'lon', 'bortle', 'pollution', 'tz']
    .map((k) => searchParams.get(k) ?? '')
    .join('|')
  const urlLocation = useMemo(
    () => resolveSkyLocationFromParams(searchParams),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locKey],
  )

  const [stored, setStored] = useState<StoredState>({ status: 'pending' })

  useEffect(() => {
    setStored({ status: 'ready', loc: loadStoredSkyLocation() })
  }, [])

  const timePinned = useMemo(
    () => isObserverTimePinned(searchParams),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [searchParams.get('time')],
  )

  /**
   * Bầu trời quay 0,25°/phút — cập nhật vị trí sao mỗi 30 s là đủ (lệch tối đa 0,125°).
   * Trước đây mỗi 1 s → tính lại ~9k sao + đường chòm sao + nhãn mỗi giây (giật trên máy yếu).
   * Đồng hồ HUD tự chạy từng giây (ExploreSkyHudClock).
   */
  const [liveNow, setLiveNow] = useState(() => new Date())

  useEffect(() => {
    if (timePinned) return
    const tick = () => setLiveNow(new Date())
    tick()
    const id = setInterval(tick, 30_000)
    return () => clearInterval(id)
  }, [timePinned])

  const storedLoc = stored.status === 'ready' ? stored.loc : null

  /** Nơi quan sát đang dùng — giữ tên “Vị trí của tôi” nếu URL trùng tọa độ đã lưu. */
  const skyLocation = useMemo((): SkyLocation => {
    if (urlLocation) {
      if (
        storedLoc &&
        !urlLocation.siteId &&
        !storedLoc.siteId &&
        sameSkyLocationCoords(urlLocation, storedLoc)
      ) {
        return { ...urlLocation, name: storedLoc.name, source: storedLoc.source, timeZone: storedLoc.timeZone }
      }
      return urlLocation
    }
    return storedLoc ?? defaultSkyLocation()
  }, [urlLocation, storedLoc])

  const observer = useMemo((): SkyObserver => {
    const pinnedAt = timePinned ? parseObserverTimeParam(searchParams.get('time')) : null
    return skyObserverFromLocation(skyLocation, pinnedAt ?? liveNow)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.get('time'), skyLocation, timePinned, liveNow.getTime()])

  /** Sẵn sàng ghi URL — URL đã có nơi quan sát hoặc đã đọc xong localStorage. */
  const observerResolved = Boolean(urlLocation) || stored.status === 'ready'

  const locationLabel = useMemo(() => formatObserverPlaceLabel(observer), [observer])
  const timeLabels = useMemo(() => observerTimeLabel(observer), [observer])
  const ephemerisBodies = useMemo(
    () => computeSkyEphemerisBodies(observer.at),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [observer.at.getTime()],
  )

  const skyTimePreset = useMemo(
    (): SkyTimePreset => resolveSkyTimePreset(searchParams),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [searchParams.get('time'), locKey],
  )

  return {
    observer,
    skyLocation,
    locationLabel,
    timeLabels,
    ephemerisBodies,
    observerResolved,
    timePinned,
    skyTimePreset,
  }
}

export type { SkyObserver }
