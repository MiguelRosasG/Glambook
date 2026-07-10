import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Red de seguridad anti-crash. Si un error de render revienta una pantalla,
 * React desmontaría todo el árbol y la app quedaría en blanco. Este límite lo
 * captura y muestra una pantalla de recuperación con un botón para reiniciar,
 * en vez de dejar a la usuaria atascada. Debe ser un componente de clase
 * (los hooks no pueden capturar errores de render).
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ErrorBoundary] Error de render capturado:', error, info);
  }

  handleReload = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg px-8 text-center">
        <div className="font-display text-[20px] font-bold text-text">Algo ha fallado</div>
        <p className="max-w-xs text-[14px] text-text-3">
          La app se ha encontrado con un error inesperado. Tus datos están a salvo; reinicia para continuar.
        </p>
        <button
          onClick={this.handleReload}
          className="rounded-glam bg-accent-grad px-5 py-2.5 text-[14px] font-bold text-white active:brightness-95"
        >
          Reiniciar
        </button>
      </div>
    );
  }
}
