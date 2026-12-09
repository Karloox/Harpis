"use client";

import { useState } from "react";
import { ActionForm } from "@/components/shell/action-form";
import { saveIdentity } from "../actions";
import { toPng } from "../image";
import { contrastOnWhite } from "../utils";

const COLORS = [
  ["#1F4E79", "Azul Harpis"], ["#1D4ED8", "Azul"], ["#0F766E", "Verde-azulado"], ["#15803D", "Verde"],
  ["#B45309", "Âmbar"], ["#B91C1C", "Vermelho"], ["#6D28D9", "Roxo"], ["#334155", "Grafite"],
];

export function IdentityForm({ name: savedName, color: savedColor, logo: savedLogo, owner }: {
  name: string;
  color: string;
  logo: string | null;
  owner: boolean;
}) {
  const [name, setName] = useState(savedName);
  const [color, setColor] = useState(savedColor);
  const [logo, setLogo] = useState<string | null>(null); // null = unchanged
  const [logoError, setLogoError] = useState("");
  const shown = logo ?? savedLogo;
  const valid = /^#[0-9A-Fa-f]{6}$/.test(color);

  async function pick(file?: File) {
    if (!file) return;
    setLogoError("");
    if (!["image/png", "image/svg+xml"].includes(file.type) || file.size > 1_048_576) {
      return setLogoError("Escolha um PNG ou SVG de até 1 MB");
    }
    try {
      setLogo(await toPng(file, 480));
    } catch {
      setLogoError("Não foi possível ler a imagem. Tente outro arquivo.");
    }
  }

  return (
    <ActionForm action={saveIdentity} className="space-y-4">
      <fieldset disabled={!owner} className="space-y-4">
        <div>
          <label className="label" htmlFor="nome">Nome da empresa</label>
          <input id="nome" name="name" className="input" required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="logo">Logo (PNG ou SVG, até 1 MB)</label>
          <input id="logo" type="file" accept="image/png,image/svg+xml" onChange={(e) => pick(e.target.files?.[0])} />
          {logoError && <p role="alert" className="error">⚠ {logoError}</p>}
          {logo !== null && <input type="hidden" name="logo_url" value={logo} />}
          {shown && <button type="button" className="btn-ghost" onClick={() => setLogo("")}>Remover logo</button>}
        </div>
        <div>
          <span className="label" id="cores">Cor principal dos documentos</span>
          <div role="group" aria-labelledby="cores" className="mb-2 flex flex-wrap gap-2">
            {COLORS.map(([hex, label]) => (
              <button key={hex} type="button" title={label} aria-label={label} aria-pressed={color.toUpperCase() === hex}
                onClick={() => setColor(hex)} style={{ background: hex }}
                className="size-8 cursor-pointer rounded-md text-white disabled:cursor-not-allowed">
                {color.toUpperCase() === hex ? "✓" : ""}
              </button>
            ))}
          </div>
          <label className="label" htmlFor="hex">Código hexadecimal</label>
          <input id="hex" name="brand_color" className="input !w-32" required pattern="#[0-9A-Fa-f]{6}" maxLength={7}
            value={color} onChange={(e) => setColor(e.target.value)} />
          {valid && contrastOnWhite(color) < 4.5 && (
            <p role="status" className="mt-1 text-xs text-warning">⚠ Essa cor pode ficar difícil de ler nos títulos do PDF</p>
          )}
        </div>
      </fieldset>

      <figure>
        <figcaption className="label">Prévia do cabeçalho de documento</figcaption>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL */}
            {shown && <img src={shown} alt="Logo" className="h-8 max-w-32 object-contain" />}
            <strong className="uppercase">{name}</strong>
          </div>
          <p className="text-xl font-semibold" style={{ color: valid ? color : undefined }}>Título do documento</p>
          <p className="text-xs text-subtle">Projeto: Exemplo · Autor: Você · Versão 1.0</p>
        </div>
      </figure>
      {owner && <button className="btn-primary">Salvar identidade</button>}
    </ActionForm>
  );
}
