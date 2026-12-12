/**
 * Vị trí màn hình (px trong canvas) của các thiên thể chính đang có nhãn — cập nhật mỗi khung bởi
 * ShowcaseEntityLayer. Lớp tiểu hành tinh dùng để nhường lượt bấm cho hành tinh / vệ tinh gần đó.
 */
let points: ReadonlyArray<{ x: number; y: number }> = []

export function setMajorBodyScreenPoints(next: ReadonlyArray<{ x: number; y: number }>): void {
  points = next
}

/** Có thiên thể chính nào trong bán kính `radiusPx` quanh (x, y) không. */
export function isNearMajorBody(x: number, y: number, radiusPx = 28): boolean {
  const r2 = radiusPx * radiusPx
  return points.some((p) => (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) <= r2)
}
