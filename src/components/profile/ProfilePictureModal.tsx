import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Camera, Check, Link as LinkIcon, RotateCcw, Upload, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { UserRole } from '../../types';
import { getMockUserByRole } from '../../auth/AuthProvider';

interface ProfilePictureModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentAvatar: string;
  userName: string;
  role: UserRole;
  onSave: (newAvatar: string) => Promise<void> | void;
}

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const OUTPUT_SIZE_PX = 256;

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = OUTPUT_SIZE_PX;
        canvas.height = OUTPUT_SIZE_PX;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not initialize image processor.'));
          return;
        }

        // Center-crop to square
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, OUTPUT_SIZE_PX, OUTPUT_SIZE_PX);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const ProfilePictureModal: React.FC<ProfilePictureModalProps> = ({
  open,
  onOpenChange,
  currentAvatar,
  userName,
  role,
  onSave,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewAvatar, setPreviewAvatar] = useState(currentAvatar);
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const defaultAvatar = useMemo(() => getMockUserByRole(role).avatar, [role]);

  const presetAvatars = useMemo(() => {
    const seed = encodeURIComponent(userName || role);
    return [
      {
        label: 'Illustrated',
        url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`,
      },
      {
        label: 'Minimal',
        url: `https://api.dicebear.com/7.x/notionists/svg?seed=${seed}`,
      },
      {
        label: 'Modern',
        url: `https://api.dicebear.com/7.x/lorelei/svg?seed=${seed}`,
      },
      {
        label: 'Campus Bot',
        url: `https://api.dicebear.com/7.x/bottts/svg?seed=${seed}`,
      },
      {
        label: 'Initials',
        url: `https://api.dicebear.com/7.x/initials/svg?seed=${seed}&backgroundColor=4f46e5`,
      },
      {
        label: 'Default',
        url: defaultAvatar,
      },
    ];
  }, [userName, role, defaultAvatar]);

  useEffect(() => {
    if (open) {
      setPreviewAvatar(currentAvatar);
      setUrlInput('');
      setError(null);
    }
  }, [open, currentAvatar]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WebP, or GIF).');
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError('Image size must be under 10 MB.');
      return;
    }

    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setPreviewAvatar(dataUrl);
      setUrlInput('');
    } catch (err: any) {
      setError(err?.message || 'Unable to process image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleApplyUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\/|^data:image\//i.test(trimmed)) {
      setError('Please enter a valid http(s) image URL.');
      return;
    }
    setError(null);
    setPreviewAvatar(trimmed);
  };

  const handleReset = () => {
    setError(null);
    setUrlInput('');
    setPreviewAvatar(defaultAvatar);
  };

  const handleSave = async () => {
    if (!previewAvatar) return;
    setIsSaving(true);
    setError(null);
    try {
      await onSave(previewAvatar);
      onOpenChange(false);
    } catch (err: any) {
      setError(err?.message || 'Failed to update profile picture.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm animate-in fade-in" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl focus:outline-none">
          <div className="flex items-center justify-between mb-4">
            <div>
              <Dialog.Title className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Camera className="w-4 h-4 text-indigo-500" />
                Change Profile Picture
              </Dialog.Title>
              <Dialog.Description className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Upload a photo, choose a preset avatar, or paste an image URL.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </Dialog.Close>
          </div>

          {/* Live Preview + Upload */}
          <div className="flex items-center gap-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 mb-4">
            <img
              src={previewAvatar}
              alt={userName}
              onError={() => setError('Could not load preview from the provided image.')}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-indigo-500/60 shadow-sm shrink-0 bg-slate-200 dark:bg-slate-800"
            />
            <div className="flex-1 min-w-0 space-y-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={() => fileInputRef.current?.click()}
                  leftIcon={<Upload className="w-3.5 h-3.5" />}
                >
                  Upload Photo
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleReset}
                  leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                >
                  Reset
                </Button>
              </div>
              <p className="text-[11px] text-slate-400">
                JPG, PNG, or WebP. Automatically cropped &amp; optimized.
              </p>
            </div>
          </div>

          {/* Preset Avatars */}
          <div className="mb-4">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Quick Presets
            </span>
            <div className="grid grid-cols-6 gap-2">
              {presetAvatars.map((preset) => {
                const isSelected = previewAvatar === preset.url;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setError(null);
                      setPreviewAvatar(preset.url);
                    }}
                    title={preset.label}
                    className={`relative rounded-xl p-1 border transition-all ${
                      isSelected
                        ? 'border-indigo-500 ring-2 ring-indigo-500/30 bg-indigo-50 dark:bg-indigo-950/40'
                        : 'border-slate-200 dark:border-slate-800 hover:border-indigo-400 bg-slate-50 dark:bg-slate-950'
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="w-full aspect-square rounded-lg object-cover"
                    />
                    {isSelected && (
                      <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Image URL Input */}
          <div className="mb-4">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Or paste image URL
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <LinkIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyUrl();
                    }
                  }}
                  placeholder="https://example.com/photo.jpg"
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <Button type="button" size="sm" variant="secondary" onClick={handleApplyUrl}>
                Preview
              </Button>
            </div>
          </div>

          {error && (
            <p className="text-xs text-rose-500 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-lg px-3 py-2 mb-4">
              {error}
            </p>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={handleSave}
              isLoading={isSaving}
              disabled={!previewAvatar || previewAvatar === currentAvatar}
            >
              Save Picture
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
