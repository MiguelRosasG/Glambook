import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'ghost' | 'danger' | 'success';
type ButtonSize = 'sm' | 'md';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Ocupa todo el ancho disponible (igual que .btn-block en la PWA original). */
  block?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-accent-grad text-white border-transparent hover:brightness-[1.05]',
  ghost: 'bg-bg-3 text-text-2 border-border-2 hover:bg-bg-4',
  danger: 'bg-red-dim text-red border-red-dim hover:bg-red/10',
  success: 'bg-green-dim text-green border-green-dim hover:bg-green/10',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-[13px]',
  md: 'px-4 py-2.5 text-[14px]',
};

/**
 * Botón base reutilizable en toda la app. Replica los estilos .btn de la
 * PWA original mediante utilidades de Tailwind sobre los design tokens
 * definidos en index.css.
 */
export function Button({
  variant = 'ghost',
  size = 'md',
  block = false,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={[
        'inline-flex items-center justify-center gap-1.5 rounded-glam border font-sans font-bold',
        'transition-colors active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        block ? 'w-full' : '',
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
}
