import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { runTutorAgent } from '@/lib/agent';
import { checkRateLimit } from '@/lib/rate-limit';

const requestSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty.').max(2500, 'Message is too long.'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(12)
    .default([]),
});

export async function POST(req: NextRequest) {
  if (!process.env.OPENROUTER_API_KEY) {
    return NextResponse.json(
      { error: 'Server is missing OPENROUTER_API_KEY configuration.' },
      { status: 500 }
    );
  }

  const forwarded = req.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0].trim() : 'local-dev';

  const limit = checkRateLimit(ip, 12, 60 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Free-tier rate limit reached (12 requests/hour). Please try again in ${Math.ceil(
          limit.retryAfterSec / 60
        )} minute(s).`,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSec) },
      }
    );
  }

  try {
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid request payload.' },
        { status: 400 }
      );
    }

    const result = await runTutorAgent(parsed.data.history, parsed.data.message);

    return NextResponse.json(result, {
      headers: { 'X-RateLimit-Remaining': String(limit.remaining) },
    });
  } catch (err) {
    console.error('Chat API error:', err);
    return NextResponse.json(
      { error: 'The free AI router is temporarily busy. Please retry in a few seconds.' },
      { status: 502 }
    );
  }
}
