export const RIBBON_VERTEX = `#version 300 es
in vec3 aPosition;
in vec3 aNormal;
in vec2 aFilm;
uniform float uAspect;
uniform float uTime;
uniform vec2 uLean;
out vec3 vNormal;
out vec2 vFilm;
out float vDepth;

const float CAMERA = 2.1;

void main() {
  vec3 p = aPosition + aNormal * sin(uTime * 0.7 + aFilm.x * 2.6) * 0.014;
  p.xy += p.z * uLean;
  float w = (CAMERA - p.z) / CAMERA;
  vNormal = aNormal;
  vFilm = aFilm;
  vDepth = p.z;
  gl_Position = vec4(p.x * 2.0 / uAspect, p.y * 2.0, -p.z * 0.5 * w, w);
}
`;

/** Glossy print stock: frames, gate lines and punched sprocket holes, lit by the twist. */
export const RIBBON_FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray uFrames;
uniform float uCount;
uniform float uFrameLength;
uniform float uRun;
uniform float uTime;
uniform vec3 uInk;
in vec3 vNormal;
in vec2 vFilm;
in float vDepth;
out vec4 outColor;

float roundBox(vec2 p, vec2 size, float r) {
  vec2 q = abs(p) - size + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  float along = vFilm.x / uFrameLength - uRun;
  float across = vFilm.y;
  float local = fract(along);

  vec2 hole = vec2((fract(along * 7.0) - 0.5) / 7.0 * uFrameLength, 0.0);
  float rail = abs(abs(across) - 0.865);
  vec2 holeSize = vec2(0.26 / 7.0 * uFrameLength, 0.068);
  if (roundBox(vec2(hole.x / holeSize.x, rail / holeSize.y), vec2(1.0), 0.35) < 0.0) discard;

  vec3 normal = normalize(vNormal);
  float facing = normal.z >= 0.0 ? 1.0 : -1.0;
  normal *= facing;

  vec3 color = vec3(0.045, 0.026, 0.024);
  float softAlong = fwidth(along);
  float softAcross = fwidth(across);
  float inFrame = smoothstep(0.0, softAlong, local - 0.025) *
    smoothstep(0.0, softAlong, 0.975 - local) *
    smoothstep(0.0, softAcross, 0.72 - abs(across));
  float cell = mod(floor(along), uCount);
  // The gate is squarer than the 16:9 stills, so their sides are trimmed.
  float trim = 0.853 / 0.95;
  vec2 image = vec2(0.5 + (local - 0.5) * trim, 0.5 - across / 1.44);
  vec3 frame = textureGrad(
    uFrames,
    vec3(image, cell),
    vec2(dFdx(along) * trim, dFdx(-across) / 1.44),
    vec2(dFdy(along) * trim, dFdy(-across) / 1.44)
  ).rgb;
  vec3 back = mix(vec3(dot(frame, vec3(0.3, 0.59, 0.11))), frame, 0.45) * vec3(0.5, 0.3, 0.2);
  color = mix(color, facing > 0.0 ? frame : back, inFrame);

  float edge = smoothstep(0.012, 0.0, abs(abs(across) - 0.735));
  color += vec3(0.5, 0.36, 0.17) * edge * 0.35;

  vec3 key = normalize(vec3(-0.35, 0.55, 0.8));
  float lit = max(dot(normal, key), 0.0);
  float gloss = pow(max(dot(reflect(-key, normal), vec3(0.0, 0.0, 1.0)), 0.0), 22.0);
  float glide = exp(-pow(fract(vFilm.x * 0.42 - uTime * 0.07) * 7.0 - 3.5, 2.0));
  color *= 0.42 + 0.82 * lit;
  color += vec3(1.0, 0.88, 0.68) * (gloss * 0.32 + glide * 0.07);

  color = mix(uInk, color, smoothstep(-0.62, 0.02, vDepth));
  outColor = vec4(color, 1.0);
}
`;
