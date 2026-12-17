/*
 * The world as a 3D model: a home with a giant laptop and a router, the
 * operator with its DNS resolver, the DNS name servers across the water and
 * the AWS VPC. A packet flies as a ball of light from stop to stop, and the
 * camera follows it.
 */
(() => {
  const HIW = window.HIW;
  const { rgb, extrude, box, circle, rounded, createView, random } =
    HIW.scene3d;

  const accent = rgb('#ffb25e');
  const mint = rgb('#9fdcc7');
  const paper = rgb('#fbf6ee');
  const sky = rgb('#9fd3e6');
  const sun = rgb('#ffd7a3');
  const violet = rgb('#c4b2f5');
  const rose = rgb('#f2b6c6');
  const night = rgb('#10153a');
  const ink = rgb('#2b1606');
  const screen = rgb('#1d2244');
  const steel = rgb('#9aa3b6');
  const steelDark = rgb('#5d6788');
  const land = rgb('#23486a');
  const farLand = rgb('#2a5570');
  const water = rgb('#122c5c');
  const hazeColor = rgb('#6a5590');
  const green = rgb('#4f8a6b');

  /** Packet colours: ARP, request and reply. */
  const COLORS = { arp: violet, ask: accent, reply: mint };

  /* ---------- Places ---------- */

  /** Laptop: middle of the screen and the plane of its front. */
  const LAP = { x: -2.6, z: -10.4 };
  const SCREEN = { left: LAP.x - 1.58, bottom: 0.4, w: 3.16, h: 2.06 };
  const ROUTER = { x: 1.5, z: -10.2, w: 1.4, d: 0.8, h: 0.42 };
  const DECK = 0.12;
  const ISP = { x: 3.6, z: -5, w: 2.6, d: 1.8, h: 2 };
  const HOP = { w: 0.9, d: 0.9, h: 0.8 };
  const HOPS = [
    { x: 3.6, z: -0.8 },
    { x: 3.6, z: 8.2 },
    { x: 8.8, z: 8.2 },
  ].map((place) => ({ ...place, ...HOP }));
  const ROOT = { x: -7.4, z: 10.2, w: 1.5, d: 1.5, h: 3.6 };
  const TLD = { x: -2.8, z: 11.6, w: 2.1, d: 1.4, h: 2.5 };
  const LOUHI = { x: -0.5, z: 10.5, w: 1.6, d: 1.1, h: 1 };
  const R53 = { x: 0.8, z: 14.6, w: 2.1, d: 1.4, h: 2.7 };
  const IGW = { x: 8.8, z: 10.3 };
  const ALB = { x: 8.8, z: 12.3, w: 2.6, d: 1.1, h: 1 };
  const EC2 = { x: 9.6, z: 16.2, w: 1.8, d: 1.5, h: 2.1 };
  const Y = 0.06;
  const TRUNK_Z = 8.2;

  /* ---------- Cameras ---------- */

  const overview = { at: [1, 0, 2.5], yaw: 0.25, pitch: 0.7, dist: 46 };
  const laptop = (yaw, dist, pitch = 0.12) => ({
    at: [LAP.x, 1.35, LAP.z],
    yaw,
    pitch,
    dist,
  });
  const cameras = {
    url: laptop(-0.1, 6.6),
    cache: laptop(0.05, 6.2, 0.1),
    arp: { at: [-0.5, 0.8, -10.4], yaw: 0.15, pitch: 0.38, dist: 9 },
    dnsq: { at: [-0.3, 0.8, -10.4], yaw: 0.28, pitch: 0.45, dist: 9.5 },
    resolver: { at: [2.8, 1.1, -6.6], yaw: 0.45, pitch: 0.42, dist: 12 },
    root: { at: [-6.4, 1.6, 9.8], yaw: -0.35, pitch: 0.36, dist: 11.5 },
    tld: { at: [-1.9, 1, 11.4], yaw: -0.1, pitch: 0.42, dist: 11 },
    zone: { at: [0.6, 1.3, 14.2], yaw: 0.25, pitch: 0.38, dist: 10.5 },
    cached: laptop(0.1, 6.8, 0.14),
    syn: { at: [1.6, 0.6, -8.6], yaw: 0.3, pitch: 0.5, dist: 11 },
    hops: { at: [7.4, 0.8, 9.4], yaw: 0.3, pitch: 0.8, dist: 14.5 },
    tcp: { at: [8.8, 0.8, 11.4], yaw: 0.25, pitch: 0.7, dist: 11.5 },
    tls: laptop(0.15, 7, 0.14),
    http: { at: [8.8, 0.8, 12], yaw: 0.2, pitch: 0.7, dist: 10.5 },
    ec2: { at: [9.2, 0.8, 14.6], yaw: 0.45, pitch: 0.6, dist: 11.5 },
    response: laptop(0.1, 6.8),
    render: laptop(-0.05, 6.4),
  };

  /* ---------- Routes ---------- */

  const top = (place, lift = 0.35) => [place.x, place.h + lift, place.z];
  /** A path through a box: in at the near side, over the top, out the far side. */
  const through = (place, h, d) => [
    [place.x, Y, place.z - d / 2],
    [place.x, h + 0.3, place.z],
    [place.x, Y, place.z + d / 2],
  ];

  const lap = [LAP.x + 1.75, 0.6, LAP.z + 0.06];
  const routerTop = [ROUTER.x, DECK + ROUTER.h + 0.3, ROUTER.z];
  const lan = [
    lap,
    [LAP.x + 2, DECK + 0.02, LAP.z + 0.06],
    [ROUTER.x - ROUTER.w / 2, DECK + 0.02, ROUTER.z],
    routerTop,
  ];
  const ispTop = top(ISP, 0.3);
  const uplink = [
    routerTop,
    [ROUTER.x + ROUTER.w / 2, DECK + 0.02, ROUTER.z],
    [ROUTER.x + 1.1, Y, ROUTER.z],
    [ROUTER.x + 1.1, Y, -7.6],
    [ISP.x, Y, -7.6],
    [ISP.x, Y, ISP.z - ISP.d / 2],
    ispTop,
  ];
  /** From the operator over the hops to the trunk junction across the water. */
  const crossing = [
    ispTop,
    [ISP.x, Y, ISP.z + ISP.d / 2],
    ...through(HOPS[0], HOP.h, HOP.d),
    [HOPS[1].x, Y, HOPS[1].z - HOP.d / 2],
    [HOPS[1].x, HOP.h + 0.3, HOPS[1].z],
  ];
  const west = (place) => [
    [HOPS[1].x, HOP.h + 0.3, HOPS[1].z],
    [HOPS[1].x - HOP.w / 2, Y, TRUNK_Z],
    [place.x, Y, TRUNK_Z],
    [place.x, Y, place.z - place.d / 2],
    top(place, 0.3),
  ];
  const toRoot = [...crossing, ...west(ROOT)];
  const toTld = [...crossing, ...west(TLD)];
  const toZone = [...crossing, ...west(R53)];
  const igwTop = [IGW.x, 1.75, IGW.z];
  const toAws = [
    ...crossing,
    [HOPS[1].x + HOP.w / 2, Y, TRUNK_Z],
    [HOPS[2].x - HOP.w / 2, Y, TRUNK_Z],
    [HOPS[2].x, HOP.h + 0.3, HOPS[2].z],
    [HOPS[2].x, Y, HOPS[2].z + HOP.d / 2],
    [IGW.x, Y, IGW.z],
    igwTop,
  ];
  const albTop = top(ALB, 0.3);
  const toAlb = [
    igwTop,
    [IGW.x, Y, IGW.z + 0.3],
    [ALB.x, Y, ALB.z - ALB.d / 2],
    albTop,
  ];
  const ec2Top = top(EC2, 0.3);
  const toEc2 = [
    albTop,
    [ALB.x + 0.6, Y, ALB.z + ALB.d / 2],
    [ALB.x + 0.6, Y, 14.6],
    [EC2.x, Y, 14.6],
    [EC2.x, Y, EC2.z - EC2.d / 2],
    ec2Top,
  ];
  const back = (path) => [...path].reverse();

  /** The whole way from the laptop to the load balancer and back. */
  const toServer = [lan, uplink, toAws, toAlb];
  const out = (kind, message) => toServer.map((path) => [kind, path, message]);
  const home = (kind, message) =>
    [...toServer].reverse().map((path) => [kind, back(path), message]);

  /**
   * Each stop's route from the previous one, as coloured legs. The last word
   * of a leg names the message the packet carries (`msgs` in the texts).
   */
  const routes = {
    arp: [
      ['arp', lan, 'arpAsk'],
      ['arp', back(lan), 'arpReply'],
    ],
    dnsq: [['ask', lan, 'dnsAsk']],
    resolver: [['ask', uplink, 'dnsAsk']],
    root: [['ask', toRoot, 'dnsAsk']],
    tld: [
      ['reply', back(toRoot), 'toTld'],
      ['ask', toTld, 'dnsAsk'],
    ],
    zone: [
      ['reply', back(toTld), 'toZone'],
      ['ask', toZone, 'dnsAsk'],
    ],
    cached: [
      ['reply', back(toZone), 'answer'],
      ['reply', back(uplink), 'answer'],
      ['reply', back(lan), 'answer'],
    ],
    syn: [['ask', lan, 'syn']],
    hops: [
      ['ask', uplink, 'syn'],
      ['ask', toAws, 'syn'],
      ['ask', toAlb, 'syn'],
    ],
    // The handshake: SYN-ACK all the way home and ACK all the way back.
    tcp: [...home('reply', 'synAck'), ...out('ask', 'ack')],
    tls: [...out('ask', 'hello'), ...home('reply', 'serverHello')],
    http: out('ask', 'get'),
    ec2: [
      ['ask', toEc2, 'albSyn'],
      ['reply', back(toEc2), 'albSynAck'],
      ['ask', toEc2, 'albGet'],
    ],
    response: [['reply', back(toEc2), 'ok'], ...home('reply', 'okTls')],
  };

  /** Flattens coloured legs into one path with a colour for every part. */
  function flatten(legs) {
    const points = [];
    const colors = [];
    const messages = [];
    for (const [kind, path, message] of legs)
      for (const point of path) {
        const last = points[points.length - 1];
        if (
          last &&
          last[0] === point[0] &&
          last[1] === point[1] &&
          last[2] === point[2]
        )
          continue;
        if (points.length) {
          colors.push(COLORS[kind]);
          messages.push(message);
        }
        points.push(point);
      }
    const lengths = points
      .slice(1)
      .map((point, index) =>
        Math.hypot(
          point[0] - points[index][0],
          point[1] - points[index][1],
          point[2] - points[index][2],
        ),
      );
    const total = lengths.reduce((sum, part) => sum + part, 0);
    return { points, colors, messages, lengths, total };
  }

  /** Point and colour on a route after the share `t` of the trip. */
  function along(route, t) {
    let left = route.total * Math.max(0, Math.min(1, t));
    for (let index = 0; index < route.lengths.length; index++) {
      if (left > route.lengths[index]) {
        left -= route.lengths[index];
        continue;
      }
      const part = route.lengths[index] ? left / route.lengths[index] : 0;
      const a = route.points[index];
      const b = route.points[index + 1];
      return {
        point: [
          a[0] + (b[0] - a[0]) * part,
          a[1] + (b[1] - a[1]) * part,
          a[2] + (b[2] - a[2]) * part,
        ],
        color: route.colors[index],
        message: route.messages[index],
      };
    }
    return {
      point: route.points[route.points.length - 1],
      color: route.colors[route.colors.length - 1],
      message: route.messages[route.messages.length - 1],
    };
  }

  /* ---------- Still scenery ---------- */

  const flat = (x, z, w, d, y = 0.01) => [
    [x - w / 2, y, z - d / 2],
    [x + w / 2, y, z - d / 2],
    [x + w / 2, y, z + d / 2],
    [x - w / 2, y, z + d / 2],
  ];

  /** Rectangle on a box wall: `side` 2 = front, 3 = right, 4 = back, 5 = left. */
  function onWall(side, x, z, w, d, u, y, width, height) {
    const at = (offset, level) =>
      side === 2
        ? [x + offset, level, z - d / 2]
        : side === 4
          ? [x + offset, level, z + d / 2]
          : side === 3
            ? [x + w / 2, level, z + offset]
            : [x - w / 2, level, z + offset];
    return [
      at(u - width / 2, y),
      at(u + width / 2, y),
      at(u + width / 2, y + height),
      at(u - width / 2, y + height),
    ];
  }

  /** A building with lit windows and a pitched roof when it is low. */
  function building(x, z, w, d, h, color, next, dark = false) {
    const faces = box(x, z, w, d, h, color);
    for (const side of [2, 3, 4, 5]) {
      const wide = side % 2 ? d : w;
      const columns = Math.max(2, Math.round(wide / 0.42));
      const rows = Math.max(1, Math.floor((h - 0.25) / 0.5));
      const marks = [];
      for (let row = 0; row < rows; row++)
        for (let column = 0; column < columns; column++) {
          const lit = dark ? 0 : next();
          marks.push({
            points: onWall(
              side,
              x,
              z,
              w,
              d,
              ((column + 0.5) / columns - 0.5) * wide * 0.9,
              0.25 + row * 0.5,
              0.17,
              0.24,
            ),
            color: lit > 0.45 ? (lit > 0.9 ? sky : sun) : night,
          });
        }
      faces[side].marks = marks;
    }
    const parts = [{ at: [x, z], faces }];
    if (h < 1.4)
      parts.push({
        at: [x, z],
        layer: 1,
        faces: extrude(
          box(x, z, w * 1.1, d * 1.1, 0, color)[0].points.map(([a, , b]) => [
            a,
            b,
          ]),
          'y',
          h,
          h + 0.7,
          rgb('#a8566a'),
          0.12,
        ),
      });
    return parts;
  }

  function tree(x, z, s = 1) {
    return [
      { at: [x, z], faces: box(x, z, 0.12 * s, 0.12 * s, 0.3 * s, steelDark) },
      {
        at: [x, z],
        layer: 1,
        faces: extrude(
          circle(x, z, 0.42 * s, 6),
          'y',
          0.25 * s,
          1.35 * s,
          green,
          0.05,
        ),
      },
    ];
  }

  /** A server house: lit band, rack slots and a sign on its front. */
  function serverHouse(place, color) {
    const { x, z, w, d, h } = place;
    const faces = box(x, z, w, d, h, color);
    for (const side of [2, 3, 4, 5]) {
      const wide = side % 2 ? d : w;
      const rows = Math.floor((h - 0.95) / 0.32);
      const marks = [
        {
          points: onWall(side, x, z, w, d, 0, h - 0.28, wide * 0.86, 0.1),
          color: sky,
        },
      ];
      for (let row = 0; row < rows; row++)
        marks.push({
          points: onWall(
            side,
            x,
            z,
            w,
            d,
            0,
            0.3 + row * 0.32,
            wide * 0.7,
            0.14,
          ),
          color: row % 3 === 1 ? sun : night,
        });
      faces[side].marks = marks;
    }
    return { at: [x, z], faces };
  }

  /** A small router box with blinking lights. */
  function hopBox(place, index) {
    const { x, z } = place;
    return {
      at: [x, z],
      faces: box(x, z, HOP.w, HOP.d, HOP.h, rgb('#4a5aa8')),
      paint(view) {
        const time = view.time;
        for (let led = 0; led < 3; led++) {
          const on = Math.sin(time * 4 + led * 2.1 + index) > 0;
          view.glow(
            [x - 0.25 + led * 0.25, 0.55, z - HOP.d / 2 - 0.02],
            0.16,
            led === 1 ? sun : mint,
            on ? 0.95 : 0.3,
          );
        }
      },
    };
  }

  function neighbourhood() {
    const next = random(24);
    const colors = ['#4a5aa8', '#5b6ab8', '#6d5fa8', '#3f7494', '#8a6098'].map(
      rgb,
    );
    const solids = [];
    const pick = () => colors[Math.floor(next() * colors.length)];
    for (const [x, z, w, d, h] of [
      [-7.6, -12.6, 1.4, 1.2, 1],
      [-7.8, -9.6, 1.3, 1.2, 1.1],
      [-6.8, -6.8, 1.5, 1.4, 2.4],
      [-3.4, -6.6, 1.6, 1.4, 1.1],
      [6.4, -12.4, 1.4, 1.2, 1],
      [6.8, -9.4, 1.5, 1.3, 2.2],
      [7.2, -5.8, 1.6, 1.4, 3],
      [0.4, -6.4, 1.3, 1.2, 1],
      [-9.6, -3, 1.6, 1.4, 2.8],
      [-5.6, -2.6, 1.6, 1.4, 1.8],
      [-1.4, -2.8, 1.4, 1.3, 1.1],
      [8.4, -1.8, 1.6, 1.4, 2.4],
      [-10.4, 13.6, 1.4, 1.2, 1.1],
      [13.6, 12, 1.6, 1.4, 2],
    ])
      solids.push(...building(x, z, w, d, h, pick(), next));
    solids.push(
      ...building(
        LOUHI.x,
        LOUHI.z,
        LOUHI.w,
        LOUHI.d,
        LOUHI.h,
        colors[3],
        next,
        true,
      ),
    );
    for (const [x, z, s] of [
      [-5.2, -12.8, 1],
      [-5.6, -8.2, 0.8],
      [3.4, -12.6, 1.1],
      [4.6, -8.6, 0.9],
      [-8.4, 0.8, 1.1],
      [-3.4, 0.6, 1],
      [0.8, 0.9, 1.1],
      [6.6, 0.6, 1.2],
      [10.4, 0.2, 1],
      [-9.8, 7.6, 1.1],
      [-10.6, 10.4, 1.3],
      [-4.6, 15.8, 1.2],
      [-1.8, 17, 1.1],
      [3, 17.6, 1.3],
      [-9.2, 16.4, 1.4],
      [14.4, 8.4, 1.2],
      [14.8, 16.6, 1.3],
    ])
      solids.push(...tree(x, z, s));
    return solids;
  }

  /** Hills on the horizon. */
  const hills = [
    [-34, 52, 15, 7],
    [-14, 60, 17, 9],
    [6, 56, 13, 6],
    [24, 62, 18, 10],
    [44, 54, 15, 7],
  ].map(([x, z, r, h]) => ({
    at: [x, z],
    faces: extrude(circle(x, z, r, 9), 'y', 0, h, farLand, 0.18),
  }));

  const homeCenter = [-0.6, -10.5];
  const platform = {
    at: [homeCenter[0], homeCenter[1] + 1.6],
    faces: extrude(
      circle(homeCenter[0], homeCenter[1], 3.6, 24),
      'y',
      0,
      DECK,
      rgb('#4a5aa8'),
    ),
    paint(view) {
      view.line(lan.slice(1, 3), accent, 0.06, 0.7);
      view.line(
        [
          uplink[1],
          [ROUTER.x + 1.1, DECK + 0.02, ROUTER.z],
          [ROUTER.x + 1.1, DECK + 0.02, -8.8],
        ],
        accent,
        0.06,
        0.7,
      );
    },
  };

  /** The giant laptop: lid with screen, and the keyboard deck in front. */
  const lid = {
    at: [LAP.x, LAP.z],
    faces: (() => {
      const faces = extrude(
        rounded(LAP.x - 1.7, DECK + 0.14, 3.4, 2.3, 0.16),
        'z',
        LAP.z,
        LAP.z + 0.12,
        rgb('#7c88c8'),
      );
      faces[1].marks = [
        {
          points: rounded(
            SCREEN.left,
            SCREEN.bottom,
            SCREEN.w,
            SCREEN.h,
            0.1,
          ).map(([x, y]) => [x, y, LAP.z]),
          color: screen,
        },
      ];
      return faces;
    })(),
  };
  const deck = {
    at: [LAP.x, LAP.z - 0.85],
    faces: (() => {
      const faces = box(
        LAP.x,
        LAP.z - 0.82,
        3.6,
        1.5,
        0.14,
        rgb('#7c88c8'),
        DECK,
      );
      const level = DECK + 0.141;
      faces[0].marks = [
        { points: flat(LAP.x, LAP.z - 0.52, 3, 0.62, level), color: steelDark },
        { points: flat(LAP.x, LAP.z - 1.2, 1, 0.42, level), color: steel },
      ];
      return faces;
    })(),
  };

  const router = {
    at: [ROUTER.x, ROUTER.z],
    faces: box(
      ROUTER.x,
      ROUTER.z,
      ROUTER.w,
      ROUTER.d,
      ROUTER.h,
      rgb('#3f7494'),
      DECK,
    ),
    paint(view) {
      const { x, z, w, d, h } = ROUTER;
      for (const side of [-1, 1])
        view.line(
          [
            [x + side * (w / 2 - 0.15), DECK + h, z + d / 2 - 0.1],
            [x + side * (w / 2 + 0.05), DECK + h + 1, z + d / 2 - 0.1],
          ],
          steel,
          0.06,
        );
      for (let led = 0; led < 4; led++) {
        const on = Math.sin(view.time * 5 + led * 1.7) > -0.2;
        view.glow(
          [x - 0.42 + led * 0.28, DECK + 0.22, z - d / 2 - 0.02],
          0.15,
          led === 0 ? sun : mint,
          on ? 0.95 : 0.25,
        );
      }
    },
  };

  const isp = [
    serverHouse(ISP, rgb('#3f8aa6')),
    {
      at: [ISP.x, ISP.z],
      layer: 1,
      paint(view) {
        // Antenna mast on the roof.
        view.line(
          [
            [ISP.x + 0.7, ISP.h, ISP.z],
            [ISP.x + 0.7, ISP.h + 1.2, ISP.z],
          ],
          steel,
          0.06,
        );
        view.glow([ISP.x + 0.7, ISP.h + 1.25, ISP.z], 0.22, rose, 0.9);
      },
    },
  ];

  /** Internet Gateway: a gate at the edge of the VPC. */
  const gate = [
    {
      at: [IGW.x - 1, IGW.z],
      faces: box(IGW.x - 1, IGW.z, 0.3, 0.3, 1.5, steel),
    },
    {
      at: [IGW.x + 1, IGW.z],
      faces: box(IGW.x + 1, IGW.z, 0.3, 0.3, 1.5, steel),
    },
    {
      at: [IGW.x, IGW.z],
      layer: 1,
      faces: box(IGW.x, IGW.z, 2.3, 0.34, 0.3, sky, 1.5),
    },
  ];

  const albHouse = (() => {
    const { x, z, w, d, h } = ALB;
    const faces = box(x, z, w, d, h, rgb('#c07a45'));
    for (const side of [2, 4])
      faces[side].marks = [-0.8, 0, 0.8].map((u) => ({
        points: onWall(side, x, z, w, d, u, 0.3, 0.5, 0.4),
        color: sun,
      }));
    return { at: [x, z], faces };
  })();

  /** Signs painted on the fronts of the name servers. */
  const sign = (place, label, size) => ({
    at: [place.x, place.z],
    layer: 1,
    paint(view) {
      view.text(
        [
          place.x - place.w / 2 + 0.16,
          place.h - 0.42,
          place.z - place.d / 2 - 0.01,
        ],
        [label],
        size,
        paper,
      );
    },
  });

  const scenery = [
    ...hills,
    ...neighbourhood(),
    platform,
    lid,
    deck,
    router,
    ...isp,
    ...HOPS.map(hopBox),
    serverHouse(ROOT, rgb('#6d5fa8')),
    sign(ROOT, '.', 0.6),
    serverHouse(TLD, rgb('#3f7494')),
    sign(TLD, '.fi', 0.34),
    serverHouse(R53, rgb('#8a6098')),
    sign(R53, '53', 0.34),
    ...gate,
    albHouse,
    serverHouse(EC2, rgb('#5b6ab8')),
  ];

  /* ---------- Ground, water, cables and the VPC ---------- */

  const stars = (() => {
    const next = random(11);
    return Array.from({ length: 46 }, () => [next(), next(), 1 + next()]);
  })();

  const outline = (x0, z0, x1, z1) => [
    [x0, 0.03, z0],
    [x1, 0.03, z0],
    [x1, 0.03, z1],
    [x0, 0.03, z1],
    [x0, 0.03, z0],
  ];

  function ground(view, time) {
    const { ctx, width, height, horizon } = view;
    const heaven = ctx.createLinearGradient(
      0,
      Math.min(0, horizon - height * 0.6),
      0,
      Math.max(1, horizon),
    );
    heaven.addColorStop(0, '#0d1236');
    heaven.addColorStop(0.65, '#4a3f7e');
    heaven.addColorStop(1, '#e79a8c');
    ctx.fillStyle = heaven;
    ctx.fillRect(0, 0, width, height);
    if (horizon > 0) {
      ctx.fillStyle = '#fbf6ee';
      for (const [x, y, r] of stars) {
        ctx.globalAlpha = 0.75 * (1 - y);
        ctx.fillRect(x * width, y * horizon * 0.7, r, r);
      }
      ctx.globalAlpha = 1;
    }
    view.fill(flat(0, -298, 1600, 600, 0), land);
    view.fill(flat(0, 4, 1600, 4, 0), water);
    view.fill(flat(0, 306, 1600, 600, 0), farLand);
    for (const z of [2, 6])
      view.line(
        [
          [-40, 0.02, z],
          [40, 0.02, z],
        ],
        sky,
        0.07,
        0.5,
      );
    for (let wave = 0; wave < 16; wave++) {
      const x = ((wave * 5.3 + time * 0.25) % 30) - 15;
      const z = 2.5 + ((wave * 1.7) % 3);
      view.line(
        [
          [x, 0.02, z],
          [x + 0.7, 0.02, z],
        ],
        sky,
        0.04,
        0.4,
      );
    }
    // AWS region with the VPC and its two subnets.
    view.fill(flat(9.2, 14.3, 9.4, 9.6), rgb('#34507c'));
    view.fill(flat(9.2, 12.4, 7.4, 2.9, 0.015), rgb('#2f6b8a'));
    view.fill(flat(9.2, 16.3, 7.4, 3.4, 0.015), rgb('#4a3f7e'));
    view.line(outline(5, 10.3, 13.4, 18.4), sun, 0.05, 0.7);
    view.groundText([5.3, 0.02, 10.88], ['VPC 10.0.0.0/16'], 0.28, sun, 0.9);
    view.groundText(
      [5.7, 0.02, 13.65],
      ['Public subnet 10.0.1.0/24'],
      0.3,
      sky,
      0.9,
    );
    view.groundText(
      [5.7, 0.02, 17.8],
      ['Private subnet 10.0.2.0/24'],
      0.3,
      violet,
      0.9,
    );
    view.groundText([5.4, 0.02, 9.6], ['AWS'], 0.5, paper, 0.8);
    // Cables, also under the water.
    for (const path of [uplink.slice(2, 6), toAws, toZone, toTld, toRoot])
      view.line(
        path.filter((point) => point[1] === Y),
        accent,
        0.07,
        0.5,
      );
    view.line(
      toAlb.filter((point) => point[1] === Y),
      accent,
      0.07,
      0.5,
    );
    view.line(
      toEc2.filter((point) => point[1] === Y),
      accent,
      0.07,
      0.5,
    );
    // The land melts into the horizon.
    if (horizon > -height * 0.4) {
      const fade = height * 0.16;
      const mist = ctx.createLinearGradient(0, horizon, 0, horizon + fade);
      mist.addColorStop(0, '#e79a8c');
      mist.addColorStop(0.35, '#a06f92b0');
      mist.addColorStop(1, '#6a559000');
      ctx.fillStyle = mist;
      ctx.fillRect(0, horizon, width, fade);
    }
  }

  /* ---------- The laptop screen ---------- */

  const front = LAP.z - 0.01;
  const onScreen = (points) => points.map(([x, y]) => [x, y, front]);
  const fadeIn = (since, delay) =>
    Math.max(0, Math.min(1, (since - delay) / 0.35));

  /**
   * Browser on the screen: the address bar and below it lines of text, a
   * loading bar or the page. `since` is the time in seconds since arrival.
   */
  function browser(view, words, shown, since) {
    const { left, bottom, w, h } = SCREEN;
    const right = left + w;
    const roof = bottom + h;
    view.fill(
      onScreen(rounded(left + 0.12, roof - 0.36, w - 0.24, 0.26, 0.12)),
      paper,
    );
    // What was typed turns into the full address the browser completes.
    view.text(
      [left + 0.26, roof - 0.15, front - 0.005],
      [shown.typed && since < 1 ? shown.typed : words.url],
      0.15,
      ink,
    );
    if (shown.page) {
      // The page appears piece by piece: header, picture, text, button.
      const piece = (index) => fadeIn(since, 0.3 + index * 0.45);
      view.fill(
        onScreen(rounded(left + 0.12, roof - 0.78, w - 0.24, 0.34, 0.06)),
        accent,
        piece(0),
      );
      view.text(
        [left + 0.26, roof - 0.52, front - 0.005],
        [words.site],
        0.17,
        ink,
        piece(0),
      );
      view.fill(
        onScreen(rounded(left + 0.12, bottom + 0.12, 1.4, 1.04, 0.08)),
        violet,
        piece(2),
      );
      for (let row = 0; row < 4; row++)
        view.fill(
          onScreen(
            rounded(
              left + 1.7,
              bottom + 0.98 - row * 0.26,
              row === 3 ? 0.8 : w - 1.86,
              0.1,
              0.05,
            ),
          ),
          paper,
          0.75 * piece(1),
        );
      view.fill(
        onScreen(rounded(right - 0.9, bottom + 0.12, 0.74, 0.24, 0.1)),
        mint,
        piece(3),
      );
      return;
    }
    // Small lines are an aside, such as that yle.fi is only an example.
    const size = shown.small ? 0.12 : 0.15;
    const gap = shown.small ? 0.26 : 0.32;
    shown.lines.forEach((line, index) => {
      view.text(
        [left + 0.26, roof - 0.62 - index * gap, front],
        [line],
        size,
        paper,
        0.9 *
          (shown.stagger
            ? fadeIn(since, (shown.delay ?? 0.3) + index * 0.7)
            : 1),
      );
    });
    if (!shown.bar) return;
    // A moving loading bar.
    const run = (view.time * 0.5) % 1;
    view.fill(
      onScreen(rounded(left + 0.26, bottom + 0.5, w - 0.52, 0.06, 0.03)),
      steelDark,
    );
    view.fill(
      onScreen(
        rounded(left + 0.26 + run * (w - 1.1), bottom + 0.5, 0.58, 0.06, 0.03),
      ),
      accent,
    );
  }

  /* ---------- Poses and flights ---------- */

  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);

  /**
   * Camera between two stops. On a trip with a packet the camera turns to the
   * packet early, follows it the whole way and returns to the stop at the end.
   */
  function between(a, b, t, route) {
    const s = smooth(t);
    const pose = {
      at: [0, 1, 2].map((axis) => lerp(a.at[axis], b.at[axis], s)),
      yaw: lerp(a.yaw, b.yaw, s),
      pitch: lerp(a.pitch, b.pitch, s),
      dist: lerp(a.dist, b.dist, s),
    };
    if (!route) {
      const lift = Math.sin(s * Math.PI);
      const reach = Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]);
      pose.dist += lift * Math.min(9, reach * 0.8);
      return pose;
    }
    // The packet's place smoothed over a few units of the route, so that the
    // camera does not jerk at every corner.
    const sum = [0, 0, 0];
    for (let step = -4; step <= 4; step++) {
      const { point } = along(route, s + (step * 0.8) / route.total);
      for (let axis = 0; axis < 3; axis++) sum[axis] += point[axis] / 9;
    }
    const follow = smooth(Math.min(1, t / 0.18, (1 - t) / 0.18));
    pose.at = pose.at.map((value, axis) => lerp(value, sum[axis], follow));
    pose.dist = lerp(pose.dist, Math.min(15, 9 + route.total * 0.06), follow);
    pose.pitch = lerp(pose.pitch, Math.max(pose.pitch, 0.7), follow);
    return pose;
  }

  /** Where the packet rests at a stop, and in which colour. */
  function restOf(stop) {
    const legs = routes[stop];
    if (!legs) return null;
    const [kind, path] = legs[legs.length - 1];
    return { point: path[path.length - 1], color: COLORS[kind] };
  }

  const PC_TAG = [LAP.x, DECK + 2.6, LAP.z];
  const ROUTER_TAG = [ROUTER.x, DECK + 1.2, ROUTER.z];

  /** Tags shown at each stop: where, which word and in which colour. */
  const tagPlaces = {
    arp: [
      [PC_TAG, 'pc', paper],
      [ROUTER_TAG, 'router', accent],
    ],
    dnsq: [[ROUTER_TAG, 'routerDns', accent]],
    resolver: [[top(ISP, 1.4), 'resolver', accent]],
    root: [[top(ROOT, 0.2), 'root', accent]],
    tld: [
      [top(TLD, 0.2), 'tld', accent],
      [top(LOUHI, 0.9), 'louhi', paper],
    ],
    zone: [[top(R53, 0.2), 'zone', accent]],
    cached: [[PC_TAG, 'cached', mint]],
    syn: [
      [ROUTER_TAG, 'nat', accent],
      [PC_TAG, 'natInside', paper],
    ],
    hops: [
      [top(HOPS[1], 0.2), 'hop', paper],
      [[HOPS[2].x, 1.3, 9.3], 'shield', violet],
      [[IGW.x + 1, 1.6, IGW.z], 'igw', paper],
    ],
    tcp: [[[ALB.x - 0.7, ALB.h + 0.2, ALB.z], 'open', mint]],
    tls: [[PC_TAG, 'cert', mint]],
    http: [
      [[ALB.x - 0.7, ALB.h + 0.2, ALB.z], 'albHttp', accent],
      [[ALB.x + 0.6, ALB.h + 1.1, ALB.z + 0.3], 'waf', violet],
    ],
    ec2: [
      [top(EC2, 0.2), 'ec2', accent],
      [top(ALB, 0.2), 'albInside', paper],
    ],
  };

  const FLIGHT = 2600;
  /** Milliseconds per unit of route; the TLS messages fly slower, to be read. */
  const PACE = { tls: 130, http: 180 };

  /**
   * How long the camera alone takes from one pose to another: a small turn in
   * front of the laptop is quick, a long way takes up to a whole flight.
   */
  function moveTime(a, b) {
    const reach =
      Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1], a.at[2] - b.at[2]) +
      Math.abs(a.dist - b.dist) +
      4 * (Math.abs(a.yaw - b.yaw) + Math.abs(a.pitch - b.pitch));
    return Math.min(FLIGHT, Math.max(800, reach * 250));
  }

  /**
   * Starts the world in a canvas. `words()` gives the current language's
   * texts, `screen(stop)` what the laptop screen shows at a stop.
   */
  function createWorld(canvas, first, words, screen, arrived) {
    const ctx = canvas.getContext('2d');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let stop = first;
    let pose = still ? cameras[first] : overview;
    let flight = null;
    let frame = 0;
    let visible = true;
    let last = 0;
    let landed = 0;

    function paint(now) {
      if (!ctx || !canvas.clientWidth) return;
      const time = still ? 2 : now / 1000;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (
        canvas.width !== Math.round(width * ratio) ||
        canvas.height !== Math.round(height * ratio)
      ) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // A flight may first take the camera to where the packet leaves.
      // The first frame may come a moment before the flight started.
      const elapsed = flight ? Math.max(0, now - flight.start) : 0;
      const leading = flight && elapsed < flight.lead;
      const progress = !flight
        ? 1
        : leading
          ? 0
          : Math.min(1, (elapsed - flight.lead) / flight.length);
      if (leading)
        pose = between(flight.from, flight.begin, elapsed / flight.lead, null);
      else if (flight)
        pose = between(flight.begin, cameras[stop], progress, flight.route);
      const camera = still
        ? pose
        : { ...pose, yaw: pose.yaw + Math.sin(time * 0.35) * 0.04 };
      const view = createView(ctx, width, height, camera, {
        color: hazeColor,
        from: camera.dist + 10,
        to: camera.dist + 60,
      });
      view.time = time;
      const text = words();
      const since = flight ? 0 : still ? 99 : (now - landed) / 1000;

      ground(view, time);
      view.draw([
        ...scenery,
        {
          at: [LAP.x, LAP.z],
          layer: 2,
          paint: (inner) => browser(inner, text.screen, screen(stop), since),
        },
      ]);

      if (!flight) {
        const alpha = Math.min(1, since / 0.35);
        for (const [point, key, color] of tagPlaces[stop] || [])
          view.tag(point, text.tags[key], color, alpha);
      }

      if (flight?.route) {
        const head = smooth(progress);
        // The ball of light and its tail.
        for (let tail = 14; tail >= 0; tail--) {
          const spot = along(
            flight.route,
            head - tail * (0.16 / flight.route.total),
          );
          view.glow(
            spot.point,
            0.62 * (1 - tail / 18),
            spot.color,
            tail ? 0.28 : 1,
          );
        }
        // The name of the message rides on the ball.
        const spot = along(flight.route, head);
        const [x, y, z] = spot.point;
        if (spot.message)
          view.tag(
            [x, y + 0.45, z],
            text.msgs[spot.message],
            spot.color,
            Math.min(1, flight.lead ? 1 : progress * 12, (1 - progress) * 12),
          );
      } else if (!flight) {
        const spot = restOf(stop);
        if (spot) view.glow(spot.point, 0.6, spot.color, 0.9);
      }

      if (flight && progress === 1) {
        const done = flight.arrived;
        flight = null;
        landed = now;
        if (done) done();
      }
    }

    function loop(now) {
      // A flight runs to its end even if the image scrolls out of view.
      if (!visible && !flight) return;
      frame = requestAnimationFrame(loop);
      // At a stop fewer frames are enough, to save battery.
      if (!flight && now - last < 30) return;
      last = now;
      paint(now);
    }
    function run() {
      cancelAnimationFrame(frame);
      if (still) paint(performance.now());
      else frame = requestAnimationFrame(loop);
    }

    /** Flies to a stop; `travel` sends the packet along, `done` runs on arrival. */
    function go(next, travel, done) {
      const before = restOf(stop);
      stop = next;
      if (still) {
        pose = cameras[next];
        landed = performance.now();
        paint(landed);
        if (done) done();
        return;
      }
      const route = travel && routes[next] ? flatten(routes[next]) : null;
      // When the packet leaves from somewhere else than where the last one
      // rests (the TLS ClientHello leaves the laptop, the ACK rests at the
      // ALB), the camera first goes to the laptop.
      const leaves = route?.points[0];
      const far =
        leaves &&
        before &&
        Math.hypot(
          leaves[0] - before.point[0],
          leaves[1] - before.point[1],
          leaves[2] - before.point[2],
        ) > 1;
      const begin = far
        ? {
            at: leaves,
            yaw: cameras[next].yaw,
            pitch: 0.7,
            dist: Math.min(15, 9 + route.total * 0.06),
          }
        : pose;
      flight = {
        from: pose,
        begin,
        lead: far ? 1800 : 0,
        start: performance.now(),
        length: route
          ? Math.min(12000, Math.max(FLIGHT, route.total * (PACE[next] || 110)))
          : moveTime(pose, cameras[next]),
        route,
        arrived: done,
      };
      run();
    }

    const size = new ResizeObserver(() => paint(performance.now()));
    size.observe(canvas);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    seen.observe(canvas);
    if (document.fonts)
      document.fonts.ready.then(() => paint(performance.now()));
    go(first, false, arrived);

    return { go, redraw: () => paint(performance.now()) };
  }

  HIW.createWorld = createWorld;
})();
