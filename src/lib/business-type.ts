/** Returns the business type a title describes, so shops and offices aren't filed as houses. */
export function businessType(title: string, fallback: string) {
  if (/warehouse/i.test(title)) return "warehouse";
  if (/commercial|commerce|\bshops?\b|retail|restaurant|\bbar\b/i.test(title)) return "commerce";
  // "4 bedrooms plus office" is still a home
  if (/\boffices?\b/i.test(title) && !/bed|house|apartment|villa/i.test(title)) return "office";
  return fallback;
}
