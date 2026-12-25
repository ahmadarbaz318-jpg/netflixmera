import { AvatarId } from '../types/media';

interface ProfileAvatarProps {
  avatarId: AvatarId;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const AVATAR_STYLES: Record<
  AvatarId,
  { bg: string; accent: string; ring: string }
> = {
  crimson: {
    bg: 'from-[#E50914] to-[#7F1D1D]',
    accent: '#FCA5A5',
    ring: 'border-[#E50914]/50',
  },
  cyber: {
    bg: 'from-[#06B6D4] to-[#831843]',
    accent: '#67E8F9',
    ring: 'border-[#06B6D4]/50',
  },
  gold: {
    bg: 'from-[#F59E0B] to-[#78350F]',
    accent: '#FDE68A',
    ring: 'border-[#F59E0B]/50',
  },
  indigo: {
    bg: 'from-[#6366F1] to-[#134E4A]',
    accent: '#A5B4FC',
    ring: 'border-[#6366F1]/50',
  },
  emerald: {
    bg: 'from-[#10B981] to-[#064E3B]',
    accent: '#A7F3D0',
    ring: 'border-[#10B981]/50',
  },
};

export const AVATAR_IDS: AvatarId[] = [
  'crimson',
  'cyber',
  'gold',
  'indigo',
  'emerald',
];

export function ProfileAvatar({
  avatarId,
  name,
  size = 'md',
}: ProfileAvatarProps) {
  const style = AVATAR_STYLES[avatarId] || AVATAR_STYLES.crimson;
  const dims =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg text-xs'
      : size === 'lg'
        ? 'h-20 w-20 sm:h-24 sm:w-24 rounded-2xl text-2xl'
        : 'h-10 w-10 rounded-xl text-sm';

  return (
    <div
      className={`relative flex items-center justify-center bg-gradient-to-br ${style.bg} border ${style.ring} text-white font-display font-extrabold select-none overflow-hidden shrink-0 ${dims}`}
      aria-hidden="true"
    >
      {/* Subtle geometric cinema visor smile */}
      <svg
        viewBox="0 0 64 64"
        className="absolute inset-0 h-full w-full opacity-25"
      >
        <circle cx="22" cy="24" r="4" fill={style.accent} />
        <circle cx="42" cy="24" r="4" fill={style.accent} />
        <path
          d="M 20 39 Q 32 49 44 39"
          fill="none"
          stroke={style.accent}
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
      <span className="relative z-10 drop-shadow">
        {(name.trim()[0] || 'C').toUpperCase()}
      </span>
    </div>
  );
}
