'use client'

import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { SKY_RENDER_ORDER, SKY_SHADER_GLSL1 } from './skyLayers'
import { nightSkyVisibility, type SunSkyState } from '@/features/explore/lib/skyAstronomy'
import type { SkyLandscapePackConfig } from '@/features/explore/lib/skyLandscapePack'
import type { SkyViewState } from './skyViewState'
import { effectiveLandscapeOpacity } from './skyViewState'
import { useStereoScreenUniforms } from './useStereoScreenUniforms'
import {
  STEREO_INVERSE_FN,
  STEREO_SCREEN_VERTEX,
  STEREO_UNIFORMS,
} from './stereographicGlsl'

type Props = {
  texture: THREE.Texture
  pack: SkyLandscapePackConfig
  view: SkyViewState
  sun: SunSkyState
  /** Ghim chòm — landscape mờ hơn để thấy phần chòm dưới chân trời. */
  constellationActive?: boolean
  /** 0–1: ánh trăng chiếu xuống mặt đất (pha × độ cao Trăng). */
  moonLight?: number
}

/** Panorama alt-az: đục khi nhìn ngang/lên; nhìn xuống thì mờ dần tới trong suốt, lộ bầu trời dưới chân. */
export function LandscapePlane({ texture, pack, view, sun, constellationActive = false, moonLight = 0 }: Props) {
  const { gl } = useThree()
  const azRot = (pack.angleRotateZDeg * Math.PI) / 180
  const uniforms = useStereoScreenUniforms({
    uMap: { value: texture },
    uDim: { value: pack.brightness },
    uAzRot: { value: azRot },
    uGroundOpacity: { value: 1 },
    uDay: { value: sun.dayFactor },
    uNightVis: { value: nightSkyVisibility(sun) },
    uMoon: { value: moonLight },
  })

  useEffect(() => {
    const max = gl.capabilities.getMaxAnisotropy?.() ?? 1
    texture.anisotropy = Math.min(16, max)
  }, [gl, texture])

  useFrame(() => {
    uniforms.uGroundOpacity.value = effectiveLandscapeOpacity(view, constellationActive)
    uniforms.uDay.value = sun.dayFactor
    uniforms.uNightVis.value = nightSkyVisibility(sun)
    uniforms.uMoon.value = moonLight
  })

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        ...SKY_SHADER_GLSL1,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        toneMapped: false,
        uniforms,
        vertexShader: /* glsl */ `
          ${STEREO_UNIFORMS}
          ${STEREO_SCREEN_VERTEX}
        `,
        fragmentShader: /* glsl */ `
          ${STEREO_UNIFORMS}
          ${STEREO_INVERSE_FN}
          uniform sampler2D uMap;
          uniform float uDim;
          uniform float uAzRot;
          uniform float uGroundOpacity;
          uniform float uDay;
          uniform float uNightVis;
          uniform float uMoon;
          varying vec2 vNdc;
          const float PI = 3.14159265359;

          void main() {
            float r = stereoRadius(vNdc);

            vec3 w = worldDirFromNdc(vNdc);
            float alt = asin(clamp(w.y, -1.0, 1.0));
            // Phần trời của ảnh đã trong suốt (alpha) — để alpha quyết định, không xén theo độ cao.
            // Xén cứng ở ~0,7° trước đây cắt phẳng ngọn cây/nhà (ảnh phố có vật cao tới ~34°).
            if (alt > 1.05) discard;

            float az = atan(w.x, -w.z);
            float u = fract(az / (2.0 * PI) + 0.5 + uAzRot / (2.0 * PI));
            float v = 0.5 + alt / PI;

            vec4 tex = texture2D(uMap, vec2(u, v));
            // Nhà, cây, núi phía trên chân trời là vật cản thật — luôn gần như đục (che sao như ngoài trời).
            // Chỉ phần đất dưới chân trời mới mờ đi khi nhìn xuống / khi đang xem chòm sao dưới chân trời.
            float aboveOp = max(uGroundOpacity, 0.92);
            float groundOp = mix(uGroundOpacity, aboveOp, smoothstep(-0.002, 0.012, alt));
            float alpha = tex.a * discEdgeFade(vNdc) * groundOp;
            // Dưới chân trời luôn còn một lớp màu đất rất nhẹ — biết mình đang "nhìn xuyên đất".
            float below = 1.0 - smoothstep(-0.004, 0.006, alt);
            // "Kính màu đất": đậm sát chân trời, nhạt dần về thiên để; thêm dải sương mỏng ở chân trời.
            float depth = smoothstep(0.0, 1.25, -alt);
            float glass = mix(0.30, 0.07, depth);
            float haze = exp(-pow(alt / 0.05, 2.0)) * 0.22;
            float tintA = (below * glass + haze) * (1.0 - uGroundOpacity);
            if (alpha + tintA < 0.003) discard;
            float dim = 0.5 + 0.5 * uGroundOpacity;
            // Đêm: mắt đã quen bóng tối — vẫn thấy dáng núi, cây; trăng càng tròn càng sáng.
            // Ban ngày: tổng hệ số ~1,1 (trước ~1,8 + nâng 0,14 → nước, trời phản chiếu cháy thành xanh lơ/trắng).
            float dayBoost = mix(0.95 + 1.6 * uMoon, 1.1 / max(uDim, 0.3), uDay);
            float dayLift = mix(0.0, 0.03, uDay);
            vec3 rgb = tex.rgb * uDim * dim * dayBoost + vec3(dayLift);
            // Nén vùng sáng nhưng giữ sắc màu: không để một kênh chạm trần làm lệch màu.
            float peak = max(max(rgb.r, rgb.g), rgb.b);
            rgb *= peak > 0.9 ? (0.9 + 0.1 * (1.0 - exp(-(peak - 0.9) * 4.0))) / peak : 1.0;
            rgb = mix(rgb, pow(max(rgb, vec3(0.0)), vec3(0.82)), uDay * 0.65);
            // Đêm: ánh xanh lạnh (thị giác ban đêm) thay vì tắt màu; không bao giờ đen kịt.
            rgb *= mix(vec3(0.62, 0.70, 0.95), vec3(1.04, 1.06, 1.1), uDay);
            rgb += vec3(0.020, 0.026, 0.045) * (1.0 - uDay);
            // Nâng vùng tối (gamma) để cỏ, đá, cây còn chi tiết dưới bầu trời sao.
            rgb = mix(rgb, pow(max(rgb, vec3(0.0)), vec3(0.7)) * 0.92, 1.0 - uDay);
            vec3 earth = mix(vec3(0.17, 0.15, 0.17), vec3(0.40, 0.31, 0.22), uDay);
            vec3 fog = mix(vec3(0.30, 0.26, 0.34), vec3(0.75, 0.80, 0.88), uDay);
            float fogMix = clamp(haze / max(tintA / max(1.0 - uGroundOpacity, 1e-3), 1e-3), 0.0, 1.0);
            vec3 tint = mix(earth, fog, fogMix);
            float outA = alpha + tintA * (1.0 - alpha);
            vec3 outRgb = (rgb * alpha + tint * tintA * (1.0 - alpha)) / max(outA, 1e-4);
            gl_FragColor = vec4(outRgb, outA);
          }
        `,
      }),
    [texture, pack.brightness, azRot, uniforms],
  )

  return (
    <mesh renderOrder={SKY_RENDER_ORDER.landscape} frustumCulled={false} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  )
}
