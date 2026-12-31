'use client';

import { Bot, ChevronDown, ChevronRight, FileCode } from 'lucide-react';
import type { ToolTraceItem } from '@/lib/agent';

export interface UIMessage {
  role: 'user' | 'assistant';
  content: string;
  trace?: ToolTraceItem[];
  citations?: string[];
}

interface ChatMessageProps {
  message: UIMessage;
  isOpen: boolean;
  onToggleTrace: () => void;
  repoUrl: string;
}

export function ChatMessage({ message, isOpen, onToggleTrace, repoUrl }: ChatMessageProps) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex min-w-0 flex-col ${isUser ? 'items-end' : 'items-start'}`}>
      <div
        className={`max-w-[88%] overflow-x-auto rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
          isUser
            ? 'border border-emerald-500/30 bg-emerald-500/15 text-zinc-100 whitespace-pre-wrap break-words'
            : 'border border-zinc-800 bg-zinc-900 text-zinc-200'
        }`}
      >
        {!isUser && message.trace && message.trace.length > 0 && (
          <div className="mb-2.5 rounded-lg border border-zinc-800 bg-zinc-950/90 p-2 text-xs">
            <button
              type="button"
              onClick={onToggleTrace}
              className="flex w-full items-center justify-between text-left font-mono text-emerald-400"
            >
              <span className="inline-flex items-center gap-1.5">
                <Bot className="h-3.5 w-3.5 shrink-0" />
                Under the Hood: {message.trace.length} Tool Call
                {message.trace.length > 1 ? 's' : ''}
              </span>
              {isOpen ? (
                <ChevronDown className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 shrink-0" />
              )}
            </button>

            {isOpen && (
              <div className="mt-2 space-y-1.5 border-t border-zinc-800 pt-2 font-mono text-[11px] text-zinc-300">
                {message.trace.map((step, idx) => (
                  <div key={idx} className="rounded bg-zinc-900/90 p-1.5 break-all">
                    <div className="text-emerald-300">
                      {step.tool}({JSON.stringify(step.args)})
                    </div>
                    <div className="mt-0.5 text-zinc-400">
                      Matched {step.matchCount} chunks:{' '}
                      {step.sources.length > 0 ? step.sources.join(', ') : 'none'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="whitespace-pre-wrap break-words">{message.content}</div>

        {!isUser && message.citations && message.citations.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-zinc-800/80 pt-2">
            <span className="text-[11px] text-zinc-400">Sources:</span>
            {message.citations.map((file) => (
              <a
                key={file}
                href={`${repoUrl}/blob/master/${file}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded bg-zinc-800 px-2 py-0.5 font-mono text-[11px] text-emerald-300 hover:bg-zinc-700"
              >
                <FileCode className="h-3 w-3 shrink-0" />
                <span>{file}</span>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
