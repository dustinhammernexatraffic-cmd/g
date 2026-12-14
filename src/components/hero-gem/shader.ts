import { MAX_PLANES } from "./cuts";

export const VERTEX = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

// Follows light through the stone: it bends on the way in, bounces off the facets,
// loses colour with distance, and bends again on the way out into a lit studio.
export const FRAGMENT = `#version 300 es
precision highp float;
uniform vec4 uP[${MAX_PLANES}];
uniform int uN, uSamples;
uniform vec2 uRes;
uniform mat3 uRot;
uniform vec3 uAbsorb;
uniform float uIor, uSpread, uScale;
out vec4 color;

float box(vec3 d, vec3 c, vec3 u, vec2 size, float soft){
  float f = dot(d, c); if (f <= 0.0) return 0.0;
  vec3 q = d / f; vec3 v = cross(c, u);
  vec2 a = abs(vec2(dot(q, v), dot(q, u))) - size;
  return smoothstep(soft, 0.0, max(a.x, a.y));
}

// The studio: graded softboxes around a navy room. Each light falls off across its width,
// so a flat facet shows a soft gradient and not a plain white patch.
vec3 studio(vec3 d){
  vec3 c = mix(vec3(0.015, 0.024, 0.06), vec3(0.20, 0.25, 0.38), smoothstep(-0.6, 1.0, d.y));
  float lift = 0.45 + 0.55 * smoothstep(-0.2, 0.9, d.y + 0.35 * d.x);
  c += vec3(1.0, 0.98, 0.94) * 4.4 * lift * box(d, normalize(vec3(-0.55, 0.75, 0.30)), normalize(vec3(0.45, 0.62, -0.6)), vec2(0.40, 0.24), 0.16);
  c += vec3(0.90, 0.95, 1.0) * 3.6 * lift * box(d, normalize(vec3(0.88, 0.40, 0.20)), normalize(vec3(-0.3, 0.94, -0.12)), vec2(0.10, 0.55), 0.10);
  c += vec3(1.0, 0.96, 0.90) * 3.4 * box(d, normalize(vec3(0.12, 0.90, -0.42)), normalize(vec3(0.0, 0.42, 0.90)), vec2(0.70, 0.12), 0.12);
  c += vec3(0.95, 0.97, 1.0) * 2.6 * box(d, normalize(vec3(-0.95, 0.10, 0.05)), vec3(0.0, 1.0, 0.0), vec2(0.12, 0.42), 0.14);
  c += vec3(1.0, 0.94, 0.82) * 1.9 * box(d, normalize(vec3(0.35, 0.10, -0.93)), vec3(0.0, 1.0, 0.0), vec2(0.60, 0.16), 0.22);
  c += vec3(1.0, 0.95, 0.86) * 1.5 * box(d, normalize(vec3(-0.30, 0.55, 0.78)), normalize(vec3(0.2, 0.8, -0.5)), vec2(0.16, 0.10), 0.12);
  // dark card panels between the lights give the facets contrast
  c *= 1.0 - 0.75 * box(d, normalize(vec3(0.30, 0.86, 0.42)), normalize(vec3(0.0, 0.4, -0.9)), vec2(0.16, 0.40), 0.10);
  // small spotlights make the sparkle
  float k = dot(d, normalize(vec3(0.42, 0.78, 0.48))); c += vec3(1.0, 0.98, 0.95) * 30.0 * smoothstep(0.9965, 0.9988, k);
  k = dot(d, normalize(vec3(-0.18, 0.62, 0.76))); c += vec3(1.0, 0.98, 0.95) * 22.0 * smoothstep(0.9972, 0.999, k);
  k = dot(d, normalize(vec3(-0.70, 0.60, -0.38))); c += vec3(1.0, 0.98, 0.95) * 26.0 * smoothstep(0.9965, 0.9988, k);
  k = dot(d, normalize(vec3(0.62, 0.66, -0.42))); c += vec3(1.0, 0.98, 0.95) * 26.0 * smoothstep(0.9965, 0.9988, k);
  return c;
}

float fresnel(float ci, float eta){ // eta = n1 / n2
  float s2 = eta * eta * (1.0 - ci * ci); if (s2 >= 1.0) return 1.0;
  float ct = sqrt(1.0 - s2);
  float a = (eta * ci - ct) / (eta * ci + ct), b = (ci - eta * ct) / (ci + eta * ct);
  return 0.5 * (a * a + b * b);
}

vec4 trace(vec2 uv){
  vec3 ro = uRot * vec3(0.0, 0.0, 7.0), rd = uRot * normalize(vec3(uv, -3.4));
  ro /= uScale;
  float near = -1e9, far = 1e9; vec3 n = vec3(0.0, 0.0, 1.0);
  for (int i = 0; i < uN; i++) {
    float b = dot(uP[i].xyz, rd), t = (uP[i].w - dot(uP[i].xyz, ro)) / b;
    if (b < 0.0) { if (t > near) { near = t; n = uP[i].xyz; } } else far = min(far, t);
  }
  float chord = far - near;
  if (chord <= 0.0) return vec4(0.0);

  mat3 back = transpose(uRot);
  vec3 p = ro + rd * near;
  float f = fresnel(-dot(rd, n), 1.0 / uIor);
  vec3 sum = 0.42 * f * studio(back * reflect(rd, n)); // polish, toned down so colour leads
  vec3 pass = vec3(1.0 - f);
  vec3 d = refract(rd, n, 1.0 / uIor);
  for (int b = 0; b < 8; b++) {
    float t = 1e9; vec3 m = vec3(0.0);
    for (int i = 0; i < uN; i++) {
      float q = dot(uP[i].xyz, d);
      if (q > 1e-4) { float s = (uP[i].w - dot(uP[i].xyz, p)) / q; if (s < t && s > 1e-5) { t = s; m = uP[i].xyz; } }
    }
    if (t > 1e8) break;
    p += d * t;
    pass *= exp(-uAbsorb * t);
    float ci = dot(d, m), r = fresnel(ci, uIor);
    if (r < 0.999) {
      vec3 g = back * refract(d, -m, uIor);
      vec3 dr = refract(d, -m, uIor - uSpread), db = refract(d, -m, uIor + uSpread);
      vec3 e = studio(g);
      if (dot(dr, dr) > 0.0) e.r = studio(back * dr).r;
      if (dot(db, db) > 0.0) e.b = studio(back * db).b;
      sum += pass * (1.0 - r) * e;
    }
    pass *= r;
    if (max(pass.r, max(pass.g, pass.b)) < 0.01) break;
    d = reflect(d, m);
  }
  sum += pass * vec3(0.55, 0.60, 0.70);
  return vec4(sum, clamp(chord * 34.0, 0.0, 1.0));
}

vec3 film(vec3 x){ x *= 1.05; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

void main(){
  vec4 total = vec4(0.0);
  for (int s = 0; s < uSamples; s++) {
    vec2 j = uSamples == 1 ? vec2(0.0) : vec2(fract(float(s) * 0.5 + 0.25), fract(float(s) * 0.7548777 + 0.125)) - 0.5;
    vec2 uv = (2.0 * (gl_FragCoord.xy + j) - uRes) / min(uRes.x, uRes.y);
    vec4 c = trace(uv);
    total += vec4(film(c.rgb) * c.a, c.a);
  }
  total /= float(uSamples);
  color = vec4(pow(total.rgb / max(total.a, 1e-4), vec3(1.0 / 2.2)) * total.a, total.a);
}`;
