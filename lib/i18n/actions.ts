"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isLang, LOCALE_COOKIE } from "./index";

export async function setLangAction(formData: FormData) {
  const lang = String(formData.get("lang") ?? "");
  if (!isLang(lang)) return;
  const store = await cookies();
  store.set(LOCALE_COOKIE, lang, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  const redirectTo = String(formData.get("redirectTo") ?? "/");
  revalidatePath("/", "layout");
  // redirectTo est interne (commence par /) — jamais d'URL externe.
  const safe = redirectTo.startsWith("/") ? redirectTo : "/";
  const { redirect } = await import("next/navigation");
  redirect(safe);
}
