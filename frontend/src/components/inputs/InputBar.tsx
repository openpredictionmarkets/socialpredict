import React from 'react';
import type { ChangeEventHandler, HTMLInputTypeAttribute } from 'react';

type OnInputChange = ChangeEventHandler<HTMLInputElement>;

interface RegularInputProps {
  value?: string | number;
  onChange?: OnInputChange;
  placeholder?: string;
  type?: HTMLInputTypeAttribute;
  id?: string;
  name?: string;
  autoComplete?: string;
  required?: boolean;
  ariaDescribedBy?: string;
}

interface NumberInputProps {
  value?: string | number;
  onChange?: OnInputChange;
  max?: number | string;
  disabled?: boolean;
}

interface StatusInputProps {
  value?: string;
  onChange?: OnInputChange;
  placeholder?: string;
  tone?: 'success' | 'error';
}

interface CredentialInputProps {
  value?: string;
  onChange?: OnInputChange;
}

const RegularInput = ({ value, onChange, placeholder, type = 'text', id, name, autoComplete, required, ariaDescribedBy }: RegularInputProps) => (
  <input
    type={type}
    value={value}
    onChange={onChange}
    placeholder={placeholder}
    id={id}
    name={name}
    autoComplete={autoComplete}
    required={required}
    aria-describedby={ariaDescribedBy}
    className='input'
  />
);

const NumberInput = ({ value, onChange, max, disabled }: NumberInputProps) => (
  <input type='number' value={value} onChange={onChange} max={max} disabled={disabled} className='input tabular disabled:cursor-not-allowed disabled:opacity-50' />
);

const StatusInput = ({ value, onChange, placeholder, tone }: StatusInputProps) => (
  <input
    type='text'
    placeholder={placeholder}
    value={value}
    onChange={onChange}
    aria-invalid={tone === 'error' || undefined}
    className={`input ${tone === 'error' ? 'border-no' : 'border-yes'}`}
  />
);

const SuccessInput = (props: StatusInputProps) => <StatusInput placeholder='Success' tone='success' {...props} />;
const ErrorInput = (props: StatusInputProps) => <StatusInput placeholder='Error' tone='error' {...props} />;
const PersonInput = ({ value, onChange }: CredentialInputProps) => <input type='text' placeholder='Username' autoComplete='username' value={value} onChange={onChange} className='input' />;
const LockInput = ({ value, onChange }: CredentialInputProps) => <input type='password' placeholder='Password' autoComplete='current-password' value={value} onChange={onChange} className='input' />;

export { RegularInput, NumberInput, SuccessInput, ErrorInput, PersonInput, LockInput };
