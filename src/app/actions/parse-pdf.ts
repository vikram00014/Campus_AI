"use server";

import { extractText } from "unpdf";
import { createClient } from "@/lib/supabase/server";

const MAX_PDF_BYTES = 10 * 1024 * 1024;
const PDF_MAGIC_PREFIX = "%PDF-";

/**
 * Parses the raw text out of an uploaded Syllabus PDF buffer.
 */
export async function extractTextFromPDF(formData: FormData) {
    try {
        const supabase = await createClient();
        const { data: userData } = await supabase.auth.getUser();
        if (!userData?.user) {
            return { success: false, error: "Please sign in before uploading a syllabus PDF." };
        }

        const file = formData.get("file");
        if (!(file instanceof File)) {
            return { success: false, error: "No file uploaded." };
        }
        if (file.type !== "application/pdf") {
            return {
                success: false,
                error: "That file isn't a PDF. Upload a PDF syllabus or paste the text instead.",
            };
        }
        if (file.size === 0) {
            return { success: false, error: "That PDF file is empty. Please upload a valid syllabus PDF." };
        }
        if (file.size > MAX_PDF_BYTES) {
            return {
                success: false,
                error: "That PDF is larger than 10 MB. Try a smaller file or paste the syllabus text.",
            };
        }

        // Convert Next.js File / Blob to Uint8Array for unpdf and verify magic bytes
        const arrayBuffer = await file.arrayBuffer();
        const uint8Array = new Uint8Array(arrayBuffer);
        const header = new TextDecoder("ascii").decode(uint8Array.subarray(0, 5));
        if (header !== PDF_MAGIC_PREFIX) {
            return {
                success: false,
                error: "That file doesn't appear to be a valid PDF document. Please upload a real PDF or paste the syllabus text.",
            };
        }

        const { text, totalPages } = await extractText(uint8Array, { mergePages: true });
        const fullText = Array.isArray(text) ? text.join("\n") : String(text || "");

        if (!fullText || fullText.trim().length < 20) {
            return {
                success: false,
                error: "We couldn't read text from this PDF. If it's a scanned image, please paste the syllabus text instead.",
            };
        }

        return {
            success: true,
            text: fullText,
            pages: totalPages || 1,
        };
    } catch (error: unknown) {
        console.error("PDF Parsing Failed:", error);
        return {
            success: false,
            error: "Could not extract text from this PDF. Please paste the syllabus text instead.",
        };
    }
}
