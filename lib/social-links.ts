import { getContactLinks } from "./contact-links";

export type SocialLink = {
  label: string;
  href: string;
  external?: boolean;
};

/**
 * Réseaux sociaux du footer — affichés uniquement si configurés :
 *   NEXT_PUBLIC_WHATSAPP / NEXT_PUBLIC_PHONE (existants)
 *   NEXT_PUBLIC_FACEBOOK / _INSTAGRAM / _YOUTUBE / _TIKTOK (URL complète)
 *   NEXT_PUBLIC_CONTACT_EMAIL (mailto:)
 */
export function getSocialLinks(): SocialLink[] {
  const links = getContactLinks();
  const out: SocialLink[] = [];

  const env = (key: string) => process.env[key]?.trim() || null;

  const whatsapp = env("NEXT_PUBLIC_WHATSAPP")?.replace(/[^\d]/g, "");
  if (whatsapp) {
    out.push({
      label: "WhatsApp",
      href: `https://wa.me/${whatsapp}`,
      external: true,
    });
  }
  if (links.phone) {
    out.push({ label: "Téléphone", href: links.telHref! });
  }

  const facebook = env("NEXT_PUBLIC_FACEBOOK");
  if (facebook) out.push({ label: "Facebook", href: facebook, external: true });
  const instagram = env("NEXT_PUBLIC_INSTAGRAM");
  if (instagram) out.push({ label: "Instagram", href: instagram, external: true });
  const youtube = env("NEXT_PUBLIC_YOUTUBE");
  if (youtube) out.push({ label: "YouTube", href: youtube, external: true });
  const tiktok = env("NEXT_PUBLIC_TIKTOK");
  if (tiktok) out.push({ label: "TikTok", href: tiktok, external: true });

  const email = env("NEXT_PUBLIC_CONTACT_EMAIL");
  if (email) out.push({ label: "Email", href: `mailto:${email}` });

  return out;
}
