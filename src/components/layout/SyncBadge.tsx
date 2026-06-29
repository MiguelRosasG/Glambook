import { IconCloudOff, IconLoader2, IconAlertCircle, IconCloudUpload } from '@tabler/icons-react';
import type { ReactNode } from 'react';
import { useSyncStore } from '@/store/useSyncStore';

interface BadgeConfig {
  icon: ReactNode;
  color: string;
  label: string;
}

const BADGE: Record<'syncing' | 'offline' | 'error' | 'pending', BadgeConfig> = {
  syncing: { icon: <IconLoader2 size={17} className="animate-spin" />, color: 'text-blue', label: 'Sincronizando…' },
  offline: { icon: <IconCloudOff size={17} />, color: 'text-text-3', label: 'Sin conexión' },
  error: { icon: <IconAlertCircle size={17} />, color: 'text-amber', label: 'Error de sincronización' },
  pending: { icon: <IconCloudUpload size={17} />, color: 'text-amber', label: 'Cambios sin subir a la nube' },
};

/**
 * Badge de sincronización "inteligente" en el header: NO aparece cuando todo
 * está al día (idle/ok sin pendientes), solo se muestra cuando hay algo que
 * comunicar (sincronizando, sin conexión, error, o cambios en cola). Si la
 * causa es reintentable, al tocarlo lanza una sincronización completa.
 */
export function SyncBadge() {
  const status = useSyncStore((s) => s.status);
  const pendingCount = useSyncStore((s) => s.pendingCount);
  const runFullSync = useSyncStore((s) => s.runFullSync);

  const hasPending = pendingCount > 0;
  if (status !== 'syncing' && status !== 'offline' && status !== 'error' && !hasPending) {
    return null;
  }

  const key = status === 'syncing' || status === 'offline' || status === 'error' ? status : 'pending';
  const cfg = BADGE[key];
  const title = `${cfg.label}${hasPending ? ` — ${pendingCount} pendiente${pendingCount !== 1 ? 's' : ''}` : ''}`;
  const canRetry = status !== 'syncing' && status !== 'offline';

  return (
    <button
      onClick={() => canRetry && void runFullSync()}
      disabled={!canRetry}
      title={title}
      aria-label={title}
      className={['flex h-9 items-center gap-1 rounded-full px-2 transition-colors hover:bg-bg-3', cfg.color].join(' ')}
    >
      {cfg.icon}
      {hasPending && <span className="text-[11px] font-bold">{pendingCount}</span>}
    </button>
  );
}
