import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconSearch, IconPlus } from '@tabler/icons-react';
import { useClientsList, type ClientSortBy } from '../hooks/useClientsList';
import { ClientListItemRow } from '../components/ClientListItem';
import { ClientsTable } from '../components/ClientsTable';
import { ClientFormDrawer } from '../components/ClientFormDrawer';
import { SegmentFilterChips } from '../components/SegmentFilterChips';
import { EmptyState, SelectMenu } from '@/components/ui';
import { PageHeader } from '@/components/layout';
import { useIsDesktop } from '@/hooks';

const SORT_LABELS: Record<ClientSortBy, string> = {
  name: 'A-Z',
  last_visit: 'Última visita',
  spent: 'Total gastado',
  count: 'Nº de citas',
};

/** Vista de listado de clientes: búsqueda, ordenación y acceso a la ficha de cada uno. */
export default function ClientsView() {
  const { items, segmentCounts, search, setSearch, sortBy, setSortBy, segmentFilter, setSegmentFilter } = useClientsList();
  const [formOpen, setFormOpen] = useState(false);
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();

  const searchInput = (
    <div className="relative px-5">
      <IconSearch size={17} className="absolute left-8 top-1/2 -translate-y-1/2 text-text-3" />
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Buscar por nombre o teléfono..."
        className="w-full rounded-glam border-[1.5px] border-transparent bg-bg-3 py-2.5 pl-10 pr-3.5 text-[14px] text-text placeholder:text-text-3 focus:border-rose focus:bg-bg-2 focus:outline-none"
      />
    </div>
  );

  const empty = (
    <EmptyState icon={<IconSearch size={32} />} title="Sin clientes" description="Añade tu primer cliente" />
  );

  if (isDesktop) {
    return (
      <div className="flex flex-col gap-4 pb-6 pt-4">
        <PageHeader
          title="Clientes"
          subtitle={`${items.length} clienta${items.length !== 1 ? 's' : ''}`}
          actions={
            <button
              onClick={() => setFormOpen(true)}
              className="flex items-center gap-1.5 rounded-glam bg-accent-grad px-3.5 py-2 text-[13px] font-bold text-white transition-opacity hover:opacity-90"
            >
              <IconPlus size={15} /> Nuevo cliente
            </button>
          }
        />
        {searchInput}
        <SegmentFilterChips value={segmentFilter} counts={segmentCounts} onChange={setSegmentFilter} />
        {items.length === 0 ? (
          empty
        ) : (
          <ClientsTable items={items} sortBy={sortBy} onSort={setSortBy} onOpen={(id) => navigate(`/clientes/${id}`)} />
        )}
        <ClientFormDrawer open={formOpen} onClose={() => setFormOpen(false)} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 pb-6 pt-3">
      {searchInput}

      <div className="flex items-center justify-between gap-2.5 px-5">
        <SelectMenu
          size="sm"
          className="mb-0 w-36"
          value={sortBy}
          onChange={(v) => setSortBy(v as ClientSortBy)}
          options={Object.entries(SORT_LABELS).map(([value, label]) => ({ value, label }))}
        />
        <button
          onClick={() => setFormOpen(true)}
          className="flex shrink-0 items-center gap-1.5 rounded-glam bg-accent-grad px-3.5 py-2 text-[13px] font-bold text-white"
        >
          <IconPlus size={15} /> Nuevo cliente
        </button>
      </div>

      <SegmentFilterChips value={segmentFilter} counts={segmentCounts} onChange={setSegmentFilter} />

      {items.length === 0 ? (
        empty
      ) : (
        <div className="flex flex-col">
          {items.map((item) => (
            <ClientListItemRow
              key={item.client.id}
              item={item}
              sortBy={sortBy}
              onClick={() => navigate(`/clientes/${item.client.id}`)}
            />
          ))}
        </div>
      )}

      <ClientFormDrawer open={formOpen} onClose={() => setFormOpen(false)} />
    </div>
  );
}
