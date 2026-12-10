import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";
import { getLang } from "@/lib/i18n";
import { PwaRegister } from "@/components/shared/pwa-register";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.AUTH_URL ?? "http://localhost:3000"),
  title: {
    default: "Veilleurs de Sion — Église Sion",
    template: "%s — Veilleurs de Sion",
  },
  description:
    "Accueillir. Informer. Relier. Accompagner. Le portail de la communauté de l'Église Sion (C.I.M.P).",
  openGraph: {
    siteName: "Veilleurs de Sion",
    locale: "fr_FR",
    type: "website",
    images: [{ url: "/images/hero-accueil.jpg", width: 1200, height: 630, alt: "Église Sion" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Veilleurs de Sion — Église Sion",
    description:
      "Accueillir. Informer. Relier. Accompagner. Le portail de la communauté de l'Église Sion (C.I.M.P).",
    images: ["/images/hero-accueil.jpg"],
  },
  appleWebApp: {
    capable: true,
    title: "Veilleurs de Sion",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#071B4A",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const lang = await getLang();
  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('vs-theme');if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}if(t==='dark'){document.documentElement.classList.add('dark')}if(localStorage.getItem('vs-facile')==='1'){document.documentElement.classList.add('facile')}}catch(e){}",
          }}
        />
      </head>
      <body
        className={`${fraunces.variable} ${manrope.variable} font-sans antialiased`}
      >
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
