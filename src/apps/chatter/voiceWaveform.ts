/** A small seeded generator keeps each pretend voice note's waveform stable across reloads. */
export function voiceBars(id: number, count = 24): readonly number[] {
  let seed = (id * 9973 + 17) >>> 0;
  const noise = Array.from({ length: count }, () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let value = Math.imul(seed ^ (seed >>> 15), seed | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  });
  return noise.map((value, i) => {
    const smooth = ((noise[i - 1] ?? value) + 2 * value + (noise[i + 1] ?? value)) / 4;
    const edge = Math.min(1, (i + 1) / 3, (count - i) / 3);
    return Math.round(6 + 20 * smooth * edge);
  });
}

/** Separate rounded strokes keep the silhouette light, even in a narrow bubble. */
export function wavePath(id: number): string {
  return voiceBars(id)
    .map((height, i) => `M${2 + 6 * i} ${15 - height / 2}v${height}`)
    .join('');
}
