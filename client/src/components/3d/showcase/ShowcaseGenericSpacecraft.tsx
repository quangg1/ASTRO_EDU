'use client'

/**
 * Tàu vũ trụ chưa có model GLB: vẽ một tàu thăm dò chung (thân phủ lá vàng, hai tấm pin, chảo ăng-ten)
 * thay cho quả cầu — quả cầu trắng nhìn gần trong story tour trông như lỗi.
 */
export function ShowcaseGenericSpacecraft({
  size,
  active,
  onSelect,
}: {
  /** Kích thước tổng thể (đơn vị cảnh), xấp xỉ bán kính quả cầu thay thế trước đây. */
  size: number
  active: boolean
  onSelect?: () => void
}) {
  const s = size
  return (
    <group
      scale={s}
      onClick={(e) => {
        e.stopPropagation()
        onSelect?.()
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto'
      }}
    >
      {/* Thân */}
      <mesh>
        <boxGeometry args={[0.5, 0.42, 0.42]} />
        <meshStandardMaterial color="#c9a24a" metalness={0.75} roughness={0.35} emissive={active ? '#3a2a08' : '#000000'} />
      </mesh>
      {/* Cần nối pin */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025, 0.025, 1.9, 8]} />
        <meshStandardMaterial color="#9aa3ad" metalness={0.8} roughness={0.4} />
      </mesh>
      {/* Hai tấm pin mặt trời */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.98, 0, 0]}>
          <boxGeometry args={[0.95, 0.02, 0.42]} />
          <meshStandardMaterial color="#1e3a8a" metalness={0.4} roughness={0.3} emissive="#0b1a44" emissiveIntensity={0.6} />
        </mesh>
      ))}
      {/* Chảo ăng-ten */}
      <mesh position={[0, 0.34, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.24, 0.12, 24, 1, true]} />
        <meshStandardMaterial color="#e5e7eb" metalness={0.3} roughness={0.5} side={2} />
      </mesh>
      <mesh position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.12, 6]} />
        <meshStandardMaterial color="#d1d5db" />
      </mesh>
    </group>
  )
}
