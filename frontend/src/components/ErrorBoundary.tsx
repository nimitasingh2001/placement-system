import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = { children: ReactNode };
type State = { failed: boolean };

export default class ErrorBoundary extends Component<Props, State> {
    state: State = { failed: false };

    static getDerivedStateFromError(): State {
        return { failed: true };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error('Something broke on screen:', error, info.componentStack);
    }

    render() {
        if (!this.state.failed) return this.props.children;
        return (
            <div className="wrap" role="alert">
                <div className="card stack" style={{ maxWidth: 520, margin: '60px auto' }}>
                    <h1>Something went wrong</h1>
                    <p className="mu">The page hit a problem it couldn't recover from. Your data is safe. Starting again usually fixes it.</p>
                    <div><button className="btn p" onClick={() => window.location.assign('/')}>Back to the start</button></div>
                </div>
            </div>
        );
    }
}