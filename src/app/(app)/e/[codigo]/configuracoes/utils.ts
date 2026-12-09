/** WCAG contrast of a #RRGGBB colour against white. */
export function contrastOnWhite(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

/** Sections of a template: its headings. */
export const countSections = (content: unknown) =>
  (content as { content?: { type: string }[] } | null)?.content?.filter((n) => n.type === "heading").length ?? 0;

/** RN-026: whole days left before a deleted item is gone for good; 0 or less means expired. */
export const daysLeft = (deletedAt: string, now = Date.now()) =>
  Math.ceil(30 - (now - Date.parse(deletedAt)) / 86_400_000);
