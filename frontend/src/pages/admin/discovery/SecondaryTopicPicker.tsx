import { Field, textInputClass } from './EditorKit';
import { tagOptionLabel } from './layoutModel';
import type { TagOption } from './layoutModel';

interface SecondaryTopicPickerProps {
  value: string;
  onChange: (slug: string) => void;
  options: TagOption[];
  loading: boolean;
}

export const SecondaryTopicPicker = ({ value, onChange, options, loading }: SecondaryTopicPickerProps) => (
  <div className="mt-5 rounded-xl border border-border-subtle bg-surface-2 p-4">
    <Field label="Secondary topic page">
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={textInputClass}
      >
        {options.length === 0 && <option value="">Create an active tag first</option>}
        {options.map((tag) => (
          <option key={tag.slug} value={tag.slug}>{tagOptionLabel(tag)}</option>
        ))}
      </select>
    </Field>
    <p className="mt-2 text-caption text-fg-muted">
      Secondary pages are stored per active tag. The topic nav is inherited from the TOP /markets page; market pins here are independent and searched within this topic.
    </p>
    {loading && <p className="mt-2 text-caption text-fg-muted">Loading selected topic page...</p>}
  </div>
);
