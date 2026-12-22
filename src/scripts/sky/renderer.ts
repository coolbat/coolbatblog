import fragment from "./world.frag?raw";

const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.);
  uv=p*vec2(.5,-.5);
  gl_Position=vec4(p,0.,1.);
}`;

export interface View {
  world: number;
  spin: number;
  roll: number;
  inclination: number;
  time: number;
  radius: number;
}

// Profiles of density and color across the bands of Saturn's rings.
function bands() {
  const values = new Uint8Array(2048 * 2);
  const unit = (x: number) => Math.round(255 * Math.min(1, Math.max(0, x)));
  for (let i = 0; i < 2048; i++) {
    const r = 1.16 + (1.2 * (i + 0.5)) / 2048;
    const at = (x: number, w: number) => Math.exp(-(((r - x) / w) ** 2));
    const lines =
      0.05 * Math.cos(r * 421) +
      0.046 * Math.sin(r * 816) +
      0.075 * Math.sin(r * 152) +
      0.034 * Math.sin(r * 1970);
    let a = 0.16 + lines;
    if (r > 1.525)
      a = 0.85 + lines - 0.13 * at(1.67, 0.026) + 0.14 * (r - 1.52);
    if (r > 1.95) a = 0.046 + 0.52 * lines;
    if (r > 2.03)
      a = 0.71 + lines - 0.52 * at(2.208, 0.006) - 0.26 * at(2.257, 0.004);
    if (r > 2.275) a = 0.022 + 0.48 * at(2.316, 0.0038);
    if (r < 1.18 || r > 2.33) a = 0;
    values[i * 2] = unit(a);
    values[i * 2 + 1] = unit(
      0.93 + lines - 0.14 * at(1.57, 0.065) - 0.2 * at(2.19, 0.09)
    );
  }
  return values;
}

export function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
    premultipliedAlpha: true,
  });
  if (!gl) return null;
  const program = gl.createProgram();
  if (!program) return null;
  const textures: WebGLTexture[] = [];
  function destroy() {
    textures.forEach(t => gl!.deleteTexture(t));
    gl!.deleteProgram(program);
  }
  try {
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("Shader unavailable");
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const logs = gl
        .getAttachedShaders(program)
        ?.map(s => gl.getShaderInfoLog(s));
      throw new Error(String(logs || gl.getProgramInfoLog(program)));
    }
    gl.useProgram(program);
    let seed = 1736;
    const noise = new Uint8Array(512 * 512);
    for (let i = 0; i < noise.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      noise[i] = seed >>> 24;
    }
    for (const unit of [0, 1]) {
      const tex = gl.createTexture();
      if (!tex) throw new Error("Texture unavailable");
      textures.push(tex);
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      const wrap = unit === 0 ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (unit === 0)
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.R8,
          512,
          512,
          0,
          gl.RED,
          gl.UNSIGNED_BYTE,
          noise
        );
      else
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RG8,
          2048,
          1,
          0,
          gl.RG,
          gl.UNSIGNED_BYTE,
          bands()
        );
      gl.uniform1i(
        gl.getUniformLocation(program, unit === 0 ? "noiseMap" : "belts"),
        unit
      );
    }
    const uniforms = Object.fromEntries(
      ["world", "spin", "time", "roll", "inclination", "framing", "px"].map(
        name => [name, gl.getUniformLocation(program, name)]
      )
    );
    return {
      draw(view: View, width: number, height: number) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(
          uniforms.framing,
          width / view.radius,
          height / view.radius
        );
        gl.uniform1f(
          uniforms.px,
          (0.82 * width) / (canvas.width * view.radius)
        );
        gl.uniform1i(uniforms.world, view.world);
        gl.uniform1f(uniforms.time, view.time);
        gl.uniform1f(uniforms.spin, view.spin);
        gl.uniform1f(uniforms.roll, view.roll);
        gl.uniform1f(uniforms.inclination, view.inclination);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      destroy,
    };
  } catch (error) {
    destroy();
    if (import.meta.env.DEV) console.warn(error);
    return null;
  }
}
