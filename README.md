# MOHA AI - Your Intelligent Study Companion

An AI-powered assistant specialized in school and homework help, featuring a smooth modern UI inspired by ChatGPT, Gemini, and Blackbox.

![MOHA AI](https://img.shields.io/badge/MOHA-AI-emerald?style=for-the-badge)

## ✨ Features

- 💬 **Smart Chat**: Get help with homework, math problems, essays, and concept explanations
- 📷 **Image Analysis**: Upload photos of homework, diagrams, or problems for analysis
- 🎨 **Image Generation**: Create images from text descriptions using AI
- 🌙 **Dark/Light Mode**: Toggle between themes for comfortable viewing
- 💾 **Chat History**: Your conversations are saved locally
- 📱 **Responsive Design**: Works on desktop and mobile devices

## 🛠️ Tech Stack

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **State Management**: Zustand
- **Animations**: Framer Motion
- **AI Integration**: z-ai-web-dev-sdk

## 📦 Getting Started

### Prerequisites

- Node.js 18+ or Bun
- npm, yarn, pnpm, or bun

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/moha-ai.git
cd moha-ai
```

2. Install dependencies:
```bash
npm install
# or
bun install
```

3. Configure AI Service (choose one method):

   **Method A: Config File (for local development)**
   Create `.z-ai-config` in the project root:
   ```json
   {"baseUrl": "YOUR_API_URL/v1", "apiKey": "YOUR_API_KEY"}
   ```

   **Method B: Environment Variables**
   Create `.env.local`:
   ```
   Z_AI_BASE_URL=YOUR_API_URL/v1
   Z_AI_API_KEY=YOUR_API_KEY
   ```

4. Run the development server:
```bash
npm run dev
# or
bun dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🚀 Deploying to Vercel

### Step 1: Push to GitHub
1. Download/clone the project
2. Create a new GitHub repository
3. Push the code:
```bash
git init
git add .
git commit -m "Initial commit - MOHA AI"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/moha-ai.git
git push -u origin main
```

### Step 2: Deploy on Vercel
1. Go to [vercel.com](https://vercel.com) and sign in
2. Click "Add New Project"
3. Import your GitHub repository
4. Add environment variables:
   - `Z_AI_BASE_URL` - Your AI API base URL (must be publicly accessible)
   - `Z_AI_API_KEY` - Your API key
5. Click "Deploy"
6. Done! Your app will be live in ~2 minutes

⚠️ **Important**: The AI service URL must be publicly accessible from Vercel's servers. Internal/private network addresses won't work.

## 📖 Usage

### Chat with AI
Simply type your question in the input box and press Enter or click the send button.

### Analyze Images
1. Click the image icon 📷 in the input area
2. Select an image to upload
3. Ask a question about the image
4. The AI will analyze and respond

### Generate Images
1. Type a description of the image you want to create
2. Click the wand button ✨ next to the input
3. Wait for the AI to generate your image

## 📁 Project Structure

```
moha-ai/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── chat/route.ts      # Chat API endpoint
│   │   │   └── image/route.ts     # Image generation API
│   │   └── page.tsx               # Main application
│   ├── components/ui/             # shadcn/ui components
│   └── lib/
│       ├── chat-store.ts          # Zustand store
│       └── utils.ts               # Utility functions
├── public/                        # Static assets
├── .env.example                   # Environment variables template
└── package.json
```

## ⚙️ Configuration

The app supports two configuration methods:

| Method | Use Case | File |
|--------|----------|------|
| Config File | Local development | `.z-ai-config` |
| Environment Variables | Vercel/Production | `Z_AI_BASE_URL`, `Z_AI_API_KEY` |

## 🔧 Troubleshooting

**"Configuration file not found" error:**
- Create `.z-ai-config` file in project root
- Or set `Z_AI_BASE_URL` and `Z_AI_API_KEY` environment variables

**Image generation fails:**
- Check that your API endpoint supports image generation
- Verify your API key has the necessary permissions

**Connection timeout on Vercel:**
- Ensure your API endpoint is publicly accessible
- Vercel cannot connect to internal/private network addresses

## 📄 License

MIT License - feel free to use this project for your own purposes.

## 🤝 Contributing

Contributions are welcome! Feel free to open issues or submit pull requests.

---

Made with ❤️ for students everywhere
