import React from 'react';

const RegularInput = ({ value, onChange, placeholder, type = 'text', id, name, autoComplete, required, ariaDescribedBy }) => (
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

const NumberInput = ({ value, onChange, max, disabled }) => (
  <input type='number' value={value} onChange={onChange} max={max} disabled={disabled} className='input tabular disabled:cursor-not-allowed disabled:opacity-50' />
);

const StatusInput = ({ value, onChange, placeholder, tone }) => (
  <input
    type='text'
    placeholder={placeholder}
    value={value}
    onChange={onChange}
    aria-invalid={tone === 'error' || undefined}
    className={`input ${tone === 'error' ? 'border-no' : 'border-yes'}`}
  />
);

const SuccessInput = (props) => <StatusInput placeholder='Success' tone='success' {...props} />;
const ErrorInput = (props) => <StatusInput placeholder='Error' tone='error' {...props} />;
const PersonInput = ({ value, onChange }) => <input type='text' placeholder='Username' autoComplete='username' value={value} onChange={onChange} className='input' />;
const LockInput = ({ value, onChange }) => <input type='password' placeholder='Password' autoComplete='current-password' value={value} onChange={onChange} className='input' />;

export { RegularInput, NumberInput, SuccessInput, ErrorInput, PersonInput, LockInput };
