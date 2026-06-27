import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? (
        <div className="min-h-screen bg-poker-crt flex flex-col items-center justify-center gap-4 p-4">
          <div className="text-poker-gold font-pixel text-lg">TECTA</div>
          <div className="text-poker-table-light font-pixel text-sm text-center">
            Something went wrong.
          </div>
          <button
            onClick={() => { this.setState({ hasError: false }); window.location.reload(); }}
            className="px-6 py-2 rounded-xl font-pixel text-xs tracking-wider bg-poker-gold/20 border border-poker-gold/40 text-poker-gold hover:bg-poker-gold/30 transition-all duration-200"
          >
            RELOAD
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
