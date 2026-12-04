import { ColorKeyPicker } from './ColorKeyPicker';
import type { FormEvent } from 'react';

export const emptyTagForm = {
  slug: '',
  displayName: '',
  description: '',
  colorKey: 'slate',
  sortOrder: 0,
};

export type MarketTagFormState = typeof emptyTagForm;

interface MarketTagFormProps {
  form: MarketTagFormState;
  onChange: (updates: Partial<MarketTagFormState>) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export const MarketTagForm = ({ form, onChange, onSubmit }: MarketTagFormProps) => (
  <form onSubmit={onSubmit} className="panel panel-pad grid min-w-0 gap-4">
    <div className="grid gap-4 md:grid-cols-2">
      <label className="grid min-w-0 gap-1.5 text-body-sm font-medium text-fg">
        Display name
        <input
          value={form.displayName}
          onChange={(event) => onChange({ displayName: event.target.value })}
          required
          maxLength={120}
          className="input"
        />
      </label>
      <label className="grid min-w-0 gap-1.5 text-body-sm font-medium text-fg">
        Slug (optional)
        <input
          value={form.slug}
          onChange={(event) => onChange({ slug: event.target.value })}
          placeholder="auto-generated from display name"
          maxLength={64}
          className="input"
        />
      </label>
    </div>
    <label className="grid min-w-0 gap-1.5 text-body-sm font-medium text-fg">
      Description
      <textarea
        value={form.description}
        onChange={(event) => onChange({ description: event.target.value })}
        rows={3}
        maxLength={500}
        className="input"
      />
    </label>
    <div className="grid gap-4 md:grid-cols-2">
      <label className="grid min-w-0 gap-1.5 text-body-sm font-medium text-fg">
        Color key
        <ColorKeyPicker
          value={form.colorKey}
          onChange={(colorKey) => onChange({ colorKey })}
        />
      </label>
      <label className="grid min-w-0 gap-1.5 text-body-sm font-medium text-fg">
        Sort order
        <input
          type="number"
          value={form.sortOrder}
          onChange={(event) => onChange({ sortOrder: Number(event.target.value || 0) })}
          className="input"
        />
      </label>
    </div>
    <button
      type="submit"
      className="btn btn-primary justify-self-start"
    >
      Create tag
    </button>
  </form>
);
