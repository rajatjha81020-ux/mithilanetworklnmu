import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught application error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#071A14] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#0E2B21] border border-[#214A3B] rounded-[18px] p-6 text-center mithila-shadow">
            <div className="mithila-band rounded-full mb-5" />
            <h1 className="text-xl font-extrabold text-[#F5F0E1]">कुछ तकनीकी समस्या आई</h1>
            <p className="text-sm text-[#A9BDB2] mt-2">
              कृपया पेज को दोबारा लोड करें। अगर समस्या बनी रहे तो थोड़ी देर बाद प्रयास करें।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-5 py-2.5 rounded-[10px] bg-[#D4A843] hover:bg-[#E5BE62] text-[#04110D] text-xs font-extrabold cursor-pointer"
            >
              पेज रीलोड करें
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
