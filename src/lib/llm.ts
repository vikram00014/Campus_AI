import "server-only";

import { generateText as generateAiText, Output, jsonSchema } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { getErrorMessage } from "@/lib/utils";

export type LlmEffort = "low" | "medium" | "high";

const TEXT_MODEL_TIMEOUT_MS = 30_000;
const JSON_MODEL_TIMEOUT_MS = 45_000;

export class LlmError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "LlmError";
    }
}

export function isLlmConfigured(): boolean {
    const geminiKey =
        process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
        process.env.GEMINI_API_KEY ||
        process.env.GOOGLE_API_KEY;
    const groqKey = process.env.GROQ_API_KEY;
    return Boolean(geminiKey) || Boolean(groqKey);
}

function getGeminiClient() {
    const geminiKey =
        process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
        process.env.GEMINI_API_KEY ||
        process.env.GOOGLE_API_KEY;
    return geminiKey ? createGoogleGenerativeAI({ apiKey: geminiKey }) : null;
}

function getGroqClient() {
    const groqKey = process.env.GROQ_API_KEY;
    return groqKey ? createGroq({ apiKey: groqKey }) : null;
}

/**
 * Models for structured JSON generation (course parsing).
 * Ordered by remaining free quota so the app never stops.
 * Groq is placed after Lite models because structured output
 * is more reliable on Gemini than Groq for complex schemas.
 */
function getJsonModels() {
    const models = [];
    const google = getGeminiClient();
    const groq = getGroqClient();

    if (google) {
        models.push(google("gemini-3.1-flash-lite")); // 500 RPD
        models.push(google("gemini-3.5-flash-lite")); // 500 RPD
        models.push(google("gemini-3.6-flash"));      //  20 RPD
        models.push(google("gemini-flash-latest"));   //  20 RPD last resort
    }
    if (groq) {
        models.push(groq("llama-3.3-70b-versatile"));
        models.push(groq("llama-3.1-8b-instant"));
    }
    return models;
}

/**
 * Models for text generation (notes, practice questions, AI chat).
 * Ordered by remaining free quota — Groq sits between the two Lite pools
 * and the lower-quota Flash models.
 */
function getTextModels() {
    const models = [];
    const google = getGeminiClient();
    const groq = getGroqClient();

    if (google) {
        models.push(google("gemini-3.1-flash-lite")); // 500 RPD
        models.push(google("gemini-3.5-flash-lite")); // 500 RPD
    }
    if (groq) {
        models.push(groq("llama-3.3-70b-versatile"));
        models.push(groq("llama-3.1-8b-instant"));
    }
    if (google) {
        models.push(google("gemini-3.6-flash"));      //  20 RPD
        models.push(google("gemini-flash-latest"));   //  20 RPD last resort
    }
    return models;
}

export async function generateText(options: {
    prompt: string;
    system?: string;
    maxTokens?: number;
    effort?: LlmEffort;
}): Promise<string> {
    const models = getTextModels();
    if (models.length === 0) {
        throw new LlmError("No LLM provider is configured.");
    }

    let lastError: unknown = null;
    for (const model of models) {
        try {
            const { text } = await generateAiText({
                model,
                system: options.system,
                prompt: options.prompt,
                maxOutputTokens: options.maxTokens ?? 4096,
                abortSignal: AbortSignal.timeout(TEXT_MODEL_TIMEOUT_MS),
            });

            if (!text.trim()) throw new LlmError("LLM returned an empty response.");
            return text;
        } catch (error: unknown) {
            lastError = error;
            console.error("LLM Error for model:", error);
        }
    }

    throw new LlmError(getErrorMessage(lastError));
}

export async function generateJson<T>(options: {
    prompt: string;
    system?: string;
    schema: Record<string, unknown>;
    toolName?: string;
    maxTokens?: number;
}): Promise<T> {
    const models = getJsonModels();
    if (models.length === 0) {
        throw new LlmError("No LLM provider is configured.");
    }

    let lastError: unknown = null;
    for (const model of models) {
        try {
            const { output } = await generateAiText({
                model,
                system: options.system,
                prompt: options.prompt,
                output: Output.object({
                    schema: jsonSchema(options.schema),
                }),
                maxOutputTokens: options.maxTokens ?? 8192,
                abortSignal: AbortSignal.timeout(JSON_MODEL_TIMEOUT_MS),
            });

            if (output === undefined) throw new LlmError("LLM returned empty structured output.");
            return output as T;
        } catch (error: unknown) {
            lastError = error;
            console.error("LLM Error for model:", error);
        }
    }

    throw new LlmError(getErrorMessage(lastError));
}
