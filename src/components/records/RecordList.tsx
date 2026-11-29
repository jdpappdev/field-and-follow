import React, { useState, useMemo, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { RecordCard } from './RecordCard';
import { RecordFormModal } from './RecordFormModal';
import { FilterModal, SortMethod } from './FilterModal';
import { PrimaryButton, PrimaryFAB } from '../common/PrimaryButton';
import { PageHeader } from '../common/PageHeader';
import { Search, Plus, UserPlus, Filter, X } from 'lucide-react';

export const RecordList: React.FC = () => {
  const { people, territories, visits, setSelectedPersonId } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [selectedTerritoryFilter, setSelectedTerritoryFilter] = useState<string>('all');
  const [selectedSortMethod, setSelectedSortMethod] = useState<SortMethod>('name-asc');
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const searchToggleRef = useRef<HTMLButtonElement>(null);

  // Map territory id to Territory for rapid O(1) lookup
  const territoryMap = useMemo(() => {
    const map = new Map();
    for (const terr of territories) {
      map.set(terr.id, terr);
    }
    return map;
  }, [territories]);

  // Map person id to latest visit for rapid O(1) lookup
  const latestVisitMap = useMemo(() => {
    const map = new Map();
    for (const visit of visits) {
      const currentLatest = map.get(visit.personId);
      if (!currentLatest || new Date(visit.visitedAt).getTime() > new Date(currentLatest.visitedAt).getTime()) {
        map.set(visit.personId, visit);
      }
    }
    return map;
  }, [visits]);

  // Filtered and sorted contacts
  const filteredPeople = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const matched = people.filter((person) => {
      // Search filter
      const matchesSearch =
        !query || person.name.toLowerCase().includes(query);

      // Territory filter
      let matchesTerritory = true;
      if (selectedTerritoryFilter === 'all') {
        matchesTerritory = true;
      } else if (selectedTerritoryFilter === 'unassigned') {
        matchesTerritory = !person.territoryId;
      } else {
        matchesTerritory = person.territoryId === selectedTerritoryFilter;
      }

      return matchesSearch && matchesTerritory;
    });

    // Apply sorting
    return matched.sort((a, b) => {
      if (selectedSortMethod === 'name-asc') {
        return a.name.localeCompare(b.name);
      }
      if (selectedSortMethod === 'name-desc') {
        return b.name.localeCompare(a.name);
      }
      if (selectedSortMethod === 'visited-recent') {
        const visitA = latestVisitMap.get(a.id);
        const visitB = latestVisitMap.get(b.id);
        const timeA = visitA ? new Date(visitA.visitedAt).getTime() : 0;
        const timeB = visitB ? new Date(visitB.visitedAt).getTime() : 0;
        if (timeA !== timeB) {
          return timeB - timeA; // Most recently visited first
        }
        return a.name.localeCompare(b.name);
      }
      if (selectedSortMethod === 'visited-oldest') {
        const visitA = latestVisitMap.get(a.id);
        const visitB = latestVisitMap.get(b.id);
        // Contacts with recorded visits appear before those with no visits
        if (visitA && !visitB) return -1;
        if (!visitA && visitB) return 1;
        if (visitA && visitB) {
          const timeA = new Date(visitA.visitedAt).getTime();
          const timeB = new Date(visitB.visitedAt).getTime();
          if (timeA !== timeB) {
            return timeA - timeB; // Oldest visit first
          }
        }
        return a.name.localeCompare(b.name);
      }
      return 0;
    });
  }, [people, searchQuery, selectedTerritoryFilter, selectedSortMethod, latestVisitMap]);

  const isFilterActive = selectedTerritoryFilter !== 'all' || selectedSortMethod !== 'name-asc';
  const visibleCount = filteredPeople.length;

  function closeSearch() {
    setIsSearchOpen(false);
    setSearchQuery('');
    searchToggleRef.current?.focus();
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-3 pb-28 pt-6 sm:px-6 lg:px-9 lg:pt-10">
      <PageHeader title="Contact">
        {/* Desktop / Tablet Persistent Search, Filter & Action (Visible sm: and up) */}
        <div className="hidden sm:flex items-center gap-2.5 flex-1 max-w-lg justify-end">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              ref={desktopSearchRef}
              type="text"
              aria-label="Search contacts"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search contacts..."
              className="w-full h-11 pl-9 pr-9 text-sm text-ink bg-canvas/60 hover:bg-canvas focus:bg-surface border border-outline rounded-[14px] focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  desktopSearchRef.current?.focus();
                }}
                className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-muted hover:text-ink"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsFilterModalOpen(true)}
            className={`h-11 min-h-[44px] px-3.5 inline-flex items-center gap-2 rounded-[14px] border text-sm font-semibold transition-all select-none cursor-pointer shrink-0 ${
              isFilterActive
                ? 'bg-primary/10 border-primary/30 text-primary'
                : 'bg-surface border-outline text-ink hover:bg-soft shadow-xs'
            }`}
          >
            <Filter className={`w-4 h-4 ${isFilterActive ? 'text-primary' : 'text-muted'}`} />
            <span>Filter</span>
            {isFilterActive && (
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            )}
          </button>

          {people.length > 0 && (
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-[14px] bg-primary px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Plus className="size-4 stroke-[2.5]" aria-hidden="true" />
              <span className="hidden md:inline">New Contact</span>
              <span className="md:hidden">Add</span>
            </button>
          )}
        </div>

        {/* Mobile Actions: Compact Search Trigger + Filter (sm:hidden) */}
        <div className="flex sm:hidden items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsFilterModalOpen(true)}
            className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-[14px] flex items-center justify-center transition-all duration-200 border select-none ${
              isFilterActive
                ? 'bg-primary/10 text-primary border-primary/30'
                : 'text-muted hover:text-ink hover:bg-soft-strong border-transparent'
            }`}
            aria-label="Filter contacts"
          >
            <Filter className="w-5 h-5 stroke-[2]" />
          </button>

          <button
            ref={searchToggleRef}
            type="button"
            onClick={() => isSearchOpen ? closeSearch() : setIsSearchOpen(true)}
            className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-[14px] flex items-center justify-center transition-all duration-200 border select-none ${
              isSearchOpen || searchQuery
                ? 'bg-primary/10 text-primary border-primary/30'
                : 'text-muted hover:text-ink hover:bg-soft-strong border-transparent'
            }`}
            aria-label={isSearchOpen ? 'Close search' : 'Search contacts'}
            aria-expanded={isSearchOpen}
            title={isSearchOpen ? 'Close search' : 'Search contacts'}
          >
            <Search className="w-5 h-5 stroke-[2]" />
          </button>
        </div>
      </PageHeader>

      {/* Mobile Expanded Search Field (shown when opened on small screens) */}
      {isSearchOpen && (
        <div className="mb-3 flex items-center gap-2 sm:hidden">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              ref={searchInputRef}
              type="text"
              aria-label="Search contacts"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && !event.nativeEvent.isComposing) closeSearch();
              }}
              placeholder="Search by contact name..."
              className="w-full h-11 pl-10 pr-10 text-base text-ink bg-surface border border-outline rounded-[14px] focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted hover:text-ink"
                aria-label="Clear search text"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={closeSearch}
            className="min-h-[44px] px-3.5 text-sm font-semibold text-muted hover:text-ink hover:bg-soft-strong rounded-[14px] transition-colors whitespace-nowrap"
          >
            Cancel
          </button>
        </div>
      )}
      {people.length > 0 && (
        <p role="status" className="mb-3 px-1 text-sm text-muted sm:px-0">
          <span className="font-semibold tabular-nums text-ink">{visibleCount}</span>{' '}
          {visibleCount !== people.length && `of ${people.length} `}
          {people.length === 1 ? 'person' : 'people'}
        </p>
      )}
      <div>
        {/* Active territory filter indicator if filtered */}
        {selectedTerritoryFilter !== 'all' && (
          <div className="mb-3.5 flex items-center justify-between bg-surface px-3.5 py-2 rounded-[14px] border border-outline text-xs sm:text-sm text-muted">
            <span>
              Filtered by Territory: <strong className="font-semibold text-ink">{selectedTerritoryFilter === 'unassigned' ? 'Unassigned' : territoryMap.get(selectedTerritoryFilter)?.name || 'Filtered'}</strong>
            </span>
            <button
              type="button"
              onClick={() => setSelectedTerritoryFilter('all')}
              className="text-primary font-semibold hover:underline"
            >
              Clear
            </button>
          </div>
        )}

        {people.length === 0 ? (
          /* Empty state when no people in DB */
          <div className="py-16 text-center max-w-sm mx-auto">
            <div className="w-16 h-16 bg-surface border border-outline text-primary rounded-[20px] shadow-e1 flex items-center justify-center mx-auto mb-4">
              <UserPlus className="w-8 h-8 stroke-[1.75]" />
            </div>
            <h2 className="text-xl font-bold text-ink">No contacts yet</h2>
            <p className="text-sm text-muted mt-1.5 leading-relaxed">
              Add your first contact to start keeping track of visits.
            </p>
            <div className="mt-5">
              <PrimaryButton
                onClick={() => setIsAddModalOpen(true)}
                icon={<Plus className="w-5 h-5 stroke-[2.5]" />}
              >
                Add your first contact
              </PrimaryButton>
            </div>
          </div>
        ) : filteredPeople.length === 0 ? (
          /* Filtered empty state */
          <div className="py-12 text-center text-muted">
            <p className="text-base font-semibold text-ink">No matching contacts found</p>
            <p className="text-sm text-muted mt-1">
              Try adjusting your search query or territory filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedTerritoryFilter('all');
                setSelectedSortMethod('name-asc');
                setIsSearchOpen(false);
              }}
              className="mt-3 min-h-[44px] px-4 text-sm font-semibold text-primary hover:underline"
            >
              Reset filters
            </button>
          </div>
        ) : (
          /* Contact list: responsive 1-col on mobile, 2-col on tablet/laptop, 3-col on desktop */
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
            {filteredPeople.map((person) => (
              <RecordCard
                key={person.id}
                person={person}
                territory={person.territoryId ? territoryMap.get(person.territoryId) || null : null}
                latestVisit={latestVisitMap.get(person.id) || null}
                onClick={() => setSelectedPersonId(person.id)}
              />
            ))}
          </div>
        )}
      </div>

      {people.length > 0 && (
        <PrimaryFAB
          className="sm:hidden"
          onClick={() => setIsAddModalOpen(true)}
          ariaLabel="Add contact"
        />
      )}

      {/* Add Contact Modal */}
      <RecordFormModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSaved={(newPerson) => {
          setSelectedPersonId(newPerson.id);
        }}
      />

      {/* Filter and Sort Modal */}
      <FilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        territories={territories}
        selectedTerritory={selectedTerritoryFilter}
        selectedSort={selectedSortMethod}
        onApply={(territory, sort) => {
          setSelectedTerritoryFilter(territory);
          setSelectedSortMethod(sort);
        }}
        onClear={() => {
          setSelectedTerritoryFilter('all');
          setSelectedSortMethod('name-asc');
        }}
      />
    </main>
  );
};
