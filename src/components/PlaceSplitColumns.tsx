import { useState } from 'react';
import type { PlaceItem } from '../types/vibe';
import { ArrowOutDoodle, EmptyBowlDoodle, SketchStarDoodle, VegLeafDoodle } from './Doodles';

interface PlaceSplitColumnsProps {
  walkable: PlaceItem[];
  byDrive: PlaceItem[];
  loading: boolean;
  error?: string;
  noteLabel?: string;
  emptyWalkHint?: string;
  emptyDriveHint?: string;
}

const FALLBACK_GRADIENTS: Record<string, string> = {
  meal: 'from-[#EFE2D3] via-[#E8D5C3] to-[#DEC2AB]',
  cafe: 'from-[#EBE4DA] via-[#DFD3C3] to-[#CFC0AC]',
  snack: 'from-[#F1E0CE] via-[#E5C9B0] to-[#D9B093]',
  hill: 'from-[#DFE6DB] via-[#CDD8C9] to-[#B6C5B1]',
  temple: 'from-[#EDE2D4] via-[#E2CFBA] to-[#CEB599]',
  park: 'from-[#E2E8DC] via-[#CFDBC8] to-[#BBC9B4]',
};

function SpotPhoto({ place, index }: { place: PlaceItem; index: number }) {
  const [failed, setFailed] = useState(false);
  const grad = FALLBACK_GRADIENTS[place.fallbackTone || 'cafe'] || FALLBACK_GRADIENTS.cafe;
  const tilt = index % 2 === 0 ? 'photo-tilt-odd' : 'photo-tilt-even';

  return (
    <div className="mb-3">
      <div className={`${tilt} bg-white p-1.5 pb-2 rounded-sm shadow-[0_6px_18px_-10px_rgba(46,44,41,0.22)] border border-[#EBE6DF]`}>
        <div className={`relative aspect-[4/3] w-full overflow-hidden rounded-[2px] bg-gradient-to-br ${grad}`}>
          {!failed && place.imageUrl ? (
            <img
              src={place.imageUrl}
              alt={place.name}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-2.5 text-center">
              <EmptyBowlDoodle className="w-9 h-9 opacity-70" />
              <span className="mt-1 font-editorial text-xs text-[#4E4841] line-clamp-2">{place.name}</span>
            </div>
          )}
        </div>
      </div>
      {place.photoAttribution?.name && (
        <p className="mt-1 text-[10px] text-[#8E857B] leading-tight truncate">
          Photo:{' '}
          {place.photoAttribution.uri ? (
            <a
              href={place.photoAttribution.uri}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[#D2C9BC] hover:text-[#2E2C29]"
            >
              {place.photoAttribution.name}
            </a>
          ) : (
            place.photoAttribution.name
          )}
        </p>
      )}
    </div>
  );
}

function ColumnSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true">
      {[0, 1].map((i) => (
        <div key={i} className="space-y-2.5 pb-6 border-b border-[#EBE6DF]/80">
          <div className="aspect-[4/3] w-full bg-[#E9E2D8] rounded-sm" />
          <div className="h-3 w-24 bg-[#EAE4DB] rounded" />
          <div className="h-5 w-4/5 bg-[#E6DFD5] rounded" />
          <div className="h-3.5 w-full bg-[#EFEAE2] rounded" />
          <div className="h-9 w-28 bg-[#EAE4DB] rounded-full" />
        </div>
      ))}
    </div>
  );
}

function formatColumnDuration(distanceMeters: number, columnMode: 'walkable' | 'drive'): string {
  if (columnMode === 'walkable') {
    const walkMins = Math.max(1, Math.round(distanceMeters / 78));
    return `${walkMins} min walk`;
  }
  const km = distanceMeters / 1000;
  const speedKmh = km > 12 ? 35 : km < 2.5 ? 18 : 22;
  const driveMins = Math.max(4, Math.round((km / speedKmh) * 60));
  return `~${driveMins} min drive`;
}

function SpotColumn({
  title,
  subtitle,
  places,
  loading,
  emptyHint,
  noteLabel,
  columnMode,
}: {
  title: string;
  subtitle: string;
  places: PlaceItem[];
  loading: boolean;
  emptyHint: string;
  noteLabel?: string;
  columnMode: 'walkable' | 'drive';
}) {
  return (
    <section className="flex flex-col min-w-0">
      <div className="pb-3 mb-4 border-b border-[#DFD7CB]">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-editorial text-[22px] leading-tight font-medium text-[#2E2C29]">
            {title}
          </h2>
          {!loading && places.length > 0 && (
            <span className="text-[12px] text-[#7C736A] tabular-nums">{places.length} spots</span>
          )}
        </div>
        <p className="text-[12.5px] text-[#7C736A] mt-0.5">{subtitle}</p>
      </div>

      {loading ? (
        <ColumnSkeleton />
      ) : places.length === 0 ? (
        <div className="py-8 px-2 text-center flex flex-col items-center">
          <EmptyBowlDoodle className="w-12 h-12 mb-2 opacity-80" />
          <p className="text-[13px] text-[#6E665E] max-w-[230px] leading-relaxed">{emptyHint}</p>
        </div>
      ) : (
        <div className="divide-y divide-[#EBE6DF]">
          {places.map((place, idx) => (
            <article
              key={place.id}
              style={{ animationDelay: `${Math.min(idx * 45, 220)}ms` }}
              className="photo-frame-group py-5 first:pt-1 animate-soft-in"
            >
              <SpotPhoto place={place} index={idx} />

              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] font-medium text-[#C86D51] tabular-nums mb-1">
                <span>{place.distanceLabel}</span>
                <span aria-hidden="true" className="text-[#C8BCB0]">·</span>
                <span>{formatColumnDuration(place.distanceMeters, columnMode)}</span>
              </div>

              <h3 className={`font-editorial text-[19px] leading-[1.2] font-medium text-[#2E2C29] ${place.vibeNote.trim() ? 'mb-1.5' : 'mb-2.5'}`}>
                {place.name}
              </h3>

              {place.vibeNote.trim() && (
                <p className="text-[13px] leading-[1.5] text-[#5C554E] mb-2.5">
                  {noteLabel ? (
                    <>
                      <span className="text-[#7C736A]">{noteLabel} </span>
                      {place.vibeNote}
                    </>
                  ) : (
                    place.vibeNote
                  )}
                </p>
              )}

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-1.5 text-[12px] text-[#6E665E] tabular-nums min-w-0">
                  <span className="inline-flex items-center gap-0.5 font-semibold text-[#2E2C29] shrink-0">
                    <SketchStarDoodle className="w-3.5 h-3.5 text-[#C86D51]" />
                    <span>{place.rating.toFixed(1)}</span>
                  </span>
                  {place.reviewCount > 0 && (
                    <span className="text-[#8A8075] shrink-0">({place.reviewCount.toLocaleString()})</span>
                  )}
                  {place.isVeg && (
                    <span className="inline-flex items-center text-[#5E745B] shrink-0" title="Vegetarian">
                      <VegLeafDoodle className="w-3 h-3" />
                    </span>
                  )}
                </div>

                <a
                  href={place.googleMapsUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#2E2C29] hover:bg-[#C86D51] text-[#FAF8F5] text-[12px] font-medium transition-colors whitespace-nowrap"
                >
                  <span>go there</span>
                  <ArrowOutDoodle className="w-3 h-3" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export function PlaceSplitColumns({
  walkable,
  byDrive,
  loading,
  error,
  noteLabel,
  emptyWalkHint = 'No well-rated open spots found within walking distance here.',
  emptyDriveHint = 'No qualifying well-reviewed spots found within a short drive.',
}: PlaceSplitColumnsProps) {
  if (error && !loading && walkable.length === 0 && byDrive.length === 0) {
    return (
      <div className="my-6 p-5 rounded-2xl bg-[#F8EFEA] border border-[#E5C9BC] text-center space-y-2 animate-soft-in">
        <EmptyBowlDoodle className="w-12 h-12 mx-auto opacity-80" />
        <p className="text-[14px] text-[#5C3A2E] leading-relaxed">{error}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 sm:gap-7 pt-4">
      <SpotColumn
        title="Walkable"
        subtitle="<1.5 km · ~15 min on foot"
        places={walkable}
        loading={loading}
        emptyHint={emptyWalkHint}
        noteLabel={noteLabel}
        columnMode="walkable"
      />

      <SpotColumn
        title="By Drive"
        subtitle="1.5–10 km · up to ~20 min drive"
        places={byDrive}
        loading={loading}
        emptyHint={emptyDriveHint}
        noteLabel={noteLabel}
        columnMode="drive"
      />
    </div>
  );
}
