export interface AIProviderOptions {
    tenant_id: string;
    user_id: string;
    request_id: string;
    module_context: string;
    temperature?: number;
    max_tokens?: number;
}

export interface AIRawProviderResponse {
    provider: string;
    model: string;
    raw_payload: any;
}

export interface AIProviderAdapter {
    generateResponse(prompt: string, options: AIProviderOptions): Promise<AIRawProviderResponse>;
}
