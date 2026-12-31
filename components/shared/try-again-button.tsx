"use client";

export function TryAgainButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="text-sm font-medium text-brand-gold-300 underline-offset-4 transition-colors hover:text-brand-gold-200 hover:underline"
    >
      {label}
    </button>
  );
}
