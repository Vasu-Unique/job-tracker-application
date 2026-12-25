import { Component } from 'react';
import { Button } from '@/components/ui/Button';

export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(previous) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="mx-auto max-w-md py-24 text-center">
        <h1 className="text-section font-semibold">This page couldn't be shown</h1>
        <p className="mt-2 text-ink-muted">Your saved data hasn't been changed. Try again, or open another page from the menu.</p>
        <Button className="mt-6" onClick={() => this.setState({ error: null })}>Try again</Button>
      </div>
    );
  }
}
