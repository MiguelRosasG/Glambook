import { IconCalendarPlus, IconLock, IconChevronRight } from '@tabler/icons-react';
import { BottomSheet } from '@/components/ui';

interface AddChoiceSheetProps {
  open: boolean;
  onClose: () => void;
  onChooseAppointment: () => void;
  onChooseBlock: () => void;
}

/**
 * Hoja que aparece al tocar un hueco libre (o el botón Añadir) para elegir
 * entre crear una cita o bloquear el tiempo.
 */
export function AddChoiceSheet({ open, onClose, onChooseAppointment, onChooseBlock }: AddChoiceSheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Añadir">
      <div className="flex flex-col gap-2 p-1">
        <ChoiceRow
          icon={<IconCalendarPlus size={20} />}
          iconClass="bg-rose-dim text-rose"
          title="Nueva cita"
          subtitle="Con clienta y servicio"
          onClick={onChooseAppointment}
        />
        <ChoiceRow
          icon={<IconLock size={20} />}
          iconClass="bg-bg-4 text-text-2"
          title="Bloquear hueco"
          subtitle="Comida, recados, médico..."
          onClick={onChooseBlock}
        />
      </div>
    </BottomSheet>
  );
}

function ChoiceRow({
  icon,
  iconClass,
  title,
  subtitle,
  onClick,
}: {
  icon: React.ReactNode;
  iconClass: string;
  title: string;
  subtitle: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-3 rounded-glam border border-border bg-bg-2 p-3 text-left transition-colors active:bg-bg-3"
    >
      <div className={['flex h-11 w-11 shrink-0 items-center justify-center rounded-glam', iconClass].join(' ')}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-bold text-text">{title}</div>
        <div className="mt-0.5 truncate text-[12px] text-text-3">{subtitle}</div>
      </div>
      <IconChevronRight size={18} className="shrink-0 text-text-3" />
    </button>
  );
}
