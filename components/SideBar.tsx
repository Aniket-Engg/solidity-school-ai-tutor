'use client';

import { BookOpen, Code2, Sparkles, ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';

const STANDARDS = ['all', 'std-0', 'std-1', 'std-2', 'std-3', 'std-4', 'std-5'] as const;

const QUICK_PROMPTS = [
  {
    label: 'Explore std-0 tasks',
    prompt: 'What tasks are included in std-0 and what Solidity concepts do they teach?',
  },
  {
    label: 'Progressive hint (no spoilers)',
    prompt: 'Give me a progressive hint for solving the tasks in std-1 without showing the full code.',
  },
  {
    label: 'Security & gas best practices',
    prompt: 'What common security or visibility patterns appear across std-3 and std-4 contracts?',
  },
];

interface SidebarProps {
  selectedStandard: string;
  onSelectStandard: (std: string) => void;
  soliditySnippet: string;
  onChangeSnippet: (code: string) => void;
  loading: boolean;
  onQuickPrompt: (prompt: string) => void;
}

export function Sidebar({
  selectedStandard,
  onSelectStandard,
  soliditySnippet,
  onChangeSnippet,
  loading,
  onQuickPrompt,
}: SidebarProps) {
  const [showCodeBox, setShowCodeBox] = useState(false);

  return (
    <aside className="flex min-w-0 flex-col gap-4 lg:col-span-4">
      {/* Brief Intro for New Visitors */}
      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
        <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
          <BookOpen className="h-3.5 w-3.5" />
          <span>What is Solidity School?</span>
        </div>
        <p className="text-xs leading-relaxed text-zinc-300">
          An open-source, hands-on smart contract curriculum organized into progressive difficulty
          levels (<span className="font-mono text-emerald-300">std-0</span> to{' '}
          <span className="font-mono text-emerald-300">std-5</span>) with problem statements,
          hints, and reference contracts.
        </p>
        <p className="mt-2 text-[11px] text-zinc-400">
          Use this AI mentor to explore tasks, get progressive hints without spoilers, or review
          your Solidity code against the repo.
        </p>
      </div>

      {/* Filter Curriculum Standard */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
        <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-400">
          Filter Curriculum Standard
        </label>
        <div className="flex flex-wrap gap-1.5">
          {STANDARDS.map((std) => (
            <button
              key={std}
              type="button"
              onClick={() => onSelectStandard(std)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                selectedStandard === std
                  ? 'bg-emerald-500 font-semibold text-zinc-950'
                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              {std}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            Try Quick Prompts
          </span>
          <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
        </div>
        <div className="flex flex-col gap-2">
          {QUICK_PROMPTS.map((item) => (
            <button
              key={item.label}
              type="button"
              disabled={loading}
              onClick={() => onQuickPrompt(item.prompt)}
              className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-left text-xs text-zinc-300 transition hover:border-emerald-500/40 hover:text-white disabled:opacity-50"
            >
              <div className="font-medium text-emerald-400">{item.label}</div>
              <div className="mt-0.5 line-clamp-2 text-zinc-400">{item.prompt}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Code Snippet Box */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
        <button
          type="button"
          onClick={() => setShowCodeBox((v) => !v)}
          className="flex w-full items-center justify-between text-left text-xs font-medium uppercase tracking-wider text-zinc-300"
        >
          <span className="inline-flex items-center gap-1.5">
            <Code2 className="h-4 w-4 text-emerald-400" />
            Attach Solidity Code for Review
          </span>
          {showCodeBox ? (
            <ChevronDown className="h-4 w-4 text-zinc-400" />
          ) : (
            <ChevronRight className="h-4 w-4 text-zinc-400" />
          )}
        </button>

        {showCodeBox && (
          <div className="mt-3">
            <textarea
              rows={7}
              value={soliditySnippet}
              onChange={(e) => onChangeSnippet(e.target.value)}
              placeholder="// Paste your .sol contract here and ask the tutor to review it..."
              className="w-full overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 font-mono text-xs text-zinc-200 placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
            />
            {soliditySnippet && (
              <button
                type="button"
                onClick={() => onChangeSnippet('')}
                className="mt-1.5 text-xs text-zinc-400 hover:text-red-400"
              >
                Clear snippet
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
