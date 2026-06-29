import type { SelectHTMLAttributes, ReactNode } from 'react';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

/** Select base con la misma flecha custom y estilo que .form-select de la PWA original. */
export function Select({ label, error, hint, className = '', id, children, ...rest }: SelectProps) {
  return (
    <div className="mb-3.5">
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-text-2">
          {label}
        </label>
      )}
      <select
        id={id}
        className={[
          'w-full cursor-pointer appearance-none rounded-glam border-[1.5px] bg-bg-3 bg-[length:12px_8px]',
          'bg-[right_14px_center] bg-no-repeat px-3.5 py-3 pr-9 font-sans text-[15px] text-text',
          'transition-colors focus:border-rose focus:bg-bg-2 focus:outline-none',
          error ? 'border-red' : 'border-transparent',
          className,
        ].join(' ')}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%23a09890' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E\")",
        }}
        {...rest}
      >
        {children}
      </select>
      {error ? (
        <p className="mt-1 text-[11px] text-red">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-[11px] text-text-3">{hint}</p>
      ) : null}
    </div>
  );
}
