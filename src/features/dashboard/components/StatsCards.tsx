import { IconCalendarEvent, IconCalendarWeek } from '@tabler/icons-react';
import type { ReactNode } from 'react';
import { useDashboardData } from '../hooks/useDashboardData';

interface StatItem {
  label: string;
  value: string | number;
  icon: ReactNode;
  iconBg: string;
}

/** Tarjetas de estadísticas rápidas: citas hoy y citas esta semana. */
export function StatsCards() {
  const { todayCount, weekCount } = useDashboardData();

  const items: StatItem[] = [
    {
      label: 'Citas hoy',
      value: todayCount,
      icon: <IconCalendarEvent size={18} />,
      iconBg: 'bg-rose-dim text-rose',
    },
    {
      label: 'Esta semana',
      value: weekCount,
      icon: <IconCalendarWeek size={18} />,
      iconBg: 'bg-gold-dim text-gold',
    },
  ];

  // Dos piezas del bento (las coloca DashboardView dentro de la rejilla, una por
  // columna). Devuelve un fragmento para integrarse en la rejilla del padre.
  return (
    <>
      {items.map((item) => (
        <div key={item.label} className="h-full rounded-glam-lg border border-border bg-bg-2 p-3.5 shadow-glam">
          <div className={['mb-2 flex h-8 w-8 items-center justify-center rounded-[9px]', item.iconBg].join(' ')}>
            {item.icon}
          </div>
          <div className="font-display text-[22px] font-bold leading-none text-text">{item.value}</div>
          <div className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-text-3">{item.label}</div>
        </div>
      ))}
    </>
  );
}
