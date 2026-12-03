import { Search, X } from 'lucide-react';
import type { GroupCode, SlotFilterStatus } from '../../types/player';

export type GroupFilterValue = 'ALL' | GroupCode;

export interface PlayerFiltersProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedGroup: GroupFilterValue;
  onGroupChange: (group: GroupFilterValue) => void;
  slotStatus: SlotFilterStatus;
  onSlotStatusChange: (status: SlotFilterStatus) => void;
}

const GROUP_OPTIONS: { label: string; value: GroupFilterValue }[] = [
  { label: 'All Groups', value: 'ALL' },
  { label: 'Group A', value: 'A' },
  { label: 'Group B', value: 'B' },
  { label: 'Group C', value: 'C' },
  { label: 'Group D', value: 'D' },
];

const STATUS_OPTIONS: { label: string; value: SlotFilterStatus }[] = [
  { label: 'All 16 Slots', value: 'all' },
  { label: 'Registered', value: 'registered' },
  { label: 'Unregistered', value: 'unregistered' },
];

export function PlayerFilters({
  searchQuery,
  onSearchChange,
  selectedGroup,
  onGroupChange,
  slotStatus,
  onSlotStatusChange,
}: PlayerFiltersProps) {
  return (
    <div className="rounded-xl border border-border-hairline bg-surface p-4 sm:p-5 shadow-card space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search by player name or Student ID..."
            aria-label="Search players by name or Student ID"
            className="h-10 w-full rounded-lg border border-border-hairline bg-canvas pl-10 pr-9 text-sm text-ink placeholder:text-ink-subtle focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search query"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Filter by group"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-surface-muted p-1 border border-border-hairline"
          >
            {GROUP_OPTIONS.map((option) => {
              const active = selectedGroup === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onGroupChange(option.value)}
                  className={[
                    'rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                    active
                      ? 'bg-navy text-white dark:bg-gold dark:text-navy-950 shadow-xs'
                      : 'text-ink-muted hover:text-ink',
                  ].join(' ')}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Filter by registration status"
            className="inline-flex items-center gap-1 rounded-lg bg-surface-muted p-1 border border-border-hairline"
          >
            {STATUS_OPTIONS.map((option) => {
              const active = slotStatus === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onSlotStatusChange(option.value)}
                  className={[
                    'rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                    active
                      ? 'bg-surface text-ink shadow-xs border border-border-hairline'
                      : 'text-ink-muted hover:text-ink',
                  ].join(' ')}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
