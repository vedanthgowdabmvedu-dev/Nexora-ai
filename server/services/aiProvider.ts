import type { ChatTurn, ProviderModel, ThinkingLevel, UploadedAttachment } from '../types.ts';

export interface GenerateInput {
  modelId: string;
  systemInstruction?: string;
  history?: ChatTurn[];
  prompt: string;
  attachments?: UploadedAttachment[];
  thinkingLevel?: ThinkingLevel;
  signal?: AbortSignal;
}

export interface AIProvider {
  readonly id: 'gemini' | 'openai' | 'anthropic';
  readonly label: string;
  isConfigured(): boolean;
  listModels(): ProviderModel[];
  generate(input: GenerateInput): Promise<{ text: string; model: string }>;
  generateStream(input: GenerateInput): AsyncGenerator<string, void, unknown>;
}

class ProviderRegistry {
  private providers = new Map<string, AIProvider>();

  register(provider: AIProvider): void {
    this.providers.set(provider.id, provider);
  }

  getProviderStatuses(): Array<{ id: string; label: string; configured: boolean; modelCount: number }> {
    return Array.from(this.providers.values()).map((provider) => ({
      id: provider.id,
      label: provider.label,
      configured: provider.isConfigured(),
      modelCount: provider.isConfigured() ? provider.listModels().length : 0,
    }));
  }

  getConfiguredModels(): ProviderModel[] {
    const models: ProviderModel[] = [];
    for (const provider of this.providers.values()) {
      if (provider.isConfigured()) {
        models.push(...provider.listModels());
      }
    }
    return models;
  }

  resolveForModel(modelId: string): AIProvider {
    for (const provider of this.providers.values()) {
      if (provider.isConfigured() && provider.listModels().some((m) => m.id === modelId)) {
        return provider;
      }
    }
    throw new Error(`Model "${modelId}" is not configured or its provider key is missing.`);
  }
}

export const providerRegistry = new ProviderRegistry();
