import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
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

      // Dynamic Radial Impact Zoom-Blur (for huge hits, part breaks, purple finishers!)
      vec3 col = texture2D(tDiffuse, uv).rgb;
      if (uRadialBlur > 0.002) {
        vec2 dir = (uv - vec2(0.5)) * uRadialBlur * 0.032;
        vec3 acc = col * 0.4;
        acc += texture2D(tDiffuse, uv - dir * 1.0).rgb * 0.24;
        acc += texture2D(tDiffuse, uv - dir * 2.0).rgb * 0.18;
        acc += texture2D(tDiffuse, uv - dir * 3.0).rgb * 0.12;
        acc += texture2D(tDiffuse, uv - dir * 4.0).rgb * 0.06;
        // Subtle chromatic impact edge split
        float rShift = texture2D(tDiffuse, uv + dir * 0.6).r;
        float bShift = texture2D(tDiffuse, uv - dir * 0.6).b;
        col = mix(acc, vec3(rShift, acc.g, bShift), 0.35);
      }

      // Subtle Sumi-e Ink Edge Accentuation (Sobel luminance gradient)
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
      float edge = smoothstep(0.18, 0.58, sqrt(gx * gx + gy * gy));
      col = mix(col, vec3(0.13, 0.10, 0.19), edge * 0.28);

      // Subtle organic Washi watercolor paper grain & warm pigment grading
      float paper = (hash(floor(uv * uResolution * 0.5)) - 0.5) * 0.026;
      col += vec3(paper, paper * 0.92, paper * 0.85);
      col *= vec3(1.03, 1.0, 0.97); // Warm ivory-parchment tint

      // Sakura Fever radiant rim glow
      float dist = length(uv - vec2(0.5));
      if (uFever > 0.01) {
        float rim = smoothstep(0.32, 0.78, dist) * uFever;
        col += vec3(0.36, 0.14, 0.22) * rim;
      }

      // Soft twilight vignette
      float vig = smoothstep(0.95, 0.42, dist);
      col *= mix(0.84, 1.0, vig);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export class WatercolorPostFX {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.composer = new EffectComposer(renderer);

    const renderPass = new RenderPass(scene, camera);
    this.composer.addPass(renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.26, // gentle luminous bloom on lanterns, sakura fever, lightning & impact sparks
      0.55,
      0.78
    );
    this.composer.addPass(this.bloomPass);

    this.inkPass = new ShaderPass(WatercolorInkShader);
    this.inkPass.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
    this.composer.addPass(this.inkPass);
  }

  resize(w, h) {
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
    this.inkPass.uniforms.uResolution.value.set(w, h);
  }

  render(time, radialBlur, fever) {
    this.inkPass.uniforms.uTime.value = time;
    this.inkPass.uniforms.uRadialBlur.value = radialBlur;
    this.inkPass.uniforms.uFever.value = fever;
    this.composer.render();
  }
}
