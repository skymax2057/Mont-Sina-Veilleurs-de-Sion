"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Images, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileDropzone, uploadMediaWithProgress, formatFileSize } from "@/components/shared/file-dropzone";
import { setMediaGalleryCategoryAction } from "@/app/(dashboard)/contenus/media-actions";
import { GALLERY_CATEGORIES } from "@/lib/media-constants";
import { cn } from "@/lib/utils";

export type MediaLibraryAsset = {
  id: string;
  url: string;
  altText: string;
  galleryCategory: string | null;
  sizeBytes: number;
  createdAt: string;
  uploadedByName: string;
};

const ALBUM_LABELS: Record<string, string> = {
  "": "Hors galerie",
  equipe: "Équipe",
  evenements: "Événements",
  priere: "Prière",
  communaute: "Communauté",
};

export function MediaLibrary({ assets }: { assets: MediaLibraryAsset[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [file, setFile] = useState<File | null>(null);
  const [altText, setAltText] = useState("");
  const [copyrightNote, setCopyrightNote] = useState("");
  const [category, setCategory] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [categories, setCategories] = useState<Record<string, string | null>>(() =>
    Object.fromEntries(assets.map((a) => [a.id, a.galleryCategory]))
  );

  function handleUpload() {
    if (!file) {
      setError("Sélectionnez d'abord une image.");
      return;
    }
    if (altText.trim().length < 3) {
      setError("Le texte alternatif est obligatoire (3 caractères minimum).");
      return;
    }
    setError(null);
    setNotice(null);
    startTransition(async () => {
      setProgress(0);
      const res = await uploadMediaWithProgress(
        file,
        altText.trim(),
        copyrightNote.trim(),
        (p) => setProgress(p.percent),
        category || undefined
      );
      setProgress(null);
      if (res.status === "error") {
        setError(res.message ?? "Envoi impossible.");
        return;
      }
      setNotice("Visuel ajouté.");
      setFile(null);
      setAltText("");
      setCopyrightNote("");
      setCategory("");
      router.refresh();
    });
  }

  function handleCategoryChange(mediaId: string, value: string) {
    const next = value || null;
    setCategories((prev) => ({ ...prev, [mediaId]: next }));
    setNotice(null);
    setError(null);
    startTransition(async () => {
      const res = await setMediaGalleryCategoryAction(mediaId, next);
      if (res.status === "error") {
        setError(res.message ?? "Mise à jour impossible.");
        setCategories((prev) => ({ ...prev, [mediaId]: assets.find((a) => a.id === mediaId)?.galleryCategory ?? null }));
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {/* Ajout d'un visuel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Upload className="size-4 text-brand-gold-600" aria-hidden />
            Ajouter un visuel
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <FileDropzone
            file={file}
            onFileChange={(f) => {
              setFile(f);
              setError(null);
            }}
            onError={setError}
            disabled={pending}
            id="media-library-file"
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="ml-alt">Texte alternatif *</Label>
              <Input
                id="ml-alt"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder="Décrivez l'image"
                disabled={pending}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ml-copy">Droits d'usage</Label>
              <Input
                id="ml-copy"
                value={copyrightNote}
                onChange={(e) => setCopyrightNote(e.target.value)}
                placeholder="ex. Photo commune autorisée"
                disabled={pending}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ml-album">Album galerie</Label>
              <Select
                id="ml-album"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={pending}
              >
                <option value="">Hors galerie</option>
                {GALLERY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{ALBUM_LABELS[c]}</option>
                ))}
              </Select>
            </div>
          </div>
          {progress !== null && (
            <div
              className="h-2 overflow-hidden rounded-full bg-surface-muted"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <div
                className="h-full rounded-full bg-gold-gradient transition-[width] duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
          {error && (
            <p className="rounded-lg bg-danger/10 px-4 py-2 text-sm text-danger" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="rounded-lg bg-success/10 px-4 py-2 text-sm text-success" role="status">
              {notice}
            </p>
          )}
          <Button type="button" onClick={handleUpload} disabled={pending || !file}>
            {pending ? "Envoi…" : "Envoyer le visuel"}
          </Button>
        </CardContent>
      </Card>

      {/* Bibliothèque */}
      {assets.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <Images className="size-10 text-muted-foreground" aria-hidden />
            <p className="font-semibold text-foreground">Aucun visuel pour le moment</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Ajoutez votre première image ci-dessus, puis choisissez son album pour
              l'afficher dans la galerie publique.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {assets.map((asset) => {
            const cat = categories[asset.id] ?? null;
            const inGallery = cat !== null;
            return (
              <Card key={asset.id} className="overflow-hidden">
                <div className="relative aspect-[4/3] bg-surface-muted">
                  <Image
                    src={asset.url}
                    alt={asset.altText}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  />
                  {inGallery && (
                    <span className="absolute left-2 top-2 rounded-full bg-brand-gold-500 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-navy-900">
                      {ALBUM_LABELS[cat]}
                    </span>
                  )}
                </div>
                <CardContent className="space-y-2 p-3">
                  <p className="truncate text-sm font-medium text-foreground" title={asset.altText}>
                    {asset.altText}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatFileSize(asset.sizeBytes)} · {asset.uploadedByName}
                  </p>
                  <Select
                    value={cat ?? ""}
                    onChange={(e) => handleCategoryChange(asset.id, e.target.value)}
                    disabled={pending}
                    aria-label={`Album de ${asset.altText}`}
                    className={cn(inGallery && "border-brand-gold-500/60")}
                  >
                    <option value="">Hors galerie</option>
                    {GALLERY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{ALBUM_LABELS[c]}</option>
                    ))}
                  </Select>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
