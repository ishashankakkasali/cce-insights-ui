import { useEffect, useRef, useState } from 'react';

export interface SearchableOption {
  value: string;
  /** Shown in the list and, when chosen, on the button. */
  label: string;
  /** Shown beneath the label in the list, and in brackets on the button (e.g. a shared name's ID). */
  detail?: string;
}

interface SearchableSelectProps {
  /** The field's label, beside the button; also names the button. */
  label: string;
  value: string | undefined;
  options: SearchableOption[];
  onChange: (value: string | undefined) => void;
  /** The first entry, which clears the choice (e.g. "All facilities"). */
  allLabel: string;
  searchPlaceholder: string;
  isLoading?: boolean;
  /** Width class of the button. */
  widthClass?: string;
  /** Class of the label, to suit the header it sits in. */
  labelClass?: string;
}

/**
 * A header filter: a button showing the choice that opens a list with a search box. The search
 * matches an option's label or detail, ignoring case. Escape or a click outside closes it.
 */
export function SearchableSelect({
  label, value, options, onChange, allLabel, searchPlaceholder, isLoading, widthClass = 'w-56',
  labelClass = 'text-xs font-medium text-gray-500',
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const id = `global-${label.toLowerCase()}-filter`;

  const q = query.trim().toLowerCase();
  const shown = q
    ? options.filter((o) => o.label.toLowerCase().includes(q) || o.detail?.toLowerCase().includes(q))
    : options;
  const selected = value ? options.find((o) => o.value === value) : undefined;
  const buttonText = !value
    ? allLabel
    : selected
      ? selected.detail ? `${selected.label} (${selected.detail})` : selected.label
      : value;

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const choose = (v: string | undefined) => {
    onChange(v);
    setOpen(false);
  };
  const itemClass = (active: boolean) =>
    `w-full px-3 py-1.5 text-left hover:bg-gray-50 ${active ? 'font-medium text-blue-700' : 'text-gray-700'}`;

  return (
    <div ref={rootRef} className="relative flex items-center gap-2">
      <label htmlFor={id} className={labelClass}>{label}</label>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        title={buttonText}
        onClick={() => { setQuery(''); setOpen((o) => !o); }}
        className={`flex ${widthClass} items-center justify-between gap-2 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-left text-sm text-gray-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500`}
      >
        <span className="truncate">{buttonText}</span>
        <span aria-hidden className="text-xs text-gray-400">▾</span>
      </button>
      {open && (
        <div className="absolute right-0 top-full z-30 mt-1 w-80 rounded-lg border border-gray-200 bg-white shadow-lg">
          <div className="border-b border-gray-100 p-2">
            <input
              autoFocus
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <ul role="listbox" aria-label={label} className="max-h-72 overflow-y-auto py-1 text-sm">
            {!q && (
              <li role="option" aria-selected={!value}>
                <button type="button" onClick={() => choose(undefined)} className={itemClass(!value)}>{allLabel}</button>
              </li>
            )}
            {shown.map((o) => (
              <li key={o.value} role="option" aria-selected={o.value === value}>
                <button type="button" onClick={() => choose(o.value)} className={itemClass(o.value === value)}>
                  <div>{o.label}</div>
                  {o.detail && <div className="text-xs text-gray-500">{o.detail}</div>}
                </button>
              </li>
            ))}
            {shown.length === 0 && (
              <li className="px-3 py-2 text-gray-500">{isLoading ? 'Loading…' : 'No match'}</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
