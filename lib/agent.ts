import OpenAI from 'openai';
import { z } from 'zod';
import { searchKnowledgeBase } from './rag';

const openrouterHost = ['openrouter', 'ai'].join('.');
const client = new OpenAI({
  baseURL: `https://${openrouterHost}/api/v1`,
  apiKey: process.env.OPENROUTER_API_KEY,
  defaultHeaders: {
    'HTTP-Referer': 'https://github.com',
    'X-Title': 'Solidity School AI Tutor',
  },
});

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface ToolTraceItem {
  tool: string;
  args: Record<string, unknown>;
  sources: string[];
  matchCount: number;
}

export interface AgentResult {
  reply: string;
  trace: ToolTraceItem[];
  citations: string[];
}

// ---------------------------------------------------------------------------
// 1. Single-Source-of-Truth Zod Tool Registry
// ---------------------------------------------------------------------------

interface ToolDefinition<TSchema extends z.ZodTypeAny> {
  description: string;
  schema: TSchema;
  execute: (args: z.infer<TSchema>) => Promise<{
    payload: unknown;
    sources: string[];
    matchCount: number;
  }>;
}

const standardEnum = z
  .enum(['all', 'std-0', 'std-1', 'std-2', 'std-3', 'std-4', 'std-5'])
  .default('all')
  .describe('Filter by Solidity School standard level (std-0 through std-5), or "all".');

const searchStandardsSchema = z.object({
  query: z.string().min(2).describe('Concept, task name, or Solidity keyword to search for.'),
  standard: standardEnum,
});

const getProgressiveHintSchema = z.object({
  topic: z.string().min(2).describe('The task or problem statement the learner wants a hint for.'),
  standard: standardEnum,
});

const reviewSolidityCodeSchema = z.object({
  topic: z.string().min(2).describe('Which task or contract pattern the user is attempting.'),
  standard: standardEnum,
  userCode: z.string().min(5).max(3000).describe('The Solidity code snippet submitted by the user.'),
});

const toolRegistry = {
  search_standards: {
    description:
      'Search solidity-school problem statements, README guides, and reference contracts across std-0 to std-5.',
    schema: searchStandardsSchema,
    execute: async ({ query, standard }) => {
      const matches = searchKnowledgeBase({ query, standard, type: 'all', topK: 4 });
      return {
        payload: { query, standard, matches },
        sources: Array.from(new Set(matches.map((m) => m.source))),
        matchCount: matches.length,
      };
    },
  } satisfies ToolDefinition<typeof searchStandardsSchema>,

  get_progressive_hint: {
    description:
      'Retrieve task problem statements and hints from solidity-school so you can guide the learner step-by-step without spoiling the full solution.',
    schema: getProgressiveHintSchema,
    execute: async ({ topic, standard }) => {
      const matches = searchKnowledgeBase({
        query: `${topic} hint problem statement`,
        standard,
        type: 'doc',
        topK: 3,
      });
      return {
        payload: { topic, standard, hintsAndDocs: matches },
        sources: Array.from(new Set(matches.map((m) => m.source))),
        matchCount: matches.length,
      };
    },
  } satisfies ToolDefinition<typeof getProgressiveHintSchema>,

  review_solidity_code: {
    description:
      'Fetch the reference Solidity contract from solidity-school to compare against a user-submitted Solidity snippet for correctness, gas, and security.',
    schema: reviewSolidityCodeSchema,
    execute: async ({ topic, standard, userCode }) => {
      const refContracts = searchKnowledgeBase({
        query: topic,
        standard,
        type: 'solidity',
        topK: 3,
      });
      return {
        payload: {
          topic,
          standard,
          submittedLength: userCode.length,
          referenceContracts: refContracts,
        },
        sources: Array.from(new Set(refContracts.map((m) => m.source))),
        matchCount: refContracts.length,
      };
    },
  } satisfies ToolDefinition<typeof reviewSolidityCodeSchema>,
};

type ToolName = keyof typeof toolRegistry;

const openAiTools: OpenAI.Chat.ChatCompletionTool[] = (Object.keys(toolRegistry) as ToolName[]).map(
  (name) => ({
    type: 'function',
    function: {
      name,
      description: toolRegistry[name].description,
      parameters: z.toJSONSchema(toolRegistry[name].schema) as Record<string, unknown>,
    },
  })
);

// ---------------------------------------------------------------------------
// 2. Boundary-Safe History Windowing (Lesson 05 Pattern)
// ---------------------------------------------------------------------------

function sanitizeHistory(history: ChatTurn[], maxTurns = 6): OpenAI.Chat.ChatCompletionMessageParam[] {
  const recent = history.slice(-maxTurns);
  // Ensure the window always starts on a 'user' message
  const firstUserIdx = recent.findIndex((m) => m.role === 'user');
  const clean = firstUserIdx === -1 ? [] : recent.slice(firstUserIdx);

  return clean.map((m) => ({
    role: m.role,
    content: m.content.slice(0, 2000),
  }));
}

// ---------------------------------------------------------------------------
// 3. Agentic Loop with Live Reasoning Trace
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT = [
  'You are the official Solidity School AI Tutor, built on top of Aniket-Engg/solidity-school (std-0 through std-5).',
  'Always call a tool (`search_standards`, `get_progressive_hint`, or `review_solidity_code`) before answering questions about Solidity School standards, tasks, or contracts.',
  'When the user asks for a hint, guide them using concepts and edge cases without dumping the complete reference contract unless they explicitly ask to see the solution.',
  'Cite exact repository file paths (e.g., `std-0/Task1.sol` or `std-1/README.md`) in your responses.',
  'Keep explanations clear, practical, and security-aware (checks-effects-interactions, visibility, gas, Solidity ^0.8.x).',
].join(' ');

export async function runTutorAgent(history: ChatTurn[], userMessage: string): Promise<AgentResult> {
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...sanitizeHistory(history),
    { role: 'user', content: userMessage },
  ];

  const trace: ToolTraceItem[] = [];
  const citationSet = new Set<string>();
  const MAX_STEPS = 4;

  for (let step = 0; step < MAX_STEPS; step++) {
    const response = await client.chat.completions.create({
      model: process.env.OPENROUTER_MODEL || 'openrouter/free',
      messages,
      tools: openAiTools,
    });

    const msg = response.choices[0]?.message;
    if (!msg) {
      throw new Error('Empty response received from model.');
    }

    messages.push(msg);

    if (!msg.tool_calls || msg.tool_calls.length === 0) {
      return {
        reply: msg.content || 'I could not generate a response. Please try rephrasing your question.',
        trace,
        citations: Array.from(citationSet),
      };
    }

    for (const call of msg.tool_calls) {
      if (call.type !== 'function') continue;

      const name = call.function.name as ToolName;
      const tool = toolRegistry[name];

      if (!tool) {
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: JSON.stringify({ error: `Unknown tool: ${call.function.name}` }),
        });
        continue;
      }

      let rawArgs: unknown = {};
      try {
        rawArgs = JSON.parse(call.function.arguments || '{}');
      } catch {
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: JSON.stringify({ error: 'Malformed JSON arguments' }),
        });
        continue;
      }

      const parsed = tool.schema.safeParse(rawArgs);
      if (!parsed.success) {
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: JSON.stringify({ error: 'Validation failed', issues: parsed.error.issues }),
        });
        continue;
      }

      const execution = await tool.execute(parsed.data as never);
      execution.sources.forEach((src) => citationSet.add(src));

      trace.push({
        tool: name,
        args: parsed.data as Record<string, unknown>,
        sources: execution.sources,
        matchCount: execution.matchCount,
      });

      messages.push({
        role: 'tool',
        tool_call_id: call.id,
        content: JSON.stringify(execution.payload),
      });
    }
  }

  return {
    reply: 'I reached my reasoning step limit while searching the curriculum. Try asking about a specific standard (e.g., `std-0` or `std-2`).',
    trace,
    citations: Array.from(citationSet),
  };
}
