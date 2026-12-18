import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-outline-variant bg-void">
      <div className="flex items-center justify-between px-4 py-2 border-b border-outline-variant bg-surface-low text-xs text-on-surface-variant">
        <span className="font-code">{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 hover:text-cyan transition-colors whitespace-nowrap"
          aria-label="Copy code block"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-sm leading-relaxed font-code text-on-surface">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function MarkdownRenderer({ content }: { content: string }) {
  return (
    <div className="text-sm md:text-[15px] leading-relaxed text-on-surface space-y-3 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => <h1 className="font-headline text-2xl text-on-surface mt-4 mb-2">{children}</h1>,
          h2: ({ children }) => <h2 className="font-headline text-xl text-on-surface mt-4 mb-2">{children}</h2>,
          h3: ({ children }) => <h3 className="font-semibold text-base text-on-surface mt-3 mb-1">{children}</h3>,
          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
          ul: ({ children }) => <ul className="list-disc pl-5 space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 space-y-1">{children}</ol>,
          blockquote: ({ children }) => (
            <blockquote className="pl-4 py-1 italic text-on-surface-variant bg-surface-low/60 rounded-r-lg">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => {
            const safe = href && /^(https?:|mailto:)/i.test(href) ? href : '#';
            return (
              <a href={safe} target="_blank" rel="noopener noreferrer" className="text-cyan hover:underline">
                {children}
              </a>
            );
          },
          table: ({ children }) => (
            <div className="overflow-x-auto my-3 border border-outline-variant rounded-xl">
              <table className="w-full text-left text-sm border-collapse">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="px-3 py-2 bg-surface-low border-b border-outline-variant font-semibold">{children}</th>
          ),
          td: ({ children }) => <td className="px-3 py-2 border-b border-outline-variant/60">{children}</td>,
          code: ({ className, children }) => {
            const match = /language-(\w+)/.exec(className || '');
            const text = String(children).replace(/\n$/, '');
            if (match || text.includes('\n')) {
              return <CodeBlock language={match ? match[1] : 'text'} code={text} />;
            }
            return (
              <code className="px-1.5 py-0.5 rounded bg-surface-high font-code text-[0.88em] text-cyan">
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
