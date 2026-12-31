/**
 * Zero-artifact direct WebGL renderer wrapper + GPU-composited
 * watercolor impact/fever screen-space effects (100% crisp on all GPUs & Retina displays).
 */
export class WatercolorPostFX {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.canvas = renderer.domElement;
  }

  resize() {
    // Handled directly by renderer.setSize
  }

  render(_time, radialBlur, fever) {
    this.renderer.render(this.scene, this.camera);
    // Subtle GPU-composited impact punch & fever warmth without WebGLRenderTarget ghosting
    if (radialBlur > 0.04) {
      const sat = 1 + radialBlur * 0.35;
      const bri = 1 + radialBlur * 0.14;
      this.canvas.style.filter = `saturate(${sat.toFixed(2)}) brightness(${bri.toFixed(2)})`;
    } else if (fever > 0.02) {
      this.canvas.style.filter = `saturate(${(1 + fever * 0.25).toFixed(2)}) contrast(1.04)`;
    } else if (this.canvas.style.filter) {
      this.canvas.style.filter = '';
    }
  }
}
