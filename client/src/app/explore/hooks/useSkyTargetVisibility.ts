'use client'

import { useMemo } from 'react'
import {
  bestEveningMonths,
  computeBodyVisibility,
  computeFixedTargetVisibility,
  isSolarSystemSkyTarget,
  type SkyEphemerisBody,
  type SkyExploreTarget,
  type SkyObserver,
  type SkyTargetVisibility,
} from '@/features/explore/public'

export type SkyTargetVisibilityInfo = {
  visibility: SkyTargetVisibility
  /** Tháng ngắm đẹp buổi tối — chỉ với sao / chòm sao. */
  bestMonths: number[] | null
  raDeg: number
  decDeg: number
}

/** Tọa độ hiện tại của mục tiêu — hành tinh lấy từ ephemeris (seed RA/Dec đã cũ). */
export function skyTargetRaDec(
  targetId: string,
  target: SkyExploreTarget | null,
  ephemerisBodies: SkyEphemerisBody[],
): { raDeg: number; decDeg: number } | null {
  const eph = ephemerisBodies.find((b) => b.id === targetId)
  if (eph) return { raDeg: eph.raDeg, decDeg: eph.decDeg }
  if (target) return { raDeg: target.raDeg, decDeg: target.decDeg }
  return null
}

/**
 * Mục tiêu đang ở đâu / khi nào mọc — cập nhật theo phút (đồng hồ live tick mỗi giây).
 */
export function useSkyTargetVisibility(
  targetId: string,
  target: SkyExploreTarget | null,
  observer: SkyObserver,
  ephemerisBodies: SkyEphemerisBody[],
): SkyTargetVisibilityInfo | null {
  const minuteKey = Math.floor(observer.at.getTime() / 60_000)
  return useMemo(() => {
    const coords = skyTargetRaDec(targetId, target, ephemerisBodies)
    if (!coords) return null
    const body = isSolarSystemSkyTarget(targetId)
    const visibility = body
      ? computeBodyVisibility(targetId, coords.raDeg, coords.decDeg, observer)
      : computeFixedTargetVisibility(coords.raDeg, coords.decDeg, observer)
    const bestMonths = body ? null : bestEveningMonths(coords.raDeg, coords.decDeg, observer)
    return { visibility, bestMonths, ...coords }
    // Observer đổi mỗi giây — chỉ tính lại theo phút hoặc khi đổi nơi / mục tiêu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    targetId,
    target,
    minuteKey,
    observer.latDeg,
    observer.lonDeg,
    observer.timeZone,
    ephemerisBodies.length ? Math.floor(ephemerisBodies[0].raDeg * 10) : 0,
  ])
}
