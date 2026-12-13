// Warp · Live Ink, Paper Shaders 0.0.84 (Apache 2.0, see assets/live-ink/{NOTICE,LICENSE}).
// https://21st.dev/@paper-design/components/warp-live-ink
// Custom projection, royal palette, contrast, pointer dynamics and render loop.
const vertex = `#version 300 es
precision highp float;
out vec2 v_patternUV;
out vec2 st;
void main(){
 vec2 p=vec2(float(gl_VertexID==1)*2.,float(gl_VertexID==2)*2.);
 st=p;
 v_patternUV=p-0.5;
 gl_Position=vec4(2.*p-1.,0.,1.);
}`;
const fragment = `#version 300 es
// Royal blue study, adapted from Paper Shaders Warp (Apache 2.0).
// Modified coordinates, touch / pointer displacement, contrast and colour grading.
precision highp float;
in vec2 st;
uniform float aspect, scale, rotation;
uniform vec2 offset;
uniform vec3 pointer;

uniform float u_time;

uniform sampler2D u_noiseTexture;

uniform vec4 u_colors[10];
uniform float u_colorsCount;
uniform float u_proportion;
uniform float u_softness;
uniform float u_shape;
uniform float u_shapeScale;
uniform float u_distortion;
uniform float u_swirl;
uniform float u_swirlIterations;

in vec2 v_patternUV;

out vec4 fragColor;


#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846


vec2 rotate(vec2 uv, float th) {
  return mat2(cos(th), sin(th), -sin(th), cos(th)) * uv;
}

float randomG(vec2 p) {
  vec2 uv = floor(p) / 100. + .5;
  return texture(u_noiseTexture, fract(uv)).g;
}
float valueNoise(vec2 st) {
  vec2 i = floor(st);
  vec2 f = fract(st);
  float a = randomG(i);
  float b = randomG(i + vec2(1.0, 0.0));
  float c = randomG(i + vec2(0.0, 1.0));
  float d = randomG(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  float x1 = mix(a, b, u.x);
  float x2 = mix(c, d, u.x);
  return mix(x1, x2, u.y);
}


void main() {
  vec2 dim = vec2(aspect,1.);
  vec2 uv = v_patternUV;
  vec2 d = (st-pointer.xy)*dim;
  float strength = pointer.z*exp(-5.6*dot(d,d));
  vec2 wave = vec2(-d.y,d.x);
  uv += strength * (wave*.77 - d*.32)/dim;
  uv += (pointer.xy-.5)*pointer.z*.075;
  uv = (uv+offset)*dim*6.1/scale;
  float a = rotation*.01745329252;
  uv = mat2(cos(a),sin(a),-sin(a),cos(a))*uv;
  uv *= .5;

  const float firstFrameOffset = 118.;
  float t = 0.0625 * (u_time + firstFrameOffset);

  float n1 = valueNoise(uv * 1. + t);
  float n2 = valueNoise(uv * 2. - t);
  float angle = n1 * TWO_PI;
  uv.x += 4. * u_distortion * n2 * cos(angle);
  uv.y += 4. * u_distortion * n2 * sin(angle);

  float swirl = u_swirl;
  for (int i = 1; i <= 20; i++) {
    if (i >= int(u_swirlIterations)) break;
    float iFloat = float(i);
    uv.x += swirl / iFloat * cos(t + iFloat * 1.5 * uv.y);
    uv.y += swirl / iFloat * cos(t + iFloat * 1. * uv.x);
  }

  float proportion = u_proportion;

  float shape = 0.;
  if (u_shape < .5) {
    vec2 checksShape_uv = uv * (.5 + 3.5 * u_shapeScale);
    shape = .5 + .5 * sin(checksShape_uv.x) * cos(checksShape_uv.y);
    shape += .48 * sign(proportion - .5) * pow(abs(proportion - .5), .5);
  } else if (u_shape < 1.5) {
    vec2 stripesShape_uv = uv * (2. * u_shapeScale);
    float f = fract(stripesShape_uv.y);
    shape = smoothstep(.0, .55, f) * (1.0 - smoothstep(.45, 1., f));
    shape += .48 * sign(proportion - .5) * pow(abs(proportion - .5), .5);
  } else {
    float shapeScaling = 5. * (1. - u_shapeScale);
    float e0 = 0.45 - shapeScaling;
    float e1 = 0.55 + shapeScaling;
    shape = smoothstep(min(e0, e1), max(e0, e1), 1.0 - uv.y + 0.3 * (proportion - 0.5));
  }

  float mixer = shape * (u_colorsCount - 1.);
  vec4 gradient = u_colors[0];
  gradient.rgb *= gradient.a;
  float aa = fwidth(shape);
  for (int i = 1; i < 10; i++) {
    if (i >= int(u_colorsCount)) break;
    float m = clamp(mixer - float(i - 1), 0.0, 1.0);

    float localMixerStart = floor(m);
    float softness = .5 * u_softness + fwidth(m);
    float smoothed = smoothstep(max(0., .5 - softness - aa), min(1., .5 + softness + aa), m - localMixerStart);
    float stepped = localMixerStart + smoothed;

    m = mix(stepped, m, u_softness);

    vec4 c = u_colors[i];
    c.rgb *= c.a;
    gradient = mix(gradient, c, m);
  }

  vec3 color = gradient.rgb;
  float opacity = gradient.a;


  color += 1. / 256. * (fract(sin(dot(.014 * gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453123) - .5);


  color += vec3(.015,.047,.135)*strength;
  float fall = 1.0 - .81*(1.-smoothstep(.10,.61,st.y));
  float shade = 1.0 - .61*exp(-5.0*dot(vec2(st.x,st.y-1.),vec2(st.x,st.y-1.)));
  color = mix(vec3(.007,.011,.029),color,fall*shade);
  fragColor = vec4(color, opacity);
}`;
const cfg = {
  "scale": 1.65,
  "rotation": 44,
  "offset": [
    0,
    -0.3
  ],
  "time": 81.5,
  "speed": 1.16,
  "colors": [
    "02030e",
    "030b35",
    "0b279e",
    "244cff",
    "5884ff",
    "a5cfff"
  ],
  "proportion": 0.41,
  "softness": 0.78,
  "distortion": 0.25,
  "swirl": 0.8,
  "swirlIterations": 8,
  "shapeScale": 0.28,
  "shape": 0
};

// A software renderer would run every fragment on the CPU. Keep the same
// first frame and use compositor-only movement on those devices.
function startLightScene(container, reduced) {
  const backdrop = document.createElement('div');
  backdrop.className = 'ink-light';
  container.append(backdrop);
  const layer = backdrop.style;
  let visible = false;
  function sync() {
    backdrop.hidden = reduced.matches;
    layer.animationPlayState = visible && !document.hidden ? 'running' : 'paused';
  }
  function point(e) {
    if (!visible || reduced.matches) return;
    const x = (e.clientX / innerWidth - .5) * 4;
    const y = (e.clientY / innerHeight - .5) * 4;
    layer.transform = 'translate3d(' + x + '%, ' + y + '%, 0)';
  }
  function release() { layer.transform = ''; }
  const opts = {passive:true};
  window.addEventListener('pointermove', point, opts);
  window.addEventListener('pointerdown', point, opts);
  window.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') release(); }, opts);
  window.addEventListener('pointercancel', release, opts);
  document.documentElement.addEventListener('pointerleave', release);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(container);
}

export async function startScene(containerId) {
  const container = document.getElementById(containerId);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!container || reduced.matches) return;
  if (!window.WebGL2RenderingContext) return startLightScene(container, reduced);
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {
    antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true
  });
  if (!gl) return startLightScene(container, reduced);
  // Some platforms still grant a CPU-only context with the caveat flag set.
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  if (/swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render/i.test(renderer)) {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return startLightScene(container, reduced);
  }
  const noise = new Image();
  noise.src = 'assets/live-ink/noise.png';
  await noise.decode();
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  while (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
    await new Promise(requestAnimationFrame);
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniform = name => gl.getUniformLocation(program, name);
  for (const key of ['shape','shapeScale','swirl','swirlIterations','softness','distortion','proportion']) {
    gl.uniform1f(uniform('u_' + key), cfg[key]);
  }
  for (const key of ['rotation','scale']) gl.uniform1f(uniform(key), cfg[key]);
  gl.uniform2fv(uniform('offset'), cfg.offset);
  gl.uniform1f(uniform('u_colorsCount'), cfg.colors.length);
  gl.uniform4fv(uniform('u_colors[0]'), cfg.colors.flatMap(hex => [...hex.match(/../g).map(n => parseInt(n,16)/255), 1]));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, noise);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  const clock = uniform('u_time'), pointer = uniform('pointer'), aspect = uniform('aspect');
  let time = cfg.time, x = .5, y = .5, tx = x, ty = y, pressure = 0, active = 0;
  let visible = false, last = 0, id = 0;
  let pending;
  function paint() {
    gl.uniform1f(clock, time);
    gl.uniform3f(pointer, x, y, pressure);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (pending) gl.deleteSync(pending);
    pending = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  }
  const compact = matchMedia('(max-width: 768px), (pointer: coarse)');
  let pixelScale = 1, slowFrames = 0;
  function layout() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    // Soft gradients do not need a full Retina backing buffer.
    const budget = compact.matches ? 300000 : 1100000;
    const ratio = pixelScale * Math.min(devicePixelRatio, 1.5, Math.sqrt(budget / (w*h)));
    canvas.width = Math.round(w*ratio);
    canvas.height = Math.round(h*ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(aspect, w/h);
    paint();
  }
  function frame(now) {
    id = requestAnimationFrame(frame);
    if (last && now - last < (compact.matches && !active ? 32 : 15)) return;
    // Never queue another expensive draw behind a frame still on the GPU.
    if (pending && gl.clientWaitSync(pending, 0, 0) === gl.TIMEOUT_EXPIRED) return;
    if (last && now-last > 62) {
      if (++slowFrames === 4 && pixelScale > .5) {
        pixelScale *= .75;
        layout();
        slowFrames = 0;
      }
    } else slowFrames = 0;
    const dt = last ? Math.min((now-last)/1000, .15) : 0;
    last = now;
    time += dt*cfg.speed;
    const smooth = 1-Math.exp(-dt*6);
    x += (tx-x)*smooth;
    y += (ty-y)*smooth;
    pressure += (active-pressure)*smooth;
    paint();
  }
  function sync() {
    cancelAnimationFrame(id);
    last = 0;
    canvas.hidden = reduced.matches;
    if (visible && !container.hidden && !document.hidden && !canvas.hidden) id = requestAnimationFrame(frame);
    else active = 0;
  }
  function point(e) {
    if (!visible) return;
    tx = e.clientX/innerWidth;
    ty = 1-e.clientY/innerHeight;
    active = 1;
  }
  function release() { active = 0; }
  const events = new AbortController();
  const opts = {passive: true, signal: events.signal};
  window.addEventListener('pointermove', point, opts);
  window.addEventListener('pointerdown', point, opts);
  window.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') release(); }, opts);
  window.addEventListener('pointercancel', release, opts);
  // Native panning can cancel the pointer stream. Keep observing without blocking scroll.
  window.addEventListener('touchmove', e => { if (e.touches.length === 1) point(e.touches[0]); }, opts);
  window.addEventListener('touchend', release, opts);
  window.addEventListener('touchcancel', release, opts);
  document.documentElement.addEventListener('pointerleave', release, opts);
  document.addEventListener('visibilitychange', sync, opts);
  reduced.addEventListener('change', sync, opts);
  const resize = new ResizeObserver(layout);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  canvas.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(id);
    observer.disconnect();
    resize.disconnect();
    events.abort();
    canvas.remove();
  }, {once: true});
  if (container.clientWidth) layout();
  container.append(canvas);
  resize.observe(container);
  observer.observe(container);
}
