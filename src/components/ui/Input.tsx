import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  /** Mensaje de error a mostrar bajo el campo (de utils/validators.ts). */
  error?: string;
  hint?: string;
}

/**
 * Campo de texto base. Replica .form-input / .form-label / .form-hint
 * de la PWA original. Pensado para usarse con react-hook-form más adelante,
 * pero funciona igual de bien como input controlado simple.
 */
export function Input({ label, error, hint, className = '', id, ...rest }: InputProps) {
  return (
    <div className="mb-3.5">
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-text-2">
          {label}
        </label>
      )}
      <input
        id={id}
        className={[
          'w-full rounded-glam border-[1.5px] bg-bg-3 px-3.5 py-3 font-sans text-[15px] text-text',
          'placeholder:text-text-3 transition-colors focus:border-rose focus:bg-bg-2 focus:outline-none',
          error ? 'border-red' : 'border-transparent',
          className,
        ].join(' ')}
        {...rest}
      />
      {error ? (
        <p className="mt-1 text-[11px] text-red">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-[11px] text-text-3">{hint}</p>
      ) : null}
    </div>
  );
}
