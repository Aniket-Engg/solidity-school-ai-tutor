import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { localEmbed, type DocChunk } from '../lib/embeddings';

const REPO_OWNER = 'Aniket-Engg';
const REPO_NAME = 'solidity-school';
const BRANCH = 'master';

interface GitTreeItem {
  path: string;
  type: 'blob' | 'tree';
}

function chunkText(text: string, chunkSize = 650, overlap = 120): string[] {
  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (cleaned.length <= chunkSize) return [cleaned];

  const chunks: string[] = [];
  let start = 0;

  while (start < cleaned.length) {
    let end = start + chunkSize;
    if (end < cleaned.length) {
      const newlineIdx = cleaned.lastIndexOf('\n', end);
      if (newlineIdx > start + chunkSize * 0.5) {
        end = newlineIdx;
      }
    }
    chunks.push(cleaned.slice(start, end).trim());
    if (end >= cleaned.length) break;
    start = Math.max(start + 1, end - overlap);
  }
  return chunks.filter(Boolean);
}

function detectStandard(filePath: string): string {
  const match = filePath.match(/^(std-\d+)/);
  return match ? match[1] : 'general';
}

async function main() {
  console.log(`📡 Fetching file tree from ${REPO_OWNER}/${REPO_NAME}@${BRANCH}...`);

  const treeRes = await fetch(
    `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/git/trees/${BRANCH}?recursive=1`,
    { headers: { 'User-Agent': 'solidity-school-ai-tutor-indexer' } }
  );

  if (!treeRes.ok) {
    throw new Error(`GitHub Tree API failed: ${treeRes.status} ${treeRes.statusText}`);
  }

  const treeData = (await treeRes.json()) as { tree: GitTreeItem[] };
  const targetFiles = treeData.tree.filter(
    (item) =>
      item.type === 'blob' &&
      (item.path.endsWith('.md') || item.path.endsWith('.sol')) &&
      !item.path.startsWith('.')
  );

  console.log(`📄 Found ${targetFiles.length} Markdown & Solidity files. Downloading and chunking...`);

  const chunks: DocChunk[] = [];

  for (const file of targetFiles) {
    const rawUrl = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${BRANCH}/${file.path}`;
    const res = await fetch(rawUrl);
    if (!res.ok) {
      console.warn(`⚠️ Skipping ${file.path} (${res.status})`);
      continue;
    }

    const content = await res.text();
    const standard = detectStandard(file.path);
    const fileType = file.path.endsWith('.sol') ? 'solidity' : 'doc';
    const pieces = chunkText(content);

    pieces.forEach((piece, idx) => {
      chunks.push({
        id: `${file.path}#chunk-${idx + 1}`,
        standard,
        source: file.path,
        type: fileType,
        text: piece,
        embedding: localEmbed(`${file.path} ${standard}\n${piece}`),
      });
    });
  }

  const outDir = path.join(process.cwd(), 'data');
  await fs.mkdir(outDir, { recursive: true });
  const outFile = path.join(outDir, 'index.json');
  await fs.writeFile(outFile, JSON.stringify(chunks, null, 2), 'utf-8');

  console.log(`✅ Saved ${chunks.length} indexed chunks to data/index.json`);
}

main().catch((err) => {
  console.error('Indexer failed:', err);
  process.exit(1);
});
