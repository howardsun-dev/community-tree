// The community tree, drawn with simple SVG shapes so no art is needed.
// `stage` goes from 0 (seed) to 5 (blossoming). `progress` (0–1) is how far
// the tree is toward the next stage, so it grows a little with every splash.

type Props = { stage: number; progress: number; splashing?: boolean };

const LEAF = '#3f9b4f';
const LEAF_LIGHT = '#5cb85c';
const TRUNK = '#7a4b2a';
const BLOSSOMS: [number, number][] = [
  [-0.6, 0.1], [0.5, -0.2], [-0.1, -0.6], [0.8, 0.4],
  [-0.9, 0.5], [0.2, 0.3], [-0.4, -0.3], [0.6, -0.6],
];

export const Tree = ({ stage, progress, splashing = false }: Props) => {
  const size = stage + Math.min(Math.max(progress, 0), 1) * 0.9; // smooth growth
  const trunkHeight = 10 + size * 22;
  const trunkWidth = 3 + size * 3;
  const groundY = 190;
  const topY = groundY - trunkHeight;
  const canopy = stage >= 2 ? 14 + (size - 2) * 14 : 0;

  return (
    <svg viewBox="0 0 200 220" className="w-full max-w-[260px]" role="img" aria-label="Community tree">
      {/* sky glow + ground */}
      <ellipse cx="100" cy={groundY + 6} rx="80" ry="12" fill="#8b5e3c" opacity="0.35" />
      <ellipse cx="100" cy={groundY + 2} rx="60" ry="8" fill="#6b8e23" />

      {stage === 0 && <ellipse cx="100" cy={groundY - 2} rx="7" ry="5" fill={TRUNK} />}

      {stage === 1 && (
        <g>
          <rect x="98.5" y={groundY - 22} width="3" height="22" fill={LEAF} rx="1.5" />
          <ellipse cx="92" cy={groundY - 22} rx="8" ry="4" fill={LEAF_LIGHT} transform={`rotate(-25 92 ${groundY - 22})`} />
          <ellipse cx="108" cy={groundY - 24} rx="8" ry="4" fill={LEAF_LIGHT} transform={`rotate(25 108 ${groundY - 24})`} />
        </g>
      )}

      {stage >= 2 && (
        <g className="transition-all duration-700">
          <rect
            x={100 - trunkWidth / 2}
            y={topY}
            width={trunkWidth}
            height={trunkHeight}
            fill={TRUNK}
            rx={trunkWidth / 3}
          />
          {/* canopy: overlapping circles that get bigger with each stage */}
          <circle cx="100" cy={topY} r={canopy} fill={LEAF} />
          <circle cx={100 - canopy * 0.7} cy={topY + canopy * 0.3} r={canopy * 0.75} fill={LEAF} />
          <circle cx={100 + canopy * 0.7} cy={topY + canopy * 0.3} r={canopy * 0.75} fill={LEAF} />
          <circle cx={100 - canopy * 0.3} cy={topY - canopy * 0.4} r={canopy * 0.6} fill={LEAF_LIGHT} />
          <circle cx={100 + canopy * 0.35} cy={topY - canopy * 0.35} r={canopy * 0.55} fill={LEAF_LIGHT} />

          {stage >= 5 &&
            BLOSSOMS.map(([dx, dy], i) => (
              <circle key={i} cx={100 + dx * canopy} cy={topY + dy * canopy} r="3.5" fill="#f7a8c4" />
            ))}
        </g>
      )}

      {/* falling water drops when someone waters */}
      {splashing &&
        [-14, 0, 14].map((dx, i) => (
          <circle
            key={i}
            cx={100 + dx}
            cy="20"
            r="4"
            fill="#4aa3df"
            className="drop"
            style={{ animationDelay: `${i * 120}ms` }}
          />
        ))}
    </svg>
  );
};
