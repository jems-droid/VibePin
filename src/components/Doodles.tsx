interface DoodleProps {
  className?: string;
  active?: boolean;
}

/**
 * Minimalist hand-drawn line-art accents & empty states (mood-theme aware for light + night modes)
 */
export function HungryDoodle({ className = 'w-7 h-7', active = false }: DoodleProps) {
  const stroke = active ? 'var(--accent)' : 'var(--ink)';
  const subtle = active ? 'var(--accent)' : 'var(--ink-muted)';
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14.5 9.5C13.6 7.8 15.2 6.4 14.3 4.6" stroke={subtle} strokeWidth="1.4" />
      <path d="M19.5 8.8C18.8 7.2 20.4 5.9 19.6 4.2" stroke={subtle} strokeWidth="1.4" />
      <circle cx="17" cy="14.5" r="4.6" stroke={stroke} strokeWidth="1.65" />
      <path d="M13 13.4C14.2 11.4 17.5 11.1 20.3 12.6" stroke={stroke} strokeWidth="1.45" />
      <circle cx="15.5" cy="14.9" r="0.7" fill={stroke} />
      <circle cx="18.6" cy="14.8" r="0.7" fill={stroke} />
      <path d="M16.2 16.9C16.8 17.4 17.5 17.4 18 16.8" stroke={stroke} strokeWidth="1.25" />
      <path d="M11 22.8C11.6 20.4 13.5 19.5 15 19.4" stroke={stroke} strokeWidth="1.6" />
      <path d="M23.5 22.2C22.9 20.2 21 19.5 19.4 19.4" stroke={stroke} strokeWidth="1.6" />
      <path d="M11.3 23.2H23.2C22.9 28.4 20.5 30.8 17.2 30.8C13.9 30.8 11.6 28.4 11.3 23.2Z" stroke={stroke} strokeWidth="1.65" />
      <path d="M14.2 30.9H20.3" stroke={stroke} strokeWidth="1.5" />
      <path d="M21 23L26.5 17.5" stroke={stroke} strokeWidth="1.45" />
      <path d="M22.2 23.3L28 19.2" stroke={stroke} strokeWidth="1.35" />
    </svg>
  );
}

export function CompassDoodle({ className = 'w-7 h-7', active = false }: DoodleProps) {
  const stroke = active ? 'var(--accent)' : 'var(--ink)';
  const subtle = active ? 'var(--accent)' : 'var(--ink-muted)';
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M18.2 6.8C24.8 6.9 29.3 11.8 29.1 18.4C28.9 24.7 24.1 29.4 17.7 29.2C11.2 29 6.6 24.3 6.9 17.8C7.2 11.4 11.8 6.7 18.2 6.8Z"
        stroke={stroke}
        strokeWidth="1.65"
      />
      <path d="M18 9.2V10.8" stroke={stroke} strokeWidth="1.35" />
      <path d="M18 25.4V26.9" stroke={stroke} strokeWidth="1.35" />
      <path d="M9.4 18.1H11" stroke={stroke} strokeWidth="1.35" />
      <path d="M25.2 18.1H26.7" stroke={stroke} strokeWidth="1.35" />
      <path d="M22.8 12.9L19.6 19.6L13.2 23.2L16.3 16.4L22.8 12.9Z" stroke={stroke} strokeWidth="1.55" />
      <circle cx="18" cy="18" r="1.2" fill={stroke} />
      <path d="M28.5 7.5V9.8M27.3 8.6H29.6" stroke={subtle} strokeWidth="1.3" />
    </svg>
  );
}

export function NotebookDoodle({ className = 'w-7 h-7', active = false }: DoodleProps) {
  const stroke = active ? 'var(--accent)' : 'var(--ink)';
  const subtle = active ? 'var(--accent)' : 'var(--ink-muted)';
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6.5 11.2L14 8.5L22 11.5L29.5 8.8V24.6L22 27.4L14 24.4L6.5 27.1V11.2Z" stroke={stroke} strokeWidth="1.65" />
      <path d="M14 8.8V24.1" stroke={stroke} strokeWidth="1.35" />
      <path d="M22 11.7V27" stroke={stroke} strokeWidth="1.35" />
      <path d="M9.7 20.8C11.2 18.4 13.5 19.2 15.6 17.1C17.4 15.2 19.1 17.8 21 16.5" stroke={subtle} strokeWidth="1.35" strokeDasharray="1.8 2.6" />
      <circle cx="25.6" cy="15.2" r="2.1" stroke={stroke} strokeWidth="1.45" />
      <path d="M25.6 17.3L25.6 20.1" stroke={stroke} strokeWidth="1.45" />
    </svg>
  );
}

export function PinDoodle({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className={className}
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M10.1 17.6C10.1 17.6 15.4 12.1 15.3 8.1C15.2 4.8 12.9 2.7 10 2.7C7.1 2.7 4.8 4.9 4.7 8.1C4.6 12.1 10.1 17.6 10.1 17.6Z"
        stroke="currentColor"
        strokeWidth="1.55"
      />
      <circle cx="10" cy="8.1" r="2.1" stroke="currentColor" strokeWidth="1.45" />
    </svg>
  );
}

export function VegLeafDoodle({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 18 18"
      fill="none"
      className={className}
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M4.2 13.8C4.4 7.8 8.3 3.9 14.3 3.7C14.1 9.6 10.2 13.6 4.2 13.8Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M3.8 14.3L10.8 7.4" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

export function EmptyBowlDoodle({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 31H52C51.2 44.8 43.2 52 32 52C20.8 52 12.8 44.8 12 31Z" stroke="var(--ink)" strokeWidth="1.7" opacity="0.72" />
      <path d="M23 52.5H41" stroke="var(--ink)" strokeWidth="1.7" opacity="0.72" />
      <path d="M18 38.5C21 37 25 37.2 28 38.8" stroke="var(--ink-muted)" strokeWidth="1.35" opacity="0.65" />
      <circle cx="25.5" cy="43" r="1.4" fill="var(--ink)" opacity="0.7" />
      <circle cx="38.5" cy="43" r="1.4" fill="var(--ink)" opacity="0.7" />
      <path d="M29.5 46.2C31 45.2 33 45.2 34.5 46.2" stroke="var(--ink)" strokeWidth="1.35" opacity="0.7" />
      <path d="M31.5 23.5C30 19.5 34.2 17.5 32.5 13.5" stroke="var(--accent)" strokeWidth="1.6" opacity="0.85" />
      <circle cx="42" cy="18" r="1.2" fill="var(--ink-muted)" opacity="0.7" />
    </svg>
  );
}

export function SavedDoodle({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 12.5H44C45.2 12.5 46 13.4 46 14.6V51.5L32 41.8L18 51.5V14.6C18 13.4 18.8 12.5 20 12.5Z" stroke="var(--ink)" strokeWidth="1.7" opacity="0.72" />
      <path d="M25.5 24.5C27.5 22.8 30 22.8 32 24.8C34 22.8 36.5 22.8 38.5 24.5" stroke="var(--accent)" strokeWidth="1.6" />
      <path d="M28 31.2H36" stroke="var(--ink-muted)" strokeWidth="1.4" opacity="0.65" />
    </svg>
  );
}

export function VibeCharacterSketch({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <img
      src="/assets/aistudio/image_60869cf0.png"
      alt="VibePin hand-drawn traveler sketch"
      className={`${className} object-contain sketch-blend select-none pointer-events-none`}
    />
  );
}
