import { useEffect, useMemo, useState } from 'react';
import { Play, RotateCw, Sparkles, X } from 'lucide-react';
import { MediaItem } from '../types/media';
import { triggerHaptic } from '../utils/haptics';
import { MediaImage } from './MediaImage';

interface RouletteWheelModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: MediaItem[];
  onPlay: (item: MediaItem) => void;
  onSelectDetails: (item: MediaItem) => void;
}

type MoodFilter =
  | 'All'
  | 'Comedy'
  | 'Thriller'
  | 'Sci-Fi'
  | '4K Scenic & Chill'
  | 'Music';

const MOODS: MoodFilter[] = [
  'All',
  'Comedy',
  'Thriller',
  'Sci-Fi',
  '4K Scenic & Chill',
  'Music',
];

const SLICE_COLORS = [
  '#1C1C24',
  '#26151B',
  '#162129',
  '#231D14',
  '#1B1829',
  '#14241E',
  '#291821',
  '#1E222B',
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function slicePath(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M',
    cx,
    cy,
    'L',
    start.x,
    start.y,
    'A',
    r,
    r,
    0,
    largeArc,
    0,
    end.x,
    end.y,
    'Z',
  ].join(' ');
}

export function RouletteWheelModal({
  isOpen,
  onClose,
  items,
  onPlay,
  onSelectDetails,
}: RouletteWheelModalProps) {
  const [mood, setMood] = useState<MoodFilter>('All');
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<MediaItem | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const pool = useMemo(() => {
    const filtered = items.filter((item) => {
      if (mood === 'All') return true;
      if (mood === '4K Scenic & Chill') {
        return item.genre === 'Documentary' || item.genres?.includes('Documentary');
      }
      if (mood === 'Music') {
        return (
          item.videoType === 'youtube-playlist' ||
          item.genre === 'Music' ||
          item.genres?.includes('Music')
        );
      }
      return item.genre === mood || item.genres?.includes(mood);
    });
    const source = filtered.length > 0 ? filtered : items;
    return source.slice(0, 8);
  }, [items, mood]);

  if (!isOpen) return null;

  const handleSpin = () => {
    if (isSpinning || pool.length === 0) return;
    triggerHaptic([15, 30, 15]);
    setIsSpinning(true);
    setWinner(null);

    const pickedIndex = Math.floor(Math.random() * pool.length);
    const sliceDeg = 360 / pool.length;
    // Align center of picked slice with top pointer (0 deg)
    const sliceCenterDeg = pickedIndex * sliceDeg + sliceDeg / 2;
    const targetMod = (360 - sliceCenterDeg) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = (targetMod - currentMod + 360) % 360;
    const spins = 360 * 5;
    const nextRotation = rotation + spins + delta;

    setRotation(nextRotation);

    window.setTimeout(() => {
      setIsSpinning(false);
      setWinner(pool[pickedIndex]);
      triggerHaptic(20);
    }, 3250);
  };

  const sliceDeg = pool.length > 0 ? 360 / pool.length : 360;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-view-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="roulette-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#0D0D14]/85 backdrop-blur-2xl border border-white/15 p-5 sm:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close roulette"
          className="absolute top-4 right-4 min-h-[40px] min-w-[40px] rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="text-center mb-5">
          <h2
            id="roulette-title"
            className="font-display text-2xl sm:text-3xl font-extrabold text-white"
          >
            Surprise Me! Cinema Roulette
          </h2>
          <p className="text-xs sm:text-sm text-[#9CA3AF] mt-1">
            Pick a mood and spin the wheel to decide tonight&apos;s watch.
          </p>
        </div>

        {/* Mood Selector */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
          {MOODS.map((m) => (
            <button
              key={m}
              type="button"
              disabled={isSpinning}
              onClick={() => {
                setMood(m);
                setWinner(null);
              }}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                mood === m
                  ? 'bg-[var(--accent-primary)] text-white shadow-[0_0_16px_var(--accent-glow)]'
                  : 'bg-[#0A0A0C] text-[#9CA3AF] hover:text-white border border-white/[0.08]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Wheel + Winner Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          {/* Spinning Wheel */}
          <div className="relative flex flex-col items-center justify-center">
            {/* Pointer Needle */}
            <div
              aria-hidden="true"
              className="relative z-20 -mb-3 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[18px] border-t-[var(--accent-primary)] drop-shadow-[0_2px_8px_var(--accent-glow)]"
            />

            <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-full p-2 bg-[#0A0A0C] border-2 border-white/15 shadow-[0_0_40px_var(--ambient-a)]">
              <svg
                viewBox="0 0 300 300"
                className="w-full h-full rounded-full"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transition: isSpinning
                    ? 'transform 3.2s cubic-bezier(0.12, 0.85, 0.2, 1)'
                    : 'none',
                }}
              >
                {pool.map((item, idx) => {
                  const startAngle = idx * sliceDeg;
                  const endAngle = startAngle + sliceDeg;
                  const midAngle = startAngle + sliceDeg / 2;
                  const labelPos = polarToCartesian(150, 150, 96, midAngle);
                  const shortTitle =
                    item.title.length > 14
                      ? `${item.title.slice(0, 13)}…`
                      : item.title;
                  return (
                    <g key={item.id}>
                      <path
                        d={slicePath(150, 150, 148, startAngle, endAngle)}
                        fill={SLICE_COLORS[idx % SLICE_COLORS.length]}
                        stroke="rgba(255,255,255,0.12)"
                        strokeWidth="1.2"
                      />
                      <text
                        x={labelPos.x}
                        y={labelPos.y}
                        fill="#F9FAFB"
                        fontSize="10.5"
                        fontWeight="600"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${midAngle - 90}, ${labelPos.x}, ${labelPos.y})`}
                      >
                        {shortTitle}
                      </text>
                    </g>
                  );
                })}
                <circle
                  cx="150"
                  cy="150"
                  r="22"
                  fill="#0A0A0C"
                  stroke="rgba(255,255,255,0.25)"
                  strokeWidth="2"
                />
              </svg>

              {/* Center Spin Button */}
              <button
                type="button"
                onClick={handleSpin}
                disabled={isSpinning || pool.length === 0}
                aria-label="Spin roulette wheel"
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-14 w-14 rounded-full bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white flex items-center justify-center shadow-[0_0_24px_var(--accent-glow)] cursor-pointer disabled:opacity-70 transition-transform active:scale-95"
              >
                <Sparkles
                  className={`h-5 w-5 ${isSpinning ? 'animate-spin' : ''}`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={handleSpin}
              disabled={isSpinning || pool.length === 0}
              className="mt-5 min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold shadow-[0_0_24px_var(--accent-glow)] transition-all cursor-pointer disabled:opacity-60"
            >
              <RotateCw
                className={`h-4 w-4 ${isSpinning ? 'animate-spin' : ''}`}
              />
              <span>
                {isSpinning
                  ? 'Spinning...'
                  : winner
                    ? 'Spin Again'
                    : 'Spin & Pick'}
              </span>
            </button>
          </div>

          {/* Winner Showcase Card */}
          <div className="rounded-2xl bg-[#0A0A0C] border border-white/10 p-5 min-h-[260px] flex flex-col justify-center">
            {winner ? (
              <div className="space-y-4 animate-view-in">
                <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-[#141418]">
                  <MediaImage
                    src={winner.backdropUrl}
                    alt={winner.title}
                    title={winner.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#9CA3AF] tabular-nums mb-1">
                    <span className="text-[var(--accent-primary)] font-semibold">
                      Tonight&apos;s Pick
                    </span>
                    <span>·</span>
                    <span>{winner.year}</span>
                    <span>·</span>
                    <span>{winner.genre}</span>
                    <span>·</span>
                    <span className="text-amber-400">★ {winner.rating}</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-white">
                    {winner.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#9CA3AF] line-clamp-2 mt-1">
                    {winner.description}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onPlay(winner);
                    }}
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold shadow-[0_0_20px_var(--accent-glow)] cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Watch Now</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectDetails(winner);
                    }}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-sm font-medium text-zinc-200 cursor-pointer"
                  >
                    Details
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 px-4">
                <Sparkles className="h-8 w-8 text-[var(--accent-primary)] mx-auto mb-3 opacity-80" />
                <p className="text-sm font-semibold text-white mb-1">
                  {isSpinning
                    ? 'Selecting a title for you...'
                    : `${pool.length} titles ready in ${mood}`}
                </p>
                <p className="text-xs text-[#9CA3AF]">
                  Hit Spin &amp; Pick to let CampusStream choose your next
                  watch.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
