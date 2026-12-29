/**
 * Key used to match a lyrics file to a track regardless of casing,
 * punctuation, "feat." credits or "(Remastered 2011)"-style suffixes.
 */
export function trackKey(title: string, artist: string | null): string {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/\s*[([].*?[)\]]\s*/g, ' ')
      .replace(/\b(feat|ft|featuring)\b.*$/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  const t = clean(title);
  const a = artist ? clean(artist.split(/[,&]|\bx\b/)[0] ?? artist) : '';
  return a ? `${a}::${t}` : t;
}
