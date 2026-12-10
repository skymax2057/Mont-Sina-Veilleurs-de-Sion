"use client";

import { useEffect, useRef, useState } from "react";
import { FileImage, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ALLOWED_MEDIA_MIME_TYPES,
  MAX_MEDIA_SIZE_BYTES,
} from "@/lib/media-constants";

export type MediaUploadProgress = {
  loaded: number;
  total: number;
  percent: number | null;
};

export async function uploadMediaWithProgress(
  file: File,
  altText: string,
  copyrightNote: string,
  onProgress?: (progress: MediaUploadProgress) => void,
  galleryCategory?: string
): Promise<{ status: "success" | "error"; message?: string; mediaId?: string }> {
  return new Promise((resolve) => {
    const body = new FormData();
    body.set("file", file);
    body.set("altText", altText);
    body.set("copyrightNote", copyrightNote);
    if (galleryCategory) body.set("galleryCategory", galleryCategory);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/media/upload");
    xhr.timeout = 120_000;
    xhr.upload.onprogress = (event) => {
      onProgress?.({
        loaded: event.loaded,
        total: event.total,
        percent: event.lengthComputable && event.total > 0
          ? Math.round((event.loaded / event.total) * 100)
          : null,
      });
    };
    xhr.onload = () => {
      try {
        resolve(JSON.parse(xhr.responseText));
      } catch {
        resolve({ status: "error", message: "Réponse serveur invalide." });
      }
    };
    xhr.onerror = () => resolve({ status: "error", message: "Erreur réseau pendant l'envoi." });
    xhr.ontimeout = () => resolve({ status: "error", message: "L'envoi a pris trop de temps. Réessayez." });
    xhr.onabort = () => resolve({ status: "error", message: "Envoi interrompu." });
    xhr.send(body);
  });
}

export function validateMediaFile(file: File): string | null {
  if (!ALLOWED_MEDIA_MIME_TYPES.includes(file.type as (typeof ALLOWED_MEDIA_MIME_TYPES)[number])) {
    return "Format non supporté (JPEG, PNG ou WebP).";
  }
  if (file.size > MAX_MEDIA_SIZE_BYTES) return "Le fichier dépasse 5 Mo.";
  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export function FileDropzone({
  file,
  onFileChange,
  onError,
  disabled = false,
  id = "media-file",
  className,
}: {
  file: File | null;
  onFileChange: (file: File | null) => void;
  onError?: (message: string) => void;
  disabled?: boolean;
  id?: string;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function chooseFile(nextFile: File | null) {
    if (!nextFile || disabled) return;
    const error = validateMediaFile(nextFile);
    if (error) {
      onFileChange(null);
      onError?.(error);
      return;
    }
    onError?.("");
    onFileChange(nextFile);
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        chooseFile(event.dataTransfer.files?.[0] ?? null);
      }}
      className={cn(
        "relative rounded-2xl border border-dashed p-4 transition-all duration-300",
        dragging
          ? "scale-[1.01] border-brand-gold-500 bg-brand-gold-100/60 shadow-glow-gold dark:bg-brand-gold-500/20"
          : "border-border bg-surface-subtle/70",
        disabled && "opacity-60",
        className
      )}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={ALLOWED_MEDIA_MIME_TYPES.join(",")}
        className="sr-only"
        disabled={disabled}
        onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
      />

      {file ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-24 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-muted">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- aperçu local avant upload
              <img src={previewUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <FileImage className="h-8 w-8 text-brand-navy-700 dark:text-brand-gold-300" aria-hidden />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">{file.name}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatFileSize(file.size)} · JPEG, PNG ou WebP
            </p>
            <p className="mt-2 text-xs text-muted-foreground">Le fichier sera envoyé lors de l'enregistrement.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              onFileChange(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
            disabled={disabled}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500 disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden />
            Retirer
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="flex w-full flex-col items-center gap-3 rounded-xl px-4 py-6 text-center transition-colors hover:bg-surface/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span
            className={cn(
              "flex h-11 w-11 items-center justify-center rounded-xl bg-brand-gold-100 text-brand-navy-700 transition-transform duration-300 dark:bg-brand-gold-500/10 dark:text-brand-gold-300",
              dragging && "scale-110 -translate-y-0.5"
            )}
          >
            <Upload className="h-5 w-5" aria-hidden />
          </span>
          <span>
            <span className="block text-sm font-semibold text-foreground">
              Déposez une image ou cliquez pour choisir
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">
              JPEG, PNG ou WebP — 5 Mo maximum
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
