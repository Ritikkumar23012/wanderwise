import { useEffect, useId, useMemo, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import type { Destination } from '@/types';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';

interface DestinationAutocompleteProps {
  destinations: Destination[];
  value: string | null;
  onChange: (id: string | null) => void;
  error?: string;
}

export function DestinationAutocomplete({
  destinations,
  value,
  onChange,
  error,
}: DestinationAutocompleteProps) {
  const listId = useId();
  const selected = destinations.find((destination) => destination.id === value);
  const [query, setQuery] = useState(selected?.name ?? '');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (selected) setQuery(selected.name);
  }, [selected?.id]);

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized || normalized === selected?.name.toLowerCase()) {
      return destinations.slice(0, 5);
    }
    return destinations.filter((destination) =>
      [destination.name, destination.state, ...destination.tags]
        .join(' ')
        .toLowerCase()
        .includes(normalized),
    );
  }, [destinations, query, selected?.name]);

  const choose = (destination: Destination) => {
    setQuery(destination.name);
    onChange(destination.id);
    setOpen(false);
    setActiveIndex(0);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) setOpen(true);
      setActiveIndex((index) => Math.min(results.length - 1, index + 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(0, index - 1));
    } else if (event.key === 'Enter' && open && results[activeIndex]) {
      event.preventDefault();
      choose(results[activeIndex]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <Input
        label="Destination"
        placeholder="Where to? Try Jaipur, Goa or Manali"
        value={query}
        error={error}
        leftIcon={<MapPin className="h-4 w-4" aria-hidden="true" />}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          open && results[activeIndex] ? `${listId}-${results[activeIndex].id}` : undefined
        }
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onChange={(event) => {
          setQuery(event.target.value);
          onChange(null);
          setOpen(true);
          setActiveIndex(0);
        }}
        onKeyDown={onKeyDown}
      />
      {open ? (
        <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-ink-900/10 bg-white shadow-lift dark:border-white/15 dark:bg-ink-800">
          {results.length > 0 ? (
            <ul id={listId} role="listbox" aria-label="Destinations" className="max-h-72 overflow-y-auto p-1.5">
              {results.map((destination, index) => (
                <li key={destination.id}>
                  <button
                    type="button"
                    id={`${listId}-${destination.id}`}
                    role="option"
                    aria-selected={destination.id === value}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      choose(destination);
                    }}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition',
                      index === activeIndex
                        ? 'bg-brand-50 dark:bg-brand-500/15'
                        : 'hover:bg-sand-100 dark:hover:bg-white/5',
                    )}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600/10 text-brand-700 dark:bg-brand-400/10 dark:text-brand-200">
                      <Search className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-bold text-ink-900 dark:text-white">
                          {destination.name}
                        </span>
                        <span className="text-xs text-ink-700/70 dark:text-sand-100/70">
                          {destination.state}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-ink-700/70 dark:text-sand-100/70">
                        {destination.tagline}
                      </span>
                    </span>
                    {destination.live || destination.meta?.source === 'live' ? (
                      <Badge tone="brand" className="hidden shrink-0 sm:inline-flex">
                        Live
                      </Badge>
                    ) : (
                      <Badge tone="outline" className="hidden shrink-0 sm:inline-flex">
                        {destination.idealDays} days
                      </Badge>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-4 py-6 text-center">
              <p className="text-sm font-semibold text-ink-900 dark:text-white">
                No destinations match “{query}”.
              </p>
              <p className="mt-1 text-xs text-ink-700/70 dark:text-sand-100/70">
                Try Jaipur, Goa or Manali, or use “Pick destination on the map” for any point on
                Earth.
              </p>
            </div>
          )}
          <div className="border-t border-ink-900/[0.06] px-4 py-2 text-[11px] font-medium text-ink-700/70 dark:border-white/10 dark:text-sand-100/70">
            {destinations.length} destinations · map picks load live data
          </div>
        </div>
      ) : null}
    </div>
  );
}
