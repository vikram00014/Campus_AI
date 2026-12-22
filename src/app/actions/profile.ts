"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sanitizeHttpUrl } from "@/lib/validation";

export async function updateProfile(formData: FormData): Promise<void> {
    const supabase = await createClient();
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;

    if (!user) {
        redirect("/auth?next=/profile");
    }

    const fullName = String(formData.get("fullName") || "").trim().slice(0, 120);
    const college = String(formData.get("college") || "").trim().slice(0, 160);
    const learningGoal = String(formData.get("learningGoal") || "").trim().slice(0, 400);
    const bio = String(formData.get("bio") || "").trim().slice(0, 500);
    const rawLinkedinUrl = String(formData.get("linkedinUrl") || "").trim().slice(0, 300);
    const focusArea = String(formData.get("focusArea") || "").trim().slice(0, 160);

    if (!fullName) {
        redirect("/profile?error=full_name_required");
    }

    let safeLinkedinUrl = "";
    if (rawLinkedinUrl) {
        const sanitized = sanitizeHttpUrl(rawLinkedinUrl);
        if (!sanitized) {
            redirect("/profile?error=invalid_linkedin_url");
        }
        safeLinkedinUrl = sanitized;
    }

    const { error } = await supabase.auth.updateUser({
        data: {
            full_name: fullName,
            college,
            learning_goal: learningGoal,
            bio,
            linkedin_url: safeLinkedinUrl,
            focus_area: focusArea,
        },
    });

    if (error) {
        console.error("Profile update failed:", error.message);
        redirect("/profile?error=update_failed");
    }

    revalidatePath("/", "layout");
    revalidatePath("/profile");
    revalidatePath("/dashboard");
    redirect("/profile?updated=1");
}
