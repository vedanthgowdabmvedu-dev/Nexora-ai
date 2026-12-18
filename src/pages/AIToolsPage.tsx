import { Link } from 'react-router-dom';
import { ArrowRight, Code2, FileText, GraduationCap, Image as ImageIcon, Lightbulb, PenTool } from 'lucide-react';

const TOOL_CARDS = [
  {
    to: '/tools/code',
    title: 'Code Assistant',
    description: 'Generate, debug, explain, and optimize Python, Java, C, C++, JavaScript, TypeScript, Go, and Rust.',
    icon: Code2,
  },
  {
    to: '/tools/writer',
    title: 'AI Writer',
    description: 'Compose professional emails, technical articles, grammar fixes, rewrites, and crisp summaries.',
    icon: PenTool,
  },
  {
    to: '/tools/study',
    title: 'Study Assistant',
    description: 'Learn engineering concepts with worked derivations, revision notes, and practice quizzes.',
    icon: GraduationCap,
  },
  {
    to: '/tools/documents',
    title: 'Document Assistant',
    description: 'Upload PDF or text documents to summarize, extract action items, and answer grounded questions.',
    icon: FileText,
  },
  {
    to: '/tools/vision',
    title: 'Image Understanding',
    description: 'Upload diagrams, screenshots, or technical photos to extract visible text and inspect architecture.',
    icon: ImageIcon,
  },
  {
    to: '/tools/brainstorm',
    title: 'Brainstorming Assistant',
    description: 'Explore app concepts, hackathon builds, startup directions, and structured project plans.',
    icon: Lightbulb,
  },
];

export function AIToolsPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-headline text-3xl">AI Tools</h1>
        <p className="text-sm text-on-surface-variant">
          Focused workspaces powered by the server-side Gemini Interactions API.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {TOOL_CARDS.map(({ to, title, description, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="surface-card rounded-2xl p-6 flex flex-col justify-between gap-6 hover:border-primary/70 transition-colors"
          >
            <div className="space-y-3">
              <Icon className="w-6 h-6 text-cyan" />
              <h2 className="font-semibold text-lg text-on-surface">{title}</h2>
              <p className="text-sm text-on-surface-variant leading-relaxed">{description}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan">
              Open tool <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
