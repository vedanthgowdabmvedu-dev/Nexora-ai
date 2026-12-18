import { ToolWorkspace } from './ToolWorkspace';

export function CodeAssistantPage() {
  return (
    <ToolWorkspace
      tool="code"
      title="Code Assistant"
      subtitle="Generate, debug, explain, and optimize code across major languages."
      optionsLabel="Language"
      options={['Python', 'TypeScript', 'JavaScript', 'Java', 'C++', 'C', 'Go', 'Rust']}
      inputLabel="Code or specification"
      promptPlaceholder="Paste code to review/debug, or describe the module you want built..."
      presets={[
        { label: 'Explain code', prefix: 'Explain how this code works step by step:\n\n' },
        { label: 'Find bugs', prefix: 'Debug this code, identify root causes, and provide a clean fix:\n\n' },
        { label: 'Optimize', prefix: 'Optimize time and space complexity while preserving behavior:\n\n' },
        { label: 'Add tests', prefix: 'Write comprehensive unit tests for:\n\n' },
      ]}
    />
  );
}

export function WriterPage() {
  return (
    <ToolWorkspace
      tool="writer"
      title="AI Writer"
      subtitle="Draft professional emails, articles, grammar corrections, rewrites, and summaries."
      optionsLabel="Format"
      options={['Professional email', 'Technical article', 'Grammar correction', 'Concise rewrite', 'Executive summary']}
      inputLabel="Draft or topic"
      promptPlaceholder="Paste your draft text or describe the message and audience..."
      presets={[
        { label: 'Fix grammar', prefix: 'Correct grammar, spelling, and clarity without changing tone:\n\n' },
        { label: 'Make concise', prefix: 'Tighten and rewrite concisely:\n\n' },
        { label: 'Summarize', prefix: 'Summarize the main takeaways in clear bullets:\n\n' },
      ]}
    />
  );
}

export function StudyAssistantPage() {
  return (
    <ToolWorkspace
      tool="study"
      title="Study Assistant"
      subtitle="Engineering explanations, worked math solutions, revision notes, and practice quizzes."
      optionsLabel="Subject"
      options={[
        'Data Structures & Algorithms',
        'Operating Systems',
        'Computer Architecture',
        'Linear Algebra & Calculus',
        'Signals & Systems',
        'Database Systems',
      ]}
      inputLabel="Question or topic"
      promptPlaceholder="Enter a problem statement, theorem, or programming concept..."
      presets={[
        { label: 'Step-by-step solution', prefix: 'Solve step by step with clear explanations:\n\n' },
        { label: 'Study notes', prefix: 'Create concise exam revision notes for:\n\n' },
        { label: '5 practice questions', prefix: 'Generate 5 practice questions with worked answers on:\n\n' },
      ]}
    />
  );
}

export function DocumentAssistantPage() {
  return (
    <ToolWorkspace
      tool="document"
      title="Document Assistant"
      subtitle="Upload PDFs or text files to summarize content, extract facts, and ask questions."
      acceptFiles=".pdf,.txt,.md,.csv,.json"
      inputLabel="Question about your document"
      promptPlaceholder="Ask a specific question about the uploaded PDF or text document..."
      presets={[
        { label: 'Summarize', prefix: 'Summarize this document accurately with section highlights.\n\n' },
        { label: 'Key facts', prefix: 'Extract the most important facts, dates, figures, and decisions.\n\n' },
        { label: 'Action items', prefix: 'List all action items and open questions found in the document.\n\n' },
      ]}
    />
  );
}

export function ImageUnderstandingPage() {
  return (
    <ToolWorkspace
      tool="vision"
      title="Image Understanding"
      subtitle="Upload diagrams, technical screenshots, or photos for Gemini visual analysis and OCR."
      acceptFiles="image/png,image/jpeg,image/webp,image/gif"
      inputLabel="What should I inspect?"
      promptPlaceholder="Ask to explain a diagram, transcribe text, or describe technical details..."
      presets={[
        { label: 'Extract text', prefix: 'Transcribe all visible text accurately, preserving layout.\n\n' },
        { label: 'Explain diagram', prefix: 'Explain each component and relationship shown in this technical diagram.\n\n' },
        { label: 'Identify issues', prefix: 'Review this image/screenshot for potential errors or anomalies.\n\n' },
      ]}
    />
  );
}

export function BrainstormingPage() {
  return (
    <ToolWorkspace
      tool="brainstorm"
      title="Brainstorming Assistant"
      subtitle="Generate app ideas, hackathon projects, startup concepts, and MVP plans."
      optionsLabel="Focus"
      options={['Hackathon project', 'Startup idea', 'App concept', 'Research project', 'Product roadmap']}
      inputLabel="Domain or constraints"
      promptPlaceholder="Describe the audience, problem space, deadline, or technology stack..."
      presets={[
        { label: '5 original ideas', prefix: 'Propose 5 practical, original ideas with core problem and stack:\n\n' },
        { label: 'MVP plan', prefix: 'Break this concept into a realistic weekend MVP roadmap:\n\n' },
        { label: 'Risk analysis', prefix: 'Identify technical risks and simplest validation experiments for:\n\n' },
      ]}
    />
  );
}
