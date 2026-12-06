import { Component } from 'react'
import { useTranslation } from 'react-i18next'

export function ErrorBoundaryFallback({ error, errorInfo, onReset }) {
  const { t } = useTranslation()

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '60vh',
      padding: '2rem',
      textAlign: 'center',
      color: '#fff',
      gap: '1rem',
    }}>
      <h2>⚠️ {t('errorBoundary.title', 'Algo deu errado')}</h2>
      <p>{t('errorBoundary.message', 'Ocorreu um erro inesperado. Tente recarregar a página.')}</p>
      <details style={{ textAlign: 'left', maxWidth: '600px', width: '100%' }}>
        <summary style={{ cursor: 'pointer', marginBottom: '0.5rem' }}>
          {t('errorBoundary.details', 'Detalhes técnicos')}
        </summary>
        <pre style={{
          background: 'rgba(0,0,0,0.3)',
          padding: '1rem',
          borderRadius: '4px',
          overflow: 'auto',
          fontSize: '0.8rem',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}>
          {error?.message || 'Erro desconhecido'}
          {errorInfo?.componentStack && `\n\n${errorInfo.componentStack}`}
        </pre>
      </details>
      <button
        type="button"
        onClick={onReset || (() => window.location.reload())}
        style={{
          padding: '0.75rem 1.5rem',
          background: '#6366f1',
          border: 'none',
          borderRadius: '4px',
          color: '#fff',
          fontWeight: 600,
          cursor: 'pointer',
          marginTop: '0.5rem',
        }}
      >
        {t('errorBoundary.reload', 'Recarregar página')}
      </button>
    </div>
  )
}

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null, errorInfo: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo })
    console.error('[ErrorBoundary] Uncaught error:', error, errorInfo)

    if (typeof window !== 'undefined' && window.__ERROR_REPORTER__) {
      window.__ERROR_REPORTER__.captureException(error, { extra: errorInfo })
    }
  }

  render() {
    if (this.state.hasError) {
      if (typeof this.props.fallback === 'function') {
        return this.props.fallback(this.state.error, this.state.errorInfo)
      }
      if (this.props.fallback) {
        return this.props.fallback
      }
      return (
        <ErrorBoundaryFallback
          error={this.state.error}
          errorInfo={this.state.errorInfo}
        />
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
