import React from 'react';
import { BrowserRouter as Router } from 'react-router';
import { ErrorBoundary } from 'react-error-boundary';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './api/queryClient';
import { AuthProvider } from './helpers/AuthContent';
import AppRoutes from './helpers/AppRoutes';
import TopNav, { BottomTabs } from './components/shell/TopNav';
import { ThemeProvider } from './components/ui/ThemeProvider';
import { ToastHost } from './components/ui/Toast';
import { LoginDialogHost } from './components/modals/login/LoginModal';
import type { FallbackProps } from 'react-error-boundary';

function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  // FallbackProps types error as unknown (anything can be thrown); the details render only when it carries a message.
  const showDiagnosticDetails = import.meta.env.DEV && (error as Error | undefined)?.message;

  return (
    <div className='flex min-h-dvh flex-col items-center justify-center bg-canvas p-6 text-center text-fg' role='alert' aria-live='assertive'>
      <h1 className='page-title mb-3'>Something went wrong</h1>
      <p className='mb-8 max-w-md text-body text-fg-secondary'>We could not load this part of SocialPredict. Please try again.</p>
      {showDiagnosticDetails && (
        <details className='mb-8 max-w-2xl text-left'>
          <summary className='cursor-pointer text-body-sm text-fg-muted'>Development error details</summary>
          <pre className='mt-3 overflow-auto rounded-md bg-surface-2 p-4 text-body-sm'>{(error as Error).message}</pre>
        </details>
      )}
      <button onClick={resetErrorBoundary} className='btn btn-primary'>
        Try again
      </button>
    </div>
  );
}

function Shell() {
  return (
    <div className='flex min-h-dvh flex-col bg-canvas text-fg'>
      <a href='#main' className='skip-link'>
        Skip to content
      </a>
      <TopNav />
      <main
        id='main'
        tabIndex={-1}
        className='mx-auto w-full max-w-content flex-1 px-4 pb-28 pt-5 sm:px-6 md:pb-16 md:pt-8 lg:px-8 focus:outline-none'
      >
        <AppRoutes />
      </main>
      <BottomTabs />
      <LoginDialogHost />
      <ToastHost />
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            {/* Synchronous location updates, as in v5: the markets search input is bound to ?q= and drops keystrokes inside a transition. */}
            <Router useTransitions={false}>
              <Shell />
            </Router>
          </AuthProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
