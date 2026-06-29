import { create } from 'zustand';
import {
  fetchSubscription,
  hasAccess,
  trialDaysLeft,
  type Subscription,
} from '@/services/billingService';

type BillingStatus = 'loading' | 'ready' | 'error';

interface BillingState {
  status: BillingStatus;
  subscription: Subscription | null;
  /** Carga (o recarga) la suscripción del usuario actual desde Supabase. */
  refresh: () => Promise<void>;
}

/**
 * Estado de suscripción del usuario. Lo consume el gate de la app (App.tsx) para
 * decidir entre mostrar la app o el Paywall. Se refresca al entrar y tras volver
 * del Checkout/portal de Stripe. La fuente de verdad del estado es la BBDD (que
 * actualiza el webhook de Stripe); aquí solo la leemos.
 *
 * Solo se usa con el flag `billingEnabled`. Si está apagado, el gate ni lo monta.
 */
export const useBillingStore = create<BillingState>((set) => ({
  status: 'loading',
  subscription: null,

  refresh: async () => {
    set({ status: 'loading' });
    try {
      const subscription = await fetchSubscription();
      set({ subscription, status: 'ready' });
    } catch (e) {
      console.warn('[useBillingStore] No se pudo cargar la suscripción:', e);
      set({ status: 'error' });
    }
  },
}));

/** Selector: ¿el usuario tiene acceso (activa o en trial vigente)? */
export const selectHasAccess = (s: BillingState): boolean => hasAccess(s.subscription);

/** Selector: días de trial restantes (0 si no aplica). */
export const selectTrialDaysLeft = (s: BillingState): number => trialDaysLeft(s.subscription);
