import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

const WatercolorInkShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 800) },
    uTime: { value: 0 },
    uRadialBlur: { value: 0 },
    uFever: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uTime;
    uniform float uRadialBlur;
    uniform float uFever;
    varying vec2 vUv;

    float luma(vec3 c) {
      return dot(c, vec3(0.299, 0.587, 0.114));
    }

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    void main() {
      vec2 uv = vUv;
      vec2 texel = 1.0 / uResolution;

      // Base sample (+ optional dynamic radial impact zoom-blur on huge hits/finishers)
      vec3 col = texture2D(tDiffuse, uv).rgb;
      if (uRadialBlur > 0.002) {
        vec2 dir = (uv - vec2(0.5)) * uRadialBlur * 0.026;
        vec3 acc = col * 0.42;
        acc += texture2D(tDiffuse, uv - dir * 1.0).rgb * 0.24;
        acc += texture2D(tDiffuse, uv - dir * 2.0).rgb * 0.17;
        acc += texture2D(tDiffuse, uv - dir * 3.0).rgb * 0.11;
        acc += texture2D(tDiffuse, uv - dir * 4.0).rgb * 0.06;
        float rShift = texture2D(tDiffuse, uv + dir * 0.45).r;
        float bShift = texture2D(tDiffuse, uv - dir * 0.45).b;
        col = mix(acc, vec3(rShift, acc.g, bShift), 0.28);
      }

      // Clean local bright-pass glow (soft warm bloom on lanterns, sparks, sakura fever, zero ghosting!)
      vec2 bOff = texel * 3.5;
      vec3 b1 = texture2D(tDiffuse, uv + vec2( bOff.x,  bOff.y)).rgb;
      vec3 b2 = texture2D(tDiffuse, uv + vec2(-bOff.x,  bOff.y)).rgb;
      vec3 b3 = texture2D(tDiffuse, uv + vec2( bOff.x, -bOff.y)).rgb;
      vec3 b4 = texture2D(tDiffuse, uv + vec2(-bOff.x, -bOff.y)).rgb;
      vec3 avgBright = (b1 + b2 + b3 + b4) * 0.25;
      float brightMask = smoothstep(0.72, 1.0, luma(avgBright));
      col += avgBright * brightMask * 0.24;

      // Crisp Sumi-e Ink Edge Accentuation (Sobel luminance gradient)
      float tl = luma(texture2D(tDiffuse, uv + vec2(-texel.x,  texel.y)).rgb);
      float t  = luma(texture2D(tDiffuse, uv + vec2(0.0,       texel.y)).rgb);
      float tr = luma(texture2D(tDiffuse, uv + vec2( texel.x,  texel.y)).rgb);
      float l  = luma(texture2D(tDiffuse, uv + vec2(-texel.x,  0.0)).rgb);
      float r  = luma(texture2D(tDiffuse, uv + vec2( texel.x,  0.0)).rgb);
      float bl = luma(texture2D(tDiffuse, uv + vec2(-texel.x, -texel.y)).rgb);
      float b  = luma(texture2D(tDiffuse, uv + vec2(0.0,      -texel.y)).rgb);
      float br = luma(texture2D(tDiffuse, uv + vec2( texel.x, -texel.y)).rgb);

      float gx = -tl - 2.0 * l - bl + tr + 2.0 * r + br;
      float gy = -tl - 2.0 * t - tr + bl + 2.0 * b + br;
      float edge = smoothstep(0.2, 0.6, sqrt(gx * gx + gy * gy));
      col = mix(col, vec3(0.14, 0.10, 0.20), edge * 0.24);

      // Subtle organic Washi watercolor paper grain & warm parchment color grade
      float paper = (hash(floor(uv * uResolution * 0.5)) - 0.5) * 0.022;
      col += vec3(paper, paper * 0.92, paper * 0.86);
      col *= vec3(1.025, 1.0, 0.975);

      // Sakura Fever radiant rim glow
      float dist = length(uv - vec2(0.5));
      if (uFever > 0.01) {
        float rim = smoothstep(0.32, 0.78, dist) * uFever;
        col += vec3(0.36, 0.14, 0.22) * rim;
      }

      // Gentle twilight vignette
      float vig = smoothstep(0.96, 0.44, dist);
      col *= mix(0.86, 1.0, vig);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export class WatercolorPostFX {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.composer = new EffectComposer(renderer);
    this.composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.composer.setSize(window.innerWidth, window.innerHeight);

    const renderPass = new RenderPass(scene, camera);
    this.composer.addPass(renderPass);

    this.inkPass = new ShaderPass(WatercolorInkShader);
    const pr = this.composer.getPixelRatio();
    this.inkPass.uniforms.uResolution.value.set(window.innerWidth * pr, window.innerHeight * pr);
    this.composer.addPass(this.inkPass);
  }

  resize(w, h) {
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
    this.inkPass.uniforms.uResolution.value.set(w * pr, h * pr);
  }

  render(time, radialBlur, fever) {
    this.inkPass.uniforms.uTime.value = time;
    this.inkPass.uniforms.uRadialBlur.value = radialBlur;
    this.inkPass.uniforms.uFever.value = fever;
    this.composer.render();
  }
}
