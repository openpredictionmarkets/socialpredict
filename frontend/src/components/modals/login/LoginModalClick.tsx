import React from 'react';
import Icon from '../../ui/Icon';
import { openLogin } from './LoginModal';

const LoginModalButton = ({ iconOnly = false, className = 'btn btn-primary', children }) => (
  <button type='button' onClick={openLogin} className={className} aria-label={iconOnly ? 'Log in' : undefined}>
    <Icon name='login' size={18} />
    {!iconOnly && (children || 'Log in')}
  </button>
);

export default LoginModalButton;
