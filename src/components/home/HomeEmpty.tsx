"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { EmptyState, Button } from "@/components/ui";
import { RegistrarSheet } from "./RegistrarSheet";
import { HomeHeader } from "./HomeHeader";

/**
 * Inicio sin mascotas: una sola acción fuerte.
 *
 * Usa la misma cabecera que el Inicio con mascotas para que el acceso a la
 * cuenta (cerrar sesión, eliminar cuenta) exista desde el primer momento:
 * antes esta pantalla montaba un PageHeader sin acciones y un usuario recién
 * registrado se quedaba sin forma de llegar a sus ajustes.
 */
export function HomeEmpty({ userName, userAvatarUrl }: { userName: string; userAvatarUrl: string | null }) {
  const router = useRouter();
  const params = useSearchParams();
  return (
    <div className="flex min-h-dvh flex-col">
      <HomeHeader userName={userName} userAvatarUrl={userAvatarUrl} />
      <div className="flex flex-1 items-center justify-center px-4">
        <EmptyState
          title="Aún no tienes mascotas"
          description="Con su especie, nacimiento y peso armamos su plan de vacunas y cuidados en un minuto."
          action={
            <Button full size="lg" onClick={() => router.push("/mascotas/nueva")}>
              Añadir mi primera mascota
            </Button>
          }
          secondary={
            <Link href="/join" className="inline-flex min-h-11 items-center">
              Tengo un código de invitación
            </Link>
          }
        />
      </div>
      <RegistrarSheet open={params.get("registrar") === "1"} onClose={() => router.replace("/home")} petId={null} />
    </div>
  );
}
