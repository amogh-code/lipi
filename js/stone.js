// The surface. Whatever is drawn on `ink` is carved into it and lit by a lamp you can move.
// Alpha is depth; colour is pigment rubbed into the cut; black means a bare cut with no pigment.
const V = `attribute vec2 p; varying vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
const NOISE = `
float h1(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }`;
// Baked once per material change: rgb = surface colour, a = fine relief.
const BAKE = `precision highp float; varying vec2 v; uniform vec2 size; uniform vec3 c1,c2,c3; uniform vec4 tex; uniform float seed; ${NOISE}
void main(){ vec2 q=v*size/520.+seed; vec2 g=q*vec2(1.,mix(1.,14.,tex.x));
  float big=fbm(q*1.3), mid=fbm(g*5.+big*1.5), fine=fbm(g*26.);
  float vein=1.-abs(2.*fbm(q*2.1+7.)-1.); vein=pow(vein,9.);
  vec2 j=vec2(fbm(q*37.),fbm(q*37.+5.))*1.6; float sp=smoothstep(.60,.80,vn(q*150.+j*9.)*.6+vn(q*71.+j*4.)*.4)*tex.y, sp2=smoothstep(.58,.80,vn(q*118.+j*7.+9.)*.55+vn(q*53.+j*3.)*.45)*tex.y; float gr=h1(floor(v*size*1.5)+seed)-.5;
  vec3 c=mix(c1,c2,smoothstep(.25,.75,mid*.6+big*.4)); c=mix(c,c3,vein*tex.z+sp*.42); c*=1.-.30*sp2; c*=.88+.24*fine+gr*.07*tex.w;
  gl_FragColor=vec4(c, clamp(.5+(fine-.5)*.8*tex.w+(mid-.5)*.5*tex.w+gr*.06*tex.w,0.,1.)); }`;
const LIGHT = `precision highp float; varying vec2 v; uniform sampler2D ink, wall; uniform vec2 size; uniform vec3 lamp; uniform float dpr, gloss, depth, glow, amb, lit;
float D(vec2 o){ return texture2D(ink, v+o/size).a; }
float H(vec2 o){ return texture2D(wall, v+o/size).a; }
void main(){
  vec4 k=texture2D(ink,v); vec4 w=texture2D(wall,v); float e=1.1*dpr, f=2.4*dpr;
  vec2 g=vec2(D(vec2(e,0))-D(vec2(-e,0)),D(vec2(0,e))-D(vec2(0,-e)))*.62+vec2(D(vec2(f,0))-D(vec2(-f,0)),D(vec2(0,f))-D(vec2(0,-f)))*.38;
  vec2 r=vec2(H(vec2(1.2,0))-H(vec2(-1.2,0)),H(vec2(0,1.2))-H(vec2(0,-1.2)));
  vec3 n=normalize(vec3(g*depth-r*1.5,1.));
  vec2 px=v*size; vec3 L=vec3(lamp.xy-px,lamp.z); float d=length(L.xy)/size.y; L=normalize(L);
  float fall=1./(1.+1.15*d*d), dif=max(dot(n,L),0.);
  vec3 hv=normalize(L+vec3(0,0,1)); float sp=pow(max(dot(n,hv),0.),mix(14.,70.,gloss))*gloss;
  float a=k.a; float occ=1.-a*.42*min(depth*.5,1.);
  vec3 pig=a>.004?k.rgb/a:vec3(0); float has=smoothstep(.035,.085,max(pig.r,max(pig.g,pig.b)))*a;
  vec3 base=mix(w.rgb,pig*(.84+.32*w.a),has*.93);
  vec3 warm=vec3(1.,.9,.76), cool=vec3(.70,.80,1.);
  vec3 c=base*(cool*amb+warm*dif*fall*1.75*lit)*occ+warm*sp*fall*(1.-has*.7)*.5+pig*has*glow;
  c*=1.-.28*pow(length((v-.5)*vec2(1.05,1.)),2.2);
  gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.92)),1.); }`;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
// tex: fibre direction, speckle, veins, roughness
export const MATERIALS = {
  granite:   { name: 'Granite',        c: ['#2b333f', '#404a57', '#75808b'], tex: [0, .85, .16, 1], gloss: .30, depth: 2.6, amb: .34 },
  mathura:   { name: 'Red sandstone',  c: ['#7a3b2e', '#97513c', '#d8a680'], tex: [.05, .75, .12, .9], gloss: .08, depth: 2.4, amb: .36 },
  chunar:    { name: 'Polished sandstone', c: ['#8d7b66', '#a8957c', '#5b4e42'], tex: [.02, .8, .05, .5], gloss: .55, depth: 2.4, amb: .34, lit: 0.8 },
  limestone: { name: 'Limestone',      c: ['#a9a99c', '#bfbfb1', '#83867c'], tex: [.02, .45, .10, .8], gloss: .1, depth: 1.8, amb: .46, lit: .58 },
  copper:    { name: 'Copper plate',   c: ['#6e3d26', '#935434', '#3f8272'], tex: [.12, .15, .30, .7], gloss: .9, depth: 1.9, amb: .30 },
  palmleaf:  { name: 'Palm leaf',      c: ['#a98a53', '#bd9f66', '#7d6236'], tex: [1, .10, .10, .8], gloss: .12, depth: .9, amb: .46, lit: 0.62 },
  birch:     { name: 'Birch bark',     c: ['#a87f5e', '#c39c79', '#6b4a35'], tex: [.8, .30, .25, .8], gloss: .05, depth: .7, amb: .46, lit: 0.66 },
  paper:     { name: 'Paper',          c: ['#cfc4ab', '#dcd2bc', '#b9ab8d'], tex: [.15, .12, .05, .45], gloss: 0, depth: .35, amb: .60, lit: 0.4 },
  type:      { name: 'Printing type',  c: ['#dfe4e8', '#e8ecef', '#d3dade'], tex: [0, 0, 0, .12], gloss: 0, depth: .3, amb: .66, lit: 0.36 },
};

export class Stone {
  constructor(canvas) {
    this.cv = canvas; this.ink = document.createElement('canvas'); this.ctx = this.ink.getContext('2d');
    this.lamp = { x: .32, y: .24, z: .30 }; this.glow = .42; this.mat = MATERIALS.granite; this.seed = 3.1; this.dirty = true;
    const gl = this.gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    this.flat = !gl;
    if (gl) { canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.init(); this.dirty = true; this.onrestore?.(); }); this.init(); }
    else this.out = canvas.getContext('2d');
  }
  init() {
    const gl = this.gl;
    const prog = (f) => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); }
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
      const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
      return { p, u };
    };
    this.bakeP = prog(BAKE); this.lightP = prog(LIGHT);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = (unit) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    this.tInk = tex(0); this.tWall = tex(1); this.fb = gl.createFramebuffer(); this.baked = null;
  }
  resize(w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr; const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = this.ink.width = W; this.cv.height = this.ink.height = H; this.baked = null; }
    this.dirty = true;
  }
  // Clears the drawing layer and returns its context in CSS pixels.
  begin() { const c = this.ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.ink.width, this.ink.height); c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); this.dirty = true; return c; }
  bake(m) {
    const gl = this.gl, W = this.cv.width, H = this.cv.height, { p, u } = this.bakeP;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tWall); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tWall, 0);
    gl.viewport(0, 0, W, H); gl.useProgram(p); gl.uniform2f(u.size, W / this.dpr, H / this.dpr); gl.uniform1f(u.seed, this.seed);
    m.c.forEach((c, i) => gl.uniform3fv(u['c' + (i + 1)], hex(c))); gl.uniform4fv(u.tex, m.tex); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.baked = m;
  }
  show() {
    const m = this.mat, gl = this.gl; if (this.lost) return;
    if (this.flat) { const o = this.out; o.fillStyle = m.c[0]; o.fillRect(0, 0, this.cv.width, this.cv.height); o.drawImage(this.ink, 0, 0); this.dirty = false; return; }
    if (this.baked !== m) this.bake(m);
    const { p, u } = this.lightP; gl.useProgram(p); gl.viewport(0, 0, this.cv.width, this.cv.height);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tInk);
    if (this.dirty) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.ink); }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tWall);
    const W = this.cv.width, H = this.cv.height, l = this.lamp;
    gl.uniform1i(u.ink, 0); gl.uniform1i(u.wall, 1); gl.uniform2f(u.size, W, H); gl.uniform3f(u.lamp, l.x * W, (1 - l.y) * H, l.z * H);
    gl.uniform1f(u.dpr, this.dpr); gl.uniform1f(u.gloss, m.gloss); gl.uniform1f(u.depth, m.depth); gl.uniform1f(u.glow, this.glow); gl.uniform1f(u.amb, m.amb); gl.uniform1f(u.lit, m.lit ?? 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3); this.dirty = false;
  }
}
