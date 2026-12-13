import { contourPaths } from "@/content/plans/office-contours";

/* The executive office plan (12 Dec 2026): the same room as the 3D office below it, drawn to scale
   from the 3D project's numbers (~/marble office/docs/SCENE.md; room 7.30 × 9.20 m, estimates, no
   tape measurements). Desk end at the top, like the render's first frame, so the plan hands over to
   the 3D view of the same room.

   Style: an architect's presentation board. Paper with faint contour lines, a light grey textured
   floor, thick ink walls, thin furniture symbols, soft shadows falling down and to the left (light
   from the upper right). One accent only: the backlit marble wall in gold. 1 unit = 1 cm.
   Layers carry data-plan-layer so the scroll (motion.ts) can bring them in step by step; the server
   markup is the finished plan (reduced motion, no JavaScript). */

const INK = "#151515"; // walls and linework: near-black, as on an architect's board
const NAVY = "#0F2038"; // text on the plan
const GOLD = "#ECB94F";
const PAPER = "#FBFAF7";
const W = 730; // room, inside faces of the walls
const D = 920;
const T = 25; // wall thickness
const VB = [-300, -230, 1330, 1330]; // keep in step with scripts/plan-contours.mjs

/** Room coordinates (metres, as in the 3D project: x across from the solid wall, y from the seating
    end toward the marble wall) to drawing units (desk end at the top). */
const X = (x: number) => Math.round(x * 1000) / 10;
const Y = (y: number) => Math.round((9.2 - y) * 1000) / 10;

const line = { fill: "none", stroke: INK, strokeWidth: 0.9, vectorEffect: "non-scaling-stroke" } as const;
const hair = { ...line, strokeWidth: 0.6 } as const;
const solid = { fill: PAPER, stroke: INK, strokeWidth: 0.9, vectorEffect: "non-scaling-stroke" } as const;

/* ── Furniture symbols, drawn around their centre ─────────────────────────────────────────── */

/** Armchair, facing "up" before rotation: back band at the bottom, an arm block each side. */
function Armchair({ x, y, rot }: { x: number; y: number; rot: number }) {
  const w = 92;
  const d = 78;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={5} {...solid} />
      <rect x={-w / 2 + 3} y={d / 2 - 19} width={w - 6} height={16} rx={4} {...line} />
      <rect x={-w / 2 + 3} y={-d / 2 + 3} width={14} height={d - 22} rx={4} {...line} />
      <rect x={w / 2 - 17} y={-d / 2 + 3} width={14} height={d - 22} rx={4} {...line} />
      <path d={`M${-w / 2 + 20} ${-d / 2 + 12}H${w / 2 - 20}`} {...hair} opacity={0.5} />
    </g>
  );
}

/** Office chair facing "up": rounded seat, back band at the bottom. */
function Chair({ x, y, rot, w = 57, d = 61 }: { x: number; y: number; rot: number; w?: number; d?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={14} {...solid} />
      <path d={`M${-w / 2 + 4} ${d / 2 - 14}Q0 ${d / 2 - 6} ${w / 2 - 4} ${d / 2 - 14}`} {...line} />
    </g>
  );
}

/** Areca palm from above: two rings of overlapping fronds; the pot is hidden under the crown. */
function Palm({ x, y, r }: { x: number; y: number; r: number }) {
  const outer = [8, 38, 70, 97, 128, 160, 189, 218, 251, 282, 309, 338];
  const inner = [22, 84, 146, 205, 266, 326];
  const frond = (a: number, L: number, k: string) => {
    const w = L * 0.26;
    return (
      <g key={k} transform={`rotate(${a})`}>
        <path d={`M2 0C${L * 0.3} ${-w} ${L * 0.75} ${-w * 0.8} ${L} 0C${L * 0.75} ${w * 0.8} ${L * 0.3} ${w} 2 0Z`} {...solid} />
        <path d={`M6 0Q${L * 0.6} ${w * 0.12} ${L - 3} 0`} {...hair} opacity={0.55} />
      </g>
    );
  };
  return (
    <g transform={`translate(${x} ${y})`}>
      {outer.map((a, i) => frond(a, r * (i % 2 ? 0.9 : 1), `o${a}`))}
      {inner.map((a) => frond(a, r * 0.62, `i${a}`))}
      <circle r={4} fill={INK} />
    </g>
  );
}

/** A curtain seen from above: a fine wave. */
function sheer(x0: number, y0: number, x1: number, y1: number, amp = 3.2, period = 12): string {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const ux = (x1 - x0) / len;
  const uy = (y1 - y0) / len;
  let d = `M${x0} ${y0}`;
  for (let s = period / 2, k = 0; s <= len; s += period / 2, k++) {
    const sign = k % 2 ? -1 : 1;
    const mx = x0 + ux * (s - period / 4) - uy * amp * sign;
    const my = y0 + uy * (s - period / 4) + ux * amp * sign;
    d += `Q${Math.round(mx * 10) / 10} ${Math.round(my * 10) / 10} ${Math.round((x0 + ux * s) * 10) / 10} ${Math.round((y0 + uy * s) * 10) / 10}`;
  }
  return d;
}

/** Circled number on the plan. */
function Marker({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={24} fill={PAPER} stroke={INK} strokeWidth={1} vectorEffect="non-scaling-stroke" />
      <text className="oplan-type" y={1} fontSize={26} textAnchor="middle" dominantBaseline="central" fill={NAVY}>
        {n}
      </text>
    </g>
  );
}

/** Grid-axis bubble. */
function Axis({ x, y, label }: { x: number; y: number; label: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={19} fill="none" stroke={INK} strokeWidth={0.8} vectorEffect="non-scaling-stroke" />
      <text className="oplan-type" y={1} fontSize={20} textAnchor="middle" dominantBaseline="central" fill={NAVY}>
        {label}
      </text>
    </g>
  );
}

/** Section-cut marker: a circle with a letter and a dark half-arrow pointing along the cut's view. */
function SectionMark({ x, y, dir }: { x: number; y: number; dir: 1 | -1 }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M${-34 * dir} 0H${34 * dir}`} {...line} />
      <path d={`M-20 0A20 20 0 0 1 20 0Z`} fill={INK} />
      <circle r={20} fill={PAPER} fillOpacity={0} stroke={INK} strokeWidth={0.9} vectorEffect="non-scaling-stroke" />
      <text className="oplan-type" y={10} fontSize={15} textAnchor="middle" dominantBaseline="central" fill={NAVY}>
        A
      </text>
    </g>
  );
}

export function Plan({ label }: { label: string }) {
  // Openings (drawing units).
  const door = [390, 510]; // solid wall, y 4.10–5.30 m
  const bay = [230, 500]; // seating-end curtain bay, 2.7 m
  const piers = [Y(8.85), Y(6.6), Y(4.6), Y(0.35)]; // curtain-wall piers (drape positions)
  const marble = [X(3.7 - 1.375), X(3.7 + 1.375)];

  const deskTop = `M${X(2.08)} ${Y(6.55)}H${X(4.88)}V${Y(7.05)}L${X(2.96)} ${Y(7.57)}Z`;
  const cabinet = `M${X(2.08)} ${Y(6.55)}H${X(2.18)}L${X(2.96)} ${Y(7.57)}L${X(2.18)} ${Y(8.85)}H${X(2.08)}Z`;

  return (
    <svg data-plan="" className="oplan block" viewBox={VB.join(" ")} role="img" aria-label={label} style={{ direction: "ltr" }}>
      <defs>
        <linearGradient id="op-floor" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ECEBE7" />
          <stop offset="1" stopColor="#DAD9D5" />
        </linearGradient>
        <linearGradient id="op-glow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={GOLD} stopOpacity={0.45} />
          <stop offset="1" stopColor={GOLD} stopOpacity={0} />
        </linearGradient>
        <filter id="op-grain" x="0" y="0" width="1" height="1">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.06  0 0 0 0 0.08  0 0 0 0 0.12  0 0 0 0.09 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <filter id="op-wall-shadow" x="-15%" y="-10%" width="125%" height="125%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="17" />
          <feOffset dx="-38" dy="46" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.5" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="op-shadow" x="-10%" y="-10%" width="125%" height="125%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="5" />
          <feOffset dx="-9" dy="12" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.36" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="op-tall-shadow" x="-30%" y="-30%" width="170%" height="170%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="7" />
          <feOffset dx="-18" dy="22" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.22" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <clipPath id="op-floor-clip">
          <rect x={0} y={0} width={W} height={D} />
        </clipPath>
      </defs>

      {/* Paper: contour lines, then the site around the room. */}
      <path d={contourPaths} fill="none" stroke={INK} strokeOpacity={0.13} strokeWidth={0.7} vectorEffect="non-scaling-stroke" />
      <rect x={-95} y={-95} width={W + 190} height={D + 190} fill="var(--bg, #F3F1EC)" stroke={INK} strokeOpacity={0.35} strokeWidth={0.8} vectorEffect="non-scaling-stroke" />

      {/* Floor: light grey with a fine grain. */}
      <rect x={0} y={0} width={W} height={D} fill="url(#op-floor)" />
      <rect x={0} y={0} width={W} height={D} filter="url(#op-grain)" clipPath="url(#op-floor-clip)" />

      {/* 1 · Site survey: walls, openings, curtains, axes and dimensions. */}
      <g data-plan-layer="survey">
        <g filter="url(#op-wall-shadow)" fill={INK}>
          <rect x={-T} y={-T} width={W + 2 * T} height={T} />
          <rect x={-T} y={0} width={T} height={door[0]} />
          <rect x={-T} y={door[1]} width={T} height={D + T - door[1]} />
          <rect x={-T} y={D} width={T + bay[0]} height={T} />
          <rect x={bay[1]} y={D} width={W + T - bay[1]} height={T} />
          {piers.map((py) => (
            <rect key={py} x={W} y={py - 15} width={T} height={30} />
          ))}
          <rect x={W} y={-T} width={T} height={T + 6} />
          <rect x={W} y={D - 6} width={T} height={T + 6} />
        </g>
        {/* Glazing: the curtain wall and the seating-end bay. */}
        <g {...hair}>
          <rect x={W + 6} y={6} width={T - 12} height={D - 12} fill={PAPER} />
          <path d={`M${W + T / 2} 6V${D - 6}`} />
          <rect x={bay[0]} y={D + 6} width={bay[1] - bay[0]} height={T - 12} fill={PAPER} />
          <path d={`M${bay[0]} ${D + T / 2}H${bay[1]}`} />
        </g>
        {/* Sheer curtains just inside the glass. */}
        <g {...hair} opacity={0.75}>
          <path d={sheer(W - 9, 14, W - 9, D - 14)} />
          <path d={sheer(bay[0] + 6, D - 9, bay[1] - 6, D - 9)} />
        </g>
        {/* Door: one leaf, swinging into the room. */}
        <g>
          <rect x={0} y={door[0] - 3} width={door[1] - door[0]} height={5} fill={PAPER} stroke={INK} strokeWidth={0.9} vectorEffect="non-scaling-stroke" />
          <path d={`M${door[1] - door[0]} ${door[0]}A${door[1] - door[0]} ${door[1] - door[0]} 0 0 1 0 ${door[1]}`} {...hair} strokeDasharray="4 4" />
        </g>
        {/* Grid axes and dimensions (hidden on phones). */}
        <g data-plan-wide="" {...hair}>
          <path d={`M0 -150V-112M${X(3.7)} -150V-112M${W} -150V-112`} opacity={0.6} />
          <path d={`M0 -128H${W}`} />
          <path d={`M-6 -122L6 -134M${X(3.7) - 6} -122L${X(3.7) + 6} -134M${W - 6} -122L${W + 6} -134`} strokeWidth={1.2} />
          <path d={`M-150 0H-112M-150 ${D / 2}H-112M-150 ${D}H-112`} opacity={0.6} />
          <path d={`M-128 0V${D}`} />
          <path d={`M-134 -6L-122 6M-134 ${D / 2 - 6}L-122 ${D / 2 + 6}M-134 ${D - 6}L-122 ${D + 6}`} strokeWidth={1.2} />
        </g>
        <g data-plan-wide="">
          <Axis x={0} y={-172} label="A" />
          <Axis x={X(3.7)} y={-172} label="B" />
          <Axis x={W} y={-172} label="C" />
          <Axis x={-172} y={0} label="1" />
          <Axis x={-172} y={D / 2} label="2" />
          <Axis x={-172} y={D} label="3" />
          <g className="oplan-type" fontSize={17} fill={NAVY} fillOpacity={0.75} textAnchor="middle">
            <text x={X(3.7) / 2} y={-138}>3.70</text>
            <text x={(X(3.7) + W) / 2} y={-138}>3.60</text>
            <text transform={`translate(-138 ${D / 4}) rotate(-90)`}>4.60</text>
            <text transform={`translate(-138 ${(3 * D) / 4}) rotate(-90)`}>4.60</text>
          </g>
        </g>
      </g>

      {/* 2 · Space planning: the marble wall (the one accent), the rug, the two zones. */}
      <g data-plan-layer="zones">
        <rect x={marble[0]} y={0} width={marble[1] - marble[0]} height={34} fill="url(#op-glow)" />
        <rect x={marble[0]} y={0} width={marble[1] - marble[0]} height={6} fill={GOLD} />
        <g>
          <rect x={X(3.55 - 1.6)} y={Y(2.6 + 1.2)} width={320} height={240} fill="#F1EFEA" stroke={INK} strokeOpacity={0.55} strokeWidth={0.7} vectorEffect="non-scaling-stroke" />
          <rect x={X(3.55 - 1.6) + 14} y={Y(2.6 + 1.2) + 14} width={292} height={212} fill="none" stroke={INK} strokeOpacity={0.25} strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
          <path
            d={Array.from({ length: 24 }, (_, i) => {
              const yy = Y(2.6 + 1.2) + 6 + i * 9.6;
              return `M${X(3.55 - 1.6) - 6.5} ${yy}h6.5M${X(3.55 + 1.6)} ${yy}h6.5`;
            }).join("")}
            {...hair}
            opacity={0.45}
          />
        </g>
      </g>

      {/* 3 · Furniture layout. */}
      <g data-plan-layer="furniture">
        {/* Painting on the solid wall. */}
        <rect x={0} y={Y(2.75 + 0.575)} width={7} height={115} fill="#C9C7C2" stroke={INK} strokeWidth={0.8} vectorEffect="non-scaling-stroke" />

        <g filter="url(#op-shadow)">
          {/* Desk end. */}
          <rect x={X(3.7 - 1.2)} y={Y(8.8 + 0.25)} width={240} height={50} rx={2} {...solid} />
          <path d={`M${X(3.7 - 1.2) + 5} ${Y(8.8 + 0.25) + 8}H${X(3.7 + 1.2) - 5}`} {...hair} opacity={0.5} />
          <rect x={X(5.19 - 0.18)} y={Y(8.72 + 0.18)} width={36} height={36} rx={2} {...solid} />
          <Chair x={X(3.7)} y={Y(8.05)} rot={180} w={66} d={66} />
          <path d={deskTop} fill="#DEDCD7" stroke={INK} strokeWidth={0.9} vectorEffect="non-scaling-stroke" />
          <path d={cabinet} fill="#B8B5AF" stroke={INK} strokeWidth={0.9} vectorEffect="non-scaling-stroke" />
          <rect x={X(3.7 - 0.3)} y={Y(6.05 + 0.3)} width={60} height={60} rx={2} fill="#A9A7A2" stroke={INK} strokeWidth={0.9} vectorEffect="non-scaling-stroke" />
          <Chair x={X(2.85)} y={Y(6.05)} rot={97} />
          <Chair x={X(4.55)} y={Y(6.05)} rot={-97} />
          {/* Lounge chair and ottoman by the curtains. */}
          <g transform={`translate(${X(6.4)} ${Y(7.75)}) rotate(10)`}>
            <rect x={-43} y={-43} width={86} height={87} rx={22} {...solid} />
            <rect x={-30} y={-36} width={60} height={22} rx={10} {...line} />
            <rect x={-30} y={-10} width={60} height={44} rx={10} {...line} />
          </g>
          <g transform={`translate(${X(6.35)} ${Y(6.9)}) rotate(10)`}>
            <rect x={-33} y={-27} width={66} height={55} rx={14} {...solid} />
          </g>

          {/* Seating end: six armchairs around the coffee table. */}
          <rect x={X(3.55 - 0.76)} y={Y(2.55 + 0.45)} width={152} height={90} rx={2} fill="#CFCCC6" stroke={INK} strokeWidth={0.9} vectorEffect="non-scaling-stroke" />
          <path d={`M${X(3.55 - 0.76) + 8} ${Y(2.55 + 0.45) + 8}h136v74h-136Z`} {...hair} opacity={0.45} />
          <Armchair x={X(2.67)} y={Y(0.95)} rot={0} />
          <Armchair x={X(4.43)} y={Y(0.95)} rot={0} />
          <Armchair x={X(0.8)} y={Y(3.63)} rot={90} />
          <Armchair x={X(0.8)} y={Y(1.87)} rot={90} />
          <Armchair x={X(6.3)} y={Y(3.63)} rot={-90} />
          <Armchair x={X(6.3)} y={Y(1.87)} rot={-90} />
          {[
            [1.77, 1.0],
            [5.4, 1.0],
            [0.8, 2.75],
            [6.3, 2.75],
          ].map(([sx, sy]) => (
            <rect key={`${sx}-${sy}`} x={X(sx) - 20} y={Y(sy) - 20} width={40} height={40} rx={2} {...solid} />
          ))}
          <rect x={X(3.55) - 29} y={Y(0.95) - 29} width={58} height={58} rx={2} {...solid} />
          <rect x={X(3.55) - 23} y={Y(0.95) - 23} width={46} height={46} {...hair} opacity={0.5} />
        </g>

        {/* Tall pieces: longer, softer shadows. */}
        <g filter="url(#op-tall-shadow)">
          <Palm x={X(1.25)} y={Y(7.6)} r={57} />
          <Palm x={X(5.75)} y={Y(8.65)} r={40} />
          <g transform={`translate(${X(6.4)} ${Y(1.0)})`}>
            <circle r={34.5} {...solid} />
            <circle r={6} fill={INK} />
            <path d="M0 0L-12 -18M0 0L14 -14M0 0L2 20" {...hair} />
          </g>
        </g>
      </g>

      {/* 4 · Plan approval: zone numbers and the section cut. */}
      <g data-plan-layer="notes">
        <Marker x={X(3.7)} y={Y(5.25)} n={1} />
        <Marker x={X(3.55)} y={Y(3.47)} n={2} />
        <path d={`M${(marble[0] + marble[1]) / 2 + 160} -52H${(marble[0] + marble[1]) / 2 + 26}L${(marble[0] + marble[1]) / 2} -4`} {...hair} />
        <Marker x={(marble[0] + marble[1]) / 2 + 184} y={-52} n={3} />
        <g data-plan-wide="">
          <SectionMark x={-62} y={Y(6.05)} dir={1} />
          <SectionMark x={W + 62} y={Y(6.05)} dir={-1} />
        </g>
      </g>
    </svg>
  );
}
