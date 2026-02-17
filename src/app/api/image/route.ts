import { NextRequest, NextResponse } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'
import fs from 'fs'
import path from 'path'

let zaiInstance: Awaited<ReturnType<typeof ZAI.create>> | null = null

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

// Create ZAI instance with custom config if available
async function getZAI() {
  if (!zaiInstance) {
    const config = getConfig()
    
    if (config) {
      // Create with custom configuration
      zaiInstance = await ZAI.create({
        baseUrl: config.baseUrl,
        apiKey: config.apiKey,
      })
    } else {
      // Use default (will look for config file)
      zaiInstance = await ZAI.create()
    }
  }
  return zaiInstance
}

// Retry helper with exponential backoff
async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 2000
): Promise<T> {
  let lastError: Error | null = null

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error as Error
      console.error(`Attempt ${attempt}/${maxRetries} failed:`, error)
      
      if (attempt < maxRetries) {
        const delay = baseDelay * attempt
        console.log(`Waiting ${delay}ms before retry...`)
        await new Promise(resolve => setTimeout(resolve, delay))
      }
    }
  }

  throw lastError
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { prompt } = body

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 })
    }

    const zai = await getZAI()

    // Use retry logic for image generation
    const response = await withRetry(async () => {
      return await zai.images.generations.create({
        prompt: prompt,
        size: '1024x1024'
      })
    }, 3, 2000)

    const imageBase64 = response.data[0]?.base64

    if (!imageBase64) {
      return NextResponse.json({ error: 'Failed to generate image - no image data returned' }, { status: 500 })
    }

    console.log('Image generated successfully, size:', imageBase64.length)

    return NextResponse.json({ 
      image: `data:image/png;base64,${imageBase64}`,
      prompt: prompt
    })
  } catch (error) {
    console.error('Image generation error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json({ 
      error: `Failed to generate image: ${errorMessage}. Please try again.` 
    }, { status: 500 })
  }
}
