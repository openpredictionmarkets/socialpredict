import React, { useEffect, useRef, useState } from 'react';
import { useHistory } from 'react-router-dom';
import Dialog from '../../ui/Dialog';
import Icon from '../../ui/Icon';
import { useAuth } from '../../../helpers/AuthContent';
import type { FormEvent } from 'react';
import type { AuthContextValue } from '../../../helpers/AuthContent';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: AuthContextValue['login'];
  redirectAfterLogin: string;
}

export const OPEN_LOGIN_EVENT = 'socialpredict:open-login';

export const openLogin = () => {
  window.dispatchEvent(new CustomEvent(OPEN_LOGIN_EVENT, { detail: { from: window.location.pathname } }));
};

const SAFE_REDIRECTS = new Set(['/', '/about', '/markets', '/polls', '/stats', '/style']);

const destinationAfterLogin = (mustChangePassword: boolean, from: string) => {
  if (mustChangePassword) return '/changepassword';
  if (SAFE_REDIRECTS.has(from)) return from;
  if (/^\/markets\/\d+$/.test(from || '')) return from;
  return '/markets';
};

const LoginModal = ({ isOpen, onClose, onLogin, redirectAfterLogin }: LoginModalProps) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const usernameRef = useRef<HTMLInputElement>(null);
  const history = useHistory();

  useEffect(() => {
    if (isOpen) {
      setError('');
      setPassword('');
    }
  }, [isOpen]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await onLogin(username.trim(), password);
      if (result?.success) {
        onClose();
        history.push(destinationAfterLogin(result.mustChangePassword, redirectAfterLogin));
      }
    } catch (loginError) {
      setError((loginError as Error).message || 'Something went wrong while logging in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title='Log in to SocialPredict'
      description='Use the username and password your administrator gave you.'
      size='sm'
      initialFocusRef={usernameRef}
    >
      <form onSubmit={handleSubmit} className='space-y-4' noValidate>
        <div>
          <label htmlFor='login-username' className='field-label'>
            Username
          </label>
          <input
            ref={usernameRef}
            id='login-username'
            name='username'
            className='input'
            autoComplete='username'
            autoCapitalize='none'
            spellCheck='false'
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'login-error' : undefined}
            required
          />
        </div>
        <div>
          <label htmlFor='login-password' className='field-label'>
            Password
          </label>
          <input
            id='login-password'
            name='password'
            type='password'
            className='input'
            autoComplete='current-password'
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'login-error' : undefined}
            required
          />
        </div>
        {error && (
          <p id='login-error' role='alert' className='flex items-start gap-2 rounded-sm bg-no-subtle px-3 py-2 text-body-sm text-no'>
            <Icon name='alert' size={18} className='mt-px' />
            {error}
          </p>
        )}
        <button type='submit' className='btn btn-primary btn-lg w-full' disabled={submitting || !username || !password}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </Dialog>
  );
};

// Mounted once in App so any button can open it without stacking dialogs.
export const LoginDialogHost = () => {
  const { login } = useAuth();
  const [state, setState] = useState({ open: false, from: '/' });

  useEffect(() => {
    const onOpen = (event: Event) => setState({ open: true, from: (event as CustomEvent<{ from?: string }>).detail?.from || '/' });
    window.addEventListener(OPEN_LOGIN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_LOGIN_EVENT, onOpen);
  }, []);

  return (
    <LoginModal
      isOpen={state.open}
      onClose={() => setState((s) => ({ ...s, open: false }))}
      onLogin={login}
      redirectAfterLogin={state.from}
    />
  );
};

export default LoginModal;
