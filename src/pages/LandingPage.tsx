import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Code2, FileText, GraduationCap, Image as ImageIcon, Lightbulb, MessageSquare, PenTool } from 'lucide-react';
import { NeuralOrb3D } from '../components/NeuralOrb3D';

const CAPABILITIES = [
  {
    index: '01',
    title: 'Real-Time AI Chat',
    description: 'Stream multi-turn answers with Markdown formatting, copyable code blocks, voice input, and file attachments saved to Firestore.',
    icon: MessageSquare,
    to: '/chat',
  },
  {
    index: '02',
    title: 'Code Assistant',
    description: 'Generate, debug, explain, and optimize code across Python, Java, C, C++, JavaScript, TypeScript, and more.',
    icon: Code2,
    to: '/tools/code',
  },
  {
    index: '03',
    title: 'AI Writer',
    description: 'Draft executive emails, technical documentation, grammar corrections, rewrites, and crisp summaries.',
    icon: PenTool,
    to: '/tools/writer',
  },
  {
    index: '04',
    title: 'Study Assistant',
    description: 'Work through engineering derivations, algorithms, structured revision notes, and practice questions.',
    icon: GraduationCap,
    to: '/tools/study',
  },
  {
    index: '05',
    title: 'Document Intelligence',
    description: 'Upload PDFs or text files to summarize reports, extract key metrics, and ask source-grounded questions.',
    icon: FileText,
    to: '/tools/documents',
  },
  {
    index: '06',
    title: 'Image Understanding',
    description: 'Inspect diagrams, technical screenshots, and photos to extract visible text and explain system architecture.',
    icon: ImageIcon,
    to: '/tools/vision',
  },
  {
    index: '07',
    title: 'Brainstorming Studio',
    description: 'Shape hackathon prototypes, SaaS concepts, and practical MVP plans with structured reasoning.',
    icon: Lightbulb,
    to: '/tools/brainstorm',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-void text-on-surface flex flex-col">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="max-w-6xl w-full mx-auto px-6 h-16 flex items-center justify-between gap-8 border-b border-outline-variant/60">
        <Link to="/" className="font-headline text-xl tracking-tight text-on-surface whitespace-nowrap shrink-0">
          NEXORA AI
        </Link>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-on-surface-variant">
          <a href="#capabilities" className="hover:text-on-surface transition-colors whitespace-nowrap shrink-0">
            Capabilities
          </a>
          <a href="#architecture" className="hover:text-on-surface transition-colors whitespace-nowrap shrink-0">
            Architecture
          </a>
          <Link to="/pricing" className="hover:text-on-surface transition-colors whitespace-nowrap shrink-0">
            Pricing
          </Link>
          <Link to="/login" className="hover:text-on-surface transition-colors whitespace-nowrap shrink-0">
            Sign in
          </Link>
        </nav>

        <div className="flex items-center shrink-0">
          <Link
            to="/signup"
            className="px-4 py-2 rounded-lg neon-gradient text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
          >
            Get started
          </Link>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="max-w-6xl mx-auto px-6 py-8 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-5"
          >
            <p className="text-sm font-medium text-cyan">Google Gemini · Firebase · Multimodal Workspace</p>
            <h1 className="font-headline text-[clamp(2.15rem,4.6vw,4rem)] leading-[1.08] tracking-tight text-balance">
              Beyond Conversations. Beyond Imagination.
            </h1>
            <p className="text-sm sm:text-base lg:text-lg text-on-surface-variant max-w-xl leading-relaxed">
              NEXORA AI brings real-time Gemini streaming chat, code debugging, PDF analysis, image understanding, and organized project workspaces into one fast dark interface.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl neon-gradient text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                <span>Open workspace</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container transition-colors whitespace-nowrap"
              >
                Sign in
              </Link>
            </div>
          </motion.div>

          <div className="lg:col-span-5 flex items-center justify-center">
            <NeuralOrb3D size="hero" active />
          </div>
        </section>

        {/* Capabilities Index */}
        <section id="capabilities" className="max-w-6xl mx-auto px-6 py-16 border-t border-outline-variant/60 space-y-10">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-headline text-3xl text-balance">Seven specialized engines in one workspace</h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Every tool connects directly to the server-side Gemini Interactions API with streaming output and Firebase persistence.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {CAPABILITIES.map(({ index, title, description, icon: Icon, to }, idx) => (
              <Link
                key={title}
                to={to}
                className={`surface-card rounded-2xl p-6 flex flex-col justify-between gap-5 hover:border-primary/70 transition-colors ${
                  idx === 0 ? 'md:col-span-2 lg:col-span-3' : ''
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-on-surface-variant">
                    <span className="font-code text-xs tabular-nums">{index}</span>
                    <Icon className="w-5 h-5 text-cyan" />
                  </div>
                  <h3 className={`font-semibold text-on-surface ${idx === 0 ? 'text-xl' : 'text-lg'}`}>{title}</h3>
                  <p className={`text-sm text-on-surface-variant leading-relaxed ${idx === 0 ? 'max-w-2xl' : ''}`}>
                    {description}
                  </p>
                </div>
                <span className="text-xs font-medium text-cyan inline-flex items-center gap-1.5">
                  Launch <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Architecture & Security */}
        <section id="architecture" className="max-w-6xl mx-auto px-6 py-16 border-t border-outline-variant/60 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <h3 className="font-semibold text-base text-on-surface">Server-side Gemini API</h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              All model calls route through authenticated Node.js API endpoints using the official @google/genai SDK and server-only secrets.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold text-base text-on-surface">Private Firebase Storage</h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Conversations, messages, projects, and uploaded documents are isolated per authenticated user ID with hardened Firestore rules.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold text-base text-on-surface">Modular Provider Design</h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Built around a pluggable provider registry that runs Google Gemini today and surfaces future providers only once connected.
            </p>
          </div>
        </section>
      </main>

      <footer className="max-w-6xl w-full mx-auto px-6 py-8 border-t border-outline-variant/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-on-surface-variant">
        <span>NEXORA AI · Beyond Conversations. Beyond Imagination.</span>
        <div className="flex items-center gap-6">
          <Link to="/pricing" className="hover:text-on-surface transition-colors whitespace-nowrap">
            Pricing
          </Link>
          <Link to="/privacy" className="hover:text-on-surface transition-colors whitespace-nowrap">
            Privacy Policy
          </Link>
          <Link to="/terms" className="hover:text-on-surface transition-colors whitespace-nowrap">
            Terms
          </Link>
          <Link to="/help" className="hover:text-on-surface transition-colors whitespace-nowrap">
            Support
          </Link>
        </div>
      </footer>
    </div>
  );
}
