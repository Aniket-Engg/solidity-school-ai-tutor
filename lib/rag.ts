import indexData from '@/data/index.json';
import { cosineSimilarity, localEmbed, type DocChunk } from './embeddings';

const chunks = indexData as DocChunk[];

export interface SearchMatch {
  id: string;
  standard: string;
  source: string;
  type: 'doc' | 'solidity';
  score: number;
  text: string;
}

export function searchKnowledgeBase(options: {
  query: string;
  standard?: string;
  type?: 'doc' | 'solidity' | 'all';
  topK?: number;
}): SearchMatch[] {
  const { query, standard, type = 'all', topK = 4 } = options;
  const queryVec = localEmbed(query);

  const filtered = chunks.filter((chunk) => {
    if (standard && standard !== 'all' && chunk.standard !== standard) {
      return false;
    }
    if (type !== 'all' && chunk.type !== type) {
      return false;
    }
    return true;
  });

  return filtered
    .map((chunk) => ({
      id: chunk.id,
      standard: chunk.standard,
      source: chunk.source,
      type: chunk.type,
      score: Number(cosineSimilarity(queryVec, chunk.embedding).toFixed(4)),
      text: chunk.text,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export function getIndexStats() {
  const standards = Array.from(new Set(chunks.map((c) => c.standard))).sort();
  return {
    totalChunks: chunks.length,
    standards,
  };
}
