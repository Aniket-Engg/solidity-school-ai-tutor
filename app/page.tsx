'use client';

import { useState, useRef, useEffect } from 'react';
import { Bot, Cpu, ExternalLink, Send, Terminal, Trash2 } from 'lucide-react';
import { ChatMessage, type UIMessage } from '@/components/ChatMessage';
import { Sidebar } from '@/components/SideBar';

const ghHost = ['github', 'com'].join('.');
const SOLIDITY_SCHOOL_URL = `https://${ghHost}/Aniket-Engg/solidity-school`;
const TS_AGENT_SCHOOL_URL = `https://${ghHost}/Aniket-Engg/ts-agent-school`;

export default function TutorPage() {
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [input, setInput] = useState('');
  const [selectedStandard, setSelectedStandard] = useState<string>('all');
  const [soliditySnippet, setSoliditySnippet] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openTraces, setOpenTraces] = useState<Record<number, boolean>>({});
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function sendMessage(overridePrompt?: string) {
    const baseText = (overridePrompt ?? input).trim();
    if (!baseText || loading) return;

    const fullUserPrompt = soliditySnippet.trim()
      ? `${baseText}\n\n[Target Standard: ${selectedStandard}]\n\`\`\`solidity\n${soliditySnippet.trim()}\n\`\`\``
      : selectedStandard !== 'all'
        ? `[Focus on ${selectedStandard}] ${baseText}`
        : baseText;

    const nextHistory = messages.map((m) => ({ role: m.role, content: m.content }));
    const optimistic: UIMessage[] = [...messages, { role: 'user', content: fullUserPrompt }];

    setMessages(optimistic);
    if (!overridePrompt) setInput('');
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: fullUserPrompt, history: nextHistory }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Something went wrong.');
        return;
      }

      const newIdx = optimistic.length;
      setMessages([
        ...optimistic,
        { role: 'assistant', content: data.reply, trace: data.trace ?? [], citations: data.citations ?? [] },
      ]);
      if (data.trace?.length > 0) setOpenTraces((prev) => ({ ...prev, [newIdx]: true }));
    } catch {
      setError('Network error while contacting the tutor agent.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-zinc-800 bg-zinc-900/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-white">Solidity School AI Tutor</h1>
              <p className="text-xs text-zinc-400">Agentic RAG &amp; Zod Tool Loop over std-0 to std-5</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <a href={SOLIDITY_SCHOOL_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800/80 px-2.5 py-1.5 text-zinc-200 hover:border-zinc-500">
              <span>solidity-school</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a href={TS_AGENT_SCHOOL_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-emerald-300 hover:bg-emerald-500/20">
              <span>Built with ts-agent-school</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-12">
        <Sidebar
          selectedStandard={selectedStandard}
          onSelectStandard={setSelectedStandard}
          soliditySnippet={soliditySnippet}
          onChangeSnippet={setSoliditySnippet}
          loading={loading}
          onQuickPrompt={(p) => sendMessage(p)}
        />

        <section className="flex min-w-0 flex-col rounded-xl border border-zinc-800 bg-zinc-900/40 lg:col-span-8">
          <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2 text-xs text-zinc-400">
              <Terminal className="h-4 w-4 shrink-0 text-emerald-400" />
              <span className="truncate">Zero-framework TypeScript agent loop • Live tool execution trace</span>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => { setMessages([]); setOpenTraces({}); setError(null); }}
                className="inline-flex shrink-0 items-center gap-1 text-xs text-zinc-400 hover:text-zinc-200"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4" style={{ minHeight: '420px' }}>
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                <Bot className="mb-3 h-10 w-10 text-emerald-400/80" />
                <h2 className="text-sm font-medium text-zinc-200">Ask anything about Solidity School</h2>
                <p className="mt-1 max-w-md text-xs text-zinc-400">
                  Every question runs a custom TypeScript agent loop across 114 indexed chunks from std-0 to std-5 and displays live tool calls.
                </p>
              </div>
            ) : (
              messages.map((m, idx) => (
                <ChatMessage
                  key={idx}
                  message={m}
                  isOpen={Boolean(openTraces[idx])}
                  onToggleTrace={() => setOpenTraces((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                  repoUrl={SOLIDITY_SCHOOL_URL}
                />
              ))
            )}
            {loading && <div className="text-xs text-emerald-400 animate-pulse">Agent running tool loop...</div>}
            {error && <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">{error}</div>}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={(e) => { e.preventDefault(); sendMessage(); }} className="flex gap-2 border-t border-zinc-800 p-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about std-0..std-5, request a hint, or review your Solidity snippet..."
              className="min-w-0 flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
              <span>Ask</span>
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
