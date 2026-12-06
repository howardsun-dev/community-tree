// The community tree, drawn with simple SVG shapes so no art is needed.
// `stage` goes from 0 (seed) to 5 (blossoming). `progress` (0–1) is how far
// the tree is toward the next stage, so it grows a little with every splash.
// `season` picks the leaf colors, and `wilting` makes the leaves droop and fade.

import { SEASON_PALETTE, WILTED_PALETTE, type Season } from '../shared/season';

type Props = {
  stage: number;
  progress: number;
  splashing?: boolean;
  season?: Season;
  wilting?: boolean;
};

const TRUNK = '#7a4b2a';
const BLOSSOMS: [number, number][] = [
  [-0.6, 0.1], [0.5, -0.2], [-0.1, -0.6], [0.8, 0.4],
  [-0.9, 0.5], [0.2, 0.3], [-0.4, -0.3], [0.6, -0.6],
];
// Leaves lying on the ground (autumn, or a wilting tree).
const FALLEN: [number, number][] = [[-38, 4], [-18, 7], [24, 5], [44, 2]];

export const Tree = ({ stage, progress, splashing = false, season = 'summer', wilting = false }: Props) => {
  const palette = wilting ? WILTED_PALETTE : SEASON_PALETTE[season];
  const size = stage + Math.min(Math.max(progress, 0), 1) * 0.9; // smooth growth
  const trunkHeight = 10 + size * 22;
  const trunkWidth = 3 + size * 3;
  const groundY = 190;
  const topY = groundY - trunkHeight;
  const canopy = stage >= 2 ? 14 + (size - 2) * 14 : 0;
  // A wilting canopy sags: it sits lower and gets squashed vertically.
  const sag = wilting ? canopy * 0.25 : 0;
  const canopyTransform = wilting
    ? `translate(0 ${sag}) translate(100 ${topY}) scale(1.05 0.85) translate(-100 ${-topY})`
    : undefined;
  const showFallen = stage >= 2 && (wilting || season === 'autumn');

  return (
    <svg viewBox="0 0 200 220" className="w-full max-w-[260px]" role="img" aria-label={`Community tree${wilting ? ' (wilting)' : ''}`}>
      {/* sky glow + ground */}
      <ellipse cx="100" cy={groundY + 6} rx="80" ry="12" fill="#8b5e3c" opacity="0.35" />
      <ellipse cx="100" cy={groundY + 2} rx="60" ry="8" fill={season === 'winter' && !wilting ? '#e8eef2' : '#6b8e23'} />

      {stage === 0 && <ellipse cx="100" cy={groundY - 2} rx="7" ry="5" fill={TRUNK} />}

      {stage === 1 && (
        <g>
          <rect x="98.5" y={groundY - 22} width="3" height="22" fill={palette.leaf} rx="1.5" />
          {/* leaves point up when healthy, hang down when wilting */}
          <ellipse cx="92" cy={groundY - 22 + (wilting ? 5 : 0)} rx="8" ry="4" fill={palette.leafLight} transform={`rotate(${wilting ? 40 : -25} 92 ${groundY - 22 + (wilting ? 5 : 0)})`} />
          <ellipse cx="108" cy={groundY - 24 + (wilting ? 5 : 0)} rx="8" ry="4" fill={palette.leafLight} transform={`rotate(${wilting ? -40 : 25} 108 ${groundY - 24 + (wilting ? 5 : 0)})`} />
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
          <g transform={canopyTransform}>
            <circle cx="100" cy={topY} r={canopy} fill={palette.leaf} />
            <circle cx={100 - canopy * 0.7} cy={topY + canopy * 0.3} r={canopy * 0.75} fill={palette.leaf} />
            <circle cx={100 + canopy * 0.7} cy={topY + canopy * 0.3} r={canopy * 0.75} fill={palette.leaf} />
            <circle cx={100 - canopy * 0.3} cy={topY - canopy * 0.4} r={canopy * 0.6} fill={palette.leafLight} />
            <circle cx={100 + canopy * 0.35} cy={topY - canopy * 0.35} r={canopy * 0.55} fill={palette.leafLight} />

            {/* droopy leaves hanging off the canopy edges */}
            {wilting &&
              [-1, -0.45, 0.45, 1].map((dx, i) => (
                <ellipse
                  key={i}
                  cx={100 + dx * canopy * 1.2}
                  cy={topY + canopy * 0.85}
                  rx={2.5}
                  ry={Math.max(5, canopy * 0.22)}
                  fill={palette.leafLight}
                  transform={`rotate(${dx * -12} ${100 + dx * canopy * 1.2} ${topY + canopy * 0.85})`}
                />
              ))}

            {/* snow resting on top of the canopy */}
            {season === 'winter' && !wilting && (
              <>
                <ellipse cx="100" cy={topY - canopy * 0.85} rx={canopy * 0.55} ry={canopy * 0.18} fill="#ffffff" />
                <ellipse cx={100 - canopy * 0.75} cy={topY - canopy * 0.3} rx={canopy * 0.4} ry={canopy * 0.13} fill="#ffffff" />
                <ellipse cx={100 + canopy * 0.75} cy={topY - canopy * 0.3} rx={canopy * 0.4} ry={canopy * 0.13} fill="#ffffff" />
              </>
            )}

            {stage >= 5 &&
              !wilting &&
              BLOSSOMS.map(([dx, dy], i) => (
                <circle key={i} cx={100 + dx * canopy} cy={topY + dy * canopy} r="3.5" fill={palette.accent} />
              ))}
          </g>

          {showFallen &&
            FALLEN.map(([dx, dy], i) => (
              <ellipse
                key={i}
                cx={100 + dx}
                cy={groundY + dy - 4}
                rx="4"
                ry="2"
                fill={wilting ? WILTED_PALETTE.accent : palette.accent}
                transform={`rotate(${i * 35} ${100 + dx} ${groundY + dy - 4})`}
              />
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
