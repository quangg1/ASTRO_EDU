'use client'

/**
 * Bề mặt Trái Đất thời kỳ chưa có bản đồ cổ (> 750 Ma) và Trái Đất quả cầu tuyết — vẽ bằng shader
 * (nhiễu 3D trên mặt cầu), không cần ảnh. Mỗi giai đoạn là một "công thức" trộn các lớp:
 * dung nham, vỏ bazan nứt, hố va chạm, đại dương giàu sắt, thảm vi khuẩn, đất đỏ, băng.
 * Đổi giai đoạn → các trọng số nội suy mượt, như thời gian đang trôi.
 */

import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Sphere } from '@react-three/drei'
import * as THREE from 'three'
import type { EarthStage } from '@/types'

/** Không pick mặt cầu — để lớp chấm hóa thạch nhận raycast (giống Earth.tsx). */
const noRaycast: THREE.Mesh['raycast'] = () => {}

export type EarlyEarthRecipe = {
  /** Biển dung nham (0–1). */
  lava: number
  /** Vỏ bazan tối, nứt phát sáng. */
  crust: number
  /** Mật độ hố va chạm. */
  crater: number
  /** Tỉ lệ đại dương phủ bề mặt (0 = không có nước). */
  ocean: number
  /** Thảm vi khuẩn / stromatolite ở vùng nước nông. */
  microbial: number
  /** Đất đỏ (sắt bị oxy hóa) trên lục địa. */
  redLand: number
  /** Băng: 0 = không, ~0.3 = chỏm cực, 1 = phủ toàn cầu. */
  ice: number
}

const ZERO: EarlyEarthRecipe = { lava: 0, crust: 0, crater: 0, ocean: 0, microbial: 0, redLand: 0, ice: 0 }

/** Công thức theo thời điểm (Ma). Trả null → dùng bản đồ cổ / ảnh thật. */
export function earlyEarthRecipe(timeMa: number): EarlyEarthRecipe | null {
  if (timeMa >= 4550) return { ...ZERO, crust: 1, crater: 1, lava: 0.3 } // bồi tụ: đá vụn, điểm nóng
  if (timeMa >= 4480) return { ...ZERO, lava: 1, crust: 0.25 } // sau va chạm Theia: nóng chảy gần hết
  if (timeMa >= 4300) return { ...ZERO, lava: 0.8, crust: 0.55, crater: 0.15 } // đại dương magma nguội dần
  if (timeMa >= 3950) return { ...ZERO, crust: 1, lava: 0.22, crater: 0.45, ocean: 0.35 } // vỏ đầu tiên, nước ngưng tụ
  if (timeMa >= 3850) return { ...ZERO, crust: 1, lava: 0.35, crater: 1, ocean: 0.5 } // bắn phá muộn
  if (timeMa >= 3650) return { ...ZERO, crust: 0.6, lava: 0.06, crater: 0.25, ocean: 0.88 } // đại dương đầu tiên
  if (timeMa >= 3000) return { ...ZERO, crust: 0.5, lava: 0.04, crater: 0.12, ocean: 0.86, microbial: 1 } // stromatolite
  if (timeMa > 750) return { ...ZERO, crust: 0.3, ocean: 0.74, microbial: 0.6, redLand: 1, ice: 0.32 } // Oxy hóa Lớn + băng Huron
  if (timeMa >= 635 && timeMa <= 720) return { ...ZERO, ocean: 0.7, ice: 1, crust: 0.2 } // quả cầu tuyết
  return null
}

const NOISE_GLSL = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*snoise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }
vec3 hash3(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }
/* Hố va chạm: x = khoảng cách tới tâm hố gần nhất (đã chia bán kính), y = độ tuổi/ngẫu nhiên của hố. */
vec2 craterField(vec3 p){
  vec3 i=floor(p); vec3 f=fract(p); float best=9.0; float id=0.0;
  for(int z=-1;z<=1;z++) for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec3 g=vec3(float(x),float(y),float(z)); vec3 h=hash3(i+g);
    float r=mix(0.18,0.46,h.z);
    float d=length(g+h*0.8+0.1-f)/r;
    if(d<best){best=d; id=h.y;}
  }
  return vec2(best,id);
}
`

const fragmentShader = /* glsl */ `
uniform float uLava, uCrust, uCrater, uOcean, uMicrobial, uRedLand, uIce, uTime;
uniform vec3 uLightDir;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
${NOISE_GLSL}

float craterShade(vec3 p, float scale){
  vec2 c = craterField(p*scale);
  float d = c.x;
  float bowl = 1.0 - smoothstep(0.0, 1.0, d);           // lòng hố tối
  float rim = smoothstep(0.75, 1.0, d) * (1.0 - smoothstep(1.0, 1.35, d)); // gờ sáng
  return rim*0.55 - bowl*0.45*step(0.35, c.y);           // vài ô không có hố
}

void main(){
  vec3 p = normalize(vObj);
  float t = uTime;

  // Địa hình chung + chi tiết
  float h = fbm(p*1.55 + vec3(0.0, 3.1, 0.0));
  float d2 = fbm(p*6.0 + vec3(4.0));
  float d3 = snoise(p*22.0);

  // --- Vỏ bazan ---
  vec3 basalt = mix(vec3(0.085,0.075,0.075), vec3(0.24,0.20,0.17), smoothstep(-0.5,0.6,d2));
  basalt *= 0.88 + 0.12*d3;

  // --- Dung nham: biển nóng chảy (lava) + khe nứt sáng (ridged noise, chảy chậm) ---
  vec3 flow = p*3.2 + vec3(t*0.012, -t*0.008, t*0.01);
  float ridged = 1.0 - abs(fbm(flow));
  float cracks = pow(clamp(ridged,0.0,1.0), 14.0);
  float seas = 1.0 - smoothstep(-0.25, 0.05, h + 0.35*(1.0-uLava));
  // Khe nứt phát sáng chỉ ở vài "vùng nóng" khi vỏ đã nguội; phủ khắp khi còn là biển magma.
  float hotRegion = smoothstep(0.12, 0.42, fbm(p*1.25 + vec3(11.0)));
  float crackGlow = cracks * mix(hotRegion, 1.0, smoothstep(0.5, 0.9, uLava)) * clamp(uLava*2.4, 0.0, 1.0);
  float lavaMask = clamp(uLava*1.25*seas + crackGlow, 0.0, 1.0);
  float heat = 0.5 + 0.5*snoise(flow*2.3 + t*0.03);
  vec3 lavaCol = mix(vec3(0.55,0.06,0.01), vec3(1.0,0.55,0.08), heat);
  lavaCol = mix(lavaCol, vec3(1.0,0.86,0.45), pow(heat,6.0));
  // Vỏ nguội nổi trên biển magma
  float floes = smoothstep(0.15, 0.4, fbm(flow*1.7 + 7.0)) * (1.0 - uLava*0.55);
  lavaMask *= 1.0 - floes*0.85;

  // --- Hố va chạm (2 cỡ) ---
  float crat = (craterShade(p, 5.0) + craterShade(p, 13.0)*0.6) * uCrater;

  // --- Đất & nước ---
  // fbm ~ phân bố quanh 0 (độ lệch ~0,22) → mực nước theo tỉ lệ đại dương mong muốn
  float sea = uOcean < 0.01 ? -9.0 : (uOcean - 0.5) * 0.78;
  float land = smoothstep(sea - 0.02, sea + 0.03, h);
  float hasOcean = step(0.01, uOcean);
  float depth = clamp((sea - h) * 3.6, 0.0, 1.0);
  // Đại dương thái cổ giàu sắt hòa tan → xanh lục; sau Oxy hóa Lớn chuyển dần sang xanh lam
  vec3 deep = mix(vec3(0.02,0.10,0.11), vec3(0.015,0.06,0.16), uRedLand);
  vec3 shallow = mix(vec3(0.10,0.34,0.28), vec3(0.08,0.30,0.42), uRedLand);
  vec3 water = mix(shallow, deep, smoothstep(0.0, 0.6, depth));
  // Thảm vi khuẩn ở thềm nông
  float shelf = (1.0 - smoothstep(0.0, 0.22, depth)) * uMicrobial;
  water = mix(water, vec3(0.20,0.30,0.12), shelf*0.55*(0.6+0.4*d3));

  vec3 landCol = basalt;
  vec3 redBeds = mix(vec3(0.42,0.16,0.08), vec3(0.62,0.32,0.16), smoothstep(-0.4,0.5,d2));
  landCol = mix(landCol, redBeds, uRedLand);
  landCol = mix(landCol, vec3(0.30,0.24,0.20), uMicrobial*0.25*(1.0-uRedLand));

  vec3 col = mix(landCol, water, (1.0 - land) * hasOcean);
  // Hố va chạm chỉ thấy trên đất (đáy biển bị nước che)
  col += crat * land * vec3(0.9,0.85,0.8) * 0.4;

  // --- Băng ---
  float lat = abs(p.y);
  float capEdge = 1.0 - uIce*1.05 + 0.08*d2;
  float iceMask = uIce >= 0.99 ? 1.0 : smoothstep(capEdge, capEdge + 0.06, lat);
  vec3 iceCol = mix(vec3(0.78,0.86,0.93), vec3(0.97,0.98,1.0), smoothstep(-0.3,0.5,d2));
  float iceCracks = pow(clamp(1.0 - abs(fbm(p*7.0)), 0.0, 1.0), 18.0);
  iceCol = mix(iceCol, vec3(0.45,0.62,0.78), iceCracks*0.7);
  iceCol = mix(iceCol, landCol*1.4, uIce*0.12*land*smoothstep(0.2,0.6,d2)); // đỉnh núi lộ ra
  col = mix(col, iceCol, iceMask);

  // --- Ánh sáng ---
  vec3 n = normalize(vNormalW);
  float ndl = max(dot(n, normalize(uLightDir)), 0.0);
  float wrap = max(dot(n, normalize(uLightDir))*0.5+0.5, 0.0);
  vec3 lit = col * (0.16 + 1.05*ndl + 0.12*wrap);
  // Ánh phản chiếu trên mặt nước / băng
  vec3 hv = normalize(normalize(uLightDir) + normalize(vViewW));
  float wet = max((1.0 - land) * hasOcean, iceMask*0.6) * (1.0 - lavaMask);
  lit += vec3(1.0,0.95,0.85) * pow(max(dot(n,hv),0.0), 60.0) * 0.55 * wet * ndl;

  // Dung nham tự phát sáng — thấy cả ở mặt đêm
  vec3 outCol = mix(lit, lavaCol * (1.25 + 0.6*heat), lavaMask * (1.0 - iceMask));
  gl_FragColor = vec4(outCol, 1.0);
  #include <colorspace_fragment>
}
`

const vertexShader = /* glsl */ `
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
void main(){
  vObj = position;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vViewW = cameraPosition - wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

const KEYS: Array<keyof EarlyEarthRecipe> = ['lava', 'crust', 'crater', 'ocean', 'microbial', 'redLand', 'ice']
const UNIFORM: Record<keyof EarlyEarthRecipe, string> = {
  lava: 'uLava',
  crust: 'uCrust',
  crater: 'uCrater',
  ocean: 'uOcean',
  microbial: 'uMicrobial',
  redLand: 'uRedLand',
  ice: 'uIce',
}

export const EarlyEarthSurface = React.forwardRef<THREE.Mesh, { stage: EarthStage; recipe: EarlyEarthRecipe }>(
  function EarlyEarthSurface({ recipe }, ref) {
    const uniforms = useMemo(
      () => ({
        uLava: { value: recipe.lava },
        uCrust: { value: recipe.crust },
        uCrater: { value: recipe.crater },
        uOcean: { value: recipe.ocean },
        uMicrobial: { value: recipe.microbial },
        uRedLand: { value: recipe.redLand },
        uIce: { value: recipe.ice },
        uTime: { value: 0 },
        // Cùng hướng với directionalLight của cảnh Trái Đất (100, 50, 100)
        uLightDir: { value: new THREE.Vector3(100, 50, 100).normalize() },
      }),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [],
    )
    const target = useRef(recipe)
    target.current = recipe

    const material = useMemo(
      () => new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader }),
      [uniforms],
    )

    useFrame((_, delta) => {
      uniforms.uTime.value += delta
      const k = Math.min(1, delta * 1.6)
      for (const key of KEYS) {
        const u = uniforms[UNIFORM[key] as keyof typeof uniforms] as { value: number }
        u.value += (target.current[key] - u.value) * k
      }
    })

    return (
      <Sphere ref={ref} args={[5, 160, 160]} raycast={noRaycast} material={material} />
    )
  },
)
