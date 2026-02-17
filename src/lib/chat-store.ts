import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  imageUrl?: string // Base64 image for user uploaded messages
  generatedImage?: string // Base64 image for AI generated images
}

export interface Chat {
  id: string
  title: string
  messages: Message[]
  createdAt: Date
  updatedAt: Date
}

interface ChatState {
  chats: Chat[]
  currentChatId: string | null
  isLoading: boolean
  
  // Actions
  createChat: () => string
  deleteChat: (id: string) => void
  setCurrentChat: (id: string | null) => void
  addMessage: (chatId: string, message: Omit<Message, 'id' | 'timestamp'>) => void
  updateChatTitle: (chatId: string, title: string) => void
  clearAllChats: () => void
  setLoading: (loading: boolean) => void
  
  // Getters
  getCurrentChat: () => Chat | undefined
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      chats: [],
      currentChatId: null,
      isLoading: false,
      
      createChat: () => {
        const newChat: Chat = {
          id: crypto.randomUUID(),
          title: 'New Chat',
          messages: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        }
        
        set((state) => ({
          chats: [newChat, ...state.chats],
          currentChatId: newChat.id,
        }))
        
        return newChat.id
      },
      
      deleteChat: (id) => {
        set((state) => {
          const newChats = state.chats.filter((chat) => chat.id !== id)
          const newCurrentChatId = state.currentChatId === id 
            ? (newChats.length > 0 ? newChats[0].id : null)
            : state.currentChatId
          
          return {
            chats: newChats,
            currentChatId: newCurrentChatId,
          }
        })
      },
      
      setCurrentChat: (id) => {
        set({ currentChatId: id })
      },
      
      addMessage: (chatId, message) => {
        const newMessage: Message = {
          id: crypto.randomUUID(),
          ...message,
          timestamp: new Date(),
        }
        
        set((state) => ({
          chats: state.chats.map((chat) => {
            if (chat.id === chatId) {
              const updatedMessages = [...chat.messages, newMessage]
              
              // Update title based on first user message
              let newTitle = chat.title
              if (message.role === 'user' && chat.messages.length === 0) {
                newTitle = message.content.slice(0, 30) + (message.content.length > 30 ? '...' : '')
              }
              
              return {
                ...chat,
                title: newTitle,
                messages: updatedMessages,
                updatedAt: new Date(),
              }
            }
            return chat
          }),
        }))
      },
      
      updateChatTitle: (chatId, title) => {
        set((state) => ({
          chats: state.chats.map((chat) =>
            chat.id === chatId ? { ...chat, title } : chat
          ),
        }))
      },
      
      clearAllChats: () => {
        set({ chats: [], currentChatId: null })
      },
      
      setLoading: (loading) => {
        set({ isLoading: loading })
      },
      
      getCurrentChat: () => {
        const state = get()
        return state.chats.find((chat) => chat.id === state.currentChatId)
      },
    }),
    {
      name: 'moha-ai-chats',
      partialize: (state) => ({
        chats: state.chats,
        currentChatId: state.currentChatId,
      }),
    }
  )
)
