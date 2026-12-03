"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ContentType } from "@prisma/client";
import type { ContentFormState } from "@/app/(dashboard)/contenus/actions";
import { FileDropzone, uploadMediaWithProgress } from "@/components/shared/file-dropzone";

type Props = {
  mode: "create" | "edit";
  action: (prev: ContentFormState, formData: FormData) => Promise<ContentFormState>;
  initial?: {
    id?: string;
    type?: ContentType;
    title?: string;
    category?: string | null;
    summary?: string | null;
    body?: string | null;
    expiresAt?: string | null;
    startsAt?: string | null;
    endsAt?: string | null;
    locationName?: string | null;
    locationAddress?: string | null;
    registrationEnabled?: boolean;
    capacity?: number | null;
    coverMediaId?: string | null;
  };
};

function toDateInput(d?: string | null) {
  return d ? new Date(d).toISOString().slice(0, 16) : "";
}

export function ContentForm({ mode, action, initial }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [type, setType] = useState<ContentType>(initial?.type ?? "ANNONCE");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    fd.set("type", type);

    startTransition(async () => {
      setError(null);
      setFieldErrors({});

      // Envoi du visuel via l'endpoint API (progression réelle) avant création.
      if (selectedFile) {
        setUploading(true);
        setUploadProgress(0);
        const up = await uploadMediaWithProgress(
          selectedFile,
          String(fd.get("altText") ?? ""),
          String(fd.get("copyrightNote") ?? ""),
          (progress) => setUploadProgress(progress.percent)
        );
        setUploading(false);
        if (up.status === "error") {
          setError(up.message ?? "Erreur d'envoi du visuel.");
          return;
        }
        if (up.mediaId) fd.set("coverMediaId", up.mediaId);
      }
      fd.delete("file");
      fd.delete("altText");
      fd.delete("copyrightNote");

      const res = await action({ status: "idle" }, fd);
      if (res.status === "error") {
        setError(res.message ?? "Erreur.");
        setFieldErrors(res.fieldErrors ?? {});
        return;
      }
      if (res.contentId) router.push(`/contenus/${res.contentId}`);
      else router.push("/contenus");
      router.refresh();
    });
  }

  const err = (name: string) =>
    fieldErrors[name]?.[0] ? <p className="text-xs text-danger">{fieldErrors[name][0]}</p> : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{mode === "create" ? "Nouveau contenu" : "Modifier le contenu"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-5">
          {mode === "edit" && initial?.id && (
            <input type="hidden" name="id" value={initial.id} />
          )}
          {initial?.coverMediaId && (
            <input type="hidden" name="coverMediaId" value={initial.coverMediaId} />
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="type">Type</Label>
              <select
                id="type"
                name="type"
                value={type}
                onChange={(e) => setType(e.target.value as ContentType)}
                className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="ANNONCE">Annonce</option>
                <option value="EVENEMENT">Événement</option>
                <option value="POSTER">Affiche</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="category">Catégorie (facultatif)</Label>
              <Input id="category" name="category" defaultValue={initial?.category ?? ""} placeholder="ex. Vie communautaire" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="title">Titre *</Label>
            <Input id="title" name="title" required defaultValue={initial?.title} />
            {err("title")}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="summary">Résumé</Label>
            <Textarea id="summary" name="summary" rows={2} defaultValue={initial?.summary ?? ""} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="body">Contenu</Label>
            <Textarea id="body" name="body" rows={8} defaultValue={initial?.body ?? ""} />
          </div>

          {type === "EVENEMENT" && (
            <fieldset className="grid gap-4 rounded-lg bg-surface-50 p-4 sm:grid-cols-2">
              <legend className="px-1 text-sm font-semibold text-brand-navy-900">
                Détails de l'événement
              </legend>
              <div className="space-y-1.5">
                <Label htmlFor="startsAt">Début *</Label>
                <Input id="startsAt" name="startsAt" type="datetime-local" defaultValue={toDateInput(initial?.startsAt)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="endsAt">Fin</Label>
                <Input id="endsAt" name="endsAt" type="datetime-local" defaultValue={toDateInput(initial?.endsAt)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="locationName">Lieu</Label>
                <Input id="locationName" name="locationName" defaultValue={initial?.locationName ?? ""} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="locationAddress">Adresse</Label>
                <Input id="locationAddress" name="locationAddress" defaultValue={initial?.locationAddress ?? ""} />
              </div>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input
                  type="checkbox"
                  name="registrationEnabled"
                  value="on"
                  defaultChecked={initial?.registrationEnabled}
                  className="h-4 w-4"
                />
                Inscription ouverte
              </label>
              <div className="space-y-1.5">
                <Label htmlFor="capacity">Capacité (places, facultatif)</Label>
                <Input
                  id="capacity"
                  name="capacity"
                  type="number"
                  min={1}
                  defaultValue={initial?.capacity ?? ""}
                  placeholder="Illimité si vide"
                />
              </div>
            </fieldset>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="expiresAt">Date d'expiration (facultatif)</Label>
            <Input id="expiresAt" name="expiresAt" type="datetime-local" defaultValue={toDateInput(initial?.expiresAt)} />
            <p className="text-xs text-ink-secondary">
              Passé ce délai, le contenu est archivé automatiquement côté public.
            </p>
          </div>

          <fieldset className="grid gap-4 rounded-2xl border border-border bg-surface-subtle/60 p-4 sm:grid-cols-2">
            <legend className="px-2 text-sm font-semibold text-foreground">
              Visuel (facultatif)
            </legend>
            <div className="space-y-3 sm:col-span-2">
              <FileDropzone
                file={selectedFile}
                onFileChange={setSelectedFile}
                onError={(message) => setError(message || null)}
                disabled={pending || uploading}
              />
              {uploading && (
                <div className="space-y-2" aria-live="polite">
                  <div
                    className="h-2 overflow-hidden rounded-full bg-surface-muted"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={uploadProgress ?? 0}
                    aria-label="Progression de l'envoi du visuel"
                  >
                    <div
                      className="h-full rounded-full bg-gold-gradient transition-[width] duration-200"
                      style={{ width: `${uploadProgress ?? 0}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Envoi du visuel… {uploadProgress != null ? `${uploadProgress} %` : "en cours"}
                  </p>
                </div>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="altText">Texte alternatif *</Label>
              <Input id="altText" name="altText" placeholder="Décrivez l'image pour l'accessibilité" disabled={pending || uploading} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="copyrightNote">Droits d'usage</Label>
              <Input id="copyrightNote" name="copyrightNote" placeholder="ex. Photo commune autorisée" disabled={pending || uploading} />
            </div>
          </fieldset>

          {error && (
            <p className="rounded-lg bg-danger/10 px-4 py-2 text-sm text-danger" role="alert">
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <Button type="submit" disabled={pending}>
              {pending ? "Enregistrement…" : mode === "create" ? "Créer le brouillon" : "Enregistrer"}
            </Button>
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Annuler
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
