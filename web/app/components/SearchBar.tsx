'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Search, X, ChevronDown, Check } from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// SearchBar — Standalone Search Input
// Use for filtering lists/tables inside a page section.
//
// Props:
//   value         – controlled search string
//   onChange      – setter
//   placeholder   – input placeholder (default: "Search…")
//   className     – extra wrapper classes
//   size          – 'sm' | 'md' | 'lg'
//   clearable     – show ✕ button when value is non-empty (default: true)
//   onClear       – optional callback when cleared
//   autoFocus     – auto-focus the input on mount
// ─────────────────────────────────────────────────────────────────────────────
interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  clearable?: boolean;
  onClear?: () => void;
  autoFocus?: boolean;
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'Search…',
  className = '',
  size = 'md',
  clearable = true,
  onClear,
  autoFocus = false,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const handleClear = () => {
    onChange('');
    onClear?.();
    inputRef.current?.focus();
  };

  const sizeClasses = {
    sm: 'h-7 text-[11px] pl-7 pr-7',
    md: 'h-9 text-xs pl-8 pr-8',
    lg: 'h-11 text-sm pl-10 pr-10',
  };

  const iconSize = {
    sm: 'w-3 h-3',
    md: 'w-3.5 h-3.5',
    lg: 'w-4 h-4',
  };

  const iconOffset = {
    sm: 'left-2',
    md: 'left-2.5',
    lg: 'left-3',
  };

  return (
    <div className={`relative flex-shrink-0 ${className}`}>
      {/* Search Icon */}
      <Search
        className={`absolute top-1/2 -translate-y-1/2 ${iconOffset[size]} ${iconSize[size]} text-slate-500 pointer-events-none`}
      />

      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-xl bg-slate-900/60 border border-slate-800 text-slate-200
          placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50
          focus:ring-1 focus:ring-indigo-500/20 transition-all duration-200
          ${sizeClasses[size]}`}
        style={{ fontFamily: 'inherit' }}
      />

      {/* Clear Button */}
      {clearable && value && (
        <button
          type="button"
          onClick={handleClear}
          className={`absolute top-1/2 -translate-y-1/2 right-2 text-slate-500 hover:text-slate-300 transition-colors`}
          aria-label="Clear search"
        >
          <X className={iconSize[size]} />
        </button>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SearchableSelect — Dropdown with built-in search filter
// Drop-in replacement for long <select> elements.
//
// Props:
//   options       – array of { value, label, meta? } — meta shown as a dim subtitle
//   value         – currently selected value string
//   onChange      – setter called with the selected value string
//   placeholder   – text shown when nothing selected
//   searchPlaceholder – placeholder inside the search box in the dropdown
//   className     – extra wrapper classes
//   disabled      – disables the trigger
//   emptyLabel    – message when no options match (default: "No results found")
// ─────────────────────────────────────────────────────────────────────────────
export interface SelectOption {
  value: string;
  label: string;
  /** Optional secondary info shown beneath the label */
  meta?: string;
  /** Optional color dot indicator (tailwind bg-* class, e.g. 'bg-emerald-500') */
  dot?: string;
}

interface SearchableSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  className?: string;
  disabled?: boolean;
  emptyLabel?: string;
  id?: string;
}

export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = 'Select…',
  searchPlaceholder = 'Search…',
  className = '',
  disabled = false,
  emptyLabel = 'No results found',
  id,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Focus search when opened
  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => searchRef.current?.focus(), 50);
    }
  }, [open]);

  const filtered = options.filter((o) =>
    o.label.toLowerCase().includes(query.toLowerCase()) ||
    o.meta?.toLowerCase().includes(query.toLowerCase())
  );

  const selected = options.find((o) => o.value === value);

  const handleSelect = (val: string) => {
    onChange(val);
    setOpen(false);
    setQuery('');
  };

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setOpen(false);
    } else if (e.key === 'Enter' && filtered.length === 1) {
      handleSelect(filtered[0].value);
    }
  }, [filtered]);

  return (
    <div ref={containerRef} className={`relative ${className}`} id={id}>
      {/* Trigger */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full h-9 flex items-center justify-between gap-2 px-3 rounded-xl
          bg-slate-900/60 border text-xs font-medium transition-all duration-200 text-left
          ${disabled ? 'opacity-50 cursor-not-allowed border-slate-800' : 'cursor-pointer hover:border-indigo-500/40'}
          ${open ? 'border-indigo-500/50 ring-1 ring-indigo-500/20' : 'border-slate-800'}`}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {selected?.dot && (
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${selected.dot}`} />
          )}
          {selected ? (
            <span className="text-slate-200 truncate">{selected.label}</span>
          ) : (
            <span className="text-slate-500">{placeholder}</span>
          )}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-500 flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Dropdown Panel */}
      {open && (
        <div
          role="listbox"
          className="absolute z-50 mt-1.5 w-full min-w-[180px] rounded-xl bg-slate-950/95
            border border-slate-800 shadow-2xl backdrop-blur-xl overflow-hidden
            animate-in fade-in slide-in-from-top-2 duration-150"
          style={{ maxHeight: 320 }}
          onKeyDown={handleKeyDown}
        >
          {/* Search Input inside dropdown */}
          <div className="p-2 border-b border-slate-900">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-600 pointer-events-none" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full h-7 pl-7 pr-3 rounded-lg bg-slate-900 border border-slate-800
                  text-[11px] text-slate-200 placeholder:text-slate-600
                  focus:outline-none focus:border-indigo-500/40 transition-colors"
                style={{ fontFamily: 'inherit' }}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-400"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          </div>

          {/* Options List */}
          <div className="overflow-y-auto" style={{ maxHeight: 256 }}>
            {filtered.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-600">{emptyLabel}</div>
            ) : (
              filtered.map((option) => {
                const isSelected = option.value === value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(option.value)}
                    className={`w-full text-left flex items-center gap-2.5 px-3 py-2 text-xs transition-colors
                      ${isSelected
                        ? 'bg-indigo-500/10 text-indigo-300'
                        : 'text-slate-300 hover:bg-slate-900/80 hover:text-white'
                      }`}
                  >
                    {option.dot && (
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${option.dot}`} />
                    )}
                    <span className="flex-1 min-w-0">
                      <span className="block truncate font-medium">{option.label}</span>
                      {option.meta && (
                        <span className="block truncate text-[10px] text-slate-500 mt-0.5">{option.meta}</span>
                      )}
                    </span>
                    {isSelected && <Check className="w-3 h-3 text-indigo-400 flex-shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// useSearch — Utility hook for quickly filtering any array by a search string.
//
// Usage:
//   const { query, setQuery, filtered } = useSearch(myArray, (item) => [item.name, item.email]);
// ─────────────────────────────────────────────────────────────────────────────
export function useSearch<T>(
  items: T[],
  getSearchFields: (item: T) => (string | undefined | null)[]
) {
  const [query, setQuery] = useState('');

  const filtered = query.trim() === ''
    ? items
    : items.filter((item) => {
        const q = query.toLowerCase();
        return getSearchFields(item).some(
          (field) => field?.toLowerCase().includes(q)
        );
      });

  return { query, setQuery, filtered };
}
