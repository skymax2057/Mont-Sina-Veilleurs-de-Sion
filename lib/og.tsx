import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

const NAVY = "#071B4A";
const NAVY_SOFT = "#0d2452";
const GOLD = "#E4B95B";
const CREAM = "#FAF8F4";
const MUTED = "rgba(250,248,244,0.62)";

let fontsPromise: Promise<
  { name: string; data: ArrayBuffer; weight: 600 | 700; style: "normal" }[]
> | null = null;

const FONT_FILES = {
  fraunces: "fraunces-700.ttf",
  manrope600: "manrope-600.ttf",
  manrope700: "manrope-700.ttf",
} as const;

async function readFont(file: string): Promise<ArrayBuffer> {
  const buf = await readFile(path.join(process.cwd(), "assets", "fonts", file));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

/** Polices chargées une fois puis mises en cache (module-level). */
export function loadOgFonts() {
  fontsPromise ??= Promise.all([
    readFont(FONT_FILES.fraunces),
    readFont(FONT_FILES.manrope600),
    readFont(FONT_FILES.manrope700),
  ]).then(([fraunces, manrope600, manrope700]) => [
    { name: "Fraunces", data: fraunces, weight: 700 as const, style: "normal" as const },
    { name: "Manrope", data: manrope600, weight: 600 as const, style: "normal" as const },
    { name: "Manrope", data: manrope700, weight: 700 as const, style: "normal" as const },
  ]);
  return fontsPromise;
}

export type OgCardProps = {
  /** Titre principal (serif). */
  title: string;
  /** Surtitre en capitales (ex. « ÉVÉNEMENT », « ANNONCE »). */
  eyebrow?: string;
  /** Ligne d'info sous le titre (date, lieu…). */
  meta?: string;
  /** Image de couverture (URL absolue https) affichée à droite. */
  imageUrl?: string | null;
};

/** Carte OG brandée navy/or — 1200×630. */
export function OgCard({ title, eyebrow, meta, imageUrl }: OgCardProps) {
  const hasImage = !!imageUrl?.startsWith("https://");
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: `linear-gradient(135deg, ${NAVY} 0%, ${NAVY_SOFT} 100%)`,
        color: CREAM,
        fontFamily: "Manrope",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Halos décoratifs */}
      <div
        style={{
          position: "absolute",
          top: -180,
          right: hasImage ? 380 : -120,
          width: 560,
          height: 560,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${GOLD}33 0%, transparent 65%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -220,
          left: -140,
          width: 480,
          height: 480,
          borderRadius: "50%",
          background: "radial-gradient(circle, #2F7BF022 0%, transparent 65%)",
        }}
      />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px 80px",
          width: hasImage ? "62%" : "100%",
          position: "relative",
          zIndex: 1,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            marginBottom: 28,
          }}
        >
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: 999,
              background: GOLD,
            }}
          />
          <div
            style={{
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: 6,
              textTransform: "uppercase",
              color: GOLD,
            }}
          >
            {eyebrow ?? "Veilleurs de Sion"}
          </div>
        </div>

        <div
          style={{
            fontFamily: "Fraunces",
            fontSize: title.length > 60 ? 52 : title.length > 34 ? 62 : 76,
            fontWeight: 700,
            lineHeight: 1.08,
            letterSpacing: -1,
            marginBottom: meta ? 24 : 0,
          }}
        >
          {title}
        </div>

        {meta && (
          <div style={{ fontSize: 26, color: MUTED, fontWeight: 600 }}>{meta}</div>
        )}

        <div
          style={{
            marginTop: 44,
            fontSize: 22,
            color: MUTED,
            letterSpacing: 2,
            textTransform: "uppercase",
          }}
        >
          Église Sion · C.I.M.P — Libreville
        </div>
      </div>

      {hasImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl!}
          alt=""
          style={{
            position: "absolute",
            right: 0,
            top: 0,
            width: "42%",
            height: "100%",
            objectFit: "cover",
            opacity: 0.9,
          }}
        />
      )}
    </div>
  );
}

export async function ogResponse(element: React.ReactElement) {
  return new ImageResponse(element, {
    ...OG_SIZE,
    fonts: await loadOgFonts(),
  });
}
