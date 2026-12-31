export interface DocChunk {
  id: string;
  standard: string;
  source: string;
  type: 'doc' | 'solidity';
  text: string;
  embedding: number[];
}

/**
 * Deterministic 256-dim feature-hashing vectorizer (with unigrams + bigrams).
 * Runs in <1ms with zero external API dependencies or database costs.
 */
export function localEmbed(text: string, dims = 256): number[] {
  const vec = new Array<number>(dims).fill(0);
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);

  const features: string[] = [...tokens];
  for (let i = 0; i < tokens.length - 1; i++) {
    features.push(`${tokens[i]}_${tokens[i + 1]}`);
  }

  for (const feat of features) {
    let hash = 2166136261;
    for (let i = 0; i < feat.length; i++) {
      hash ^= feat.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const idx = Math.abs(hash) % dims;
    const sign = (hash & 1) === 0 ? 1 : -1;
    vec[idx] += sign;
  }

  const norm = Math.hypot(...vec) || 1;
  return vec.map((v) => Number((v / norm).toFixed(5)));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  const len = Math.min(a.length, b.length);

  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}
