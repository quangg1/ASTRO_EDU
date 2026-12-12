import type * as THREE from 'three'

/**
 * Bản đồ NASA của các vệ tinh Sao Thiên Vương chỉ có bán cầu nam (Voyager 2 bay qua một lần năm 1986);
 * phần chưa chụp tô đen tuyền → trên nền vũ trụ trông như quả cầu bị khuyết.
 * Lấp vùng không có dữ liệu: lấy vùng đã chụp ở bán cầu đối diện (lật Bắc–Nam, xoay nửa vòng),
 * còn trống nữa thì tô màu nền của chính thiên thể kèm nhiễu nhẹ.
 */
export const NO_DATA_FILL_BY_ENTITY: Record<string, string> = {
  'moon-ariel': '#8f8f8c',
  'moon-umbriel': '#5f5f5d',
  'moon-titania': '#868380',
  'moon-oberon': '#76716c',
}

export function noDataFillColor(entityId: string, texturePath: string | undefined, remoteTexture: string | undefined): string | null {
  // Chỉ bản đồ NASA cục bộ; ảnh Studio đã được lấp sẵn khi soạn.
  if (String(remoteTexture || '').trim()) return null
  if (!String(texturePath || '').includes('/textures/nasa/')) return null
  return NO_DATA_FILL_BY_ENTITY[entityId] ?? null
}

/** Gắn vào material (MeshPhong/Standard có map + emissiveMap cùng ảnh). */
export function applyNoDataMapFill(material: THREE.Material, fillHex: string, threeColor: typeof THREE.Color): void {
  const fill = new threeColor(fillHex)
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNoDataFill = { value: fill }
    const fn = /* glsl */ `
uniform vec3 uNoDataFill;
float ndHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ndNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(ndHash(i), ndHash(i + vec2(1.0, 0.0)), f.x), mix(ndHash(i + vec2(0.0, 1.0)), ndHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec4 sampleFilled(sampler2D tex, vec2 uv) {
  vec4 c = texture2D(tex, uv);
  float lum = dot(c.rgb, vec3(0.299, 0.587, 0.114));
  vec4 alt = texture2D(tex, vec2(fract(uv.x + 0.5), 1.0 - uv.y));
  float altLum = dot(alt.rgb, vec3(0.299, 0.587, 0.114));
  float n = ndNoise(uv * vec2(36.0, 18.0)) * 0.6 + ndNoise(uv * vec2(110.0, 55.0)) * 0.4;
  // Màu nền = trung bình vùng đã chụp của chính bản đồ (cùng hệ màu với ảnh) — không lệch sáng/tối.
  vec3 acc = vec3(0.0);
  float cnt = 0.0;
  for (int k = 0; k < 8; k++) {
    vec4 s = texture2D(tex, vec2((float(k) + 0.5) / 8.0, 0.14));
    float sl = dot(s.rgb, vec3(0.299, 0.587, 0.114));
    float w = step(0.14, sl);
    acc += s.rgb * w;
    cnt += w;
  }
  vec3 avg = cnt > 0.5 ? acc / cnt : uNoDataFill;
  vec3 base = avg * (0.8 + 0.4 * n);
  // Ngưỡng rộng: rìa vùng đen trong ảnh bị nén/khử răng cưa thành xám tối → trước đây thành viền tối.
  vec3 filled = mix(base, alt.rgb, smoothstep(0.1, 0.18, altLum));
  return vec4(mix(filled, c.rgb, smoothstep(0.1, 0.18, lum)), 1.0);
}
`
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${fn}`)
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP\n  vec4 sampledDiffuseColor = sampleFilled(map, vMapUv);\n  diffuseColor *= sampledDiffuseColor;\n#endif`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#ifdef USE_EMISSIVEMAP\n  totalEmissiveRadiance *= sampleFilled(emissiveMap, vEmissiveMapUv).rgb;\n#endif`,
      )
  }
  material.customProgramCacheKey = () => `nodata-fill:${fillHex}`
  material.needsUpdate = true
}
