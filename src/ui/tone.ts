export type Tone = 'indigo' | 'coral' | 'mint' | 'sun' | 'sky' | 'grape';

/** Klasa za 3D površinu u boji (vidi .g3 u index.css). */
export const g3 = (tone: Tone) => `g3 g3-${tone}`;

/** Tamna boja za zaglavlje ekrana (dovoljan kontrast za bijeli tekst). */
export const heroColors: Record<'indigo' | 'coral' | 'mint' | 'grape', [string, string]> = {
  indigo: ['#4B3FD6', '#2A2090'],
  coral: ['#D2441C', '#9E3010'],
  mint: ['#0B8059', '#065A3F'],
  grape: ['#7E43D6', '#55259E'],
};
