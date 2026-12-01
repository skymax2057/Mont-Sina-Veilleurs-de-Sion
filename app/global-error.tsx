"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fr">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#071B4A",
          color: "#fff",
          fontFamily: "system-ui, sans-serif",
          textAlign: "center",
          padding: "1rem",
        }}
      >
        <p style={{ fontSize: "3rem", color: "#F3C95B", margin: 0 }}>Oups</p>
        <h1 style={{ fontSize: "1.5rem" }}>Une erreur critique est survenue</h1>
        <p style={{ color: "rgba(255,255,255,0.7)", maxWidth: "28rem" }}>
          {error.message || "Veuillez réessayer dans un instant."}
        </p>
        <button
          onClick={reset}
          style={{
            marginTop: "1.5rem",
            background: "#D9A514",
            color: "#071B4A",
            border: "none",
            borderRadius: "0.5rem",
            padding: "0.6rem 1.4rem",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Réessayer
        </button>
      </body>
    </html>
  );
}
