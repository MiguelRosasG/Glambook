/**
 * URLs de los documentos legales (política de privacidad y términos de servicio).
 *
 * Deben apuntar a la versión PUBLICADA en una URL pública (los .md de docs/legal/
 * no valen como enlace para el cliente; hay que hostearlos —GitHub Pages, tu
 * dominio, Google Sites...— y pegar aquí las dos URLs).
 *
 * Mientras estén vacías, la app se comporta así:
 *   - En el registro, el texto de consentimiento se muestra igual (queda claro que
 *     al crear la cuenta se aceptan), pero "Términos" y "Política de Privacidad"
 *     aparecen como texto, no como enlaces.
 *   - En Ajustes, la sección "Legal" se oculta hasta que haya URLs.
 * Al rellenar las dos URLs, todo se activa solo, sin tocar más código.
 */
export const LEGAL_URLS = {
  privacy: '', // p. ej. 'https://glambook.app/privacidad'
  terms: '', //   p. ej. 'https://glambook.app/terminos'
} as const;

/** True cuando ambos documentos tienen URL publicada. */
export const legalLinksReady = Boolean(LEGAL_URLS.privacy && LEGAL_URLS.terms);
