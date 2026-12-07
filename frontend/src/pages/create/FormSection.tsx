import type { ReactNode } from 'react';

interface FormSectionProps {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  aside?: ReactNode;
}

export const FormSection = ({ title, description, children, aside }: FormSectionProps) => (
  <section className='space-y-4 rounded-3xl border border-border-subtle bg-surface-1 p-5 sm:p-6'>
    <div className='flex flex-wrap items-baseline justify-between gap-2'>
      <div>
        <h2 className='section-title'>{title}</h2>
        {description && <p className='text-caption text-fg-muted'>{description}</p>}
      </div>
      {aside}
    </div>
    {children}
  </section>
);
