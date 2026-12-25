import { useState } from 'react';
import {
  Check,
  FolderPlus,
  Layers,
  Pencil,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { buildWhatsAppHref, getShareOrigin } from '../services/shareService';
import { MediaItem, UserCollection } from '../types/media';
import { MediaCard } from './MediaCard';
import { WhatsAppIcon } from './WhatsAppIcon';

interface CollectionsViewProps {
  collections: UserCollection[];
  catalog: MediaItem[];
  watchlistIds: string[];
  upvotedIds: string[];
  upvoteCounts: Record<string, number>;
  onCreateCollection: (name: string) => void;
  onRenameCollection: (collectionId: string, name: string) => void;
  onDeleteCollection: (collectionId: string) => void;
  onToggleMediaInCollection: (collectionId: string, mediaId: string) => void;
  onSelect: (item: MediaItem) => void;
  onPlay: (item: MediaItem) => void;
  onToggleWatchlist: (id: string) => void;
  onToggleUpvote: (id: string) => void;
  onHoverMedia?: (item: MediaItem | null) => void;
  onGoHome: () => void;
}

const SUGGESTED_NAMES = [
  'Exam Ke Baad',
  'Late Night Comedy',
  'Sunday Chill',
  'Rainy Drive Mix',
];

export function CollectionsView({
  collections,
  catalog,
  watchlistIds,
  upvotedIds,
  upvoteCounts,
  onCreateCollection,
  onRenameCollection,
  onDeleteCollection,
  onToggleMediaInCollection,
  onSelect,
  onPlay,
  onToggleWatchlist,
  onToggleUpvote,
  onHoverMedia,
  onGoHome,
}: CollectionsViewProps) {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreateCollection(trimmed);
    setNewName('');
  };

  const startRename = (col: UserCollection) => {
    setEditingId(col.id);
    setEditingName(col.name);
  };

  const commitRename = (collectionId: string) => {
    if (editingName.trim()) {
      onRenameCollection(collectionId, editingName.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="min-h-screen pt-24 pb-28 animate-view-in">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-8">
        {/* Header & Inline Collection Creator */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Hostel Night Collections
            </h1>
            <p className="text-sm sm:text-base text-[#9CA3AF] mt-1">
              Build custom playlists for post-exam marathons, late-night laughs,
              and weekend binges.
            </p>
          </div>

          <form
            onSubmit={handleCreateSubmit}
            className="flex items-center gap-2 w-full lg:w-auto"
          >
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              maxLength={40}
              placeholder="New playlist name (e.g. Exam Ke Baad)..."
              aria-label="New collection name"
              className="flex-1 lg:w-72 h-11 px-4 rounded-xl bg-white/[0.05] backdrop-blur-xl border border-white/15 text-sm text-white placeholder-[#9CA3AF] focus:outline-none focus:border-[var(--accent-primary)]"
            />
            <button
              type="submit"
              disabled={!newName.trim()}
              className="h-11 px-4 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-white text-sm font-semibold inline-flex items-center gap-1.5 shadow-[0_0_20px_var(--accent-glow)] transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <FolderPlus className="h-4 w-4" />
              <span>Create</span>
            </button>
          </form>
        </div>

        {/* Quick-Create Suggestions */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#9CA3AF] mr-1">Quick ideas:</span>
          {SUGGESTED_NAMES.filter(
            (name) =>
              !collections.some(
                (c) => c.name.toLowerCase() === name.toLowerCase()
              )
          ).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => onCreateCollection(name)}
              className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-zinc-200 hover:text-white transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>{name}</span>
            </button>
          ))}
        </div>

        {/* Collections List */}
        {collections.length === 0 ? (
          <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-10 sm:p-14 text-center max-w-lg mx-auto my-8">
            <Layers className="h-10 w-10 text-[var(--accent-primary)] mx-auto mb-3" />
            <h2 className="font-display text-xl font-bold text-white mb-1.5">
              No collections yet
            </h2>
            <p className="text-sm text-[#9CA3AF] mb-5">
              Create your first Hostel Night collection above or add any title
              directly from its Details modal.
            </p>
            <button
              type="button"
              onClick={onGoHome}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
            >
              Browse Catalog
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {collections.map((col) => {
              const colItems = col.mediaIds
                .map((id) => catalog.find((m) => m.id === id))
                .filter((m): m is MediaItem => Boolean(m));

              const shareText = [
                `CampusStream Collection: "${col.name}"`,
                colItems.length > 0
                  ? colItems.map((m, i) => `${i + 1}. ${m.title}`).join('\n')
                  : 'Empty playlist',
                `Watch on ${getShareOrigin()}`,
              ].join('\n');

              return (
                <section
                  key={col.id}
                  className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5 sm:p-6 space-y-5 shadow-[0_16px_48px_rgba(0,0,0,0.4)]"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {editingId === col.id ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            commitRename(col.id);
                          }}
                          className="flex items-center gap-2 max-w-sm"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            maxLength={40}
                            className="flex-1 h-9 px-3 rounded-lg bg-[#07080F] border border-[var(--accent-primary)] text-sm font-semibold text-white focus:outline-none"
                          />
                          <button
                            type="submit"
                            aria-label="Save collection name"
                            className="h-9 px-3 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Save</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            aria-label="Cancel rename"
                            className="h-9 w-9 rounded-lg bg-white/10 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </form>
                      ) : (
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                            {col.name}
                          </h2>
                          <span className="text-xs font-mono text-[#9CA3AF] tabular-nums">
                            {colItems.length}{' '}
                            {colItems.length === 1 ? 'title' : 'titles'}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {colItems.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onPlay(colItems[0])}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold cursor-pointer"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Play All</span>
                        </button>
                      )}

                      <a
                        href={buildWhatsAppHref(shareText)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-[#25D366] hover:bg-[#1EBE5D] text-[#050508] text-xs font-semibold transition-colors"
                      >
                        <WhatsAppIcon className="h-3.5 w-3.5" />
                        <span>Share</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => startRename(col)}
                        aria-label={`Rename ${col.name}`}
                        className="h-9 w-9 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteCollection(col.id)}
                        aria-label={`Delete ${col.name}`}
                        className="h-9 w-9 rounded-lg bg-white/[0.06] hover:bg-[#E50914]/20 border border-white/10 hover:border-[#E50914]/40 text-zinc-300 hover:text-[#FCA5A5] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {colItems.length === 0 ? (
                    <div className="rounded-xl bg-black/25 border border-white/[0.06] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <p className="text-xs sm:text-sm text-[#9CA3AF]">
                        This collection is empty. Open any movie or series and
                        click <strong className="text-white">Collections</strong>{' '}
                        to add titles here.
                      </p>
                      <button
                        type="button"
                        onClick={onGoHome}
                        className="text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer shrink-0"
                      >
                        Explore Catalog
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-4 overflow-x-auto scrollbar-none py-2">
                      {colItems.map((media) => (
                        <div key={media.id} className="relative flex-none group/item">
                          <MediaCard
                            item={media}
                            isSaved={watchlistIds.includes(media.id)}
                            hasUpvoted={upvotedIds.includes(media.id)}
                            upvoteCount={upvoteCounts[media.id] ?? 0}
                            onSelect={onSelect}
                            onPlay={onPlay}
                            onToggleWatchlist={onToggleWatchlist}
                            onToggleUpvote={onToggleUpvote}
                            onHoverMedia={onHoverMedia}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onToggleMediaInCollection(col.id, media.id)
                            }
                            title={`Remove from ${col.name}`}
                            aria-label={`Remove ${media.title} from ${col.name}`}
                            className="absolute top-2 right-2 z-20 h-7 w-7 rounded-lg bg-black/75 hover:bg-[#E50914] text-zinc-200 hover:text-white flex items-center justify-center opacity-0 group-hover/item:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
