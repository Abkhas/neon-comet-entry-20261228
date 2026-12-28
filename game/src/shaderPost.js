// One WebGL fragment post-pass over the 2D depth-stack scene:
// teal/magenta split-tone + vignette + godray glow from the comet (focal light).
// HUD is a separate canvas ABOVE this pass, so text stays crisp.
// Fallback: if WebGL is unavailable, the scene is blitted with a baked
// gradient + radial vignette instead — same composition, no crash.
const VERT = `attribute vec2 p; varying vec2 v; void main(){ v=p*0.5+0.5; gl_Position=vec4(p,0.,1.); }`;
const FRAG = `
precision mediump float; varying vec2 v; uniform sampler2D tex;
uniform vec2 focal; uniform float time;
void main(){
  vec2 uv = vec2(v.x, 1.0 - v.y);
  vec3 c = texture2D(tex, uv).rgb;
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  // Split-tone: cool teal shadows, warm magenta highlights.
  c = mix(c, c * vec3(0.82, 1.08, 1.18), (1.0 - lum) * 0.45);
  c = mix(c, c * vec3(1.14, 0.92, 1.10), lum * 0.38);
  // Godray-ish radial glow + streaks from the comet focal point.
  vec2 d = uv - focal; float dist = length(d * vec2(1.6, 1.0));
  float glow = exp(-dist * 3.4) * 0.42;
  float rays = pow(abs(sin(atan(d.y, d.x) * 7.0 + time * 0.6)), 6.0) * exp(-dist * 2.6) * 0.16;
  c += vec3(1.0, 0.55, 0.18) * (glow + rays);
  // Polish11 (gate14 fix 1): exposure lift + gentler vignette so the
  // play/late/end thumbs read bright, not cramped-dark, at 256px.
  // Polish14 (gate17 fixes 1+3): saturation + exposure push so play/
  // late thumbs and the cover title/cat read glossy, not soft.
  c = mix(vec3(lum), c, 1.14);
  c = c * 1.16 + vec3(0.035, 0.03, 0.045);
  float vig = smoothstep(1.25, 0.42, length((uv - 0.5) * vec2(1.25, 1.5)));
  c *= mix(0.80, 1.0, vig);
  gl_FragColor = vec4(c, 1.0);
}`;

export class ShaderPost {
  constructor(canvas, sceneCanvas) {
    this.canvas = canvas; this.scene = sceneCanvas; this.ok = false;
    try {
      const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true });
      if (!gl) return;
      const sh = (type, src) => {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
      };
      const prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      this.tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.gl = gl; this.prog = prog; this.ok = true;
    } catch { this.ok = false; }
  }
  present(focalX, focalY, t) {
    const { canvas, scene } = this;
    if (!this.ok) { // 2D fallback: blit + baked vignette/gradient
      const ctx = canvas.getContext('2d');
      ctx.drawImage(scene, 0, 0);
      const vg = ctx.createRadialGradient(512, 300, 240, 512, 320, 760);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,0,18,.34)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, 1024, 640);
      const glow = ctx.createRadialGradient(focalX, focalY, 4, focalX, focalY, 300);
      glow.addColorStop(0, 'rgba(255,150,50,.30)'); glow.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, 1024, 640);
      return;
    }
    const gl = this.gl;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene);
    gl.uniform2f(gl.getUniformLocation(this.prog, 'focal'), focalX / 1024, focalY / 640);
    gl.uniform1f(gl.getUniformLocation(this.prog, 'time'), t);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
