import PixelCracker from "./PixelCracker";

export default function Logo({ className = "" }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <PixelCracker className="h-7 w-7 shrink-0" />
      <span className="font-pixel text-xl font-bold leading-none text-brand">QRacker</span>
    </span>
  );
}
