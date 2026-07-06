import { useState, type FormEvent } from 'react';
import { IconLockOpen, IconEye, IconEyeOff } from '@tabler/icons-react';
import { Button } from '@/components/ui';
import { AppLogo } from '@/components/ui/AppLogo';
import { useAuthStore } from '@/store/useAuthStore';
import { toast } from '@/store/useToastStore';

/**
 * Pantalla de "fijar contraseña nueva". Se muestra cuando el usuario entra por
 * el enlace de recuperación del email (flag `passwordRecovery` en useAuthStore):
 * en web, supabase-js emite PASSWORD_RECOVERY al volver al origin; en Android
 * llega por el deep link com.glambook.app://reset-callback. En ese momento ya
 * hay sesión temporal, así que updateUser({ password }) funciona directamente.
 */
export default function ResetPasswordView() {
  const updatePassword = useAuthStore((s) => s.updatePassword);

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError('');

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);
    try {
      const { error: err } = await updatePassword(password);
      if (err) {
        setError(err);
        return;
      }
      toast('Contraseña actualizada ✨', 'success');
      // Con passwordRecovery=false y sesión activa, el gate monta la app.
    } catch {
      setError('No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  const inputClass = [
    'w-full rounded-glam border-[1.5px] bg-bg-3 py-3 pl-3.5 pr-11 font-sans text-[15px] text-text',
    'placeholder:text-text-3 transition-colors focus:border-rose focus:bg-bg-2 focus:outline-none',
    error ? 'border-red' : 'border-transparent',
  ].join(' ');

  return (
    <div className="flex min-h-screen flex-col justify-center bg-bg px-7 py-12">
      <div className="mx-auto w-full max-w-[340px]">
        <div className="mb-10 flex flex-col items-center text-center">
          <AppLogo icon={<IconLockOpen size={30} stroke={1.75} />} />
          <h1 className="mt-4 text-[24px] font-extrabold tracking-tight text-text">Contraseña nueva</h1>
          <p className="mt-1.5 text-[13px] text-text-3">Elige una contraseña para tu cuenta</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-3.5">
            <label
              htmlFor="new-password"
              className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-text-2"
            >
              Contraseña nueva
            </label>
            <div className="relative">
              <input
                id="new-password"
                type={show ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-text-3 transition-colors hover:text-text"
              >
                {show ? <IconEyeOff size={18} /> : <IconEye size={18} />}
              </button>
            </div>
          </div>

          <div className="mb-3.5">
            <label
              htmlFor="confirm-password"
              className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-text-2"
            >
              Repite la contraseña
            </label>
            <input
              id="confirm-password"
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="••••••••"
              className={inputClass}
            />
            {error && <p className="mt-1 text-[11px] text-red">{error}</p>}
          </div>

          <Button type="submit" variant="primary" block disabled={loading} className="mt-1">
            {loading ? 'Un momento…' : 'Guardar contraseña'}
          </Button>
        </form>
      </div>
    </div>
  );
}
