export type AIToolId = 'chat' | 'code' | 'writer' | 'study' | 'document' | 'vision' | 'brainstorm';
export type ThinkingLevel = 'low' | 'medium' | 'high';

export interface ProviderModel {
  id: string;
  label: string;
  provider: 'gemini' | 'openai' | 'anthropic';
  supportsVision: boolean;
  supportsDocuments: boolean;
  supportsThinkingLevel: boolean;
  description: string;
}

export interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

export interface UploadedAttachment {
  mimeType: string;
  dataBase64: string;
  textContent?: string;
  fileName: string;
}
