import { useState } from 'react';
import { Database, RotateCcw, X } from 'lucide-react';
import { DEFAULT_CATALOG_URL, getCatalogSourceUrl } from '../services/catalogService';

interface CatalogSourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplySource: (url: string | null) => Promise<void>;
}

export function CatalogSourceModal({
  isOpen,
  onClose,
  onApplySource,
}: CatalogSourceModalProps) {
  const [urlInput, setUrlInput] = useState(getCatalogSourceUrl());
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsApplying(true);
    try {
      await onApplySource(urlInput.trim() || null);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load catalog JSON.'
      );
    } finally {
      setIsApplying(false);
    }
  };

  const handleReset = async () => {
    setError(null);
    setIsApplying(true);
    try {
      setUrlInput(DEFAULT_CATALOG_URL);
      await onApplySource(null);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not reset catalog.'
      );
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xl animate-view-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalog-source-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#0D0D14]/88 backdrop-blur-2xl border border-white/15 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 text-[var(--accent-primary)]" />
            <h2
              id="catalog-source-title"
              className="font-display text-lg font-bold text-white"
            >
              Catalog JSON Source
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-9 w-9 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-sm text-[#9CA3AF] leading-relaxed mb-4">
          CampusStream reads its catalog from a modular JSON array. Swap in a
          raw GitHub JSON URL anytime to stream new titles without rebuilding.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="catalog-json-url"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              JSON Endpoint URL
            </label>
            <input
              id="catalog-json-url"
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://raw.githubusercontent.com/.../movies.json"
              className="w-full h-11 px-3.5 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm font-mono text-white placeholder-zinc-600 focus:outline-none focus:border-[#E50914]"
            />
          </div>

          {error && (
            <p className="text-xs text-[#E50914]" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleReset}
              disabled={isApplying}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-zinc-300 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Use Local movies.json</span>
            </button>

            <button
              type="submit"
              disabled={isApplying}
              className="min-h-[40px] px-5 py-2 rounded-lg bg-[#E50914] hover:bg-[#F41622] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {isApplying ? 'Loading...' : 'Load Catalog'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
