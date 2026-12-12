'use client'

import { useMemo, useRef, useLayoutEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { SKY_SHADER_GLSL1 } from './skyLayers'
import { useStereographicUniforms } from './StereographicContext'
import { STEREO_PROJECT_FN, STEREO_UNIFORMS } from './stereographicGlsl'

type Props = {
  geometry: THREE.BufferGeometry
  color: string | number
  opacity?: number
  renderOrder?: number
}

export function StereographicLineSegments({
  geometry,
  color,
  opacity = 0.35,
  renderOrder = 6,
}: Props) {
  const matRef = useRef<THREE.ShaderMaterial>(null)
  const stereo = useStereographicUniforms()

  // Bộ uniform cố định suốt vòng đời material: three.js giữ tham chiếu bộ cũ khi đổi object
  // → nếu tạo mới theo opacity, góc nhìn bị "đóng băng" (đường lệch khỏi bầu trời).
  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uViewFromWorld: { value: new THREE.Matrix3() },
      uTanHalfFov: { value: 1 },
      uMaxTheta: { value: Math.PI },
      uAspect: { value: 1 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  // Mỗi đỉnh biết đầu kia của đoạn → cả hai đỉnh cùng quyết định ẩn/hiện.
  // (Trước đây một đầu ngoài vùng chiếu bị đẩy ra xa, GPU vẫn vẽ một nửa đoạn → vệt thẳng lạ ở mép màn hình.)
  useLayoutEffect(() => {
    const pos = geometry.getAttribute('position') as THREE.BufferAttribute | undefined
    if (!pos || geometry.getAttribute('aOther')) return
    const src = pos.array as ArrayLike<number>
    const other = new Float32Array(src.length)
    for (let i = 0; i + 5 < src.length; i += 6) {
      other[i] = src[i + 3]
      other[i + 1] = src[i + 4]
      other[i + 2] = src[i + 5]
      other[i + 3] = src[i]
      other[i + 4] = src[i + 1]
      other[i + 5] = src[i + 2]
    }
    geometry.setAttribute('aOther', new THREE.BufferAttribute(other, 3))
  }, [geometry])

  const vertexShader = useMemo(
    () => /* glsl */ `
      ${STEREO_UNIFORMS}
      ${STEREO_PROJECT_FN}
      attribute vec3 aOther;
      void main() {
        vec2 ndc = stereographicNdc(position);
        vec2 ndcOther = stereographicNdc(aOther);
        bool hide = !stereographicVisible(ndc) || !stereographicVisible(ndcOther)
          || distance(ndc, ndcOther) > 0.6;
        // Cả đoạn đặt hẳn ra ngoài khung (cùng một điểm) → bị cắt trọn, không còn vệt.
        gl_Position = hide ? vec4(4.0, 4.0, 0.0, 1.0) : vec4(ndc, 0.0, 1.0);
      }
    `,
    [],
  )

  useFrame(() => {
    const mat = matRef.current
    if (!mat) return
    ;(mat.uniforms.uColor.value as THREE.Color).set(color)
    mat.uniforms.uOpacity.value = opacity
    mat.uniforms.uViewFromWorld.value.copy(stereo.viewFromWorld)
    mat.uniforms.uTanHalfFov.value = stereo.tanHalfFov
    mat.uniforms.uMaxTheta.value = stereo.maxTheta
    mat.uniforms.uAspect.value = stereo.aspect
  })

  return (
    <lineSegments geometry={geometry} renderOrder={renderOrder} frustumCulled={false}>
      <shaderMaterial
        ref={matRef}
        {...SKY_SHADER_GLSL1}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        depthTest={false}
        vertexShader={vertexShader}
        fragmentShader={/* glsl */ `
          uniform vec3 uColor;
          uniform float uOpacity;
          void main() {
            gl_FragColor = vec4(uColor, uOpacity);
          }
        `}
      />
    </lineSegments>
  )
}
