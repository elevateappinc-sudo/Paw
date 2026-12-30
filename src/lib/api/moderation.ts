import { createClient } from "@/lib/supabase/client";

export type ReportableType = "lost_pet_alert" | "lost_pet_sighting";

export type ReportReason = "spam" | "ofensivo" | "falso" | "inapropiado" | "otro";

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: "inapropiado", label: "Contenido inapropiado" },
  { value: "ofensivo", label: "Lenguaje ofensivo o acoso" },
  { value: "falso", label: "Información falsa o engañosa" },
  { value: "spam", label: "Spam o publicidad" },
  { value: "otro", label: "Otro motivo" },
];

/** Denuncia un contenido. Si ya lo habías denunciado, no vuelve a registrarlo. */
export async function reportContent(input: {
  reporter_id: string;
  content_type: ReportableType;
  content_id: string;
  reason: ReportReason;
  details?: string;
}): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("content_reports").upsert(
    {
      reporter_id: input.reporter_id,
      content_type: input.content_type,
      content_id: input.content_id,
      reason: input.reason,
      details: input.details?.trim() || null,
    },
    { onConflict: "reporter_id,content_type,content_id" },
  );
  if (error) throw error;
}

/** Bloquea a un usuario. Deja de verse su contenido. */
export async function blockUser(blockerId: string, blockedId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("user_blocks")
    .upsert({ blocker_id: blockerId, blocked_id: blockedId }, { onConflict: "blocker_id,blocked_id" });
  if (error) throw error;
}

export async function unblockUser(blockerId: string, blockedId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("user_blocks").delete().eq("blocker_id", blockerId).eq("blocked_id", blockedId);
  if (error) throw error;
}

/** Ids de los usuarios que este usuario tiene bloqueados. */
export async function fetchBlockedIds(blockerId: string): Promise<string[]> {
  const supabase = createClient();
  const { data, error } = await supabase.from("user_blocks").select("blocked_id").eq("blocker_id", blockerId);
  if (error) throw error;
  return ((data ?? []) as { blocked_id: string }[]).map((r) => r.blocked_id);
}
