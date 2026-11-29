// The QRacker logo: a 16x16 pixel cracker that looks like a QR code, with a bite taken out and crumbs underneath.
// One letter per pixel, so you can redraw it right here:
//   E = edge of the cracker, B = cracker, D = dark QR module, . = empty
const PIXELS = [
  "..EEEEEEEEEEEE..",
  ".EDDDDDDBDDDDDE.",
  ".EDBBBDBBDBBBDE.",
  ".EDBDBDDBDBDBDE.",
  ".EDBBBDBBDBBBDE.",
  ".EDDDDDDBDDDDDE.",
  ".EDBDBDBBBBBBBE.",
  ".EDDDDDBDBDBDBE.",
  ".EDBBBDBBDBDBEE.",
  ".EDBDBDBDBDBE...",
  ".EDBBBDBBDBE....",
  ".EDDDDDBDBE.....",
  "..EEEEEEEE......",
  "................",
  "........B...E.B.",
  "......B...E..B..",
];

const COLORS = { E: "#B9792B", B: "#F2C879", D: "#3A2312" };

export default function PixelCracker({ className }) {
  return (
    <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
      {PIXELS.map((row, y) =>
        [...row].map((letter, x) =>
          COLORS[letter] ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={COLORS[letter]} /> : null,
        ),
      )}
    </svg>
  );
}
