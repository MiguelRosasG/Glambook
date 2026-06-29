/**
 * Comparte texto usando la Web Share API nativa (en Android abre el selector
 * de apps: WhatsApp, estado de WhatsApp, historia de Instagram, etc.). Si el
 * dispositivo no la soporta, cae a un enlace wa.me sin destinatario, que abre
 * WhatsApp para elegir a quién mandarlo.
 */
export async function shareText(text: string): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ text });
    } catch {
      // El usuario canceló el diálogo de compartir: no es un error.
    }
    return;
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
}
