import { assetUrl } from "../lib/api";
import { initials } from "../lib/format";

export default function Avatar({ name, src, size = "h-9 w-9", text = "text-sm" }) {
  const url = assetUrl(src);
  if (url) {
    return <img src={url} alt="" className={`${size} shrink-0 rounded-md object-cover`} />;
  }
  return (
    <span
      aria-hidden="true"
      className={`${size} ${text} inline-flex shrink-0 items-center justify-center rounded-md bg-brand-tint font-semibold text-brand-dark`}
    >
      {initials(name)}
    </span>
  );
}
