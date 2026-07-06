import { useState, useEffect } from 'react';
import { Input } from './Input';

interface NumberFieldProps {
  label?: string;
  value: number;
  onChange: (value: number) => void;
  /** true permite decimales (precio). false, solo enteros (duración, minutos). */
  decimal?: boolean;
  error?: string;
  className?: string;
  placeholder?: string;
}

/**
 * Campo numérico pensado para móvil. Arregla el problema de atar un <input> a un
 * número: al borrar, `Number('')` daba 0 y el 0 no se podía quitar (escribir 20
 * dejaba "020"). Aquí el estado interno es texto, así el campo puede quedar vacío
 * y no arrastra ceros a la izquierda; hacia fuera siempre se reporta un número.
 *
 * Se sincroniza con `value` cuando cambia desde fuera (p. ej. al elegir un
 * servicio que rellena precio/duración) sin pisar lo que el usuario teclea.
 */
export function NumberField({ label, value, onChange, decimal = false, error, className, placeholder = '0' }: NumberFieldProps) {
  const [text, setText] = useState(() => (value === 0 ? '' : String(value)));

  useEffect(() => {
    const parsed = text === '' ? 0 : Number(text);
    // Solo re-sincroniza si el número externo difiere del que ya representa el
    // texto: así no se borra un "20." a medio teclear ni se reinyecta al escribir.
    if (parsed !== value) setText(value === 0 ? '' : String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  function handleChange(raw: string) {
    // Deja solo dígitos (y un separador decimal si aplica). Coma -> punto.
    let next = decimal ? raw.replace(/[^\d.,]/g, '').replace(',', '.') : raw.replace(/\D/g, '');
    if (decimal) {
      const dot = next.indexOf('.');
      if (dot !== -1) next = next.slice(0, dot + 1) + next.slice(dot + 1).replace(/\./g, '');
    }
    // Quita ceros a la izquierda ("020" -> "20") pero respeta "0" y "0.5".
    next = next.replace(/^0+(?=\d)/, '');
    setText(next);
    const n = next === '' || next === '.' ? 0 : Number(next);
    if (!Number.isNaN(n)) onChange(n);
  }

  return (
    <Input
      label={label}
      type="text"
      inputMode={decimal ? 'decimal' : 'numeric'}
      value={text}
      onChange={(e) => handleChange(e.target.value)}
      error={error}
      className={className}
      placeholder={placeholder}
    />
  );
}
