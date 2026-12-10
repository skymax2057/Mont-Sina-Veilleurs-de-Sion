import { MessageCircle } from "lucide-react";
import { getContactLinks } from "@/lib/contact-links";

/** Bouton flottant WhatsApp — n'apparaît que si NEXT_PUBLIC_WHATSAPP est configuré. */
export function ContactFab() {
  const { whatsappHref } = getContactLinks();
  if (!whatsappHref) return null;

  return (
    <a
      href={whatsappHref}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Discuter avec nous sur WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-premium-lg transition-all duration-300 hover:scale-105 hover:shadow-glow-gold active:scale-95"
    >
      <MessageCircle className="h-7 w-7" aria-hidden />
    </a>
  );
}
