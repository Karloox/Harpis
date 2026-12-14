"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Modal } from "@/components/modal";
import { ActionForm } from "@/components/shell/action-form";
import { invite } from "../actions";

export function InviteButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn-primary" onClick={() => setOpen(true)}><Plus size={16} aria-hidden /> Convidar pessoas</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Convidar pessoas">
        <ActionForm action={invite} className="space-y-3">
          <div>
            <label className="label" htmlFor="emails">E-mails, separados por vírgula</label>
            <textarea id="emails" name="emails" className="input" rows={3} required />
          </div>
          <div>
            <label className="label" htmlFor="papel">Papel</label>
            <select id="papel" name="role" className="input">
              <option value="member">Membro</option>
              <option value="owner">Dono</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Fechar</button>
            <button className="btn-primary">Criar convites</button>
          </div>
        </ActionForm>
      </Modal>
    </>
  );
}
