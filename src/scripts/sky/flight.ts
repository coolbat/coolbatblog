import type { View } from "./renderer";

const TAU = Math.PI * 2;
const { sin, cos, sqrt } = Math;
type Pen = CanvasRenderingContext2D;
export type Flight = View & {
  width: number;
  height: number;
  x: number;
  y: number;
  travel: number;
  warp: number;
  panX: number;
  panY: number;
  panorama: boolean;
};

function sprite(rgb: string, moon = false) {
  const image = document.createElement("canvas");
  image.width = image.height = 96;
  const ctx = image.getContext("2d")!;
  if (moon) {
    const gradient = ctx.createRadialGradient(23, 27, 2, 30, 31, 67);
    gradient.addColorStop(0, "#ffeed1");
    gradient.addColorStop(0.32, "#ceac85");
    gradient.addColorStop(0.5, "#807067");
    gradient.addColorStop(0.64, "#252638");
    gradient.addColorStop(0.86, "#111526");
    gradient.addColorStop(1, "#394873");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(48, 48, 46, 0, TAU);
    ctx.fill();
    ctx.clip();
    for (let i = 0; i < 220; i++) {
      const x = 48 + sin(i * 23.5) * 44,
        y = 48 + cos(i * 41.2) * 46;
      const r = 0.6 + 2.2 * (0.5 + 0.5 * sin(27 * i));
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fillStyle = "#1c192717";
      ctx.fill();
    }
  } else {
    const gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    gradient.addColorStop(0, "#fff");
    gradient.addColorStop(0.066, "#fffcf5");
    gradient.addColorStop(0.14, "rgba(" + rgb + ",.75)");
    gradient.addColorStop(0.29, "rgba(" + rgb + ",.25)");
    gradient.addColorStop(0.6, "rgba(" + rgb + ",.071)");
    gradient.addColorStop(1, "rgba(" + rgb + ",0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 96, 96);
  }
  return image;
}

function streak(
  ctx: Pen,
  x: number,
  y: number,
  dx: number,
  dy: number,
  width: number,
  c: string
) {
  const trail = ctx.createLinearGradient(x, y, x + dx, y + dy);
  trail.addColorStop(0, "#fff6e5");
  trail.addColorStop(0.11, "rgba(" + c + ",.89)");
  trail.addColorStop(1, "rgba(" + c + ",0)");
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + dx, y + dy);
  ctx.lineWidth = width;
  ctx.strokeStyle = trail;
  ctx.stroke();
}

export function createFlight() {
  let seed = 8721;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const white = "149,202,255",
    gold = "255,186,104";
  const ice = sprite(white),
    sun = sprite(gold),
    moon = sprite("", true);
  const stars = Array.from({ length: 420 }, () => ({
    x: random() * 2 - 1,
    y: random() * 2 - 1,
    z: random(),
    depth: 0.4 + random() * 0.9,
    r: 0.55 + random() * 1.35,
    warm: random() < 0.28,
  }));
  const grains = Array.from({ length: 390 }, () => ({
    angle: random() * TAU,
    offset: random(),
    glow: random(),
    size: 0.48 + random() * 1.21,
  }));

  function space(ctx: Pen, f: Flight) {
    const { width: w, height: h, time: t, warp, x, y, travel } = f;
    ctx.globalCompositeOperation = "lighter";
    const phone = w < 768;
    const count = phone ? 195 : stars.length;
    // Keep moving points and streaks faint behind the introduction.
    const exposure = (sx: number, sy: number) => {
      if (f.panorama) return 1;
      const distance = phone ? sy / h - 0.51 : sx / w - 0.37;
      return 0.14 + 0.86 * Math.min(1, Math.max(0, distance * 7));
    };
    for (let i = 0; i < count; i++) {
      const s = stars[i];
      const z = (s.z + travel * s.depth) % 1;
      const scale = 0.21 + 1.58 * z * z;
      const dx = s.x * w * scale,
        dy = s.y * h * scale;
      const sx = x + dx + f.panX * s.depth * 17,
        sy = y + dy + f.panY * s.depth * 17;
      if (sx < 0 || sx > w || sy < 0 || sy > h) continue;
      ctx.globalAlpha =
        exposure(sx, sy) *
        Math.min(1, (1 - z) * 7, z * 12) *
        (0.65 + 0.32 * sin(t * 2.8 + i * 1.48));
      const size = s.r * (0.42 + z * 1.15);
      if (warp > 0.035) {
        const length = warp * (0.1 + 0.35 * z);
        ctx.strokeStyle = s.warm ? "#ffdfac" : "#c7eaff";
        ctx.lineWidth = Math.max(0.55, size * 0.63);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - dx * length, sy - dy * length);
        ctx.stroke();
      }
      if (i % 7 === 0) {
        const halo = size * 8;
        ctx.drawImage(
          s.warm ? sun : ice,
          sx - halo / 2,
          sy - halo / 2,
          halo,
          halo
        );
      } else {
        ctx.fillStyle = s.warm ? "#ffdfb8" : "#d2e6ff";
        ctx.fillRect(sx, sy, size, size);
      }
    }
    // Different orbital periods keep the scene from resetting on a short loop.
    for (let i = 0; i < 3; i++) {
      const u =
        ((t + [0.42, 3.16, 1.88][i]) % [6.8, 8.52, 5.9][i]) /
        [1.29, 1.05, 1.12][i];
      if (u > 1) continue;
      const length = Math.min(w * 0.53, h * 1.1);
      const sx = w * [0.794, 1.077, 0.63][i] - length * u;
      const sy =
        h * ((phone ? 0.44 : 0) + [0.01, 0.24, 0.08][i] * (phone ? 0.55 : 1)) +
        length * u * [0.48, 0.63, 0.57][i];
      ctx.globalAlpha =
        exposure(sx, sy) *
        Math.min(1, u * 4, (1 - u) * 3.4) *
        [0.91, 0.84, 0.48][i];
      const size = phone ? 25 : 39;
      const tail = length * 0.29;
      streak(
        ctx,
        sx,
        sy,
        tail,
        -tail * [0.48, 0.63, 0.57][i],
        i === 2 ? 1 : 1.5,
        i === 1 ? gold : white
      );
      ctx.drawImage(
        i === 1 ? sun : ice,
        sx - size / 2,
        sy - size / 2,
        size,
        size
      );
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  // Each ellipse is a tilted circle in 3D. Split its two halves across the
  // globe so a moon can visibly transit, recede, and disappear behind it.
  function orbits(ctx: Pen, f: Flight, front: boolean) {
    const { time: t, radius: R, roll, inclination: b, world } = f;
    const phone = f.width < 768;
    ctx.save();
    const k = front ? 0 : Math.PI;
    for (let n = 0; n < 3; n++) {
      const theta = [roll + 0.034, roll - 0.29, roll + 0.32][n];
      const a = R * ([2.57, 2.16, 2.8][n] - (world === 0 ? 0 : 0.42));
      const h = a * [b + 0.082, 0.31, 0.155][n];
      const angle = (t * [0.415, 0.63, 0.285][n] + [0.79, 4.2, 1.8][n]) % TAU;
      ctx.save();
      ctx.rotate(-theta);
      ctx.strokeStyle = n === 0 ? "#c0dfff57" : "#afcaff33";
      ctx.lineWidth = n === 0 ? 0.84 : 0.62;
      if (n === 1) ctx.setLineDash([2, 6]);
      ctx.beginPath();
      ctx.ellipse(0, 0, a, h, 0, k, k + Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
      const amber = n !== 1;
      if (angle < Math.PI === front) {
        const mx = cos(angle) * a,
          my = sin(angle) * h;
        const z = 1 + sin(angle) * 0.27;
        const radius = R * [0.09, 0.045, 0.027][n] * z;
        const trailLength = n === 0 ? 0.63 : 0.38;
        ctx.beginPath();
        ctx.ellipse(0, 0, a, h, 0, Math.max(k, angle - trailLength), angle);
        const start = angle - trailLength;
        const arc = ctx.createLinearGradient(
          a * cos(start),
          h * sin(start),
          mx,
          my
        );
        arc.addColorStop(0, "#fffeec00");
        arc.addColorStop(1, amber ? "#ffcf86" : "#b9eaff");
        ctx.strokeStyle = arc;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        const size = Math.max(22, radius * 5.8);
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = n === 0 ? 0.57 : 0.85;
        ctx.drawImage(
          amber ? sun : ice,
          mx - size / 2,
          my - size / 2,
          size,
          size
        );
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        if (n === 0) {
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(theta);
          ctx.drawImage(moon, -radius, -radius, radius * 2, radius * 2);
          ctx.restore();
        }
      }
      ctx.restore();
    }
    ctx.rotate(-roll);
    ctx.globalCompositeOperation = "lighter";
    const count = phone ? 168 : grains.length;
    for (let i = 0; i < count; i++) {
      const s = grains[i];
      const r = (world === 0 ? 2.345 : 1.41) + s.offset * s.offset * 0.42;
      const angle = s.angle + (t * 2.72) / (r * sqrt(r));
      const z = sin(angle);
      if (z > 0 !== front) continue;
      const x = R * r * cos(angle);
      const y = R * (b * r * z + 0.013 * sin(i * 41));
      const light = 0.5 + 0.5 * sin(3.6 * t + 20 * s.angle);
      const size = s.size * (0.94 + 0.28 * z);
      ctx.globalAlpha = (0.19 + 0.6 * light) * Math.min(1, 1.27 - s.offset);
      if (s.glow > 0.935) {
        const diam = 7 + 10 * light;
        ctx.drawImage(
          world === 0 ? sun : ice,
          x - diam / 2,
          y - diam / 2,
          diam,
          diam
        );
      } else {
        ctx.fillStyle = world === 0 ? "#ffdea6" : "#aad6ff";
        ctx.fillRect(x, y, size, size);
      }
    }
    ctx.restore();
  }

  return { space, orbits };
}
