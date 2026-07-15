import { useState, useEffect } from 'react';
import { IconSparkles } from '@tabler/icons-react';
import { Drawer, Button, Textarea } from '@/components/ui';
import { useConfigStore } from '@/store/useConfigStore';
import { toast } from '@/store/useToastStore';
import { DEFAULT_MESSAGE_TEMPLATES, type MessageTemplates } from '@/types';
import { SECTOR_TEMPLATES, sectorLabel } from '../businessSectors';

interface MessageTemplatesDrawerProps {
  open: boolean;
  onClose: () => void;
}

const FIELDS: { key: keyof MessageTemplates; label: string; vars: string; rows: number }[] = [
  { key: 'reminder', label: 'Recordatorio de cita', vars: '{cliente} · {servicio} · {fecha} · {hora}', rows: 4 },
  { key: 'birthday', label: 'Felicitación de cumpleaños', vars: '{cliente}', rows: 3 },
  { key: 'winback', label: 'Recuperar clienta', vars: '{cliente}', rows: 4 },
  { key: 'freeSlots', label: 'Huecos libres', vars: '{huecos}', rows: 4 },
];

/**
 * Editor de las plantillas de los mensajes de WhatsApp. Cada texto admite las
 * variables entre llaves indicadas, que la app sustituye al enviar. Un campo
 * que se deje vacío vuelve al texto por defecto, para no mandar nunca un
 * mensaje en blanco.
 */
export function MessageTemplatesDrawer({ open, onClose }: MessageTemplatesDrawerProps) {
  const templates = useConfigStore((s) => s.config.messageTemplates);
  const businessType = useConfigStore((s) => s.config.businessType);
  const updateConfig = useConfigStore((s) => s.updateConfig);
  const [draft, setDraft] = useState<MessageTemplates>(templates);

  // Reset al valor guardado cada vez que se abre.
  useEffect(() => {
    if (open) setDraft(templates);
  }, [open, templates]);

  function handleSave() {
    const cleaned: MessageTemplates = {
      reminder: draft.reminder.trim() || DEFAULT_MESSAGE_TEMPLATES.reminder,
      birthday: draft.birthday.trim() || DEFAULT_MESSAGE_TEMPLATES.birthday,
      winback: draft.winback.trim() || DEFAULT_MESSAGE_TEMPLATES.winback,
      freeSlots: draft.freeSlots.trim() || DEFAULT_MESSAGE_TEMPLATES.freeSlots,
    };
    updateConfig({ messageTemplates: cleaned });
    toast('Plantillas guardadas', 'success');
    onClose();
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Mensajes"
      footer={
        <Button variant="primary" block onClick={handleSave}>
          Guardar
        </Button>
      }
    >
      <p className="mb-3 text-[13px] text-text-3">
        Edita el texto de cada mensaje. Las palabras entre llaves se rellenan solas con los datos reales al enviar.
      </p>

      {/* Rellena los cuatro textos con el tono recomendado del sector elegido.
          Solo cambia el borrador; nada se guarda hasta pulsar "Guardar". */}
      <button
        type="button"
        onClick={() => {
          setDraft(SECTOR_TEMPLATES[businessType]);
          toast(`Textos de ${sectorLabel(businessType)} cargados. Revísalos y guarda.`, 'info');
        }}
        className="mb-4 flex w-full items-center gap-2.5 rounded-glam border border-border bg-bg-3 px-3.5 py-2.5 text-left transition-colors active:bg-bg-4"
      >
        <IconSparkles size={17} className="shrink-0 text-rose" />
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold text-text">Usar textos de mi sector</span>
          <span className="block text-[12px] text-text-3">Tono recomendado para {sectorLabel(businessType)}</span>
        </span>
      </button>

      {FIELDS.map((f) => (
        <div key={f.key}>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[12px] font-bold uppercase tracking-wide text-text-2">{f.label}</span>
            <button
              type="button"
              onClick={() => setDraft((d) => ({ ...d, [f.key]: DEFAULT_MESSAGE_TEMPLATES[f.key] }))}
              className="text-[11px] font-bold text-rose"
            >
              Restaurar
            </button>
          </div>
          <Textarea
            value={draft[f.key]}
            rows={f.rows}
            onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))}
            hint={`Variables: ${f.vars}`}
          />
        </div>
      ))}
    </Drawer>
  );
}
