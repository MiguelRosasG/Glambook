import { useState, useEffect } from 'react';
import { Drawer, Button, Input, SelectMenu } from '@/components/ui';
import { useConfigStore } from '@/store/useConfigStore';
import { validateRequiredText, validatePhone, validateEmail } from '@/utils/validators';
import { toast } from '@/store/useToastStore';
import { SECTORS } from '../businessSectors';
import type { BusinessType } from '@/types';

interface BusinessInfoDrawerProps {
  open: boolean;
  onClose: () => void;
}

/** Drawer de edición de los datos del negocio: nombre, propietaria, teléfono, email y moneda. */
export function BusinessInfoDrawer({ open, onClose }: BusinessInfoDrawerProps) {
  const config = useConfigStore((s) => s.config);
  const updateConfig = useConfigStore((s) => s.updateConfig);

  const [businessName, setBusinessName] = useState(config.businessName);
  const [ownerName, setOwnerName] = useState(config.ownerName);
  const [phone, setPhone] = useState(config.phone);
  const [email, setEmail] = useState(config.email);
  const [businessType, setBusinessType] = useState<BusinessType>(config.businessType);

  // Reset de los campos al valor guardado cada vez que se abre el drawer.
  useEffect(() => {
    if (!open) return;
    setBusinessName(config.businessName);
    setOwnerName(config.ownerName);
    setPhone(config.phone);
    setEmail(config.email);
    setBusinessType(config.businessType);
  }, [open, config]);

  function handleSave() {
    const nameCheck = validateRequiredText(businessName, 'El nombre del negocio');
    if (!nameCheck.valid) {
      toast(nameCheck.error, 'error');
      return;
    }
    const phoneCheck = validatePhone(phone);
    if (!phoneCheck.valid) {
      toast(phoneCheck.error, 'error');
      return;
    }
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      toast(emailCheck.error, 'error');
      return;
    }

    updateConfig({ businessName, ownerName, phone, email, businessType });
    toast('Datos guardados', 'success');
    onClose();
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Datos del negocio"
      footer={
        <Button variant="primary" block onClick={handleSave}>
          Guardar
        </Button>
      }
    >
      <Input label="Nombre del negocio" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
      <SelectMenu
        label="Tipo de negocio"
        value={businessType}
        onChange={(v) => setBusinessType(v as BusinessType)}
        options={SECTORS.map((s) => ({ value: s.value, label: s.label }))}
        hint="Adapta el tono de los textos de WhatsApp por defecto."
      />
      <Input label="Nombre de la propietaria" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
      <Input label="Teléfono" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
    </Drawer>
  );
}
