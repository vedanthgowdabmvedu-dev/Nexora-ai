export type PlanTier = 'free' | 'pro' | 'ultra';
export type AIToolId = 'chat' | 'code' | 'writer' | 'study' | 'document' | 'vision' | 'brainstorm';
export type ThinkingLevel = 'low' | 'medium' | 'high';
export type ThemeMode = 'dark' | 'light' | 'system';

export interface UserProfile {
  userId: string;
  displayName: string;
  email: string;
  photoURL?: string;
  plan: PlanTier;
  focusArea?: string;
  onboardingCompleted?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPreferences {
  userId: string;
  theme: ThemeMode;
  emailNotifications: boolean;
  saveHistory: boolean;
  defaultModel: string;
  thinkingLevel: ThinkingLevel;
  updatedAt?: unknown;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  modelId: string;
  tool: AIToolId;
  projectId?: string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  userId: string;
  role: 'user' | 'model';
  content: string;
  attachmentNames: string[];
  createdAt?: unknown;
}

export interface ProjectWorkspace {
  id: string;
  userId: string;
  name: string;
  description: string;
  modelId: string;
  systemPrompt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UploadedFileRecord {
  id: string;
  userId: string;
  fileName: string;
  mimeType: string;
  size: number;
  downloadURL: string;
  createdAt?: unknown;
}

export interface UsageRecord {
  userId: string;
  date: string;
  count: number;
  lastAction: string;
  updatedAt?: unknown;
}

export interface ProviderModel {
  id: string;
  label: string;
  provider: 'gemini' | 'openai' | 'anthropic';
  supportsVision: boolean;
  supportsDocuments: boolean;
  supportsThinkingLevel: boolean;
  description: string;
}

export interface ProviderStatus {
  id: string;
  label: string;
  configured: boolean;
  modelCount: number;
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  timestamp: string;
  config: {
    geminiConfigured: boolean;
    firebaseReady: boolean;
    defaultModel: string;
    missingConfig: string[];
    providers: ProviderStatus[];
  };
}
