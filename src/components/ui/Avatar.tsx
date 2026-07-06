import { initials, softAvatarColors } from '@/utils/formatters';

type AvatarSize = 'sm' | 'md' | 'lg';
type AvatarVariant = 'solid' | 'soft';

interface AvatarProps {
  name: string;
  color?: string;
  size?: AvatarSize;
  /** 'solid' = fondo de color sólido + texto blanco (citas, badges destacados).
   *  'soft' = fondo claro + texto del color (lista de clientes). */
  variant?: AvatarVariant;
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: 'h-9 w-9 text-[13px]',
  md: 'h-11 w-11 text-[15px]',
  lg: 'h-14 w-14 text-[18px]',
};

/** Avatar circular con iniciales, replicando .avatar de la PWA original. */
export function Avatar({ name, color = '#c9687a', size = 'md', variant = 'soft', className = '' }: AvatarProps) {
  const soft = softAvatarColors(color);
  const style =
    variant === 'solid' ? { background: color, color: '#fff' } : { background: soft.bg, color: soft.color };

  return (
    <div
      className={[
        'flex shrink-0 items-center justify-center rounded-full font-bold',
        SIZE_CLASSES[size],
        className,
      ].join(' ')}
      style={style}
    >
      {initials(name)}
    </div>
  );
}
