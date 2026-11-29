import React, { lazy, Suspense, useState, useMemo } from 'react';
import { Territory, Person } from '../../types';
import { useApp } from '../../context/AppContext';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { Avatar } from '../common/Avatar';
import { PageHeader } from '../common/PageHeader';
import { PrimaryButton, PrimaryFAB } from '../common/PrimaryButton';
import {
  MapPin,
  List,
  Map as MapIcon,
  Plus,
  Edit2,
  Trash2,
  Users,
  X,
  ChevronRight,
  MoreVertical,
} from 'lucide-react';

const territoryViews = [
  { id: 'list', label: 'List', icon: List },
  { id: 'map', label: 'Map', icon: MapIcon },
] as const;

const ContactMapView = lazy(() => import('../map/ContactMapView').then(({ ContactMapView }) => ({ default: ContactMapView })));

export const TerritoriesView: React.FC = () => {
  const {
    territories,
    people,
    saveTerritory,
    deleteTerritory,
    showToast,
    setSelectedPersonId,
    setActiveTab,
  } = useApp();

  const [view, setView] = useState<(typeof territoryViews)[number]['id']>('list');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTerritoryName, setNewTerritoryName] = useState('');
  const [editingTerritory, setEditingTerritory] = useState<Territory | null>(null);
  const [editTerritoryName, setEditTerritoryName] = useState('');
  const [openMenuTerritoryId, setOpenMenuTerritoryId] = useState<string | null>(null);

  // Confirmation dialogs
  const [showEditConfirmDialog, setShowEditConfirmDialog] = useState(false);
  const [territoryToDelete, setTerritoryToDelete] = useState<Territory | null>(null);

  // View territory contacts drawer/modal
  const [viewingTerritory, setViewingTerritory] = useState<Territory | null>(null);

  // Group people by territory
  const countByTerritory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of people) {
      if (p.territoryId) {
        counts.set(p.territoryId, (counts.get(p.territoryId) || 0) + 1);
      }
    }
    return counts;
  }, [people]);

  // People in currently viewed territory
  const viewingPeople = useMemo(() => {
    if (!viewingTerritory) return [];
    return people.filter((p) => p.territoryId === viewingTerritory.id);
  }, [people, viewingTerritory]);

  const handleCreateTerritory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTerritoryName.trim()) return;

    try {
      await saveTerritory({ name: newTerritoryName.trim() });
      showToast('Territory created', 'success');
      setNewTerritoryName('');
      setIsAddModalOpen(false);
    } catch {
      showToast('Failed to create territory', 'error');
    }
  };

  const handleInitiateEdit = (terr: Territory) => {
    setEditingTerritory(terr);
    setEditTerritoryName(terr.name);
  };

  const handleRequestSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTerritoryName.trim()) return;
    if (editingTerritory && editTerritoryName.trim() === editingTerritory.name) {
      setEditingTerritory(null);
      return;
    }
    setShowEditConfirmDialog(true);
  };

  const handleConfirmEdit = async () => {
    if (!editingTerritory) return;
    try {
      await saveTerritory({
        id: editingTerritory.id,
        name: editTerritoryName.trim(),
      });
      showToast('Territory updated', 'success');
      setShowEditConfirmDialog(false);
      setEditingTerritory(null);
    } catch {
      showToast('Failed to update territory', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!territoryToDelete) return;
    try {
      await deleteTerritory(territoryToDelete.id);
      showToast('Territory deleted', 'info');
      setTerritoryToDelete(null);
      if (viewingTerritory?.id === territoryToDelete.id) {
        setViewingTerritory(null);
      }
    } catch {
      showToast('Failed to delete territory', 'error');
    }
  };

  const handleOpenPerson = (person: Person) => {
    setSelectedPersonId(person.id);
    setActiveTab('records');
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-3 pb-28 pt-6 sm:px-6 lg:px-9 lg:pt-10">
      <PageHeader title="Territories">
        {view === 'list' && territories.length > 0 && (
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="hidden h-11 shrink-0 cursor-pointer items-center gap-2 rounded-[14px] bg-primary px-4 text-sm font-semibold text-white shadow-xs transition-all hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.98] sm:inline-flex"
          >
            <Plus className="size-4 stroke-[2.5]" aria-hidden="true" />
            <span>New Territory</span>
          </button>
        )}
      </PageHeader>

      <div role="group" aria-label="Territory view" className="mb-4 inline-flex gap-1 rounded-2xl border border-outline bg-soft p-1 sm:mb-5">
        {territoryViews.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={view === id}
            onClick={() => setView(id)}
            className={`flex min-h-11 min-w-24 cursor-pointer items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              view === id ? 'bg-primary text-white' : 'text-primary hover:bg-soft-strong'
            }`}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {view === 'map' ? (
        <Suspense fallback={<p role="status" className="grid min-h-[350px] place-items-center rounded-[20px] border border-outline bg-surface text-sm text-muted">Loading map…</p>}>
          <ContactMapView />
        </Suspense>
      ) : (
        <div>
          {territories.length > 0 && (
            <p className="mb-3 px-1 text-sm text-muted sm:px-0">
              <span className="font-semibold tabular-nums text-ink">{territories.length}</span>{' '}
              {territories.length === 1 ? 'territory' : 'territories'}
            </p>
          )}
          {territories.length === 0 ? (
            <div className="py-16 text-center max-w-sm mx-auto">
              <div className="w-16 h-16 bg-surface border border-outline text-primary rounded-[20px] shadow-e1 flex items-center justify-center mx-auto mb-4">
                <MapPin className="w-8 h-8 stroke-[1.75]" />
              </div>
              <h2 className="text-xl font-bold text-ink">No territories yet</h2>
              <p className="text-sm text-muted mt-1.5 leading-relaxed">
                Create territories to group your contacts by area.
              </p>
              <div className="mt-5">
                <PrimaryButton
                  onClick={() => setIsAddModalOpen(true)}
                  icon={<Plus className="w-5 h-5 stroke-[2.5]" />}
                >
                  Add your first territory
                </PrimaryButton>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
              {territories.map((terr) => {
                const memberCount = countByTerritory.get(terr.id) || 0;
                const isMenuOpen = openMenuTerritoryId === terr.id;

                return (
                  <div
                    key={terr.id}
                    className="glass-card glass-card--interactive flex min-h-16 w-full items-center gap-1 rounded-[20px] p-4"
                  >
                    <button
                      type="button"
                      onClick={() => setViewingTerritory(terr)}
                      className="group flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-[14px] border border-primary/20 bg-primary/10 text-primary">
                        <MapPin className="size-5" aria-hidden="true" />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="font-heading line-clamp-2 wrap-anywhere text-base leading-snug text-ink transition-colors group-hover:text-primary">
                          {terr.name}
                        </span>
                        <span className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
                          <Users className="size-4 shrink-0 text-muted/70" aria-hidden="true" />
                          <span className="font-mono tabular-nums font-medium text-ink">{memberCount}</span>{' '}
                          <span>{memberCount === 1 ? 'contact' : 'contacts'}</span>
                        </span>
                      </span>
                      <ChevronRight className="size-5 shrink-0 text-muted/60 transition-colors group-hover:text-primary" aria-hidden="true" />
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      {/* Overflow "⋯" menu */}
                      <div className="relative" onKeyDown={(event) => {
                        if (event.key !== 'Escape' || !isMenuOpen) return;
                        event.preventDefault();
                        setOpenMenuTerritoryId(null);
                        event.currentTarget.querySelector('button')?.focus();
                      }}>
                        <button
                          type="button"
                          onClick={() => setOpenMenuTerritoryId(isMenuOpen ? null : terr.id)}
                          className="flex size-11 cursor-pointer items-center justify-center rounded-[12px] text-muted transition-colors hover:bg-soft-strong hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
                          aria-label={`Options for ${terr.name}`}
                          aria-expanded={isMenuOpen}
                        >
                          <MoreVertical className="w-5 h-5" />
                        </button>

                        {isMenuOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-40"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenMenuTerritoryId(null);
                              }}
                            />
                            <div
                              className="absolute right-0 top-full mt-1 z-50 w-36 bg-surface rounded-[14px] border border-outline shadow-e3 py-1.5 overflow-hidden animate-in fade-in duration-100"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuTerritoryId(null);
                                  handleInitiateEdit(terr);
                                }}
                                className="w-full min-h-[44px] px-3.5 py-2 text-left text-sm font-semibold text-ink hover:bg-soft flex items-center gap-2.5 transition-colors cursor-pointer"
                              >
                                <Edit2 className="w-4 h-4 text-muted" />
                                <span>Rename</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuTerritoryId(null);
                                  setTerritoryToDelete(terr);
                                }}
                                className="w-full min-h-[44px] px-3.5 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4 text-red-500" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </>
                        )}
                      </div>

                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {territories.length > 0 && (
            <PrimaryFAB
              className="sm:hidden"
              onClick={() => setIsAddModalOpen(true)}
              ariaLabel="Add territory"
            />
          )}
        </div>
      )}

      {/* Add Territory Modal */}
      {isAddModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div
            className="w-full max-w-sm bg-surface rounded-[16px] border border-outline shadow-e3 overflow-hidden p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-outline">
              <h2 className="text-base font-bold text-ink">Add Territory</h2>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="min-h-[44px] min-w-[44px] p-2 text-muted hover:text-ink rounded-[12px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTerritory} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-ink mb-1.5">
                  Territory Name
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newTerritoryName}
                  onChange={(e) => setNewTerritoryName(e.target.value)}
                  placeholder="e.g. North District, Downtown, West Zone"
                  className="w-full h-12 px-3.5 text-base text-ink bg-surface border border-outline rounded-[14px] focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="min-h-[52px] px-5 py-2 text-base font-medium text-ink bg-surface border border-outline hover:bg-soft rounded-[14px] transition-colors"
                >
                  Cancel
                </button>
                <PrimaryButton type="submit">
                  Create Territory
                </PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Territory Form Modal */}
      {editingTerritory && !showEditConfirmDialog && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div
            className="w-full max-w-sm bg-surface rounded-[16px] border border-outline shadow-e3 overflow-hidden p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-outline">
              <h2 className="text-base font-bold text-ink">Rename Territory</h2>
              <button
                type="button"
                onClick={() => setEditingTerritory(null)}
                className="min-h-[44px] min-w-[44px] p-2 text-muted hover:text-ink rounded-[12px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRequestSaveEdit} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-ink mb-1.5">
                  Territory Name
                </label>
                <input
                  type="text"
                  required
                  value={editTerritoryName}
                  onChange={(e) => setEditTerritoryName(e.target.value)}
                  className="w-full h-12 px-3.5 text-base text-ink bg-surface border border-outline rounded-[14px] focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTerritory(null)}
                  className="min-h-[52px] px-5 py-2 text-base font-medium text-ink bg-surface border border-outline hover:bg-soft rounded-[14px] transition-colors"
                >
                  Cancel
                </button>
                <PrimaryButton type="submit">
                  Save
                </PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Territory Contacts Drawer */}
      {viewingTerritory && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-ink/40 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div
            className="w-full max-w-md bg-surface rounded-[16px] border border-outline shadow-e3 overflow-hidden flex flex-col max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline shrink-0">
              <div>
                <h2 className="text-base font-bold text-ink flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-primary" />
                  {viewingTerritory.name}
                </h2>
                <p className="text-sm text-muted font-normal mt-0.5">
                  {viewingPeople.length} {viewingPeople.length === 1 ? 'contact' : 'contacts'} in this territory
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingTerritory(null)}
                className="min-h-[44px] min-w-[44px] p-2 text-muted hover:text-ink rounded-[12px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1 space-y-2.5">
              {viewingPeople.length === 0 ? (
                <div className="py-8 text-center text-muted">
                  <Users className="w-8 h-8 mx-auto text-muted/40 mb-2" />
                  <p className="text-base font-semibold text-ink">No contacts in this territory</p>
                  <p className="text-sm text-muted mt-1">
                    Assign contacts to this territory by editing them in the Contacts tab.
                  </p>
                </div>
              ) : (
                viewingPeople.map((person) => (
                  <div
                    key={person.id}
                    onClick={() => {
                      setViewingTerritory(null);
                      handleOpenPerson(person);
                    }}
                    className="flex items-center justify-between p-3.5 rounded-[14px] border border-outline bg-surface hover:bg-soft cursor-pointer transition-colors shadow-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar photoRef={person.photoRef} name={person.name} size="sm" />
                      <span className="text-base font-semibold text-ink truncate">
                        {person.name}
                      </span>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted/60" />
                  </div>
                ))
              )}
            </div>

            <div className="p-3 border-t border-outline bg-surface flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setViewingTerritory(null)}
                className="min-h-[44px] px-5 py-2 text-sm font-semibold text-ink bg-surface border border-outline hover:bg-soft rounded-[12px] transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Territory Confirmation with Admin warning */}
      <ConfirmDialog
        isOpen={showEditConfirmDialog}
        title="Rename Territory?"
        message="Territory changes affect organizational structure. Please contact your Admin before making structural changes.\n\nDo you want to proceed with renaming this territory?"
        confirmLabel="Rename"
        cancelLabel="Cancel"
        onConfirm={handleConfirmEdit}
        onCancel={() => setShowEditConfirmDialog(false)}
      />

      {/* Delete Territory Confirmation with Admin warning */}
      <ConfirmDialog
        isOpen={territoryToDelete !== null}
        title="Delete Territory?"
        message={`Territory changes affect organizational structure. Please contact your Admin before making structural changes.\n\nDeleting "${territoryToDelete?.name}" will unassign all contacts currently in it. Contacts will not be deleted.`}
        confirmLabel="Delete Territory"
        cancelLabel="Cancel"
        isDestructive={true}
        onConfirm={handleConfirmDelete}
        onCancel={() => setTerritoryToDelete(null)}
      />
    </main>
  );
};
