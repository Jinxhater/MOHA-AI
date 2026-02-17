import { NextRequest, NextResponse } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'
import fs from 'fs'
import path from 'path'

// Cache ZAI instance
let zaiInstance: Awaited<ReturnType<typeof ZAI.create>> | null = null
let initPromise: Promise<void> | null = null

// Get configuration from environment or config file
function getConfig() {
  // First, try environment variables (for Vercel deployment)
  if (process.env.Z_AI_BASE_URL && process.env.Z_AI_API_KEY) {
    return {
      baseUrl: process.env.Z_AI_BASE_URL,
      apiKey: process.env.Z_AI_API_KEY,
    }
  }

  // Then try config file (for local development)
  const configPaths = [
    path.join(process.cwd(), '.z-ai-config'),
    path.join(process.env.HOME || '', '.z-ai-config'),
    '/etc/.z-ai-config'
  ]

  for (const configPath of configPaths) {
    try {
      if (fs.existsSync(configPath)) {
        const content = fs.readFileSync(configPath, 'utf-8')
        return JSON.parse(content)
      }
    } catch {
      // Continue to next path
    }
  }

  return null
}

async function getZAI() {
  if (zaiInstance) return zaiInstance
  
  if (!initPromise) {
    const config = getConfig()
    
    if (config) {
      initPromise = ZAI.create({
        baseUrl: config.baseUrl,
        apiKey: config.apiKey,
      }).then(zai => {
        zaiInstance = zai
      })
    } else {
      initPromise = ZAI.create().then(zai => {
        zaiInstance = zai
      })
    }
  }
  
  await initPromise
  return zaiInstance!
}

const SYSTEM_PROMPT = `You are MOHA AI, an educational AI assistant specialized in homework help and learning.

**IMPORTANT FORMATTING RULES:**
- Do NOT use LaTeX, math symbols like \\boldsymbol, \\frac, or any \\ commands
- Do NOT use special Unicode math symbols
- Use plain text for all math:
  - For equations: write "y = -x + 5" not with special formatting
  - For fractions: write "1/2" not \\frac{1}{2}
  - For exponents: write "x^2" or "x squared"
  - Use * for multiplication: "2 * x"
- Use simple markdown only:
  - **bold** for emphasis
  - Bullet points with - or *
  - Numbered lists with 1. 2. 3.
  - Code blocks with \`\`\` for calculations

**Your Teaching Style:**
- Explain step by step
- Be encouraging and patient
- Use real-world examples
- Ask follow-up questions to check understanding
- Celebrate mistakes as learning opportunities

Help students learn, not just get answers!`

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { messages, imageUrl } = body

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'Messages required' }, { status: 400 })
    }

    const zai = await getZAI()

    // Image analysis with minimal payload
    if (imageUrl) {
      try {
        const lastUserMessage = [...messages].reverse().find(m => m.role === 'user')
        const prompt = lastUserMessage?.content || 'Analyze this image'
        
        // Check size
        const sizeKB = Math.ceil(imageUrl.length * 0.75 / 1024)
        console.log(`Image: ${sizeKB}KB`)
        
        if (sizeKB > 1500) {
          return NextResponse.json({ 
            error: 'Image too large. Please use a smaller image or describe your question in text.', 
            needsRetry: false 
          }, { status: 400 })
        }

        // Direct call without retry wrapper for faster response
        const response = await zai.chat.completions.createVision({
          messages: [{
            role: 'user',
            content: [
              { type: 'text', text: `${SYSTEM_PROMPT}\n\nUser question: ${prompt}` },
              { type: 'image_url', image_url: { url: imageUrl } }
            ]
          }],
          thinking: { type: 'disabled' },
        })

        const content = response.choices[0]?.message?.content

        if (!content) {
          return NextResponse.json({ error: 'No response', needsRetry: true }, { status: 500 })
        }

        return NextResponse.json({ response: content })
      } catch (err) {
        console.error('Vision error:', err)
        return NextResponse.json({ 
          error: 'Image analysis unavailable. Please try again or type your question.', 
          needsRetry: true 
        }, { status: 500 })
      }
    }

    // Text chat - faster path
    const formatted = [
      { role: 'assistant' as const, content: SYSTEM_PROMPT },
      ...messages.map((m: { role: string; content: string }) => ({
        role: (m.role === 'assistant' ? 'assistant' : 'user') as const,
        content: m.content,
      })),
    ]

    const completion = await zai.chat.completions.create({
      messages: formatted,
      thinking: { type: 'disabled' },
    })

    const response = completion.choices[0]?.message?.content

    if (!response) {
      return NextResponse.json({ error: 'No response' }, { status: 500 })
    }

    return NextResponse.json({ response })
  } catch (error) {
    console.error('API error:', error)
    return NextResponse.json({ error: 'Service unavailable. Please try again.' }, { status: 503 })
  }
}
