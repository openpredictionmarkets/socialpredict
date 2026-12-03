import React from 'react';

const RegularInputBox = ({ value, onChange, name, placeholder, className = '', ...props }) => (
  <textarea name={name} value={value} onChange={onChange} placeholder={placeholder} className={`input ${className}`} {...props} />
);

export default RegularInputBox;
