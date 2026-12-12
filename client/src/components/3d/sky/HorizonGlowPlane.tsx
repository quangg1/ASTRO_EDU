'use client'

import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { SunSkyState } from '@/features/explore/lib/skyAstronomy'
import { SKY_RENDER_ORDER, SKY_SHADER_GLSL1 } from './skyLayers'
import { useStereoScreenUniforms } from './useStereoScreenUniforms'
import {
  STEREO_INVERSE_FN,
  STEREO_SCREEN_VERTEX,
  STEREO_UNIFORMS,
} from './stereographicGlsl'

type Props = { sun: SunSkyState }

/** Ô nhiễm sáng + mép chân trời mềm (giữa sky gradient và panorama). */
export function HorizonGlowPlane({ sun }: Props) {
  const sunUniforms = useMemo(
    () => ({
      uDay: { value: sun.dayFactor },
    }),
    [sun.dayFactor],
  )
  const uniforms = useStereoScreenUniforms(sunUniforms)

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        ...SKY_SHADER_GLSL1,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        uniforms,
        vertexShader: /* glsl */ `
          ${STEREO_UNIFORMS}
          ${STEREO_SCREEN_VERTEX}
        `,
        fragmentShader: /* glsl */ `
          ${STEREO_UNIFORMS}
          ${STEREO_INVERSE_FN}
          uniform float uDay;
          varying vec2 vNdc;

          void main() {

            vec3 w = worldDirFromNdc(vNdc);
            float alt = asin(clamp(w.y, -1.0, 1.0));
            if (alt > 0.35) discard;
            if (alt < -0.12) discard;

            float haze = smoothstep(0.28, -0.04, alt) * smoothstep(-0.55, -0.1, alt);
            // Ánh trời đêm (airglow) sát chân trời: xanh lam → hơi lục, để thấy rõ đường chân trời và dáng núi.
            vec3 lp = vec3(0.16, 0.22, 0.34);
            vec3 airglow = vec3(0.18, 0.30, 0.26);
            vec3 col = mix(lp, airglow, smoothstep(0.10, -0.02, alt) * 0.55);
            // Đều theo phương vị — trước đây có thêm "rim" chỉ trong vòng r < 0,88 quanh tâm màn hình,
            // trên màn hình rộng thành một hình chữ nhật sáng có cạnh thẳng đứng ở chân trời.
            float a = haze * 0.62 * discEdgeFade(vNdc) * (1.0 - uDay * 0.88);
            gl_FragColor = vec4(col * a, a);
          }
        `,
      }),
    [uniforms],
  )

  useFrame(() => {
    uniforms.uDay.value = sun.dayFactor
  })

  return (
    <mesh
      renderOrder={SKY_RENDER_ORDER.horizonGlow}
      frustumCulled={false}
      material={material}
    >
      <planeGeometry args={[2, 2]} />
    </mesh>
  )
}
