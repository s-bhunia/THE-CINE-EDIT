function link(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return program;
}

function checked(gl: WebGL2RenderingContext, program: WebGLProgram) {
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  const logs = gl
    .getAttachedShaders(program)
    ?.map((shader) => gl.getShaderInfoLog(shader));
  console.warn('Shader failed to build', gl.getProgramInfoLog(program), ...(logs ?? []));
  return null;
}

export function buildProgram(
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
) {
  return checked(gl, link(gl, vertex, fragment));
}

export const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Asking for the result too early makes the page stand still until the driver is done. */
export async function buildProgramInBackground(
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
) {
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const program = link(gl, vertex, fragment);
  while (
    parallel &&
    !gl.isContextLost() &&
    !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)
  )
    await nextFrame();
  return checked(gl, program);
}

/** A theme colour as linear-ish 0–1 RGB, so the scenes follow the palette. */
export function themeColour(name: string): [number, number, number] {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}
