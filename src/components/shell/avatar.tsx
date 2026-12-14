/** Photo, or initials on a colour derived from the name. Decorative: always show the name nearby. */
export function Avatar({ name, url, size = 32 }: { name: string; url?: string | null; size?: 24 | 32 | 40 }) {
  const style = { width: size, height: size };
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element -- data URL or external avatar
    return <img src={url} alt="" style={style} className="shrink-0 rounded-full object-cover" />;
  }
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 0);
  const initials = name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <span aria-hidden style={{ ...style, background: `hsl(${hue} 45% 30%)` }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${size === 24 ? "text-[10px]" : "text-xs"}`}>
      {initials}
    </span>
  );
}
