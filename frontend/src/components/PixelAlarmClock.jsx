import { useEffect, useState } from "react";

// A small animated pixel-art alarm clock: same technique as PixelCracker.jsx (one letter per
// pixel, drawn as SVG rects), except the flame rows swap between two frames on a plain interval
// to flicker. No image file, no gif, no library: just two string grids and setInterval.

const STATIC_ROWS = [
  "....OOOOOOOO....",
  "...OOFFFFFFOO...",
  "..OFFFFFFFFFFO..",
  ".OFFFOFFFFFFFFO.",
  "OFFFFFOFFFFFFFFO",
  "OFFFFFFOFFKFFFFO",
  "OFFFFFFFOKFFFFFO",
  "OFFFFFFFFKOFFFFO",
  ".OFFFFFFFFFFFFO.",
  "..OFFFFFFFFFFO..",
  "...OOFFFFFFOO...",
  "....OOOOOOOO....",
];

// Frame B mirrored, so the flame genuinely changes shape each tick instead of just recoloring.
const FLAME_FRAMES = [
  [
    "...R..R....Y....",
    "....YRR..YYY....",
    "....RRRRYYYYR...",
    "....RR.YY..RR...",
  ],
  [
    "....Y....R..R...",
    "....YYY..RRY....",
    "...RYYYYRRRR....",
    "...RR..YY.RR....",
  ],
];

const COLORS = {
  O: "#1C2438", // outline
  F: "#F5F7FA", // face
  K: "#1C2438", // hands
  R: "#E8491D", // flame base
  Y: "#FFC93C", // flame tip
};

export default function PixelAlarmClock({ className, flicker = true }) {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (!flicker) return undefined;
    const id = setInterval(() => setFrame((f) => (f + 1) % FLAME_FRAMES.length), 450);
    return () => clearInterval(id);
  }, [flicker]);

  const rows = [...FLAME_FRAMES[frame], ...STATIC_ROWS];

  return (
    <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
      {rows.map((row, y) =>
        [...row].map((letter, x) =>
          COLORS[letter] ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={COLORS[letter]} /> : null,
        ),
      )}
    </svg>
  );
}
