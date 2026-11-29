import { dateKey, formatDate, isDateKey } from '../../utils/dates';
import React, { useState } from 'react';
import { Person, Visit } from '../../types';
import { useApp } from '../../context/AppContext';
import { getExternalUrl } from '../../services/dataService';
import { Avatar } from '../common/Avatar';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { PrimaryButton } from '../common/PrimaryButton';
import { RecordFormModal } from './RecordFormModal';
import { VisitFormModal } from './VisitFormModal';
import { VisitHoursMonthPicker } from '../planner/VisitHoursMonthPicker';
import { formatVisitDuration, isVisitDuration, summarizeVisitHours } from '../../utils/visitHours';
import {
  ArrowLeft,
  Edit2,
  Trash2,
  MapPin,
  ExternalLink,
  Navigation,
  MessageCircle,
  Plus,
  Calendar,
  Clock,
  X,
  MoreVertical,
} from 'lucide-react';

interface RecordDetailProps {
  person: Person;
  onBack: () => void;
}

export const RecordDetail: React.FC<RecordDetailProps> = ({ person, onBack }) => {
  const {
    territories,
    getVisitsForPerson,
    deletePerson,
    savePerson,
    saveVisit,
    deleteVisit,
    showToast,
    loadPhotoUrl,
  } = useApp();

  const [isEditingContact, setIsEditingContact] = useState(false);
  const [showDeleteContactDialog, setShowDeleteContactDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isHeaderMenuOpen, setIsHeaderMenuOpen] = useState(false);
  const [openVisitMenuId, setOpenVisitMenuId] = useState<string | null>(null);

  // Full photo view
  const [showFullPhoto, setShowFullPhoto] = useState(false);
  const [fullPhotoUrl, setFullPhotoUrl] = useState<string | null>(null);

  // Visit management state
  const [hoursMonth, setHoursMonth] = useState(() => dateKey().slice(0, 7));
  const [isAddingVisit, setIsAddingVisit] = useState(false);
  const [editingVisit, setEditingVisit] = useState<Visit | null>(null);
  const [visitToDelete, setVisitToDelete] = useState<Visit | null>(null);

  // Location updating
  const [isLocating, setIsLocating] = useState(false);
  const [pendingCoords, setPendingCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [showReplaceLocationDialog, setShowReplaceLocationDialog] = useState(false);

  const visits = getVisitsForPerson(person.id);
  const { total: contactHours } = summarizeVisitHours(visits, hoursMonth);
  const territory = territories.find((t) => t.id === person.territoryId);

  // Delete contact confirmation
  const handleConfirmDeleteContact = async () => {
    try {
      setIsDeleting(true);
      await deletePerson(person.id);
      showToast('Contact and visit history deleted', 'info');
      onBack();
    } catch (err: unknown) {
      console.error(err);
      showToast('Failed to delete contact', 'error');
    } finally {
      setIsDeleting(false);
      setShowDeleteContactDialog(false);
    }
  };

  // Location update in detail view
  const handleUpdateLocation = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported on this device', 'error');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setIsLocating(false);
        const newLat = parseFloat(pos.coords.latitude.toFixed(6));
        const newLng = parseFloat(pos.coords.longitude.toFixed(6));

        if (person.latitude !== null && person.longitude !== null) {
          if (person.latitude !== newLat || person.longitude !== newLng) {
            setPendingCoords({ lat: newLat, lng: newLng });
            setShowReplaceLocationDialog(true);
            return;
          }
        }

        try {
          await savePerson({
            ...person,
            latitude: newLat,
            longitude: newLng,
          });
          showToast('Location updated', 'success');
        } catch {
          showToast('Failed to update location', 'error');
        }
      },
      (err) => {
        setIsLocating(false);
        showToast(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied'
            : 'Unable to get GPS location',
          'error'
        );
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const handleConfirmReplaceLocation = async () => {
    if (!pendingCoords) return;
    try {
      await savePerson({
        ...person,
        latitude: pendingCoords.lat,
        longitude: pendingCoords.lng,
      });
      showToast('Location updated', 'success');
    } catch {
      showToast('Failed to update location', 'error');
    } finally {
      setPendingCoords(null);
      setShowReplaceLocationDialog(false);
    }
  };

  // Full photo modal opener
  const handleOpenFullPhoto = async () => {
    if (!person.photoRef) return;
    const url = await loadPhotoUrl(person.photoRef);
    if (url) {
      setFullPhotoUrl(url);
      setShowFullPhoto(true);
    }
  };

  // Maps external URL helper
  const getMapsUrl = (lat: number, lng: number) => {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  };

  // Messenger external opener
  const handleOpenMessenger = (e?: React.MouseEvent) => {
    if (!person.messengerUrl) {
      if (e) e.preventDefault();
      setIsEditingContact(true);
      showToast('Add a Messenger link in Edit contact', 'info');
      return;
    }
    const destination = getExternalUrl(person.messengerUrl);
    if (!destination) {
      if (e) e.preventDefault();
      showToast('Invalid Messenger URL', 'error');
      return;
    }

    // If invoked programmatically without an <a> element, open new window safely
    if (!e) {
      try {
        window.open(destination, '_blank', 'noopener,noreferrer');
      } catch {
        // Safe no-op inside iframe sandbox without navigating parent location
      }
    }
  };

  return (
    <div className="pb-28 md:pb-12">
      {/* Header: back arrow and a "⋯" menu, all tap targets at least 44px */}
      <div className="sticky top-0 md:top-[58px] lg:top-0 z-30 bg-surface border-b border-outline px-4 sm:px-6 py-3 shadow-e2">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-3 -ml-2 text-ink hover:text-primary rounded-[14px] flex items-center gap-1.5 transition-colors font-semibold text-base"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2]" />
            <span>Contacts</span>
          </button>

          {/* Overflow "⋯" menu in header */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsHeaderMenuOpen(!isHeaderMenuOpen)}
              className="min-h-[44px] min-w-[44px] p-2 text-muted hover:text-ink hover:bg-soft-strong rounded-[14px] flex items-center justify-center transition-colors"
              aria-label="Contact options"
            >
              <MoreVertical className="w-5 h-5" />
            </button>

            {isHeaderMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsHeaderMenuOpen(false)}
                />
                <div
                  className="absolute right-0 top-full mt-1 z-50 w-44 bg-surface rounded-[16px] border border-outline shadow-e3 py-1.5 overflow-hidden animate-in fade-in duration-100"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsHeaderMenuOpen(false);
                      setIsEditingContact(true);
                    }}
                    className="w-full min-h-[44px] px-4 py-2 text-left text-sm font-semibold text-ink hover:bg-soft flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4 text-muted" />
                    <span>Edit contact</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsHeaderMenuOpen(false);
                      setShowDeleteContactDialog(true);
                    }}
                    className="w-full min-h-[44px] px-4 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                    <span>Delete contact</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column on Desktop: Profile, Actions, Location */}
          <div className="lg:col-span-5 xl:col-span-5 space-y-4 lg:sticky lg:top-[74px]">
            {/* 1. Profile: avatar (72px) overlaps the top edge of the profile card */}
            <div className="relative glass-card rounded-[22px] p-5 pt-11">
              {/* Overlapping 72px avatar */}
              <div
                onClick={handleOpenFullPhoto}
                className={`absolute -top-9 left-5 ${person.photoRef ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''}`}
                title={person.photoRef ? 'Tap to view full photo' : undefined}
              >
                <div className="rounded-full p-1 bg-surface shadow-e2 border border-outline/60 inline-block">
                  <Avatar photoRef={person.photoRef} name={person.name} size="72" />
                </div>
              </div>

              <div className="min-w-0">
                <h1 className="text-2xl font-bold text-ink tracking-tight leading-tight truncate">
                  {person.name}
                </h1>
                <div className="flex items-center gap-1.5 mt-1.5 text-sm text-muted font-normal">
                  <MapPin className="w-4 h-4 text-primary shrink-0" />
                  <span>Territory:</span>
                  <span className="font-semibold text-ink">
                    {territory ? territory.name : 'Unassigned'}
                  </span>
                </div>
                {person.messengerUrl && (
                  <div className="flex items-center gap-1.5 mt-1 text-sm text-muted font-normal">
                    <MessageCircle className="w-4 h-4 text-primary shrink-0" />
                    <span className="truncate max-w-[220px] sm:max-w-sm">{person.messengerUrl}</span>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Primary Actions: sit in a raised row (e1) */}
            <div className="grid grid-cols-3 gap-2 sm:gap-2.5 glass-card rounded-[22px] p-2.5">
              {/* Message Action */}
              {person.messengerUrl ? (
                <a
                  href={getExternalUrl(person.messengerUrl) || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleOpenMessenger}
                  className="h-[52px] min-h-[44px] px-1.5 sm:px-3 bg-canvas hover:bg-soft-strong border border-outline rounded-[14px] flex items-center justify-center gap-1.5 sm:gap-2 text-ink font-semibold text-xs sm:text-sm md:text-base transition-colors"
                >
                  <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 text-primary shrink-0" />
                  <span className="truncate">Message</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => handleOpenMessenger()}
                  className="h-[52px] min-h-[44px] px-1.5 sm:px-3 bg-canvas/60 hover:bg-canvas border border-outline rounded-[14px] flex items-center justify-center gap-1.5 sm:gap-2 text-muted font-semibold text-xs sm:text-sm md:text-base transition-colors"
                >
                  <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 text-muted/60 shrink-0" />
                  <span className="truncate">Message</span>
                </button>
              )}

              {/* Add Visit Action */}
              <PrimaryButton
                onClick={() => setIsAddingVisit(true)}
                icon={<Plus className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5] shrink-0" />}
                className="!px-1.5 sm:!px-3 !h-[52px] !min-h-[44px] !text-xs sm:!text-sm md:!text-base"
              >
                <span className="truncate">Add visit</span>
              </PrimaryButton>

              {/* Maps Action */}
              {person.latitude !== null && person.longitude !== null ? (
                <a
                  href={getMapsUrl(person.latitude, person.longitude)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-[52px] min-h-[44px] px-1.5 sm:px-3 bg-canvas hover:bg-soft-strong border border-outline rounded-[14px] flex items-center justify-center gap-1.5 sm:gap-2 text-ink font-semibold text-xs sm:text-sm md:text-base transition-colors"
                >
                  <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-primary shrink-0" />
                  <span className="truncate">Maps</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleUpdateLocation}
                  disabled={isLocating}
                  className="h-[52px] min-h-[44px] px-1.5 sm:px-3 bg-canvas/60 hover:bg-canvas border border-outline rounded-[14px] flex items-center justify-center gap-1.5 sm:gap-2 text-muted font-semibold text-xs sm:text-sm md:text-base transition-colors disabled:opacity-50"
                >
                  <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-muted/60 shrink-0" />
                  <span className="truncate">Maps</span>
                </button>
              )}
            </div>

            {/* 4. Location Section */}
            <div className="glass-card rounded-[22px] p-5 space-y-3">
              <h2 className="text-base font-bold text-ink flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" />
                Location
              </h2>

              {person.latitude !== null && person.longitude !== null ? (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-surface rounded-[14px] border border-outline">
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-base font-bold text-ink">Saved location</div>
                      <p className="text-xs text-muted font-mono">
                        {person.latitude.toFixed(6)}, {person.longitude.toFixed(6)}
                      </p>
                    </div>
                    <a
                      href={getMapsUrl(person.latitude, person.longitude)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] px-4 py-2 text-sm font-semibold text-primary bg-surface hover:bg-soft border border-outline rounded-[14px] flex items-center justify-center gap-1.5 transition-colors shrink-0 shadow-xs"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Open in Maps</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={handleUpdateLocation}
                    disabled={isLocating}
                    className="w-full h-[52px] min-h-[52px] px-5 text-base font-semibold text-ink bg-surface hover:bg-soft border border-outline rounded-[16px] flex items-center justify-center gap-2 transition-colors disabled:opacity-50 shadow-xs"
                  >
                    <Navigation className={`w-4 h-4 ${isLocating ? 'animate-spin text-primary' : 'text-primary'}`} />
                    <span>{isLocating ? 'Determining GPS...' : 'Update Location'}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-4 bg-surface rounded-[14px] border border-outline">
                    <div className="text-base font-bold text-ink">No location saved</div>
                    <p className="text-sm text-muted mt-0.5">Capture GPS coordinates for field navigation.</p>
                  </div>

                  <PrimaryButton
                    onClick={handleUpdateLocation}
                    disabled={isLocating}
                    className="w-full"
                    icon={<Navigation className={`w-4 h-4 ${isLocating ? 'animate-spin' : ''}`} />}
                  >
                    {isLocating ? 'Determining GPS...' : 'Get Current Location'}
                  </PrimaryButton>
                </div>
              )}
            </div>
          </div>

          {/* Right Column on Desktop: Visit History */}
          <div className="lg:col-span-7 xl:col-span-7 space-y-4">
            {/* 3. Visit History Section */}
            <div className="glass-card rounded-[22px] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-ink flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary" />
                    Visit history
                  </h2>
                  <span className="text-sm font-mono font-medium text-muted">
                    ({visits.length})
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setIsAddingVisit(true)}
                  className="min-h-[44px] px-3.5 py-2 text-sm font-semibold text-primary hover:bg-primary/10 rounded-[12px] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Add visit</span>
                </button>
              </div>

              <div className="rounded-2xl border border-outline/70 bg-surface/50 p-3">
                <p className="text-sm font-medium text-muted">Time spent with this contact</p>
                <p className="mb-2 mt-0.5 break-words text-xl font-semibold tabular-nums text-primary" aria-live="polite">
                  {formatVisitDuration(contactHours)}
                </p>
                <VisitHoursMonthPicker month={hoursMonth} onChange={setHoursMonth} />
              </div>

              {visits.length === 0 ? (
                <div className="py-8 text-center text-muted">
                  <Calendar className="w-8 h-8 mx-auto text-muted/40 stroke-[1.5] mb-2" />
                  <p className="text-base font-semibold text-ink">No visits recorded yet</p>
                  <p className="text-sm text-muted mt-0.5">
                    Record your first visit after speaking with this contact.
                  </p>
                  <div className="mt-4">
                    <PrimaryButton
                      onClick={() => setIsAddingVisit(true)}
                      icon={<Plus className="w-5 h-5 stroke-[2.5]" />}
                    >
                      Record first visit
                    </PrimaryButton>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 divide-y divide-outline">
                  {visits.map((visit) => {
                    const visitDay = visit.visitedAt.split('T')[0];
                    const visitDateStr = isDateKey(visitDay) ? formatDate(visitDay, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    }) : 'Date unavailable';
                    const isVisitMenuOpen = openVisitMenuId === visit.id;

                    return (
                      <div key={visit.id} className="pt-3.5 first:pt-0 group">
                        <div className="flex items-center justify-between text-sm text-muted mb-1.5">
                          <div className="flex items-center gap-2 font-bold text-ink">
                            <Calendar className="w-4 h-4 text-primary" />
                            <span>{visitDateStr}</span>
                          </div>

                          <div className="relative">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenVisitMenuId(isVisitMenuOpen ? null : visit.id);
                              }}
                              className="min-h-[44px] min-w-[44px] p-2 text-muted hover:text-ink hover:bg-soft-strong rounded-[12px] flex items-center justify-center transition-colors"
                              aria-label="Visit options"
                            >
                              <MoreVertical className="w-5 h-5" />
                            </button>

                            {isVisitMenuOpen && (
                              <>
                                <div
                                  className="fixed inset-0 z-40"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenVisitMenuId(null);
                                  }}
                                />
                                <div
                                  className="absolute right-0 top-full mt-1 z-50 w-32 bg-surface rounded-[14px] border border-outline shadow-e3 py-1 overflow-hidden animate-in fade-in duration-100"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenVisitMenuId(null);
                                      setEditingVisit(visit);
                                    }}
                                    className="w-full min-h-[44px] px-3.5 py-2 text-left text-sm font-semibold text-ink hover:bg-soft flex items-center gap-2 transition-colors cursor-pointer"
                                  >
                                    <Edit2 className="w-3.5 h-3.5 text-muted" />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenVisitMenuId(null);
                                      setVisitToDelete(visit);
                                    }}
                                    className="w-full min-h-[44px] px-3.5 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 text-red-500" />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="text-base text-ink leading-relaxed pl-6 whitespace-pre-wrap">
                          {visit.remarks ? (
                            visit.remarks
                          ) : (
                            <span className="italic text-muted text-sm">No remarks entered.</span>
                          )}
                        </div>
                        <p className="mt-2 pl-6 text-sm font-medium text-muted">
                          {isVisitDuration(visit.durationMinutes)
                            ? `Time spent · ${formatVisitDuration(visit.durationMinutes)}`
                            : 'Time not recorded'}
                        </p>
                        {isDateKey(visit.nextFollowUpDate) && (
                          <p className="mt-2 pl-6 text-sm font-medium text-copper">
                            Follow-up · {formatDate(visit.nextFollowUpDate, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Contact Modal */}
      <RecordFormModal
        isOpen={isEditingContact}
        initialPerson={person}
        onClose={() => setIsEditingContact(false)}
        onSaved={() => {
          setIsEditingContact(false);
        }}
      />

      {/* Add Visit Modal */}
      {isAddingVisit && (
        <VisitFormModal
          isOpen={true}
          personId={person.id}
          initialVisit={null}
          onSave={async (vData) => {
            await saveVisit(vData);
            showToast('Visit added', 'success');
          }}
          onClose={() => setIsAddingVisit(false)}
        />
      )}

      {/* Edit Visit Modal */}
      {editingVisit && (
        <VisitFormModal
          key={editingVisit.id}
          isOpen={true}
          personId={person.id}
          initialVisit={editingVisit}
          onSave={async (vData) => {
            await saveVisit(vData);
            showToast('Visit updated', 'success');
          }}
          onClose={() => setEditingVisit(null)}
        />
      )}

      {/* Delete Contact Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showDeleteContactDialog}
        title="Delete this contact?"
        message="This will permanently remove the contact and their visit history from this device."
        confirmLabel="Delete Contact"
        cancelLabel="Cancel"
        isDestructive={true}
        onConfirm={handleConfirmDeleteContact}
        onCancel={() => setShowDeleteContactDialog(false)}
      />

      {/* Delete Visit Confirmation Dialog */}
      <ConfirmDialog
        isOpen={visitToDelete !== null}
        title="Delete this visit record?"
        message="Are you sure you want to delete this visit from this contact's history? This cannot be undone."
        confirmLabel="Delete Visit"
        cancelLabel="Cancel"
        isDestructive={true}
        onConfirm={async () => {
          if (visitToDelete) {
            await deleteVisit(visitToDelete.id);
            showToast('Visit deleted', 'info');
            setVisitToDelete(null);
          }
        }}
        onCancel={() => setVisitToDelete(null)}
      />

      {/* Replace Location Confirmation */}
      <ConfirmDialog
        isOpen={showReplaceLocationDialog}
        title="Replace Existing Location?"
        message={`This contact already has a saved location (${person.latitude}, ${person.longitude}).\n\nDo you want to update it with the new coordinates (${pendingCoords?.lat}, ${pendingCoords?.lng})?`}
        confirmLabel="Update Location"
        cancelLabel="Keep Existing"
        onConfirm={handleConfirmReplaceLocation}
        onCancel={() => {
          setPendingCoords(null);
          setShowReplaceLocationDialog(false);
        }}
      />

      {/* Full Size Profile Photo Viewer Modal */}
      {showFullPhoto && fullPhotoUrl && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-ink/80 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setShowFullPhoto(false)}
        >
          <div
            className="relative max-w-lg w-full bg-surface rounded-[12px] p-4 shadow-2xl flex flex-col items-center max-h-[85vh] border border-outline"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between pb-3 mb-3 border-b border-outline">
              <span className="text-base font-semibold text-ink truncate">{person.name}</span>
              <button
                type="button"
                onClick={() => setShowFullPhoto(false)}
                className="min-h-[44px] min-w-[44px] p-2 text-slate-400 hover:text-ink rounded-[12px] flex items-center justify-center"
                aria-label="Close photo"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="w-full flex items-center justify-center overflow-hidden max-h-[70vh] rounded-[12px] bg-soft border border-outline">
              <img
                src={fullPhotoUrl}
                alt={person.name}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[68vh] object-contain rounded-[12px] block"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
