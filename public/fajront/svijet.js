// Mali 3D crtač na čistom WebGL2: krute kosti, ravne plohe, jedno svjetlo sa sjenom i tačkasta svjetla.
import { JEDAN, NULA, izTRS, mul, na } from './tijelo.js';

const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 c; layout(location=2) in uvec3 q;
uniform mat4 B[30], VP, S; uniform vec3 koza, kosa; uniform bvec2 svoje; uniform bool duh;
out vec3 w, sj; out vec3 boja; flat out float sjaj, vrsta;
void main(){ vec4 a = B[q.y] * vec4(p, 1.); w = a.xyz; sj = (S * a).xyz * .5 + .5; boja = q.x == 1u && svoje.x ? koza : q.x == 2u && svoje.y ? kosa : c; sjaj = float(q.z) / 10.; vrsta = float(q.x);
  gl_Position = VP * a; if ((q.x == 6u) != duh && (q.x == 6u || (q.y == 1u || q.y > 17u && q.y < 24u) && duh)) gl_Position = vec4(2., 2., 2., 1.); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 w, sj; in vec3 boja; flat in float sjaj, vrsta; out vec4 izlaz;
uniform vec3 oko, ton, smjer, kljuc, gore, dolje; uniform vec4 LP[14]; uniform vec3 LC[14]; uniform int koliko; uniform sampler2DShadow sjena; uniform float providno; uniform vec3 obris; uniform vec2 velicina; uniform bool vani; uniform sampler2D slika;
void main(){
  vec3 n = normalize(cross(dFdx(w), dFdy(w))), v = normalize(oko - w); if (dot(n, v) < 0.) n = -n;
  bool lice = vrsta == 7.; if (lice) n = normalize(n + v * .45); // plohe se vide, ali ne presijecaju crte lica
  vec3 b = pow(lice ? texture(slika, boja.xy).rgb : boja, vec3(2.2)) * ton; // na glavi je umjesto boje mjesto na slici
  if (providno > 0.) { float f = 1. - abs(dot(n, v)), l = pow(dot(b, vec3(.21, .72, .07)), .5); if (lice) l = clamp(l * 2.3 - .55, 0., 1.3); izlaz = vec4(pow(vec3(.10, .38, 1.) * (.16 + .75 * l) + vec3(.1, .3, .6) * f * f, vec3(.4545)), (.55 + .4 * f) * providno); return; }
  float s = 0.; vec2 e = vec2(1. / float(textureSize(sjena, 0).x)); float nl = max(0., dot(n, smjer));
  if (nl > 0. && all(greaterThan(sj, vec3(0.))) && all(lessThan(sj, vec3(1.)))) { float z = sj.z - .0016 - .002 * (1. - nl); for (int i = 0; i < 4; i++) s += texture(sjena, vec3(sj.xy + e * (vec2(i & 1, i >> 1) * 1.6 - .8), z)) * .25; } else s = 1.;
  if (lice) s = mix(s, 1., .7);
  vec3 k1 = cross(w - vec3(0., .35, .85), smjer), k2 = cross(w - vec3(4.4, .7, 1.1), smjer); if (!vani) s *= max(1. - smoothstep(1.1, 2.7, length(k1 * vec3(1., 1., .8))), .8 * (1. - smoothstep(.7, 1.9, length(k2)))); // dva kruga svjetla: sto i vrata, ostalo je mrak
  float ispod = w.z < .70 ? mix(.28, 1., smoothstep(.85, 1.5, length(vec2(w.x / 1.95, w.y / .95)))) : 1.;
  vec3 L = mix(dolje, gore, n.z * .5 + .5) * ispod + kljuc * nl * s * ispod;
  float tvrdo = vrsta == 4. || vrsta == 5. ? 1. : 0.;
  for (int i = 0; i < koliko; i++) { vec3 d = LP[i].xyz - w; float r = dot(d, d); d /= sqrt(r); float a = LP[i].w / (.12 + r); L += LC[i] * a * max(0., dot(n, d) * .82 + .18) * ispod; if (tvrdo > 0.) L += LC[i] * a * pow(max(0., dot(n, normalize(d + v))), 40.) * 5.; }
  vec3 o = b * L + b * sjaj + obris * pow(1. - abs(dot(n, v)), 2.);
  vec2 e2 = gl_FragCoord.xy / velicina - .5; o *= 1. - (vani ? .3 : .62) * smoothstep(.12, .5, dot(e2, e2)); // uglovi tonu u mrak
  o = o / (1. + .18 * o); izlaz = vec4(pow(o, vec3(.4545)), vrsta == 5. ? .38 : 1.);
}`;
const DVS = VS.replace(/out vec3 w, sj; out vec3 boja; flat out float sjaj, vrsta;/, 'vec3 w, sj, boja; float sjaj, vrsta;');
const DFS = '#version 300 es\nprecision mediump float; out vec4 o; void main(){ o = vec4(1.); }';

const spremljeno = new Map();
/** Datoteka iz public/fajront/: dužina, JSON opis, pa blokovi brojeva. */
export function uzmi(ime) {
  if (!spremljeno.has(ime)) {
    const p = fetch(`/fajront/${ime}.bin.gz`).then((r) => { if (!r.ok) throw new Error(`${ime}: ${r.status}`); return r.arrayBuffer(); }).then((a) => {
      const n = new DataView(a).getUint32(0, true), o = JSON.parse(new TextDecoder().decode(new Uint8Array(a, 4, n))), T = { u1: Uint8Array, u2: Uint16Array, f4: Float32Array };
      for (const [k, [od, kom, tip]] of Object.entries(o.b)) o[k] = T[tip] ? new T[tip](a, 4 + n + od, kom) : { bajtovi: new Uint8Array(a, 4 + n + od, kom * 20), kom };
      return o;
    });
    p.catch(() => spremljeno.delete(ime)); // sljedeći put opet
    spremljeno.set(ime, p);
  }
  return spremljeno.get(ime);
}

/** Vrijednost kanala u trenutku f (u sličicama). Kriva prolazi kroz svaku sličicu bez trzaja i nikad ne preleti preko nje, pa i rez ostane rez. */
export function citac(o, f) {
  const n = o.frames, d = o.d, i = Math.max(0, Math.min(n - 1, Math.floor(f))), j = Math.min(n - 1, i + 1), u = Math.max(0, Math.min(1, f - i));
  const h = Math.max(0, i - 1), l = Math.min(n - 1, j + 1), u2 = u * u, u3 = u2 * u, A = 2 * u3 - 3 * u2 + 1, B = u3 - 2 * u2 + u, C = 3 * u2 - 2 * u3, D = u3 - u2;
  const nagib = (x, y) => (x * y <= 0 ? 0 : (2 * x * y) / (x + y));
  const broj = (m) => {
    if (typeof m === 'number') return m;
    const k = m[0] * n, a = d[k + i], b = d[k + j], s = b - a;
    return m[1] + m[2] * (s ? A * a + B * nagib(a - d[k + h], s) + C * b + D * nagib(s, d[k + l] - b) : a);
  };
  // skok od pet metara u jednoj sličici je rez: cijela grupa ostaje gdje je do sljedeće sličice
  const rez = (t) => t.some((m) => typeof m !== 'number' && Math.abs(m[2] * (d[m[0] * n + j] - d[m[0] * n + i])) > 5);
  const grupa = (t) => (rez(t) ? t.map((m) => (typeof m === 'number' ? m : m[1] + m[2] * d[m[0] * n + i])) : t.map(broj));
  return { niz: grupa, matrica: (t) => izTRS(grupa(t)), vidi: (v) => { for (let q = 0; q < v.length; q += 2) if (i >= v[q] && i < v[q + 1]) return true; return false; }, i };
}

export function perspektiva(oko, cilj, fov, omjer) {
  const f = 1 / Math.tan((fov * Math.PI) / 360), a = 0.08, b = 40;
  let z = [oko[0] - cilj[0], oko[1] - cilj[1], oko[2] - cilj[2]], d = Math.hypot(...z);
  z = z.map((q) => q / d);
  let x = [-z[1], z[0], 0]; d = Math.hypot(...x); x = x.map((q) => q / d);
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], t = (r) => -(r[0] * oko[0] + r[1] * oko[1] + r[2] * oko[2]);
  return mul([f / omjer, 0, 0, 0, 0, f, 0, 0, 0, 0, (a + b) / (a - b), -1, 0, 0, (2 * a * b) / (a - b), 0], [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, t(x), t(y), t(z), 1]);
}
/** Mreža od kutija: [sredina, veličina, boja, sjaj]. */
export function kutije(sve) {
  const kom = sve.length * 36, bajtovi = new Uint8Array(kom * 20), f = new Float32Array(bajtovi.buffer);
  let n = 0;
  for (const [c, v, boja, sjaj = 0] of sve) for (let o = 0; o < 3; o++) for (const s of [-1, 1]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
    const p = [0, 0, 0]; p[o] = s; p[(o + 1) % 3] = a; p[(o + 2) % 3] = b;
    for (let k = 0; k < 3; k++) f[n * 5 + k] = c[k] + (p[k] * v[k]) / 2;
    bajtovi.set([...boja, 0, 0, sjaj], n * 20 + 12); n++;
  }
  return { bajtovi, kom };
}
const SJENA = (() => {
  const s = [-0.24, -0.70, 0.67], c = [1.25, 0.7, 0.8], v = perspektiva([c[0] + s[0] * 9, c[1] + s[1] * 9, c[2] + s[2] * 9], c, 40, 1.6), n = Math.hypot(...s);
  return { vp: v, smjer: s.map((x) => x / n) };
})();

export class Crtac {
  constructor(platno, { fino = false } = {}) {
    const gl = platno.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('nema WebGL2');
    this.gl = gl; this.platno = platno; this.velicina = fino ? 2048 : 1024; this.kosti = new Float32Array(480);
    this.glavni = this.program(VS, FS); this.dubina = this.program(DVS, DFS);
    this.mapa = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.mapa);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.velicina, this.velicina);
    for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.okvir = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.okvir);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.mapa, 0);
    gl.drawBuffers([gl.NONE]);
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }
  program(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); }
    gl.linkProgram(p);
    const u = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k))) });
    return { p, u };
  }
  /** Mreža od 20 bajtova po uglu: mjesto, boja, vrsta, kost, sjaj. Vrsta 7 je glava: umjesto boje ima mjesto na slici. */
  mreza({ bajtovi, kom }, mijenja = false) {
    const gl = this.gl, vao = gl.createVertexArray(), b = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, bajtovi, mijenja ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.UNSIGNED_BYTE, true, 20, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribIPointer(2, 3, gl.UNSIGNED_BYTE, 20, 15);
    return { vao, b, kom };
  }
  /** Slika glave, sa 32 nijanse po boji i zrnom kao na starim konzolama. */
  slika(platno) {
    const gl = this.gl, t = gl.createTexture(), { width: w, height: v } = platno, d = platno.getContext('2d').getImageData(0, 0, w, v), M = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let i = 0; i < d.data.length; i++) if (i % 4 < 3) { const n = i >> 2; d.data[i] = Math.min(31, Math.floor(d.data[i] / 8 + M[((n / w) & 3) * 4 + (n & 3)] / 16)) * 8.226; }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, d);
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    return t;
  }
  osvjezi(m, bajtovi) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bajtovi); }
  baci(m) { this.gl.deleteBuffer(m.b); this.gl.deleteVertexArray(m.vao); }

  /** c: veličina slike, da se u uglu platna može nacrtati i mala. stvari: { mreza, slika?, od?, kom?, kosti | matrica, ton?, koza?, kosa?, duh?, providno?, sjena?, obris? } */
  crtaj(stvari, kamera, svjetla, c = { width: this.platno.width, height: this.platno.height }, pozadina = [0.02, 0.012, 0.016]) {
    const gl = this.gl;
    const puno = stvari.filter((x) => !x.providno), duhovi = stvari.filter((x) => x.providno);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.okvir);
    gl.viewport(0, 0, this.velicina, this.velicina);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.dubina.p);
    gl.uniformMatrix4fv(this.dubina.u.VP, false, SJENA.vp);
    puno.filter((x) => x.sjena !== false).forEach((x) => this.stvar(this.dubina.u, x, true));

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, c.width, c.height);
    gl.clearColor(...pozadina, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const u = this.glavni.u;
    gl.useProgram(this.glavni.p);
    gl.uniformMatrix4fv(u.VP, false, perspektiva(kamera.oko, kamera.cilj, kamera.fov, c.width / c.height));
    gl.uniformMatrix4fv(u.S, false, SJENA.vp);
    gl.uniform1i(u.vani, svjetla.vani ? 1 : 0); gl.uniform2f(u.velicina, c.width, c.height); gl.uniform3fv(u.oko, kamera.oko); gl.uniform3fv(u.smjer, SJENA.smjer);
    gl.uniform3fv(u.kljuc, svjetla.kljuc); gl.uniform3fv(u.gore, svjetla.gore); gl.uniform3fv(u.dolje, svjetla.dolje);
    const t = svjetla.tacke.slice(0, 14);
    gl.uniform1i(u.koliko, t.length);
    if (t.length) { gl.uniform4fv(u['LP[0]'], t.flatMap((x) => [...x.p, x.i])); gl.uniform3fv(u['LC[0]'], t.flatMap((x) => x.c)); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.mapa); gl.uniform1i(u.sjena, 0); gl.uniform1i(u.slika, 1);
    gl.enable(gl.BLEND);
    puno.forEach((x) => this.stvar(u, x));
    for (const x of duhovi) { // prvo dubina, da se kroz duha ne vide njegovi unutrašnji dijelovi
      gl.colorMask(false, false, false, false); this.stvar(u, x); gl.colorMask(true, true, true, true);
      gl.depthFunc(gl.LEQUAL); this.stvar(u, x); gl.depthFunc(gl.LESS);
    }
  }
  stvar(u, x, samoDubina) {
    const gl = this.gl;
    if (x.kosti) { x.kosti.forEach((m, i) => this.kosti.set(m, i * 16)); gl.uniformMatrix4fv(u['B[0]'], false, this.kosti); } else { this.kosti.set(x.matrica ?? JEDAN); gl.uniformMatrix4fv(u['B[0]'], false, this.kosti, 0, 16); }
    gl.uniform1i(u.duh, x.duh ? 1 : 0);
    if (!samoDubina) {
      gl.uniform2i(u.svoje, x.koza ? 1 : 0, x.kosa ? 1 : 0);
      if (x.koza) gl.uniform3fv(u.koza, x.koza);
      if (x.kosa) gl.uniform3fv(u.kosa, x.kosa);
      if (x.slika) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, x.slika); }
      gl.uniform3fv(u.ton, x.ton ?? [1, 1, 1]); gl.uniform1f(u.providno, x.providno ?? 0); gl.uniform3fv(u.obris, x.obris ?? [0, 0, 0]);
    }
    gl.bindVertexArray(x.mreza.vao);
    gl.drawArrays(gl.TRIANGLES, x.od ?? 0, x.kom ?? x.mreza.kom);
  }
}
export { NULA, na };
