/*
 * Small 3D painter for a 2D canvas: perspective camera, flat-shaded convex
 * solids and painter's ordering from far to near. Axes: x to the right,
 * y up and z away from the viewer.
 */
(() => {
  const HIW = window.HIW || {};
  window.HIW = HIW;

  const rgb = (hex) => [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
  const mix = (a, b, t) => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
  const css = (color, alpha = 1) =>
    `rgba(${color[0] | 0},${color[1] | 0},${color[2] | 0},${alpha})`;
  const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const middle = (points) => {
    const sum = [0, 0, 0];
    for (const point of points)
      for (let axis = 0; axis < 3; axis++) sum[axis] += point[axis];
    return sum.map((value) => value / points.length);
  };

  /** Light from the upper left. */
  const LIGHT = [-0.45, 0.8, -0.4];
  const shade = (color, normal) => {
    const light = 0.62 + 0.42 * Math.max(0, dot(normal, LIGHT));
    return [color[0] * light, color[1] * light, color[2] * light];
  };

  /** A face whose normal points away from the middle of its solid. */
  function face(points, inside, color) {
    const a = minus(points[1], points[0]);
    const b = minus(points[2], points[0]);
    const raw = [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
    const length =
      Math.hypot(...raw) *
      (dot(raw, minus(middle(points), inside)) < 0 ? -1 : 1);
    const normal = [raw[0] / length, raw[1] / length, raw[2] / length];
    return { points, normal, color: shade(color, normal) };
  }

  /**
   * Extrudes a convex outline upwards (`y`) or in depth (`z`). `taper`
   * narrows the far end. Faces: far end, near end, then the sides.
   */
  function extrude(outline, axis, from, to, color, taper = 1) {
    const cx = outline.reduce((sum, [a]) => sum + a, 0) / outline.length;
    const cb = outline.reduce((sum, [, b]) => sum + b, 0) / outline.length;
    const ring = (level, scale) =>
      outline.map(([a, b]) => {
        const u = cx + (a - cx) * scale;
        const v = cb + (b - cb) * scale;
        return axis === 'y' ? [u, level, v] : [u, v, level];
      });
    const start = ring(from, 1);
    const end = ring(to, taper);
    const inside = middle([...start, ...end]);
    return [
      face(end, inside, color),
      face(start, inside, color),
      ...outline.map((_, index) => {
        const next = (index + 1) % outline.length;
        return face(
          [start[index], start[next], end[next], end[index]],
          inside,
          color,
        );
      }),
    ];
  }

  const rect = (x, z, w, d) => [
    [x - w / 2, z - d / 2],
    [x + w / 2, z - d / 2],
    [x + w / 2, z + d / 2],
    [x - w / 2, z + d / 2],
  ];

  /** Box: faces are roof, bottom, front, right, back and left. */
  const box = (x, z, w, d, h, color, y = 0) =>
    extrude(rect(x, z, w, d), 'y', y, y + h, color);

  const circle = (x, y, r, sides = 12) =>
    Array.from({ length: sides }, (_, index) => {
      const angle = (index / sides) * Math.PI * 2;
      return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
    });

  /** Rounded rectangle from its lower left corner (x, y). */
  function rounded(x, y, w, h, r) {
    const corners = [
      [x + w - r, y + h - r],
      [x + r, y + h - r],
      [x + r, y + r],
      [x + w - r, y + r],
    ];
    return corners.flatMap(([cx, cy], corner) =>
      [0, 1, 2, 3, 4, 5].map((step) => {
        const angle = ((corner + step / 5) * Math.PI) / 2;
        return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
      }),
    );
  }

  const FONT = '"Outfit", system-ui, sans-serif';
  /** Line height relative to the font size. */
  const LINE = 1.25;

  /** Splits text into lines that fit the given width. */
  function wrap(ctx, text, size, width) {
    ctx.font = `600 100px ${FONT}`;
    const lines = [];
    for (const word of text.split(' ')) {
      const longer = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
      if (lines.length && (ctx.measureText(longer).width / 100) * size <= width)
        lines[lines.length - 1] = longer;
      else lines.push(word);
    }
    return lines;
  }

  const TAG_INK = rgb('#2b1606');
  const NEAR = 0.15;
  /** Focal length relative to the image width. */
  const FOCAL = 1.35;
  /** The target sits above the middle, because the text card covers the bottom. */
  const CENTER = 0.36;

  function createView(ctx, width, height, camera, haze) {
    const sinYaw = Math.sin(camera.yaw);
    const cosYaw = Math.cos(camera.yaw);
    const sinPitch = Math.sin(camera.pitch);
    const cosPitch = Math.cos(camera.pitch);
    const ahead = [sinYaw * cosPitch, -sinPitch, cosYaw * cosPitch];
    const right = [cosYaw, 0, -sinYaw];
    const up = [sinYaw * sinPitch, cosPitch, cosYaw * sinPitch];
    const eye = [
      camera.at[0] - ahead[0] * camera.dist,
      camera.at[1] - ahead[1] * camera.dist,
      camera.at[2] - ahead[2] * camera.dist,
    ];
    // Narrow screens keep the same view by using the wider of the two sides.
    const focal = Math.min(width, height * 1.15) * FOCAL;

    const depthOf = (point) => dot(minus(point, eye), ahead);
    function project(point) {
      const from = minus(point, eye);
      const depth = dot(from, ahead);
      if (depth < NEAR) return null;
      const scale = focal / depth;
      return {
        x: width / 2 + dot(from, right) * scale,
        y: height * CENTER - dot(from, up) * scale,
        scale,
        depth,
      };
    }
    const hazed = (color, depth) =>
      mix(
        color,
        haze.color,
        Math.min(
          0.85,
          Math.max(0, (depth - haze.from) / (haze.to - haze.from)),
        ),
      );

    /** Cuts away the part of a polygon that is behind the camera. */
    function clip(points) {
      if (points.every((point) => depthOf(point) >= NEAR)) return points;
      const kept = [];
      points.forEach((point, index) => {
        const next = points[(index + 1) % points.length];
        const a = depthOf(point) - NEAR * 1.01;
        const b = depthOf(next) - NEAR * 1.01;
        if (a >= 0) kept.push(point);
        if (a >= 0 === b >= 0) return;
        const t = a / (a - b);
        kept.push([
          point[0] + (next[0] - point[0]) * t,
          point[1] + (next[1] - point[1]) * t,
          point[2] + (next[2] - point[2]) * t,
        ]);
      });
      return kept;
    }

    function trace(points) {
      const kept = clip(points);
      if (kept.length < 3) return false;
      ctx.beginPath();
      for (const point of kept) {
        const spot = project(point);
        if (spot) ctx.lineTo(spot.x, spot.y);
      }
      ctx.closePath();
      return true;
    }

    function fill(points, color, alpha = 1) {
      if (!trace(points)) return;
      ctx.fillStyle = css(color, alpha);
      ctx.fill();
    }

    function drawFace(item, alpha = 1) {
      if (dot(item.normal, minus(item.points[0], eye)) >= 0) return;
      const depth = Math.max(0, depthOf(item.points[0]));
      const color = hazed(item.color, depth);
      if (!trace(item.points)) return;
      ctx.fillStyle = css(color, alpha);
      ctx.fill();
      // A thin edge in the same colour hides the seams between faces.
      if (alpha === 1) {
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
      for (const mark of item.marks || [])
        fill(mark.points, hazed(mark.color, depth), alpha);
    }

    function line(points, color, thickness, alpha = 1) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = css(color, alpha);
      ctx.beginPath();
      let open = false;
      let scale = 0;
      for (const point of points) {
        const spot = project(point);
        if (!spot) {
          open = false;
          continue;
        }
        if (open) ctx.lineTo(spot.x, spot.y);
        else ctx.moveTo(spot.x, spot.y);
        open = true;
        scale = Math.max(scale, spot.scale);
      }
      ctx.lineWidth = Math.max(0.6, Math.min(8, thickness * scale));
      ctx.stroke();
    }

    /** Glowing ball: bright core and soft light. */
    function glow(point, radius, color, alpha = 1) {
      const spot = project(point);
      if (!spot) return;
      const r = radius * spot.scale;
      const light = ctx.createRadialGradient(
        spot.x,
        spot.y,
        0,
        spot.x,
        spot.y,
        r,
      );
      light.addColorStop(0, css(mix(color, [255, 255, 255], 0.6), alpha));
      light.addColorStop(0.25, css(color, alpha * 0.75));
      light.addColorStop(1, css(color, 0));
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.arc(spot.x, spot.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    /** Text painted on a plane; `along` and `down` are its axes in the world. */
    function painted(corner, along, down, lines, size, color, alpha, weight) {
      const start = project(corner);
      const a = project([
        corner[0] + along[0],
        corner[1] + along[1],
        corner[2] + along[2],
      ]);
      const b = project([
        corner[0] + down[0],
        corner[1] + down[1],
        corner[2] + down[2],
      ]);
      if (!start || !a || !b) return;
      ctx.save();
      ctx.transform(
        (a.x - start.x) / 100,
        (a.y - start.y) / 100,
        (b.x - start.x) / 100,
        (b.y - start.y) / 100,
        start.x,
        start.y,
      );
      ctx.font = `${weight} ${size * 100}px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = css(color, alpha);
      lines.forEach((text, index) => {
        ctx.fillText(text, 0, index * size * LINE * 100);
      });
      ctx.restore();
    }

    /** Text on an upright plane facing the viewer; `corner` is its top left. */
    const text = (corner, lines, size, color, alpha = 1, weight = 600) =>
      painted(corner, [1, 0, 0], [0, -1, 0], lines, size, color, alpha, weight);

    /** Text lying on the ground, read from the near side. */
    const groundText = (corner, lines, size, color, alpha = 1) =>
      painted(corner, [1, 0, 0], [0, 0, -1], lines, size, color, alpha, 700);

    /** A name tag above an object, always facing the viewer. */
    function tag(point, label, color, alpha = 1) {
      const spot = project(point);
      if (!spot) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 14px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const half = ctx.measureText(label).width / 2 + 10;
      // The tag stays inside the image; its tip points at the object.
      const x = Math.max(half + 6, Math.min(width - half - 6, spot.x));
      const y = spot.y - 24;
      ctx.fillStyle = css(color);
      ctx.beginPath();
      ctx.roundRect(x - half, y - 13, half * 2, 26, 9);
      ctx.moveTo(spot.x - 7, y + 12);
      ctx.lineTo(spot.x + 7, y + 12);
      ctx.lineTo(spot.x, spot.y);
      ctx.fill();
      ctx.fillStyle = css(TAG_INK);
      ctx.fillText(label, x, y + 1);
      ctx.restore();
    }

    /** Solids from the farthest to the nearest; parts at one spot by layer. */
    function draw(solids) {
      const order = solids.map((solid) => ({
        solid,
        depth: solid.at[0] * sinYaw + solid.at[1] * cosYaw,
      }));
      order.sort(
        (a, b) =>
          b.depth - a.depth || (a.solid.layer || 0) - (b.solid.layer || 0),
      );
      for (const { solid } of order) {
        for (const item of solid.faces || []) drawFace(item);
        if (solid.paint) solid.paint(view);
      }
    }

    /** Height of the horizon on screen (may be outside the image). */
    const horizon = height * CENTER - focal * Math.tan(camera.pitch);

    const view = {
      ctx,
      width,
      height,
      horizon,
      project,
      fill,
      face: drawFace,
      line,
      glow,
      text,
      groundText,
      tag,
      draw,
    };
    return view;
  }

  /** Repeatable random numbers from a fixed seed (mulberry32). */
  function random(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  HIW.scene3d = {
    rgb,
    extrude,
    box,
    circle,
    rounded,
    wrap,
    LINE,
    FONT,
    createView,
    random,
  };
})();
