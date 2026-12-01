"use client";
import { useState, useMemo, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { Plus, Wallet } from "lucide-react";
import { useStore } from "@/store";
import { useActivePet } from "@/hooks/useActivePet";
import { formatCurrency, formatDate, getMonthKey } from "@/lib/utils";
import { fadeUp, stagger } from "@/lib/motion";
import { Button, Card, Divider, EmptyState, InfoCell, PageHeader, Row, SectionTitle, SegmentedControl, showToast } from "@/components/ui";
import { GastoForm } from "./GastoForm";
import { GastosChart } from "./GastosChart";
import { GastosHero } from "./GastosHero";
import { ConceptBreakdown } from "./ConceptBreakdown";
import { ConceptIcon } from "./conceptIcon";
import { chartWindow, conceptSeries, monthByConcept, monthlyAverage } from "./stats";
import { GastosSkeleton } from "./GastosSkeleton";
import { MonthDetail } from "./MonthDetail";

/** Rango del gráfico, en meses */
type Rango = "3" | "6" | "12";
const RANGOS: { value: Rango; label: string }[] = [
  { value: "3", label: "3 meses" },
  { value: "6", label: "6 meses" },
  { value: "12", label: "1 año" },
];

export function GastosModule() {
  const { gastos, selectedPetId, fetchGastos, loadingExpenses } = useStore();
  const { pet } = useActivePet();
  const params = useSearchParams();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [showForm, setShowForm] = useState(() => params.get("nuevo") === "1");
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [rango, setRango] = useState<Rango>("6");
  const [error, setError] = useState(false);

  const fetchData = useCallback(async () => {
    if (!selectedPetId) return;
    setError(false);
    try {
      await fetchGastos();
    } catch {
      setError(true);
      showToast("No pudimos cargar los gastos", () => void fetchData(), "error");
    }
  }, [selectedPetId, fetchGastos]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const petGastos = useMemo(() => gastos.filter((g) => g.petId === selectedPetId), [gastos, selectedPetId]);

  const stats = useMemo(() => {
    const months = chartWindow(petGastos, Number(rango));
    const current = months[months.length - 1];
    const peak = months.reduce((a, b) => (b.total > a.total ? b : a), months[0]);
    const inWindow = new Set(months.map((m) => m.month));
    const windowGastos = petGastos.filter((g) => inWindow.has(getMonthKey(g.fecha)));
    // Series fijas por concepto (color por posición) y su reparto por mes
    const series = conceptSeries(windowGastos);
    return {
      series: series.rows,
      perMonth: monthByConcept(windowGastos, series.keyOf),
      months,
      current,
      peak,
      // Promedio de los meses anteriores (para comparar el actual) y de toda la ventana
      prevAverage: monthlyAverage(months, current.month),
      average: monthlyAverage(months),
      total: petGastos.reduce((s, g) => s + g.monto, 0),
      count: petGastos.length,
    };
  }, [petGastos, rango]);

  const recentGastos = useMemo(() => [...petGastos].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 5), [petGastos]);

  function closeForm() {
    setShowForm(false);
    if (params.get("nuevo")) router.replace("/gastos");
  }

  if (loadingExpenses && petGastos.length === 0 && !error) return <GastosSkeleton />;

  return (
    <motion.div
      className="flex flex-col gap-4 pb-6"
      variants={reduce ? undefined : stagger()}
      initial={reduce ? false : "hidden"}
      animate="show"
    >
      <PageHeader
        title="Gastos"
        eyebrow={pet?.name ?? "Mascota"}
        back
        actions={
          petGastos.length > 0 ? (
            <Button size="icon" variant="secondary" onClick={() => setShowForm(true)} aria-label="Nuevo gasto">
              <Plus size={20} />
            </Button>
          ) : undefined
        }
      />

      {error && petGastos.length === 0 ? (
        <div className="px-4">
          <EmptyState
            icon={<Wallet size={24} />}
            title="No pudimos cargar los gastos"
            description="Revisa tu conexión e inténtalo otra vez."
            action={<Button full onClick={() => void fetchData()}>Reintentar</Button>}
          />
        </div>
      ) : petGastos.length === 0 ? (
        <div className="px-4">
          <Card>
            <EmptyState
              compact
              icon={<Wallet size={24} />}
              title="Sin gastos aún"
              description={`Registra el primer gasto de ${pet?.name ?? "tu mascota"} para ver resúmenes y gráficos.`}
              action={
                <Button full leading={<Plus size={18} />} onClick={() => setShowForm(true)}>
                  Agregar gasto
                </Button>
              }
            />
          </Card>
        </div>
      ) : (
        <>
          <motion.section className="flex flex-col gap-2 px-4" variants={fadeUp} aria-label="Resumen">
            <GastosHero petName={pet?.name ?? "tu mascota"} current={stats.current} peak={stats.peak} average={stats.prevAverage} series={stats.series} perMonth={stats.perMonth} />
            <div className="grid grid-cols-3 gap-2">
              <InfoCell label="Promedio" value={<span className="tabular-nums">{formatCurrency(stats.average)}</span>} />
              <InfoCell label="Histórico" value={<span className="tabular-nums">{formatCurrency(stats.total)}</span>} />
              <InfoCell label="Registros" value={<span className="tabular-nums">{stats.count}</span>} />
            </div>
          </motion.section>

          <motion.section className="flex flex-col gap-3 px-4" variants={fadeUp}>
            <SectionTitle>Evolución</SectionTitle>
            <Card className="flex flex-col gap-4">
              <SegmentedControl
                ariaLabel="Rango del gráfico"
                size="sm"
                options={RANGOS}
                value={rango}
                onChange={(v) => {
                  setRango(v);
                  setSelectedMonth(null);
                }}
              />
              <GastosChart
                series={stats.series}
                perMonth={stats.perMonth}
                months={stats.months}
                selectedMonth={selectedMonth}
                onMonthClick={(m) => setSelectedMonth(m === selectedMonth ? null : m)}
              />
            </Card>
          </motion.section>

          {selectedMonth && (
            <motion.section className="px-4" variants={fadeUp}>
              <MonthDetail month={selectedMonth} onClose={() => setSelectedMonth(null)} />
            </motion.section>
          )}

          {!selectedMonth && stats.series.length > 0 && (
            <motion.section className="flex flex-col gap-3 px-4" variants={fadeUp}>
              <SectionTitle>En qué se va</SectionTitle>
              <Card>
                <ConceptBreakdown rows={stats.series} />
              </Card>
            </motion.section>
          )}

          {!selectedMonth && recentGastos.length > 0 && (
            <motion.section className="flex flex-col gap-3 px-4" variants={fadeUp}>
              <SectionTitle>Recientes</SectionTitle>
              <Card padded={false} className="overflow-hidden">
                {recentGastos.map((g, i) => (
                  <div key={g.id}>
                    {i > 0 && <Divider className="ml-18 mr-0" />}
                    <Row
                      icon={<ConceptIcon concepto={g.concepto} size={20} />}
                      iconTone="primary"
                      title={g.concepto}
                      subtitle={`${formatDate(g.fecha)} · ${g.quien}`}
                      trailing={<span className="text-body font-semibold tabular-nums text-text">{formatCurrency(g.monto)}</span>}
                    />
                  </div>
                ))}
              </Card>
            </motion.section>
          )}

          <motion.div className="px-4" variants={fadeUp}>
            <Button full size="lg" leading={<Plus size={18} />} onClick={() => setShowForm(true)}>
              Nuevo gasto
            </Button>
          </motion.div>
        </>
      )}

      {showForm && <GastoForm open onClose={closeForm} />}
    </motion.div>
  );
}
