const deux = (n: number) => String(n).padStart(2, '0');

/** 6114 devient « 1:41:54 » */
export const horloge = (s: number) =>
  `${Math.floor(s / 3600)}:${deux(Math.floor(s / 60) % 60)}:${deux(Math.floor(s) % 60)}`;

/** 6114 devient « 1 h 42 » */
export function duree(s: number): string {
  const minutes = Math.round(s / 60);
  return minutes < 60
    ? `${minutes} min`
    : `${Math.floor(minutes / 60)} h ${deux(minutes % 60)}`;
}
