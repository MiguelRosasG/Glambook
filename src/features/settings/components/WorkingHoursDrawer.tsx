import { Drawer } from '@/components/ui';
import { WorkingHoursEditor } from './WorkingHoursEditor';

interface WorkingHoursDrawerProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Drawer con el editor de horarios laborales. El editor guarda cada cambio
 * al instante (updateConfig), por eso no necesita un botón de "Guardar".
 */
export function WorkingHoursDrawer({ open, onClose }: WorkingHoursDrawerProps) {
  return (
    <Drawer open={open} onClose={onClose} title="Horarios de trabajo">
      <WorkingHoursEditor />
    </Drawer>
  );
}
