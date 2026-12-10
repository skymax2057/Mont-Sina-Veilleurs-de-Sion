// Coordonnées directes affichées sur le site public.
// Configurées via variables d'environnement — rien ne s'affiche si absentes :
//   NEXT_PUBLIC_PHONE="+229 00 00 00 00"   → lien tel:
//   NEXT_PUBLIC_WHATSAPP="22900000000"     → lien https://wa.me/...

export type ContactLinks = {
  phone: string | null;
  whatsapp: string | null;
  telHref: string | null;
  whatsappHref: string | null;
};

export function getContactLinks(): ContactLinks {
  const phone = process.env.NEXT_PUBLIC_PHONE?.trim() || null;
  const whatsapp =
    process.env.NEXT_PUBLIC_WHATSAPP?.replace(/[^\d]/g, "") || null;

  return {
    phone,
    whatsapp,
    telHref: phone ? `tel:${phone.replace(/[\s().\-/]/g, "")}` : null,
    whatsappHref: whatsapp ? `https://wa.me/${whatsapp}` : null,
  };
}
