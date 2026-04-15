import { z } from 'zod';

export const AIResponseSchema = z.object({
    request_id: z.string().uuid(),
    provider: z.string(),
    model: z.string(),
    response: z.string().min(1, "Response content cannot be empty"),
    tokens_used: z.object({
        prompt_tokens: z.number().nonnegative(),
        completion_tokens: z.number().nonnegative(),
    }),
    status: z.string().optional(),
    reason: z.string().optional(),
    timestamp: z.string().datetime()
});

export type NormalizedAIResponse = z.infer<typeof AIResponseSchema>;
