import { useState, type FormEvent } from 'react';
import { IconEye, IconEyeOff, IconBrandGoogle } from '@tabler/icons-react';
import { Button, Input } from '@/components/ui';
import { AppLogo } from '@/components/ui/AppLogo';
import { useAuthStore } from '@/store/useAuthStore';
import { featureFlags } from '@/config/featureFlags';
import { LEGAL_URLS } from '@/config/legal';
import { openExternalUrl } from '@/utils/openUrl';
import { toast } from '@/store/useToastStore';

/**
 * Palabra del texto legal: enlace clicable si su documento ya está publicado
 * (URL en LEGAL_URLS), o texto resaltado si aún no hay URL. Así el consentimiento
 * se muestra desde ya y los enlaces se activan solos al publicar los documentos.
 */
function LegalWord({ label, url }: { label: string; url: string }) {
  if (!url) return <span className="font-semibold text-text-2">{label}</span>;
  return (
    <button type="button" onClick={() => void openExternalUrl(url)} className="font-semibold text-rose underline">
      {label}
    </button>
  );
}

type Mode = 'signin' | 'signup';

/** Traduce los errores más comunes de Supabase Auth a un mensaje claro. */
function friendlyError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Email o contraseña incorrectos.';
  if (m.includes('email not confirmed')) return 'Confirma tu email antes de entrar.';
  if (m.includes('user already registered')) return 'Ya existe una cuenta con ese email.';
  if (m.includes('password should be at least')) return 'La contraseña es demasiado corta (mínimo 6).';
  if (m.includes('provider is not enabled')) return 'El acceso con Google no está disponible ahora mismo.';
  return message;
}

/**
 * Pantalla de acceso (multi-negocio). Solo se muestra cuando hay sesión que
 * resolver y no la hay (ver el gate en App.tsx). Email/contraseña + Google.
 * Diseño minimalista a pantalla completa, respeta el tema claro/oscuro.
 */
export default function LoginView() {
  const signInWithEmail = useAuthStore((s) => s.signInWithEmail);
  const signUpWithEmail = useAuthStore((s) => s.signUpWithEmail);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const resetPassword = useAuthStore((s) => s.resetPassword);

  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const isSignin = mode === 'signin';
  const busy = loading || googleLoading;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Escribe tu email y tu contraseña.');
      return;
    }

    setLoading(true);
    try {
      if (isSignin) {
        const { error: err } = await signInWithEmail(cleanEmail, password);
        if (err) {
          setError(friendlyError(err));
          return;
        }
        // Éxito: onAuthStateChange cambia el gate y monta la app.
      } else {
        const { error: err, needsConfirmation } = await signUpWithEmail(cleanEmail, password);
        if (err) {
          setError(friendlyError(err));
          return;
        }
        if (needsConfirmation) {
          const msg = featureFlags.billingEnabled
            ? 'Cuenta creada con 14 días gratis. Confirma tu email para entrar.'
            : 'Cuenta creada. Confirma tu email para entrar.';
          toast(msg, 'success');
          setMode('signin');
          setPassword('');
        }
        // Si no hace falta confirmar, signUp ya deja sesión y el gate monta la
        // app; el modal de bienvenida (WelcomeTrialModal) informa del trial.
      }
    } catch {
      setError('No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    if (busy) return;
    setError('');
    setGoogleLoading(true);
    try {
      const { error: err } = await signInWithGoogle();
      if (err) {
        setError(friendlyError(err));
        setGoogleLoading(false);
      }
      // Éxito: en web el navegador se redirige a Google; en Android se abre el
      // navegador del sistema. El gate se actualiza al volver con la sesión.
    } catch {
      setError('No se pudo iniciar sesión con Google.');
      setGoogleLoading(false);
    }
  }

  function toggleMode() {
    setMode((m) => (m === 'signin' ? 'signup' : 'signin'));
    setError('');
  }

  async function handleForgotPassword() {
    if (busy) return;
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Escribe tu email arriba y vuelve a pulsar aquí.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const { error: err } = await resetPassword(cleanEmail);
      if (err) {
        setError(friendlyError(err));
        return;
      }
      // Mensaje neutro a propósito: no revela si el email existe o no.
      toast('Si existe una cuenta con ese email, te hemos enviado un enlace para cambiar la contraseña.', 'success');
    } catch {
      setError('No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-bg px-7 py-12">
      <div className="mx-auto w-full max-w-[340px]">
        <div className="mb-11 flex flex-col items-center text-center">
          <AppLogo />
          <h1 className="mt-4 text-[23px] font-extrabold tracking-tight text-text">Glambook</h1>
          <p className="mt-1.5 text-[13px] text-text-3">
            {isSignin ? 'Inicia sesión para continuar' : 'Crea tu cuenta'}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu@email.com"
          />

          <div className="mb-3.5">
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-text-2"
            >
              Contraseña
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isSignin ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={[
                  'w-full rounded-glam border-[1.5px] bg-bg-3 py-3 pl-3.5 pr-11 font-sans text-[15px] text-text',
                  'placeholder:text-text-3 transition-colors focus:border-rose focus:bg-bg-2 focus:outline-none',
                  error ? 'border-red' : 'border-transparent',
                ].join(' ')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-text-3 transition-colors hover:text-text"
              >
                {showPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
              </button>
            </div>
            {error && <p className="mt-1 text-[11px] text-red">{error}</p>}
          </div>

          <Button type="submit" variant="primary" block disabled={busy} className="mt-1">
            {loading ? 'Un momento…' : isSignin ? 'Entrar' : 'Crear cuenta'}
          </Button>

          {isSignin && (
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={busy}
              className="mt-3 w-full text-center text-[12.5px] text-text-3 transition-colors hover:text-text disabled:opacity-50"
            >
              ¿Has olvidado tu contraseña?
            </button>
          )}
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-bg-4" />
          <span className="text-[12px] text-text-3">o</span>
          <div className="h-px flex-1 bg-bg-4" />
        </div>

        <Button type="button" variant="ghost" block onClick={handleGoogle} disabled={busy} className="gap-2">
          <IconBrandGoogle size={18} />
          {googleLoading ? 'Conectando…' : 'Continuar con Google'}
        </Button>

        <button
          type="button"
          onClick={toggleMode}
          className="mt-6 w-full text-center text-[13px] text-text-3 transition-colors hover:text-text"
        >
          {isSignin ? (
            <>
              ¿No tienes cuenta? <span className="font-bold text-rose">Crear una</span>
            </>
          ) : (
            <>
              ¿Ya tienes cuenta? <span className="font-bold text-rose">Entrar</span>
            </>
          )}
        </button>

        {/* Consentimiento legal: cubre email/contraseña y Google (ambos crean
            cuenta). Se muestra siempre; los enlaces se activan al publicar los
            documentos y rellenar LEGAL_URLS. */}
        <p className="mt-6 text-center text-[11.5px] leading-relaxed text-text-3">
          Al continuar aceptas los <LegalWord label="Términos" url={LEGAL_URLS.terms} /> y la{' '}
          <LegalWord label="Política de Privacidad" url={LEGAL_URLS.privacy} />.
        </p>
      </div>
    </div>
  );
}
