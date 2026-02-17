'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useChatStore, type Message } from '@/lib/chat-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Send,
  Plus,
  Trash2,
  MessageSquare,
  Sparkles,
  Calculator,
  FileText,
  Globe,
  Lightbulb,
  Menu,
  X,
  Moon,
  Sun,
  Trash,
  Image as ImageIcon,
  XCircle,
  Camera,
  RefreshCw,
  Loader2,
  Wand2,
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { cn } from '@/lib/utils'

// Suggested prompts for students
const SUGGESTED_PROMPTS = [
  {
    icon: Calculator,
    title: 'Solve Math Problems',
    prompt: 'Can you help me solve this math problem step by step?',
  },
  {
    icon: FileText,
    title: 'Essay Writing',
    prompt: 'Help me write an essay introduction about',
  },
  {
    icon: Globe,
    title: 'Explain a Concept',
    prompt: 'Can you explain the concept of',
  },
  {
    icon: Lightbulb,
    title: 'Study Tips',
    prompt: 'What are effective study techniques for',
  },
]

// Image compression utility - very aggressive for speed
function compressImage(file: File, maxWidth: number = 256, quality: number = 0.35): Promise<string> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()
    
    img.onload = () => {
      let width = img.width
      let height = img.height
      
      if (width > maxWidth || height > maxWidth) {
        if (width > height) {
          height = (height * maxWidth) / width
          width = maxWidth
        } else {
          width = (width * maxWidth) / height
          height = maxWidth
        }
      }
      
      canvas.width = width
      canvas.height = height
      
      ctx?.drawImage(img, 0, 0, width, height)
      
      const compressedBase64 = canvas.toDataURL('image/jpeg', quality)
      resolve(compressedBase64)
    }
    
    img.onerror = () => reject(new Error('Failed to load image'))
    img.src = URL.createObjectURL(file)
  })
}

function MessageBubble({ message, onRetry, isRetrying }: { message: Message; onRetry?: (imageUrl: string) => void; isRetrying?: boolean }) {
  const isUser = message.role === 'user'
  const [imageExpanded, setImageExpanded] = useState(false)
  const hasError = !isUser && message.content.includes('⚠️') && message.imageUrl

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className={cn(
          'flex gap-4 px-4 py-6 md:px-8',
          isUser ? 'bg-transparent' : 'bg-muted/50'
        )}
      >
        <div className="mx-auto flex w-full max-w-3xl gap-4">
          {/* Avatar */}
          <div
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white',
              isUser
                ? 'bg-gradient-to-br from-violet-500 to-purple-600'
                : 'bg-gradient-to-br from-emerald-500 to-teal-600'
            )}
          >
            {isUser ? <MessageSquare className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
          </div>

          {/* Content */}
          <div className="flex-1 space-y-2 overflow-hidden">
            <div className="font-medium text-sm">
              {isUser ? 'You' : 'MOHA AI'}
            </div>
            
            {/* Image preview for user messages */}
            {message.imageUrl && isUser && (
              <div 
                className="relative inline-block cursor-pointer group"
                onClick={() => setImageExpanded(true)}
              >
                <img
                  src={message.imageUrl}
                  alt="Uploaded image"
                  className="max-w-xs max-h-48 rounded-lg border border-border object-contain"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors rounded-lg flex items-center justify-center">
                  <span className="text-xs bg-black/50 text-white px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                    Click to expand
                  </span>
                </div>
              </div>
            )}
            
            {/* Generated image for AI messages */}
            {message.generatedImage && !isUser && (
              <div 
                className="relative inline-block cursor-pointer group"
                onClick={() => setImageExpanded(true)}
              >
                <img
                  src={message.generatedImage}
                  alt="AI generated image"
                  className="max-w-md rounded-lg border border-border"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors rounded-lg flex items-center justify-center">
                  <span className="text-xs bg-black/50 text-white px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                    Click to expand
                  </span>
                </div>
              </div>
            )}
            
            {message.content && (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown
                  components={{
                    code({ className, children, ...props }) {
                      const match = /language-(\w+)/.exec(className || '')
                      const isInline = !match

                      if (isInline) {
                        return (
                          <code
                            className="rounded bg-muted px-1.5 py-0.5 text-sm font-mono"
                            {...props}
                          >
                            {children}
                          </code>
                        )
                      }

                      return (
                        <div className="relative my-4">
                          <div className="absolute right-2 top-2 text-xs text-muted-foreground">
                            {match[1]}
                          </div>
                          <SyntaxHighlighter
                            style={oneDark}
                            language={match[1]}
                            PreTag="div"
                            className="rounded-lg !bg-muted/50 !p-4 text-sm"
                            {...props}
                          >
                            {String(children).replace(/\n$/, '')}
                          </SyntaxHighlighter>
                        </div>
                      )
                    },
                    p({ children }) {
                      return <p className="leading-relaxed">{children}</p>
                    },
                    ul({ children }) {
                      return <ul className="list-disc pl-6 space-y-1">{children}</ul>
                    },
                    ol({ children }) {
                      return <ol className="list-decimal pl-6 space-y-1">{children}</ol>
                    },
                    li({ children }) {
                      return <li className="leading-relaxed">{children}</li>
                    },
                    strong({ children }) {
                      return <strong className="font-semibold">{children}</strong>
                    },
                    h1({ children }) {
                      return <h1 className="text-xl font-bold mb-2">{children}</h1>
                    },
                    h2({ children }) {
                      return <h2 className="text-lg font-bold mb-2">{children}</h2>
                    },
                    h3({ children }) {
                      return <h3 className="text-base font-bold mb-2">{children}</h3>
                    },
                    blockquote({ children }) {
                      return (
                        <blockquote className="border-l-4 border-primary/50 pl-4 italic text-muted-foreground">
                          {children}
                        </blockquote>
                      )
                    },
                  }}
                >
                  {message.content}
                </ReactMarkdown>
              </div>
            )}
            
            {/* Retry button for failed image analysis */}
            {hasError && onRetry && (
              <div className="mt-4 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onRetry(message.imageUrl!)}
                  disabled={isRetrying}
                  className="gap-2"
                >
                  {isRetrying ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Retrying...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4" />
                      Try Again
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Image expanded dialog */}
      <Dialog open={imageExpanded} onOpenChange={setImageExpanded}>
        <DialogContent className="max-w-4xl max-h-[90vh] p-2">
          <DialogHeader className="sr-only">
            <DialogTitle>Image Preview</DialogTitle>
          </DialogHeader>
          <img
            src={message.imageUrl || message.generatedImage}
            alt="Image expanded view"
            className="w-full h-full object-contain rounded-lg"
          />
        </DialogContent>
      </Dialog>
    </>
  )
}

function WelcomeScreen({ onPromptClick }: { onPromptClick: (prompt: string) => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full px-4 text-center">
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, type: 'spring' }}
        className="mb-8"
      >
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25">
          <Sparkles className="h-10 w-10" />
        </div>
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-4xl font-bold mb-2"
      >
        <span className="bg-gradient-to-r from-emerald-500 to-teal-600 bg-clip-text text-transparent">
          MOHA AI
        </span>
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="text-muted-foreground mb-4 max-w-md"
      >
        Your intelligent study companion for homework help, concept explanations, and academic success.
      </motion.p>
      
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="text-sm text-emerald-600 dark:text-emerald-400 mb-8 flex flex-col items-center gap-2"
      >
        <span className="flex items-center gap-2">
          <Camera className="h-4 w-4" />
          Upload images for homework help & problem analysis
        </span>
        <span className="flex items-center gap-2">
          <Wand2 className="h-4 w-4" />
          Generate images with the wand button in the chat!
        </span>
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="grid grid-cols-2 gap-3 w-full max-w-lg"
      >
        {SUGGESTED_PROMPTS.map((item, index) => (
          <motion.button
            key={item.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 + index * 0.1 }}
            onClick={() => onPromptClick(item.prompt)}
            className="flex items-center gap-3 p-4 rounded-xl border border-border bg-card hover:bg-accent hover:border-primary/50 transition-all text-left group"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted group-hover:bg-primary/10 transition-colors">
              <item.icon className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <span className="text-sm font-medium">{item.title}</span>
          </motion.button>
        ))}
      </motion.div>
    </div>
  )
}

function ChatItem({ 
  chat, 
  isActive, 
  onSelect, 
  onDelete 
}: { 
  chat: { id: string; title: string }
  isActive: boolean
  onSelect: () => void
  onDelete: () => void
}) {
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        'w-full flex items-center gap-3 px-3 py-3 rounded-lg text-left transition-colors group cursor-pointer',
        isActive
          ? 'bg-primary/10 text-primary'
          : 'hover:bg-muted'
      )}
      onClick={onSelect}
    >
      <MessageSquare className="h-4 w-4 shrink-0" />
      <span className="flex-1 truncate text-sm">{chat.title}</span>
      <button
        className="h-6 w-6 flex items-center justify-center rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-muted-foreground/10"
        onClick={(e) => {
          e.stopPropagation()
          onDelete()
        }}
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </motion.div>
  )
}

export default function Home() {
  const [input, setInput] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [clearDialogOpen, setClearDialogOpen] = useState(false)
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [mounted, setMounted] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const [elapsedTime, setElapsedTime] = useState(0)
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false)
  const [isGeneratingImage, setIsGeneratingImage] = useState(false)
  
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  
  const {
    chats,
    currentChatId,
    isLoading,
    createChat,
    deleteChat,
    setCurrentChat,
    addMessage,
    clearAllChats,
    setLoading,
    getCurrentChat,
  } = useChatStore()

  const currentChat = getCurrentChat()
  
  // Timer for loading state
  useEffect(() => {
    if (isLoading) {
      setElapsedTime(0)
      timerRef.current = setInterval(() => {
        setElapsedTime(prev => prev + 1)
      }, 1000)
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
      setElapsedTime(0)
      setIsAnalyzingImage(false)
    }
    
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }, [isLoading])

  // Set mounted state
  useEffect(() => {
    setMounted(true)
  }, [])

  // Check if mobile on mount and resize
  useEffect(() => {
    if (!mounted) return
    
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [mounted])

  // Initialize theme
  useEffect(() => {
    if (!mounted) return
    
    const savedTheme = localStorage.getItem('moha-ai-theme') as 'light' | 'dark' | null
    if (savedTheme) {
      setTheme(savedTheme)
      document.documentElement.classList.toggle('dark', savedTheme === 'dark')
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark')
      document.documentElement.classList.add('dark')
    }
  }, [mounted])

  // Toggle theme
  const toggleTheme = useCallback(() => {
    const newTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
    localStorage.setItem('moha-ai-theme', newTheme)
    document.documentElement.classList.toggle('dark', newTheme === 'dark')
  }, [theme])

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [currentChat?.messages])

  // Focus input on load
  useEffect(() => {
    if (mounted) {
      inputRef.current?.focus()
    }
  }, [mounted])

  // Handle image upload with compression
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 10 * 1024 * 1024) {
      alert('Image size must be less than 10MB')
      return
    }

    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file')
      return
    }

    try {
      const compressedBase64 = await compressImage(file, 256, 0.35)
      setUploadedImage(compressedBase64)
    } catch {
      const reader = new FileReader()
      reader.onload = (event) => {
        const base64 = event.target?.result as string
        setUploadedImage(base64)
      }
      reader.readAsDataURL(file)
    }
    
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // Remove uploaded image
  const removeUploadedImage = () => {
    setUploadedImage(null)
  }

  // Start a new chat
  const handleNewChat = () => {
    createChat()
    setUploadedImage(null)
    setSidebarOpen(false)
    inputRef.current?.focus()
  }

  // Send message with auto-retry for image requests
  const sendMessage = async (messageText: string = input, retryImage?: string, isAutoRetry: boolean = false) => {
    const imageToUse = retryImage || uploadedImage
    const hasContent = messageText.trim() || imageToUse
    if (!hasContent || isLoading) return

    let chatId = currentChatId
    
    if (!chatId) {
      chatId = createChat()
    }

    if (!retryImage) {
      const userContent = messageText.trim() || (imageToUse ? 'Analyze this image' : '')
      addMessage(chatId, { 
        role: 'user', 
        content: userContent,
        imageUrl: imageToUse || undefined
      })
    }
    
    const imageToSend = imageToUse
    const textToSend = messageText.trim() || (imageToUse ? 'Analyze this image' : '')
    
    if (!retryImage) {
      setInput('')
      setUploadedImage(null)
    }
    setLoading(true)
    setIsAnalyzingImage(!!imageToSend)

    try {
      const chat = useChatStore.getState().chats.find(c => c.id === chatId)
      const messages = chat?.messages.map(m => ({
        role: m.role,
        content: m.content,
      })) || []

      messages.push({ role: 'user', content: textToSend })

      const controller = new AbortController()
      const timeout = imageToSend ? 45000 : 30000 // 45s for images, 30s for text
      const timeoutId = setTimeout(() => controller.abort(new Error('Request timeout')), timeout)
      
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          messages,
          imageUrl: imageToSend 
        }),
        signal: controller.signal,
      })
      
      clearTimeout(timeoutId)

      // Handle non-OK responses
      if (!response.ok) {
        // Check if response is JSON
        const contentType = response.headers.get('content-type')
        let errorMessage = 'Request failed'
        
        if (contentType?.includes('application/json')) {
          const data = await response.json()
          errorMessage = data.error || data.message || errorMessage
          
          // Handle retry flag from server
          if (data.needsRetry && !isAutoRetry) {
            console.log('Auto-retrying request...')
            await new Promise(r => setTimeout(r, 2000))
            return sendMessage(messageText, imageToSend, true)
          }
        } else {
          // HTML error page or other content
          errorMessage = `The image analysis service is temporarily unavailable.`
        }
        
        const errorMsg = imageToSend 
          ? `⚠️ **Image Analysis Temporarily Unavailable**\n\n${errorMessage}\n\n💡 **Try one of these:**\n- Click the retry button below\n- Wait a moment and try again\n- Type your question in text instead\n\n🔄 Click the retry button below to try again.`
          : `⚠️ **Error**: ${errorMessage}`
        addMessage(chatId, { role: 'assistant', content: errorMsg, imageUrl: imageToSend })
        return
      }

      // Parse JSON response
      const contentType = response.headers.get('content-type')
      if (!contentType?.includes('application/json')) {
        throw new Error('Server returned non-JSON response')
      }

      const data = await response.json()

      if (data.response) {
        addMessage(chatId, { role: 'assistant', content: data.response })
      } else if (data.needsRetry && !isAutoRetry) {
        console.log('Auto-retrying request...')
        await new Promise(r => setTimeout(r, 2000))
        return sendMessage(messageText, imageToSend, true)
      } else if (data.error) {
        const errorMsg = imageToSend 
          ? `⚠️ **Image Analysis Temporarily Unavailable**\n\n${data.error}\n\n💡 **Try one of these:**\n- Click the retry button below\n- Wait a moment and try again\n- Type your question in text instead\n\n🔄 Click the retry button below to try again.`
          : `⚠️ **Error**: ${data.error}\n\nPlease try again.`
        addMessage(chatId, { role: 'assistant', content: errorMsg, imageUrl: imageToSend })
      }
    } catch (error) {
      console.error('Error sending message:', error)
      const isTimeout = error instanceof Error && error.name === 'AbortError'
      
      if (isTimeout && !isAutoRetry && imageToSend) {
        console.log('Auto-retrying after timeout...')
        await new Promise(r => setTimeout(r, 2000))
        return sendMessage(messageText, imageToSend, true)
      }
      
      const errorMsg = isTimeout
        ? `⚠️ **Request Timeout**\n\nThe AI service is taking too long. 🔄 Click the retry button below.`
        : `⚠️ **Connection Error**\n\nPlease check your connection and try again.`
      addMessage(chatId, { role: 'assistant', content: errorMsg, imageUrl: imageToSend })
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  // Handle retry for failed image analysis
  const handleRetry = (imageUrl: string) => {
    sendMessage('', imageUrl, false)
  }

  // Generate image from text prompt
  const generateImage = async (prompt: string, isAutoRetry: boolean = false) => {
    if (!prompt.trim() || isGeneratingImage) return

    let chatId = currentChatId
    if (!chatId) {
      chatId = createChat()
    }

    // Only add user message on first attempt (not on auto-retry)
    if (!isAutoRetry) {
      // Add user message
      addMessage(chatId, { 
        role: 'user', 
        content: `🎨 Generate image: ${prompt.trim()}`
      })
      setInput('')
    }

    setIsGeneratingImage(true)

    try {
      const controller = new AbortController()
      const timeout = 60000 // 60 seconds for image generation
      const timeoutId = setTimeout(() => controller.abort(new Error('Image generation timeout')), timeout)

      const response = await fetch('/api/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim() }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      // Check if response is JSON
      const contentType = response.headers.get('content-type')
      if (!contentType?.includes('application/json')) {
        throw new Error('Server returned non-JSON response')
      }

      const data = await response.json()

      if (data.image) {
        addMessage(chatId, { 
          role: 'assistant', 
          content: `✨ **Here's your generated image!**\n\n*Prompt: "${prompt.trim()}"*`,
          generatedImage: data.image
        })
      } else {
        // Check for retry flag or auto-retry on error
        if ((data.needsRetry || response.status >= 500) && !isAutoRetry) {
          console.log('Auto-retrying image generation...')
          await new Promise(r => setTimeout(r, 2000))
          return generateImage(prompt, true)
        }
        
        addMessage(chatId, { 
          role: 'assistant', 
          content: `⚠️ **Image generation failed**: ${data.error || 'Unknown error'}\n\n💡 Please try again with a different prompt.`
        })
      }
    } catch (error) {
      console.error('Error generating image:', error)
      
      const isTimeout = error instanceof Error && (error.name === 'AbortError' || error.message.includes('timeout'))
      
      // Auto-retry on timeout (only once)
      if (isTimeout && !isAutoRetry) {
        console.log('Auto-retrying image generation after timeout...')
        await new Promise(r => setTimeout(r, 2000))
        return generateImage(prompt, true)
      }
      
      addMessage(chatId, { 
        role: 'assistant', 
        content: isTimeout 
          ? '⚠️ **Image generation timed out**\n\nThe AI service is taking too long. Please try again.'
          : '⚠️ **Image generation failed**\n\nPlease check your connection and try again.'
      })
    } finally {
      setIsGeneratingImage(false)
      inputRef.current?.focus()
    }
  }

  // Handle prompt click from welcome screen
  const handlePromptClick = (prompt: string) => {
    setInput(prompt)
    inputRef.current?.focus()
  }

  // Handle clear all chats
  const handleClearAll = () => {
    clearAllChats()
    setUploadedImage(null)
    setClearDialogOpen(false)
  }

  // Determine if sidebar should be visible
  const showSidebar = isMobile ? sidebarOpen : true

  // Don't render until mounted (prevents hydration issues)
  if (!mounted) {
    return (
      <div className="flex h-screen bg-background items-center justify-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
          <Sparkles className="h-8 w-8 animate-pulse" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImageUpload}
        accept="image/*"
        className="hidden"
      />

      {/* Sidebar */}
      <AnimatePresence>
        {showSidebar && (
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className={cn(
              'fixed md:relative z-50 h-full w-72 flex flex-col bg-card border-r border-border',
              'md:translate-x-0'
            )}
          >
            {/* Sidebar Header */}
            <div className="p-4 border-b border-border">
              <Button
                onClick={handleNewChat}
                className="w-full gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/25"
              >
                <Plus className="h-4 w-4" />
                New Chat
              </Button>
            </div>

            {/* Chat List */}
            <ScrollArea className="flex-1 p-2">
              <div className="space-y-1">
                {chats.map((chat) => (
                  <ChatItem
                    key={chat.id}
                    chat={chat}
                    isActive={chat.id === currentChatId}
                    onSelect={() => {
                      setCurrentChat(chat.id)
                      setSidebarOpen(false)
                    }}
                    onDelete={() => deleteChat(chat.id)}
                  />
                ))}
              </div>
            </ScrollArea>

            {/* Sidebar Footer */}
            <div className="p-4 border-t border-border space-y-2">
              <Button
                variant="outline"
                size="sm"
                className="w-full gap-2 text-muted-foreground"
                onClick={() => setClearDialogOpen(true)}
              >
                <Trash className="h-4 w-4" />
                Clear All Chats
              </Button>
            </div>

            {/* Mobile close button */}
            {isMobile && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-4 right-2 md:hidden"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Header */}
        <header className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card/50 backdrop-blur-sm">
          {isMobile && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
          )}

          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-semibold text-lg bg-gradient-to-r from-emerald-500 to-teal-600 bg-clip-text text-transparent">
              MOHA AI
            </span>
          </div>

          <div className="flex-1" />

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
          >
            {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </Button>
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-hidden relative">
          {currentChat && currentChat.messages.length > 0 ? (
            <ScrollArea className="h-full" ref={scrollRef}>
              <div className="pb-32">
                {currentChat.messages.map((message) => (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    onRetry={handleRetry}
                    isRetrying={isLoading}
                  />
                ))}
                
                {/* Loading indicator */}
                {isLoading && (
                  <div className="flex gap-4 px-4 py-6 md:px-8 bg-muted/50">
                    <div className="mx-auto flex w-full max-w-3xl gap-4">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
                        <Sparkles className="h-4 w-4" />
                      </div>
                      <div className="flex-1 flex flex-col gap-2">
                        <div className="flex items-center gap-1">
                          <motion.div
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ repeat: Infinity, duration: 1 }}
                            className="h-2 w-2 rounded-full bg-emerald-500"
                          />
                          <motion.div
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ repeat: Infinity, duration: 1, delay: 0.2 }}
                            className="h-2 w-2 rounded-full bg-emerald-500"
                          />
                          <motion.div
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ repeat: Infinity, duration: 1, delay: 0.4 }}
                            className="h-2 w-2 rounded-full bg-emerald-500"
                          />
                          <span className="ml-2 text-sm text-muted-foreground">
                            {isAnalyzingImage ? 'Analyzing image...' : 'MOHA AI is thinking...'}
                          </span>
                        </div>
                        {isAnalyzingImage && (
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-muted">
                              ⏱️ {elapsedTime}s
                            </span>
                            <span className="text-muted-foreground/70">
                              {elapsedTime < 10 ? 'Connecting to AI...' : 
                               elapsedTime < 30 ? 'Processing image...' : 
                               'Almost there, please wait...'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Image generation loading indicator */}
                {isGeneratingImage && (
                  <div className="flex gap-4 px-4 py-6 md:px-8 bg-muted/50">
                    <div className="mx-auto flex w-full max-w-3xl gap-4">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-pink-600 text-white">
                        <Wand2 className="h-4 w-4" />
                      </div>
                      <div className="flex-1 flex flex-col gap-2">
                        <div className="flex items-center gap-1">
                          <motion.div
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ repeat: Infinity, duration: 1 }}
                            className="h-2 w-2 rounded-full bg-purple-500"
                          />
                          <motion.div
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ repeat: Infinity, duration: 1, delay: 0.2 }}
                            className="h-2 w-2 rounded-full bg-purple-500"
                          />
                          <motion.div
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ repeat: Infinity, duration: 1, delay: 0.4 }}
                            className="h-2 w-2 rounded-full bg-purple-500"
                          />
                          <span className="ml-2 text-sm text-muted-foreground">
                            Generating your image...
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          ✨ Creating your image, this may take a few seconds...
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
          ) : (
            <WelcomeScreen onPromptClick={handlePromptClick} />
          )}
        </div>

        {/* Input Area */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-background via-background to-transparent pt-6 pb-4 px-4">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage()
            }}
            className="mx-auto max-w-3xl"
          >
            {/* Image preview */}
            {uploadedImage && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-2 relative inline-block"
              >
                <img
                  src={uploadedImage}
                  alt="To be uploaded"
                  className="max-h-32 rounded-lg border border-border"
                />
                <button
                  type="button"
                  onClick={removeUploadedImage}
                  className="absolute -top-2 -right-2 h-6 w-6 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center hover:bg-destructive/90 transition-colors"
                >
                  <XCircle className="h-4 w-4" />
                </button>
              </motion.div>
            )}
            
            <div className="relative flex items-center gap-2 p-2 rounded-2xl border border-border bg-card shadow-lg">
              {/* Image upload button */}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => fileInputRef.current?.click()}
                className="shrink-0 text-muted-foreground hover:text-foreground"
                title="Upload image for analysis"
                disabled={isLoading || isGeneratingImage}
              >
                <ImageIcon className="h-5 w-5" />
              </Button>
              
              {/* Image generation button */}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  if (input.trim()) {
                    generateImage(input)
                  }
                }}
                className={cn(
                  "shrink-0 transition-all",
                  input.trim() && !isLoading && !isGeneratingImage
                    ? "text-purple-500 hover:text-purple-600 hover:bg-purple-100 dark:hover:bg-purple-900/30"
                    : "text-muted-foreground"
                )}
                title={input.trim() ? "Generate image from your prompt" : "Type something first to generate an image"}
                disabled={!input.trim() || isLoading || isGeneratingImage}
              >
                {isGeneratingImage ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Wand2 className="h-5 w-5" />
                )}
              </Button>
              
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={uploadedImage ? "Ask about this image..." : "Type a message, or describe an image and click the wand ✨"}
                disabled={isLoading || isGeneratingImage}
                className="flex-1 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-base"
              />
              <Button
                type="submit"
                size="icon"
                disabled={(!input.trim() && !uploadedImage) || isLoading || isGeneratingImage}
                className="h-10 w-10 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/25 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-center text-xs text-muted-foreground mt-2">
              📚 Ask questions • 📷 Upload images • ✨ Generate images with the wand button
            </p>
          </form>
        </div>
      </div>

      {/* Clear All Dialog */}
      <Dialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear All Chats</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground text-sm">
            Are you sure you want to delete all your chat history? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setClearDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleClearAll}>
              Delete All
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Sidebar Overlay for Mobile */}
      <AnimatePresence>
        {sidebarOpen && isMobile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
