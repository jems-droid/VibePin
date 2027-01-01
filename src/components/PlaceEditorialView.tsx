import { useEffect, useState } from 'react';
import { ArrowUpRight, Bookmark, BookmarkCheck, Car, Footprints } from 'lucide-react';
import type { PlaceItem } from '../types/vibe';
import { formatDriveTime, formatWalkTime } from '../services/placesService';
import { CompassDoodle, EmptyBowlDoodle, HungryDoodle, VegLeafDoodle } from './Doodles';

interface PlaceEditorialViewProps {
  walkable: PlaceItem[];
  byDrive: PlaceItem[];
  loading: boolean;
  error?: string;
  mode: 'food' | 'explore';
  savedIds: Set<string>;
  onToggleSave: (place: PlaceItem) => void;
  emptyWalkHint?: string;
  emptyDriveHint?: string;
}

/**
 * Intentional editorial spot item:
 * - If a live photo loads cleanly, displays an alternating asymmetric photo + copy layout.
 * - If no photo exists or loading fails, switches seamlessly to a clean minimal typography + doodle card (never a flat broken box!).
 */
export function EditorialSpotRow({
  place,
  index,
  travelBand,
  mode,
  isSaved,
  onToggleSave,
}: {
  place: PlaceItem;
  index: number;
  travelBand: 'walkable' | 'drive';
  mode: 'food' | 'explore';
  isSaved: boolean;
  onToggleSave: (place: PlaceItem) => void;
}) {
  const [photoFailed, setPhotoFailed] = useState(false);

  useEffect(() => {
    setPhotoFailed(false);
  }, [place.imageUrl]);

  const hasPhoto = Boolean(place.imageUrl) && !photoFailed;
  const reverseDesktop = index % 2 === 1;
  const timeText =
    travelBand === 'walkable'
      ? `${place.distanceLabel} · ${formatWalkTime(place.distanceMeters)}`
      : `${place.distanceLabel} · ${formatDriveTime(place.distanceMeters)}`;
  const note = place.vibeNote?.trim();

  // Clean minimal typography + doodle card when a spot has no photo
  if (!hasPhoto) {
    return (
      <article
        style={{ animationDelay: `${Math.min(index * 45, 220)}ms` }}
        className={`animate-view-in p-6 sm:p-7 rounded-2xl bg-[var(--surface)] border border-[var(--hairline)] theme-transition ${
          reverseDesktop ? 'md:ml-10' : 'md:mr-10'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] font-medium text-[var(--accent-ink)] tabular-nums">
              {travelBand === 'walkable' ? (
                <Footprints className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Car className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>{timeText}</span>
            </div>

            <h3 className="text-[21px] sm:text-[23px] font-semibold tracking-[-0.02em] leading-[1.2] text-[var(--ink)]">
              {place.name}
            </h3>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-[var(--ink-soft)] tabular-nums">
              <span className="font-semibold text-[var(--ink)]">{place.rating.toFixed(1)} ★</span>
              {place.reviewCount > 0 && (
                <span className="text-[var(--ink-muted)]">({place.reviewCount.toLocaleString()})</span>
              )}
              {place.isVeg && (
                <>
                  <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--ink-soft)]">
                    <VegLeafDoodle className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>Veg</span>
                  </span>
                </>
              )}
            </div>

            {note && (
              <p className="text-[14px] leading-[1.6] text-[var(--ink-soft)] max-w-[54ch] pt-0.5">
                {note}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-3">
              <a
                href={place.googleMapsUri}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-[var(--accent-on-solid)] text-[13px] font-semibold theme-transition whitespace-nowrap"
              >
                <span>go there</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
              </a>

              <button
                type="button"
                onClick={() => onToggleSave(place)}
                aria-pressed={isSaved}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-medium theme-transition cursor-pointer whitespace-nowrap ${
                  isSaved
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                    : 'bg-[var(--surface-strong)] text-[var(--ink-soft)] hover:text-[var(--ink)]'
                }`}
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="w-3.5 h-3.5" strokeWidth={1.85} />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5" strokeWidth={1.65} />
                    <span>Save</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="hidden sm:flex shrink-0 w-16 h-16 items-center justify-center opacity-75">
            {mode === 'food' ? (
              <HungryDoodle className="w-12 h-12" />
            ) : (
              <CompassDoodle className="w-12 h-12" />
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      style={{ animationDelay: `${Math.min(index * 45, 220)}ms` }}
      className="group animate-view-in grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-8 items-center p-4 sm:p-5 rounded-2xl bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--hairline)] theme-transition"
    >
      {/* Photo frame */}
      <div
        className={`md:col-span-5 ${reverseDesktop ? 'md:order-2' : 'md:order-1'}`}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl">
          <img
            src={place.imageUrl}
            alt={place.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setPhotoFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        </div>
        {place.photoAttribution?.name && (
          <p className="mt-1.5 text-[10.5px] text-[var(--ink-muted)] truncate">
            Photo:{' '}
            {place.photoAttribution.uri ? (
              <a
                href={place.photoAttribution.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[var(--hairline)] hover:text-[var(--ink)]"
              >
                {place.photoAttribution.name}
              </a>
            ) : (
              place.photoAttribution.name
            )}
          </p>
        )}
      </div>

      {/* Editorial copy */}
      <div
        className={`md:col-span-7 space-y-2.5 px-1 ${
          reverseDesktop ? 'md:order-1 md:pr-2' : 'md:order-2 md:pl-2'
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] font-medium text-[var(--accent-ink)] tabular-nums">
          {travelBand === 'walkable' ? (
            <Footprints className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Car className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          )}
          <span>{timeText}</span>
        </div>

        <h3 className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.02em] leading-[1.2] text-[var(--ink)]">
          {place.name}
        </h3>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-[var(--ink-soft)] tabular-nums">
          <span className="font-semibold text-[var(--ink)]">{place.rating.toFixed(1)} ★</span>
          {place.reviewCount > 0 && (
            <span className="text-[var(--ink-muted)]">({place.reviewCount.toLocaleString()})</span>
          )}
          {place.isVeg && (
            <>
              <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
              <span className="inline-flex items-center gap-1 font-medium text-[var(--ink-soft)]">
                <VegLeafDoodle className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Veg</span>
              </span>
            </>
          )}
        </div>

        {note && (
          <p className="text-[14px] leading-[1.6] text-[var(--ink-soft)] max-w-[52ch]">
            {note}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <a
            href={place.googleMapsUri}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-[var(--accent-on-solid)] text-[13px] font-semibold theme-transition whitespace-nowrap"
          >
            <span>go there</span>
            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
          </a>

          <button
            type="button"
            onClick={() => onToggleSave(place)}
            aria-pressed={isSaved}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-medium theme-transition cursor-pointer whitespace-nowrap ${
              isSaved
                ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                : 'bg-[var(--surface-strong)] text-[var(--ink-soft)] hover:text-[var(--ink)]'
            }`}
          >
            {isSaved ? (
              <>
                <BookmarkCheck className="w-3.5 h-3.5" strokeWidth={1.85} />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Bookmark className="w-3.5 h-3.5" strokeWidth={1.65} />
                <span>Save</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

function EditorialSkeleton() {
  return (
    <div className="space-y-5 animate-pulse" aria-busy="true">
      {[0, 1].map((i) => (
        <div
          key={i}
          className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center p-5 rounded-2xl bg-[var(--surface)] border border-[var(--hairline)]"
        >
          <div className="md:col-span-5 aspect-[4/3] rounded-xl bg-[var(--surface-strong)]" />
          <div className="md:col-span-7 space-y-3">
            <div className="h-3.5 w-28 rounded bg-[var(--surface-strong)]" />
            <div className="h-6 w-3/4 rounded bg-[var(--surface-strong)]" />
            <div className="h-4 w-1/2 rounded bg-[var(--surface-strong)]" />
            <div className="h-10 w-28 rounded-full bg-[var(--surface-strong)] mt-2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PlaceEditorialView({
  walkable,
  byDrive,
  loading,
  error,
  mode,
  savedIds,
  onToggleSave,
  emptyWalkHint = 'No well-rated spots within walking distance here.',
  emptyDriveHint = 'No well-reviewed spots found within a short drive.',
}: PlaceEditorialViewProps) {
  if (loading) {
    return (
      <div className="space-y-10 pt-2">
        <section className="space-y-4">
          <div className="pb-2 border-b border-[var(--hairline)]">
            <h2 className="text-[20px] font-semibold text-[var(--ink)]">Walkable</h2>
            <p className="text-[13px] text-[var(--ink-muted)]">Under 1.5 km · on foot</p>
          </div>
          <EditorialSkeleton />
        </section>
      </div>
    );
  }

  if (error && walkable.length === 0 && byDrive.length === 0) {
    return (
      <div className="my-6 py-12 px-6 rounded-2xl bg-[var(--surface)] border border-[var(--hairline)] text-center space-y-2.5 animate-view-in">
        <EmptyBowlDoodle className="w-12 h-12 mx-auto" />
        <p className="text-[14.5px] font-medium text-[var(--ink)]">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-14 pt-2">
      {/* Walkable section — shows walk time only */}
      <section className="space-y-5">
        <div className="flex items-baseline justify-between gap-3 pb-2.5 border-b border-[var(--hairline)]">
          <div>
            <h2 className="text-[21px] font-semibold tracking-[-0.015em] text-[var(--ink)]">
              Walkable
            </h2>
            <p className="text-[13px] text-[var(--ink-muted)] mt-0.5">
              Under 1.5 km · comfortable walk
            </p>
          </div>
          {walkable.length > 0 && (
            <span className="text-[12.5px] text-[var(--ink-muted)] tabular-nums">
              {walkable.length} {walkable.length === 1 ? 'spot' : 'spots'}
            </span>
          )}
        </div>

        {walkable.length === 0 ? (
          <div className="py-10 px-6 rounded-2xl bg-[var(--surface)] border border-[var(--hairline)] text-center space-y-2">
            <EmptyBowlDoodle className="w-11 h-11 mx-auto" />
            <p className="text-[14px] text-[var(--ink-soft)] max-w-[300px] mx-auto leading-relaxed">
              {emptyWalkHint}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {walkable.map((place, idx) => (
              <EditorialSpotRow
                key={place.id}
                place={place}
                index={idx}
                travelBand="walkable"
                mode={mode}
                isSaved={savedIds.has(place.id)}
                onToggleSave={onToggleSave}
              />
            ))}
          </div>
        )}
      </section>

      {/* By Drive section — shows drive time only (never absurd walk times!) */}
      <section className="space-y-5">
        <div className="flex items-baseline justify-between gap-3 pb-2.5 border-b border-[var(--hairline)]">
          <div>
            <h2 className="text-[21px] font-semibold tracking-[-0.015em] text-[var(--ink)]">
              By Drive
            </h2>
            <p className="text-[13px] text-[var(--ink-muted)] mt-0.5">
              1.5–8.5 km · up to ~20 min drive
            </p>
          </div>
          {byDrive.length > 0 && (
            <span className="text-[12.5px] text-[var(--ink-muted)] tabular-nums">
              {byDrive.length} {byDrive.length === 1 ? 'spot' : 'spots'}
            </span>
          )}
        </div>

        {byDrive.length === 0 ? (
          <div className="py-10 px-6 rounded-2xl bg-[var(--surface)] border border-[var(--hairline)] text-center space-y-2">
            <EmptyBowlDoodle className="w-11 h-11 mx-auto" />
            <p className="text-[14px] text-[var(--ink-soft)] max-w-[300px] mx-auto leading-relaxed">
              {emptyDriveHint}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {byDrive.map((place, idx) => (
              <EditorialSpotRow
                key={place.id}
                place={place}
                index={idx}
                travelBand="drive"
                mode={mode}
                isSaved={savedIds.has(place.id)}
                onToggleSave={onToggleSave}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
