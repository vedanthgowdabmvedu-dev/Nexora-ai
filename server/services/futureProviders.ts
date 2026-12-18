import type { AIProvider, GenerateInput } from './aiProvider.ts';
import type { ProviderModel } from '../types.ts';

/**
 * Placeholder adapter for future provider integration.
 * Only reports configured when its server-side API key is supplied;
 * never simulates responses when unconfigured.
 */
class FutureProviderStub implements AIProvider {
  readonly id: 'openai' | 'anthropic';
  readonly label: string;
  private readonly envVarName: string;

  constructor(
    id: 'openai' | 'anthropic',
    label: string,
    envVarName: string
  ) {
    this.id = id;
    this.label = label;
    this.envVarName = envVarName;
  }

  isConfigured(): boolean {
    return Boolean(process.env[this.envVarName]?.trim());
  }

  listModels(): ProviderModel[] {
    return [];
  }

  async generate(_input: GenerateInput): Promise<{ text: string; model: string }> {
    throw new Error(`${this.label} provider adapter is not connected yet.`);
  }

  async *generateStream(_input: GenerateInput): AsyncGenerator<string, void, unknown> {
    throw new Error(`${this.label} provider adapter is not connected yet.`);
  }
}

export const openAIProviderStub = new FutureProviderStub('openai', 'OpenAI', 'OPENAI_API_KEY');
export const anthropicProviderStub = new FutureProviderStub('anthropic', 'Anthropic Claude', 'ANTHROPIC_API_KEY');
