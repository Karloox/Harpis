"use client";

import { useState } from "react";
import { ActionForm } from "@/components/shell/action-form";
import { Avatar } from "@/components/shell/avatar";
import { saveProfile } from "../actions";
import { toPng } from "../image";

export function ProfileForm({ name, avatarUrl }: { name: string; avatarUrl: string | null }) {
  const [photo, setPhoto] = useState<string | null>(null); // null = unchanged
  const [error, setError] = useState("");
  const shown = photo ?? avatarUrl;

  async function pick(file?: File) {
    if (!file) return;
    setError("");
    try {
      setPhoto(await toPng(file, 128));
    } catch {
      setError("Não foi possível ler a imagem. Tente outro arquivo.");
    }
  }

  return (
    <ActionForm action={saveProfile} className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <Avatar name={name} url={shown} size={40} />
        <div>
          <label className="label" htmlFor="foto">Foto</label>
          <input id="foto" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => pick(e.target.files?.[0])} />
        </div>
        {shown && <button type="button" className="btn-ghost" onClick={() => setPhoto("")}>Remover foto</button>}
      </div>
      {error && <p role="alert" className="error">⚠ {error}</p>}
      {photo !== null && <input type="hidden" name="avatar_url" value={photo} />}
      <div>
        <label className="label" htmlFor="nome">Nome</label>
        <input id="nome" name="full_name" className="input" required minLength={2} maxLength={60} defaultValue={name} />
      </div>
      <button className="btn-primary">Salvar perfil</button>
    </ActionForm>
  );
}
