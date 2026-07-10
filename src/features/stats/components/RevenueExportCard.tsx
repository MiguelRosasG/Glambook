import { useMemo, useState } from 'react';
import { IconFileSpreadsheet } from '@tabler/icons-react';
import { SelectMenu } from '@/components/ui';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useClientsStore } from '@/store/useClientsStore';
import { useServicesStore } from '@/store/useServicesStore';
import { useEmployeesStore } from '@/store/useEmployeesStore';
import { useConfigStore } from '@/store/useConfigStore';
import { toast } from '@/store/useToastStore';
import { lastQuarters, exportQuarterRevenue } from '../services/revenueExport';

/**
 * Tarjeta "Para tu gestoría": exporta a CSV las citas completadas de un
 * trimestre (fecha, clienta, servicio, importe + total), listo para mandar
 * al gestor para la declaración trimestral.
 */
export function RevenueExportCard() {
  const appointments = useAppointmentsStore((s) => s.appointments);
  const clients = useClientsStore((s) => s.clients);
  const services = useServicesStore((s) => s.services);
  const employees = useEmployeesStore((s) => s.employees);
  const currency = useConfigStore((s) => s.config.currency);

  const quarters = useMemo(() => lastQuarters(8), []);
  const [quarterKey, setQuarterKey] = useState(quarters[0].key);
  const [busy, setBusy] = useState(false);

  async function handleExport() {
    if (busy) return;
    const quarter = quarters.find((q) => q.key === quarterKey);
    if (!quarter) return;
    setBusy(true);
    try {
      const count = await exportQuarterRevenue({ quarter, appointments, clients, services, employees, currency });
      if (count === 0) toast('Ese trimestre no tiene citas completadas', 'info');
      else toast(`Ingresos de ${quarter.label.split(' (')[0]} exportados 📄`, 'success');
    } catch (e) {
      console.warn('[RevenueExportCard] Error exportando ingresos:', e);
      toast('No se pudo generar el archivo. Inténtalo de nuevo.', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-glam-lg border border-green/25 bg-gradient-to-br from-green-dim to-green-dim/40 p-4 shadow-glam">
      <div className="mb-1 flex items-center gap-2">
        <IconFileSpreadsheet size={17} className="text-green" />
        <h3 className="text-[13px] font-bold text-green">Para tu gestoría</h3>
      </div>
      <p className="mb-3 text-[12px] text-text-2">
        Descarga los ingresos de un trimestre en CSV (fecha, clienta, servicio e importe, con el
        total), listo para enviar a tu gestor.
      </p>
      <div className="flex items-end gap-2.5 [&>div]:mb-0 [&>div]:flex-1">
        <SelectMenu
          label="Trimestre"
          value={quarterKey}
          onChange={setQuarterKey}
          options={quarters.map((q) => ({ value: q.key, label: q.label }))}
        />
        <button
          onClick={handleExport}
          disabled={busy}
          className="shrink-0 rounded-glam px-5 py-2.5 text-[14px] font-bold text-white shadow-glam transition active:brightness-95 disabled:opacity-50"
          style={{ backgroundImage: 'linear-gradient(135deg, #4e9478, #6cb595)' }}
        >
          {busy ? '…' : 'Descargar'}
        </button>
      </div>
    </div>
  );
}
