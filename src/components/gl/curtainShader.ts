export const CURTAIN_VERTEX = `#version 300 es
const vec2 CORNERS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() {
  vec2 corner = CORNERS[gl_VertexID];
  vUv = corner * 0.5 + 0.5;
  gl_Position = vec4(corner, 0.0, 1.0);
}
`;

/**
 * A stage curtain, lit rather than painted. Each drape is a pleated height field:
 * folds bunch tighter as it is drawn, the hem trails the rail, and the velvet
 * brightens where the pile turns away from the eye. A swagged valance, gold rope
 * and bullion fringe finish it.
 */
export const CURTAIN_FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform float uTime;
uniform float uOpen;
uniform float uLight;
uniform vec3 uCloth;
uniform vec3 uGold;

in vec2 vUv;
out vec4 outColor;

const float TAU = 6.2831853;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float ease(float t) {
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

float pleats(vec2 q, float count, float side) {
  float wander = 0.95 * noise(vec2(q.x * count * 0.42 + side * 7.0, q.y * 0.9));
  float drift = 0.05 * sin(uTime * 0.55 + q.x * 9.0 + q.y * 2.2 + side);
  float phase = q.x * count + wander + drift * (1.2 - q.y);
  float broad = 0.5 + 0.5 * cos(TAU * phase);
  float fine = 0.5 + 0.5 * cos(TAU * phase * 2.0 + 1.9 + 1.4 * noise(vec2(phase, q.y * 2.0)));
  float weight = 0.12 + 0.2 * noise(vec2(phase * 0.7, 4.0));
  return mix(pow(broad, 0.75), fine, weight);
}

vec3 velvet(vec3 normal, float depth, float light, vec3 cloth) {
  vec3 key = normalize(vec3(-0.25, 0.55, 0.85));
  float lit = max(dot(normal, key), 0.0);
  float pile = pow(1.0 - clamp(normal.z, 0.0, 1.0), 1.4);
  float hollow = mix(0.06, 1.0, smoothstep(0.02, 0.85, depth));
  vec3 body = cloth * (0.08 + 1.2 * lit * lit);
  vec3 sheen = mix(cloth * 3.0, 0.45 + 0.55 * cloth / max(max(cloth.r, cloth.g), cloth.b), 0.26) * pile * 0.95;
  return (body + sheen) * hollow * light;
}

vec3 gilt(float profile, float light) {
  float body = pow(clamp(profile, 0.0, 1.0), 1.6);
  return (uGold * vec3(0.86, 0.74, 0.55) * (0.1 + 0.8 * body) + vec3(1.0, 0.9, 0.68) * pow(body, 10.0) * 0.6) * light;
}

void main() {
  float aspect = uResolution.x / uResolution.y;
  vec2 uv = vUv;
  float side = uv.x < 0.5 ? -1.0 : 1.0;
  float d = abs(uv.x - 0.5) * 2.0;
  float halfWidth = aspect * 0.5;

  float spot = exp(-dot((uv - vec2(0.5, 0.52)) * vec2(aspect, 1.15), (uv - vec2(0.5, 0.52)) * vec2(aspect, 1.15)) * 2.3);
  float sweepAt = 0.5 + 0.75 * sin(uTime * 0.42);
  float sweep = exp(-pow((uv.x - sweepAt - (uv.y - 0.5) * 0.25) * 3.2, 2.0));
  float foot = exp(-uv.y * 4.5);
  float light = uLight * (0.13 + 1.25 * spot + 0.4 * sweep + 0.4 * foot);

  float lag = (1.0 - uv.y) * 0.3;
  float drawn = ease(clamp(uOpen * 1.3 - lag, 0.0, 1.0));
  float swing = sin(uOpen * 3.1416) * 0.045 * sin(uv.y * 3.4 - uTime * 2.4 + side * 0.6) * (1.1 - uv.y);
  float edge = drawn * 1.16 + swing - 0.004;
  float width = max(1.0 - edge, 0.02);
  float s = (d - edge) / width;

  vec3 color = vec3(0.0);
  float alpha = 0.0;

  if (s >= 0.0 && edge < 1.0) {
    float count = max(4.0, floor(halfWidth / 0.098));
    vec2 q = vec2(s, uv.y);
    float step1 = 0.0035;
    float h = pleats(q, count, side);
    float hx = pleats(q + vec2(step1, 0.0), count, side) - h;
    float hy = pleats(q + vec2(0.0, step1), count, side) - h;
    float relief = 0.036 + 0.02 * drawn;
    float dx = hx / step1 / (halfWidth * width) * relief * side;
    float dy = hy / step1 * relief;
    vec3 normal = normalize(vec3(-dx, -dy, 1.0));

    float nap = 0.88 + 0.24 * noise(vec2(s * count * 46.0, uv.y * 190.0));
    nap *= 0.93 + 0.14 * noise(vec2(s * count * 5.0, uv.y * 7.0));
    color = velvet(normal, h, light, uCloth) * nap;

    float hem = 0.03 + 0.007 * h + 0.0025 * noise(vec2(s * count * 8.0, 1.0));
    if (uv.y < hem) {
      float strand = 0.5 + 0.5 * cos(TAU * s * count * 17.0 + 3.0 * noise(vec2(s * count * 6.0, uv.y * 30.0)));
      color = gilt(strand * (0.2 + 0.8 * h * h), light * 0.95);
    } else if (uv.y < hem + 0.007) {
      color = gilt(0.25 + 0.75 * h, light);
    }

    float fromEdge = (d - edge) * halfWidth;
    if (fromEdge < 0.011) {
      float round1 = sqrt(max(0.0, 1.0 - pow(fromEdge / 0.0055 - 1.0, 2.0)));
      float twist = 0.5 + 0.5 * sin(TAU * (uv.y * 58.0 + side * fromEdge * 85.0));
      color = gilt(round1 * (0.35 + 0.65 * twist), light * 1.25);
    } else {
      color *= smoothstep(0.0, 0.09, fromEdge) * 0.6 + 0.4;
    }
    alpha = 1.0;
  } else {
    float gap = (edge - d) * halfWidth;
    alpha = 0.72 * exp(-gap * 13.0) * step(0.004, uOpen);
  }

  float lift = ease(clamp(uOpen * 1.25 - 0.18, 0.0, 1.0)) * 0.42;
  float drop = 1.0 - uv.y + lift;
  float swags = max(1.0, floor(aspect * 1.75));
  float cell = uv.x * swags;
  float c = fract(cell) - 0.5;
  float which = floor(cell);
  float reach = 0.8 + 0.2 * cos(TAU * c);
  float belly = (0.075 + 0.125 * pow(cos(3.1416 * c), 0.85)) * (0.96 + 0.08 * hash(vec2(which, 2.0)));
  belly += 0.004 * sin(uTime * 0.6 + which * 1.7);

  if (alpha > 0.99 && drop > belly) color *= 1.0 - 0.85 * exp(-(drop - belly) * 11.0);

  if (drop < belly) {
    float ring = drop / belly;
    float sag = ring * (3.1 + 0.5 * hash(vec2(which, 5.0)));
    float ph = pow(sag, 1.12) + 0.35 * noise(vec2(cell * 2.2, sag * 1.4)) + 0.25 * c * c;
    float h = pow(0.5 + 0.5 * cos(TAU * ph), 0.7);
    float slope = sin(TAU * ph);
    vec3 normal = normalize(vec3(c * 1.8 * slope + c * 0.5, slope * 1.15 + 0.25, 1.0));
    float nap = 0.9 + 0.2 * noise(uv * uResolution * 0.6);
    float pool = exp(-pow((uv.x - 0.5) * aspect, 2.0) * 1.1);
    float over = uLight * (0.2 + 0.7 * pool + 0.35 * sweep) * (0.55 + 0.45 * ring) * reach;
    color = velvet(normal, h, over, uCloth) * nap;
    color *= 0.35 + 0.65 * smoothstep(0.0, 0.09, 0.5 - abs(c));
    float fringe = belly - drop;
    if (fringe < 0.015) {
      float strand = 0.5 + 0.5 * cos(TAU * uv.x * aspect * 170.0);
      color = gilt(strand * (0.45 + 0.4 * noise(vec2(uv.x * aspect * 60.0, 2.0))), over * 1.15);
    } else if (fringe < 0.0195) {
      color = gilt(0.72, over * 1.2);
    }
    alpha = 1.0;
  }

  vec2 grid = vec2(uv.x * aspect, uv.y - uTime * 0.012) * 13.0;
  vec2 speck = fract(grid) - 0.5 - (vec2(hash(floor(grid)), hash(floor(grid) + 9.0)) - 0.5) * 0.7;
  float glint = smoothstep(0.045, 0.0, length(speck)) * step(0.72, hash(floor(grid) + 3.0));
  glint *= pow(0.5 + 0.5 * sin(uTime * 1.6 + hash(floor(grid) + 5.0) * TAU), 6.0);
  color += vec3(1.0, 0.86, 0.6) * glint * 0.55 * uLight * alpha * (0.3 + spot);

  color *= 1.0 - 0.5 * pow(d, 2.5);
  color = color / (1.0 + color * 0.32);
  outColor = vec4(color * alpha, alpha);
}
`;
