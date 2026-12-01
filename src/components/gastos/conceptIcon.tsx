import { PawPrint, type LucideIcon } from "lucide-react";
import {
  PetActivity,
  PetBath,
  PetDaycare,
  PetFood,
  PetGrooming,
  PetHealth,
  PetMedication,
  PetShop,
  PetTraining,
  PetVaccine,
  PetWalk,
} from "@/components/icons/pet";

/** Palabra clave (sin tildes, minúsculas) → ícono de mascota. Conceptos propios caen en la huella. */
const MATCHERS: [RegExp, LucideIcon][] = [
  [/comida|alimento|concentrado|snack|premio/, PetFood],
  [/bano|peluqueria|corte|grooming/, PetBath],
  [/estetica|cepill/, PetGrooming],
  [/juguete|juego/, PetActivity],
  [/veterinari|consulta|vacuna|clinica/, PetVaccine],
  [/medicament|medicina|farmacia/, PetMedication],
  [/salud|antipulgas|desparasit/, PetHealth],
  [/entrenamiento|adiestra|clase/, PetTraining],
  [/paseo|paseador/, PetWalk],
  [/guarderia|hotel|cuidador/, PetDaycare],
  [/accesorio|ropa|cama|tienda/, PetShop],
];

function normalize(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function conceptIcon(concepto: string): LucideIcon {
  const n = normalize(concepto);
  return MATCHERS.find(([re]) => re.test(n))?.[1] ?? PawPrint;
}

export function ConceptIcon({ concepto, size = 18 }: { concepto: string; size?: number }) {
  const Icon = conceptIcon(concepto);
  return <Icon size={size} aria-hidden="true" />;
}
