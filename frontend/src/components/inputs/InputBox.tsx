import React from 'react';
import type { TextareaHTMLAttributes } from 'react';

const RegularInputBox = ({ value, onChange, name, placeholder, className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea name={name} value={value} onChange={onChange} placeholder={placeholder} className={`input ${className}`} {...props} />
);

export default RegularInputBox;
