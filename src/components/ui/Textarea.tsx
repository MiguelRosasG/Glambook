import type { TextareaHTMLAttributes } from 'react';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Textarea({ label, error, hint, className = '', id, rows = 3, ...rest }: TextareaProps) {
  return (
    <div className="mb-3.5">
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-text-2">
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        className={[
          'w-full resize-none rounded-glam border-[1.5px] bg-bg-3 px-3.5 py-3 font-sans text-[15px] text-text',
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
