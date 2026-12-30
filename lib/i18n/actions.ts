"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isLang, LOCALE_COOKIE } from "./index";
import { safeInternalPath } from "@/lib/safe-redirect";

export async function setLangAction(formData: FormData) {
  const lang = String(formData.get("lang") ?? "");
  if (!isLang(lang)) return;
  const store = await cookies();
  store.set(LOCALE_COOKIE, lang, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  revalidatePath("/", "layout");
  const safe = safeInternalPath(formData.get("redirectTo"), "/");
  const { redirect } = await import("next/navigation");
  redirect(safe);
}
