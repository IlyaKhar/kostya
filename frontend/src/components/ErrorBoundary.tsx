import { Component, type ReactNode } from 'react';
import { ServerError } from '../pages/errors/ServerError';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error(error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <ServerError
          onRetry={() => {
            this.setState({ hasError: false });
            window.location.assign('/');
          }}
        />
      );
    }
    return this.props.children;
  }
}
