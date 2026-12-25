import { useEffect, useState } from 'react';
import { Check, Lock, Pencil, Plus, Trash2, Unlock, X } from 'lucide-react';
import { AvatarId, UserProfile } from '../types/media';
import { AVATAR_IDS, ProfileAvatar } from './ProfileAvatar';

interface ProfileGateModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: UserProfile[];
  activeProfileId: string;
  onSelectProfile: (profileId: string) => void;
  onSaveProfiles: (next: UserProfile[]) => void;
}

export function ProfileGateModal({
  isOpen,
  onClose,
  profiles,
  activeProfileId,
  onSelectProfile,
  onSaveProfiles,
}: ProfileGateModalProps) {
  const [isManaging, setIsManaging] = useState(false);
  const [editingProfile, setEditingProfile] = useState<UserProfile | null>(null);
  const [editName, setEditName] = useState('');
  const [editAvatar, setEditAvatar] = useState<AvatarId>('crimson');
  const [editPin, setEditPin] = useState('');

  const [isAdding, setIsAdding] = useState(false);
  const [pinChallengeTarget, setPinChallengeTarget] =
    useState<UserProfile | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setIsManaging(false);
      setEditingProfile(null);
      setIsAdding(false);
      setPinChallengeTarget(null);
      setPinInput('');
      setPinError(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCardClick = (profile: UserProfile) => {
    if (isManaging) {
      setEditingProfile(profile);
      setEditName(profile.name);
      setEditAvatar(profile.avatarId);
      setEditPin(profile.pin || '');
      setIsAdding(false);
      return;
    }

    if (profile.pin && profile.id !== activeProfileId) {
      setPinChallengeTarget(profile);
      setPinInput('');
      setPinError(false);
      return;
    }

    onSelectProfile(profile.id);
    onClose();
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinChallengeTarget) return;
    if (pinInput === pinChallengeTarget.pin) {
      onSelectProfile(pinChallengeTarget.id);
      setPinChallengeTarget(null);
      onClose();
    } else {
      setPinError(true);
      setPinInput('');
    }
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = editName.trim() || 'Viewer';
    const cleanPin = /^\d{4}$/.test(editPin.trim()) ? editPin.trim() : undefined;

    if (isAdding) {
      const newProfile: UserProfile = {
        id: `profile-${Date.now().toString(36)}`,
        name: cleanName,
        avatarId: editAvatar,
        pin: cleanPin,
      };
      onSaveProfiles([...profiles, newProfile]);
      setIsAdding(false);
      setEditingProfile(null);
      return;
    }

    if (!editingProfile) return;
    const next = profiles.map((p) =>
      p.id === editingProfile.id
        ? { ...p, name: cleanName, avatarId: editAvatar, pin: cleanPin }
        : p
    );
    onSaveProfiles(next);
    setEditingProfile(null);
  };

  const handleDeleteProfile = (id: string) => {
    if (profiles.length <= 1) return;
    const next = profiles.filter((p) => p.id !== id);
    onSaveProfiles(next);
    if (id === activeProfileId) {
      onSelectProfile(next[0].id);
    }
    setEditingProfile(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050508]/85 backdrop-blur-xl animate-view-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="whos-watching-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-2xl bg-[#0D0D14]/85 backdrop-blur-2xl border border-white/15 p-6 sm:p-10 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close profile selector"
          className="absolute top-4 right-4 min-h-[40px] min-w-[40px] rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* PIN Challenge View */}
        {pinChallengeTarget ? (
          <form
            onSubmit={handlePinSubmit}
            className="max-w-xs mx-auto text-center space-y-5 py-4"
          >
            <div className="flex justify-center">
              <ProfileAvatar
                avatarId={pinChallengeTarget.avatarId}
                name={pinChallengeTarget.name}
                size="lg"
              />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                {pinChallengeTarget.name} is locked
              </h2>
              <p className="text-xs text-[#9CA3AF] mt-1">
                Enter your 4-digit PIN to switch profiles
              </p>
            </div>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              autoFocus
              value={pinInput}
              onChange={(e) => {
                setPinError(false);
                setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
              }}
              placeholder="••••"
              aria-label="Enter 4-digit profile PIN"
              className="w-40 mx-auto h-12 text-center font-mono text-2xl tracking-[0.5em] rounded-xl bg-[#0A0A0C] border border-white/15 text-white focus:outline-none focus:border-[var(--accent-primary)]"
            />
            {pinError && (
              <p className="text-xs text-[#E50914]">
                Incorrect PIN. Please try again.
              </p>
            )}
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setPinChallengeTarget(null)}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-white/10 text-zinc-200 text-sm font-medium cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={pinInput.length !== 4}
                className="min-h-[40px] px-5 py-2 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Unlock className="h-4 w-4" />
                <span>Unlock</span>
              </button>
            </div>
          </form>
        ) : editingProfile || isAdding ? (
          /* Edit / Create Profile Form */
          <form onSubmit={handleSaveEdit} className="space-y-6">
            <h2 className="font-display text-2xl font-bold text-white">
              {isAdding ? 'Create Profile' : 'Edit Profile'}
            </h2>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <ProfileAvatar
                avatarId={editAvatar}
                name={editName || 'C'}
                size="lg"
              />
              <div className="flex-1 w-full space-y-4">
                <div>
                  <label
                    htmlFor="profile-name-input"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    Profile Name
                  </label>
                  <input
                    id="profile-name-input"
                    type="text"
                    maxLength={24}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="e.g. Hostel Room"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-pin-input"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    Optional 4-Digit PIN Lock (leave blank for none)
                  </label>
                  <input
                    id="profile-pin-input"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={editPin}
                    onChange={(e) =>
                      setEditPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    placeholder="4 digits (optional)"
                    className="w-44 h-10 px-3.5 font-mono tracking-widest rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-zinc-300 mb-2">
                Avatar Style
              </span>
              <div className="flex flex-wrap items-center gap-3">
                {AVATAR_IDS.map((aid) => (
                  <button
                    key={aid}
                    type="button"
                    onClick={() => setEditAvatar(aid)}
                    className={`p-1 rounded-2xl border-2 transition-transform cursor-pointer ${
                      editAvatar === aid
                        ? 'border-white scale-105'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <ProfileAvatar avatarId={aid} name={editName || 'C'} size="md" />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/[0.08]">
              {!isAdding && editingProfile && profiles.length > 1 ? (
                <button
                  type="button"
                  onClick={() => handleDeleteProfile(editingProfile.id)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E50914]/15 hover:bg-[#E50914]/25 text-[#FCA5A5] text-xs font-medium cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete Profile</span>
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProfile(null);
                    setIsAdding(false);
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-white/10 text-zinc-200 text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                  <span>Save</span>
                </button>
              </div>
            </div>
          </form>
        ) : (
          /* Who's Watching Grid */
          <div className="text-center space-y-8">
            <div>
              <h2
                id="whos-watching-title"
                className="font-display text-2xl sm:text-3xl font-extrabold text-white"
              >
                {isManaging ? 'Manage Profiles' : "Who's Watching?"}
              </h2>
              <p className="text-xs sm:text-sm text-[#9CA3AF] mt-1">
                Watchlist, Continue Watching, and upvotes stay separate per
                profile.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-7">
              {profiles.map((profile) => {
                const isActive = profile.id === activeProfileId;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => handleCardClick(profile)}
                    className="group flex flex-col items-center gap-2.5 w-24 sm:w-28 cursor-pointer focus-visible:outline-none"
                  >
                    <div
                      className={`relative rounded-2xl p-1 border-2 transition-all duration-150 ${
                        isActive && !isManaging
                          ? 'border-[var(--accent-primary)] shadow-[0_0_24px_var(--accent-glow)]'
                          : 'border-transparent group-hover:border-white/70 group-hover:scale-105'
                      }`}
                    >
                      <ProfileAvatar
                        avatarId={profile.avatarId}
                        name={profile.name}
                        size="lg"
                      />
                      {profile.pin && !isManaging && (
                        <span className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-[#141418] border border-white/20 flex items-center justify-center text-zinc-200">
                          <Lock className="h-3 w-3" />
                        </span>
                      )}
                      {isManaging && (
                        <span className="absolute inset-1 rounded-2xl bg-black/55 flex items-center justify-center text-white">
                          <Pencil className="h-5 w-5" />
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-sm font-medium truncate w-full ${
                        isActive ? 'text-white font-semibold' : 'text-[#9CA3AF] group-hover:text-white'
                      }`}
                    >
                      {profile.name}
                    </span>
                  </button>
                );
              })}

              {profiles.length < 5 && (
                <button
                  type="button"
                  onClick={() => {
                    setIsAdding(true);
                    setEditingProfile(null);
                    setEditName('');
                    setEditAvatar('indigo');
                    setEditPin('');
                  }}
                  className="group flex flex-col items-center gap-2.5 w-24 sm:w-28 cursor-pointer"
                >
                  <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-2xl border-2 border-dashed border-white/20 group-hover:border-white/60 flex items-center justify-center text-[#9CA3AF] group-hover:text-white transition-colors">
                    <Plus className="h-7 w-7" />
                  </div>
                  <span className="text-sm font-medium text-[#9CA3AF] group-hover:text-white">
                    Add Profile
                  </span>
                </button>
              )}
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setIsManaging((prev) => !prev)}
                className="min-h-[40px] px-5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs sm:text-sm font-medium text-zinc-200 cursor-pointer"
              >
                {isManaging ? 'Done' : 'Manage Profiles'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
