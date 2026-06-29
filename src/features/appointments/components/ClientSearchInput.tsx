import { useState, useRef, useEffect } from 'react';
import { IconSearch, IconX, IconPlus } from '@tabler/icons-react';
import { useClientsStore } from '@/store/useClientsStore';
import { Avatar } from '@/components/ui';
import type { Client } from '@/types';

interface ClientSearchInputProps {
  selectedClientId: string;
  onSelect: (client: Client) => void;
  onClear: () => void;
  onCreateNew: (prefilledName?: string) => void;
}

/**
 * Buscador de clienta con autocompletado, sustituyendo el <select> nativo
 * que se volvía inmanejable con muchas clientas. Es la migración directa
 * de la feature ya implementada en la PWA (populateClientSelect / onClientSearch).
 */
export function ClientSearchInput({ selectedClientId, onSelect, onClear, onCreateNew }: ClientSearchInputProps) {
  const clients = useClientsStore((s) => s.clients);
  const selectedClient = useClientsStore((s) => s.getClient(selectedClientId));
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const filtered = query.trim()
    ? clients
        .filter((c) => c.name.toLowerCase().includes(query.toLowerCase()) || c.phone.includes(query))
        .sort((a, b) => a.name.localeCompare(b.name))
    : [...clients].sort((a, b) => a.name.localeCompare(b.name));

  if (selectedClient) {
    return (
      <div className="flex items-center gap-2.5 rounded-glam border-[1.5px] border-rose-mid bg-rose-dim px-3.5 py-2.5">
        <Avatar name={selectedClient.name} color={selectedClient.color} size="sm" variant="solid" />
        <span className="flex-1 text-[15px] font-semibold text-text">{selectedClient.name}</span>
        <button
          onClick={onClear}
          className="flex h-6.5 w-6.5 items-center justify-center rounded-full bg-rose-mid text-rose transition-colors hover:bg-rose hover:text-white"
          title="Cambiar clienta"
        >
          <IconX size={14} />
        </button>
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="relative">
      <div className="relative">
        <IconSearch size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-3" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setOpen(true)}
          placeholder="Buscar clienta..."
          autoComplete="off"
          className="w-full rounded-glam border-[1.5px] border-transparent bg-bg-3 py-3 pl-10 pr-3.5 text-[15px] text-text placeholder:text-text-3 focus:border-rose focus:bg-bg-2 focus:outline-none"
        />
      </div>

      {open && (
        <div className="absolute inset-x-0 top-[calc(100%+4px)] z-[500] max-h-56 overflow-y-auto rounded-glam border-[1.5px] border-border-2 bg-bg-2 shadow-glam-lg">
          {filtered.length === 0 ? (
            <>
              <div className="px-3.5 py-4 text-center text-[13px] text-text-3">
                Sin resultados para "<strong>{query}</strong>"
              </div>
              <button
                onClick={() => onCreateNew(query)}
                className="flex w-full items-center gap-2 border-t border-border px-3.5 py-2.5 text-[13px] font-semibold text-rose hover:bg-rose-dim"
              >
                <IconPlus size={15} /> Crear nueva clienta "{query}"
              </button>
            </>
          ) : (
            <>
              {filtered.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    onSelect(c);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 border-b border-border px-3.5 py-2.5 text-left transition-colors last:border-0 hover:bg-bg-3"
                >
                  <Avatar name={c.name} color={c.color} size="sm" variant="solid" />
                  <div>
                    <div className="text-[14px] font-semibold text-text">{c.name}</div>
                    {c.phone && <div className="text-[12px] text-text-3">{c.phone}</div>}
                  </div>
                </button>
              ))}
              <button
                onClick={() => onCreateNew()}
                className="flex w-full items-center gap-2 border-t border-border px-3.5 py-2.5 text-[13px] font-semibold text-rose hover:bg-rose-dim"
              >
                <IconPlus size={15} /> Nueva clienta
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
