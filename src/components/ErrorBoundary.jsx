// Um erro numa parte da tela não derruba o site inteiro (nem o globo).
import { Component } from 'react';
import { t } from '../state/i18n.js';

export class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error('Vacationing: erro na interface', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="planner-empty" role="alert">
        <p>{t('error.part')}</p>
        <button className="secondary-button" type="button" onClick={() => this.setState({ failed: false })}>{t('error.retry')}</button>
      </div>
    );
  }
}
