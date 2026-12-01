import { cookies } from "next/headers";
import { dictionaries, LANGS, type Dictionary, type Lang } from "./dictionaries";

export const LOCALE_COOKIE = "NEXT_LOCALE";
export const DEFAULT_LANG: Lang = "fr";

export function isLang(value: string | undefined | null): value is Lang {
  return LANGS.some((l) => l.code === value);
}

export async function getLang(): Promise<Lang> {
  const store = await cookies();
  const value = store.get(LOCALE_COOKIE)?.value;
  return isLang(value) ? value : DEFAULT_LANG;
}

export async function getDictionary(): Promise<Dictionary> {
  const lang = await getLang();
  return dictionaries[lang];
}

export async function getI18n(): Promise<{ lang: Lang; t: Dictionary }> {
  const lang = await getLang();
  return { lang, t: dictionaries[lang] };
}
