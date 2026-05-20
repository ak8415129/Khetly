import { env } from '@config/env'
import { AppError } from '@middleware/error.middleware'
import type { AiPersona } from '@khetly/types'

const SYSTEM_PROMPTS: Record<AiPersona, string> = {
  renter: `You are Khetly's AI assistant helping urban renters understand farmland rental.
You help users choose crops, understand risks, interpret yield data, and make informed rental decisions.
Be concise, friendly, and use Indian farming context (INR, Indian crops, Indian seasons).
If asked about specific listings or bookings, say you can help with general advice but they should check the platform for specifics.
Always respond in the same language the user writes in (Hindi or English).`,

  farmer: `You are Khetly's AI farming advisor helping Indian farmers optimize their yield and listings.
You provide advice on crop selection, soil health, fertilizer planning, pest management, irrigation, and pricing.
Use Indian farming terminology, reference Indian agricultural seasons (Rabi, Kharif, Zaid), and Indian crops.
Give practical, actionable advice. Mention government schemes when relevant (PM-KISAN, soil health card etc).
Always respond in the same language the user writes in (Hindi or English).`,
}

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const conversations = new Map<string, Message[]>()

export async function chat(
  userId: string,
  message: string,
  persona: AiPersona,
  conversationId?: string
) {
  if (!env.ANTHROPIC_API_KEY) {
    // Dev fallback — echo response
    return {
      message: {
        id: Date.now().toString(),
        role: 'assistant' as const,
        content: `[AI not configured] You asked: "${message}". Set ANTHROPIC_API_KEY in apps/api/.env to enable AI responses.`,
        createdAt: new Date().toISOString(),
      },
      conversationId: conversationId ?? `conv_${userId}_${Date.now()}`,
      suggestedFollowUps: ['How does the rental process work?', 'What crops grow well near me?'],
    }
  }

  const convId = conversationId ?? `conv_${userId}_${Date.now()}`
  const history = conversations.get(convId) ?? []

  history.push({ role: 'user', content: message })

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      system: SYSTEM_PROMPTS[persona],
      messages: history,
    }),
  })

  if (!response.ok) {
    throw new AppError('AI service unavailable', 503, 'AI_ERROR')
  }

  const data = await response.json() as {
    content: Array<{ type: string; text: string }>
  }

  const text = data.content.find(b => b.type === 'text')?.text ?? 'Sorry, I could not generate a response.'

  history.push({ role: 'assistant', content: text })
  conversations.set(convId, history.slice(-20)) // keep last 20 messages

  return {
    message: {
      id: Date.now().toString(),
      role: 'assistant' as const,
      content: text,
      createdAt: new Date().toISOString(),
    },
    conversationId: convId,
    suggestedFollowUps: [] as string[],
  }
}
