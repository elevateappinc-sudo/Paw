"use client";
import { useEffect, useState } from "react";
import { Flag, Ban } from "lucide-react";
import { Button, Sheet, Textarea, showToast } from "@/components/ui";
import { useAuthContext } from "@/contexts/AuthContext";
import { isMissingSchema } from "@/lib/api/schemaErrors";
import { REPORT_REASONS, blockUser, reportContent, type ReportReason, type ReportableType } from "@/lib/api/moderation";

export interface ReportTarget {
  contentType: ReportableType;
  contentId: string;
  /** Autor del contenido. Si falta, no se ofrece bloquear. */
  authorId?: string | null;
  /** Para el subtítulo: "la alerta de Luna", "este avistamiento". */
  label?: string;
}

export function ReportSheet({ target, onClose, onDone }: { target: ReportTarget | null; onClose: () => void; onDone?: () => void }) {
  const { user } = useAuthContext();
  const [reason, setReason] = useState<ReportReason>("inapropiado");
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [blocking, setBlocking] = useState(false);

  useEffect(() => {
    if (target) {
      setReason("inapropiado");
      setDetails("");
    }
  }, [target]);

  const canBlock = !!target?.authorId && !!user && target.authorId !== user.id;

  async function submit() {
    if (!target || !user) return;
    setSending(true);
    try {
      await reportContent({
        reporter_id: user.id,
        content_type: target.contentType,
        content_id: target.contentId,
        reason,
        details,
      });
      showToast("Gracias. Revisaremos esta denuncia en menos de 24 horas.", undefined, "success");
      onDone?.();
      onClose();
    } catch (e) {
      showToast(
        isMissingSchema(e) ? "Las denuncias aún no están disponibles" : "No pudimos enviar la denuncia",
        () => void submit(),
        "error",
      );
    } finally {
      setSending(false);
    }
  }

  async function block() {
    if (!target?.authorId || !user) return;
    setBlocking(true);
    try {
      await blockUser(user.id, target.authorId);
      showToast("Usuario bloqueado. No volverás a ver su contenido.", undefined, "success");
      onDone?.();
      onClose();
    } catch (e) {
      showToast(
        isMissingSchema(e) ? "El bloqueo aún no está disponible" : "No pudimos bloquear a este usuario",
        () => void block(),
        "error",
      );
    } finally {
      setBlocking(false);
    }
  }

  return (
    <Sheet
      open={!!target}
      onClose={onClose}
      title="Denunciar contenido"
      subtitle={target?.label ? `Cuéntanos qué pasa con ${target.label}` : "Cuéntanos qué pasa con este contenido"}
      footer={
        <div className="flex flex-col gap-2">
          <Button full size="lg" onClick={submit} loading={sending} disabled={blocking}>
            Enviar denuncia
          </Button>
          {canBlock && (
            <Button full size="lg" variant="ghost" onClick={block} loading={blocking} disabled={sending}>
              <Ban className="h-4 w-4" aria-hidden="true" />
              Bloquear a este usuario
            </Button>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-label text-text-muted">Motivo</legend>
          {REPORT_REASONS.map((r) => (
            <label
              key={r.value}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-border px-3 py-2 transition-colors duration-200 hover:bg-surface-2 has-[:checked]:border-primary has-[:checked]:bg-surface-2"
            >
              <input
                type="radio"
                name="report-reason"
                value={r.value}
                checked={reason === r.value}
                onChange={() => setReason(r.value)}
                className="h-4 w-4 accent-primary"
              />
              <span className="text-body text-text">{r.label}</span>
            </label>
          ))}
        </fieldset>

        <Textarea
          label="Detalles (opcional)"
          placeholder="Ej.: la foto no corresponde a una mascota"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
        />

        <p className="flex items-start gap-2 text-caption text-text-muted">
          <Flag className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Revisamos cada denuncia en menos de 24 horas y retiramos el contenido que incumpla nuestras normas.
        </p>
      </div>
    </Sheet>
  );
}
