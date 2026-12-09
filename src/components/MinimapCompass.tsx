import React from 'react';
import { ALBA_WALKABLE_ZONES, projectToCircularMinimap } from '../game/rules';
import type { Act1SectorId, MinimapMarkerKind, MinimapSnapshot } from '../game/types';

interface MinimapCompassProps {
  minimap: MinimapSnapshot;
  compact: boolean;
}

const SECTOR_FILL: Record<Act1SectorId, string> = {
  central: 'rgba(66, 108, 76, 0.72)',
  oeste: 'rgba(34, 86, 58, 0.76)',
  este: 'rgba(110, 92, 62, 0.72)',
  sur: 'rgba(48, 92, 92, 0.72)',
  norte: 'rgba(84, 68, 118, 0.78)',
};

function renderMarkerGlyph(kind: MinimapMarkerKind, x: number, y: number, completed?: boolean) {
  const opacity = completed ? 0.35 : 1;
  switch (kind) {
    case 'key':
      return (
        <polygon
          points={`${x},${y - 4.4} ${x + 3.6},${y} ${x},${y + 4.4} ${x - 3.6},${y}`}
          fill="#ffe46b"
          stroke="#2c1d05"
          strokeWidth="0.9"
          opacity={opacity}
        />
      );
    case 'relic':
      return (
        <polygon
          points={`${x},${y - 3.8} ${x + 3.2},${y} ${x},${y + 3.8} ${x - 3.2},${y}`}
          fill="#58ffb4"
          stroke="#0a2b1c"
          strokeWidth="0.85"
          opacity={opacity}
        />
      );
    case 'camp':
      return (
        <polygon
          points={`${x},${y - 3.8} ${x + 3.8},${y + 3.2} ${x - 3.8},${y + 3.2}`}
          fill="#ffd257"
          stroke="#251905"
          strokeWidth="0.85"
        />
      );
    case 'explorer':
      return (
        <circle
          cx={x}
          cy={y}
          r={3.1}
          fill="#6effb2"
          stroke="#0b2818"
          strokeWidth="0.9"
        />
      );
    case 'bridge':
      return (
        <rect
          x={x - 3.4}
          y={y - 2.3}
          width={6.8}
          height={4.6}
          rx={1.2}
          fill={completed ? '#58ecff' : '#ffb84d'}
          stroke="#111824"
          strokeWidth="0.8"
        />
      );
    case 'gate':
      return (
        <rect
          x={x - 4.2}
          y={y - 2.0}
          width={8.4}
          height={4.0}
          rx={1}
          fill={completed ? '#70e8a8' : '#ff9848'}
          stroke="#1d1106"
          strokeWidth="0.8"
          opacity={opacity}
        />
      );
    case 'mirador':
      return (
        <polygon
          points={`${x},${y - 5} ${x + 1.5},${y - 1.5} ${x + 5},${y} ${x + 1.5},${y + 1.5} ${x},${y + 5} ${x - 1.5},${y + 1.5} ${x - 5},${y} ${x - 1.5},${y - 1.5}`}
          fill="#70f3ff"
          stroke="#09212c"
          strokeWidth="0.8"
        />
      );
    case 'torch':
      return (
        <circle
          cx={x}
          cy={y}
          r={2.7}
          fill={completed ? '#6effb2' : '#ff8c38'}
          stroke="#261004"
          strokeWidth="0.7"
        />
      );
    case 'switch':
      return (
        <circle
          cx={x}
          cy={y}
          r={2.7}
          fill={completed ? '#6effb2' : '#58e8ff'}
          stroke="#0a1f28"
          strokeWidth="0.7"
        />
      );
    case 'enemy':
    default:
      return <circle cx={x} cy={y} r={2.0} fill="#ff4c5e" stroke="#24080c" strokeWidth="0.6" />;
  }
}

export const MinimapCompass: React.FC<MinimapCompassProps> = ({ minimap, compact }) => {
  const size = compact ? 84 : 114;
  const half = size / 2;
  const mapRadius = compact ? 31 : 43;
  const compassRadius = compact ? 37.5 : 51;
  const worldRange = 128;

  const cos = Math.cos(minimap.camYaw);
  const sin = Math.sin(minimap.camYaw);
  const scale = mapRadius / worldRange;

  const toMapPoint = (wx: number, wz: number) => {
    const dx = wx - minimap.playerX;
    const dz = wz - minimap.playerZ;
    const rx = dx * cos - dz * sin;
    const rz = dx * sin + dz * cos;
    return `${(half + rx * scale).toFixed(1)},${(half + rz * scale).toFixed(1)}`;
  };

  // Player facing arrow angle relative to camera-up minimap
  const px = Math.sin(minimap.playerYaw);
  const pz = Math.cos(minimap.playerYaw);
  const vx = px * cos - pz * sin;
  const vy = px * sin + pz * cos;
  const playerAngleDeg = (Math.atan2(vx, -vy) * 180) / Math.PI;

  const cardinals: Array<{ label: string; dx: number; dz: number; highlight?: boolean }> = [
    { label: 'N', dx: 0, dz: -1, highlight: true },
    { label: 'S', dx: 0, dz: 1 },
    { label: 'E', dx: 1, dz: 0 },
    { label: 'O', dx: -1, dz: 0 },
  ];

  return (
    <div
      data-testid="minimap-compass"
      className="pointer-events-none flex flex-col items-center select-none"
    >
      <div
        className="relative rounded-full border border-[#e7c572]/60 shadow-lg"
        style={{
          width: size,
          height: size,
          backgroundColor: 'rgba(10, 14, 22, 0.88)',
        }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="block"
          aria-label={`Minimapa ${minimap.sectorLabel}`}
        >
          <defs>
            <clipPath id="alba-minimap-clip">
              <circle cx={half} cy={half} r={mapRadius} />
            </clipPath>
          </defs>

          {/* Outer subtle brass ring */}
          <circle
            cx={half}
            cy={half}
            r={mapRadius + 0.8}
            fill="rgba(16, 22, 34, 0.94)"
            stroke="rgba(231, 197, 114, 0.45)"
            strokeWidth="1"
          />

          {/* Clipped rotating 5-sector terrain footprint */}
          <g clipPath="url(#alba-minimap-clip)">
            {ALBA_WALKABLE_ZONES.map((zone) => {
              const isBridgeLocked =
                (zone.requiresBridge && !minimap.bridgeLowered) ||
                (zone.requiresEastWalkway && !minimap.eastWalkwayLowered);
              const pts = [
                toMapPoint(zone.minX, zone.minZ),
                toMapPoint(zone.maxX, zone.minZ),
                toMapPoint(zone.maxX, zone.maxZ),
                toMapPoint(zone.minX, zone.maxZ),
              ].join(' ');
              return (
                <polygon
                  key={zone.id}
                  points={pts}
                  fill={
                    isBridgeLocked
                      ? 'rgba(54, 28, 34, 0.55)'
                      : zone.requiresBridge || zone.requiresEastWalkway
                      ? 'rgba(84, 212, 232, 0.72)'
                      : SECTOR_FILL[zone.sector]
                  }
                  stroke={isBridgeLocked ? 'rgba(255, 130, 108, 0.55)' : 'rgba(235, 222, 186, 0.25)'}
                  strokeWidth="0.7"
                  strokeDasharray={isBridgeLocked ? '2,2' : undefined}
                />
              );
            })}

            {/* Subtle radar range rings */}
            <circle
              cx={half}
              cy={half}
              r={mapRadius * 0.5}
              fill="none"
              stroke="rgba(231, 197, 114, 0.14)"
              strokeWidth="0.7"
            />

            {/* World landmarks, keys, relics, switches & nearby enemies */}
            {minimap.markers.map((marker) => {
              const proj = projectToCircularMinimap(
                marker.x,
                marker.z,
                minimap.playerX,
                minimap.playerZ,
                minimap.camYaw,
                worldRange,
                mapRadius
              );
              const mx = half + proj.x;
              const my = half + proj.y;
              return <g key={marker.id}>{renderMarkerGlyph(marker.kind, mx, my, marker.completed)}</g>;
            })}

            {/* Player directional golden arrow at center */}
            <g transform={`translate(${half}, ${half}) rotate(${playerAngleDeg.toFixed(1)})`}>
              <polygon
                points="0,-5.4 3.8,4.2 0,2.2 -3.8,4.2"
                fill="#fff4c4"
                stroke="#b87d1a"
                strokeWidth="0.9"
              />
            </g>
          </g>

          {/* Rotating Compass Cardinal Points (N / S / E / O) */}
          {cardinals.map((c) => {
            const rx = c.dx * cos - c.dz * sin;
            const rz = c.dx * sin + c.dz * cos;
            const cx = half + rx * compassRadius;
            const cy = half + rz * compassRadius;
            return (
              <text
                key={c.label}
                x={cx}
                y={cy}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={compact ? 8 : 9.5}
                fontWeight="700"
                fill={c.highlight ? '#ff7a6b' : '#e6d7b0'}
              >
                {c.label}
              </text>
            );
          })}
        </svg>
      </div>

      {/* Compact Sector Badge */}
      <div
        data-testid="minimap-sector-label"
        className="mt-1 rounded px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#f2dfaa] border border-[#e7c572]/35 whitespace-nowrap"
        style={{ backgroundColor: 'rgba(11, 15, 24, 0.86)' }}
      >
        {minimap.sectorLabel}
      </div>
    </div>
  );
};
