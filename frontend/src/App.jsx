import React from 'react';
import { BrowserRouter as Router, useLocation } from 'react-router-dom';
import { ErrorBoundary } from 'react-error-boundary';
import { AuthProvider } from './helpers/AuthContent';
import AppRoutes from './helpers/AppRoutes';
import Sidebar from './components/shell/Sidebar';
import { MobileBottomNav, MobileTopBar } from './components/shell/MobileNav';
import { ThemeProvider } from './components/ui/ThemeProvider';
import { LoginDialogHost } from './components/modals/login/LoginModal';

function ErrorFallback({ error, resetErrorBoundary }) {
  const showDiagnosticDetails = import.meta.env.DEV && error?.message;

  return (
    <div className='flex min-h-dvh flex-col items-center justify-center bg-canvas p-6 text-center text-fg' role='alert' aria-live='assertive'>
      <h1 className='page-title mb-3'>Something went wrong</h1>
      <p className='mb-8 max-w-md text-body text-fg-secondary'>We could not load this part of SocialPredict. Please try again.</p>
      {showDiagnosticDetails && (
        <details className='mb-8 max-w-2xl text-left'>
          <summary className='cursor-pointer text-body-sm text-fg-muted'>Development error details</summary>
          <pre className='mt-3 overflow-auto rounded-md bg-surface-2 p-4 text-body-sm'>{error.message}</pre>
        </details>
      )}
      <button onClick={resetErrorBoundary} className='btn btn-primary'>
        Try again
      </button>
    </div>
  );
}

// Market detail pages own the mobile bottom area for the trade bar.
const hidesBottomNav = (pathname) => /^\/markets\/(\d+|group\/[^/]+)$/.test(pathname);

function Shell() {
  const location = useLocation();
  const tradeBarPage = hidesBottomNav(location.pathname);
  return (
    <div className='flex min-h-dvh bg-canvas text-fg'>
      <a href='#main' className='skip-link'>
        Skip to content
      </a>
      <Sidebar />
      <div className='flex min-w-0 flex-1 flex-col'>
        <MobileTopBar />
        <main
          id='main'
          tabIndex={-1}
          className={`mx-auto w-full max-w-content flex-1 px-4 pt-5 sm:px-6 md:pt-8 lg:px-8 focus:outline-none ${
            tradeBarPage ? 'pb-28 md:pb-12' : 'pb-24 md:pb-12'
          }`}
        >
          <AppRoutes />
        </main>
      </div>
      <MobileBottomNav hidden={tradeBarPage} />
      <LoginDialogHost />
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <ThemeProvider>
        <AuthProvider>
          <Router>
            <Shell />
          </Router>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
