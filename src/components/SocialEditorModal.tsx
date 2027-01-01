import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { SocialLinkItem, SocialPlatformId } from '../types';
import { isValidHttpOrHashUrl } from '../utils/format';

interface SocialEditorModalProps {
  open: boolean;
  editingLink: SocialLinkItem | null;
  onClose: () => void;
  onSave: (item: SocialLinkItem) => void;
  onDelete: (id: string) => void;
}

const PLATFORM_OPTIONS: Array<{ value: SocialPlatformId; label: string }> = [
  { value: 'youtube', label: 'YouTube' },
  { value: 'telegram', label: 'Telegram' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'x', label: 'X (Twitter)' },
  { value: 'email', label: 'Email / अन्य' },
];

export function SocialEditorModal({
  open,
  editingLink,
  onClose,
  onSave,
  onDelete,
}: SocialEditorModalProps) {
  const [platform, setPlatform] = useState<SocialPlatformId>('youtube');
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [actionLabel, setActionLabel] = useState('खोलें');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingLink) {
      setPlatform(editingLink.platform);
      setName(editingLink.name);
      setHandle(editingLink.handle);
      setDescription(editingLink.description);
      setUrl(editingLink.url);
      setActionLabel(editingLink.actionLabel);
    } else {
      setPlatform('youtube');
      setName('');
      setHandle('');
      setDescription('');
      setUrl('https://');
      setActionLabel('Join करें');
    }
    setError('');
    setConfirmDelete(false);
  }, [open, editingLink]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('कृपया प्लेटफॉर्म का नाम लिखें।');
      return;
    }
    if (!url.trim() || !isValidHttpOrHashUrl(url)) {
      setError('कृपया सही लिंक दर्ज करें (https:// या mailto:)।');
      return;
    }

    onSave({
      id: editingLink?.id ?? `soc-${Date.now()}`,
      platform,
      name: name.trim(),
      handle: handle.trim() || name.trim(),
      description: description.trim() || 'Mithila Network से जुड़े रहें।',
      url: url.trim(),
      actionLabel: actionLabel.trim() || 'खोलें',
      order: editingLink?.order,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020B08]/80 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="social-editor-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-[18px] bg-[#0E2B21] border border-[#214A3B] mithila-shadow overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mithila-band shrink-0" />
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#18382C]">
          <h2 id="social-editor-title" className="text-lg font-extrabold text-[#F5F0E1]">
            {editingLink ? 'सोशल लिंक बदलें' : 'नया सोशल लिंक जोड़ें'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="बंद करें"
            className="w-9 h-9 rounded-[10px] grid place-items-center bg-[#14382B] text-[#F0DC9B] hover:bg-[#1C4D3B] border border-[#214A3B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          {error && (
            <p className="text-xs font-semibold text-[#F4A6A0] bg-[#331A18] border border-[#5A2A27] rounded-[10px] px-3 py-2">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="soc-platform" className="block text-xs font-bold text-[#F0DC9B] mb-1">
                प्लेटफॉर्म
              </label>
              <select
                id="soc-platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value as SocialPlatformId)}
                className="w-full px-3 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] focus:border-[#D4A843] outline-none"
              >
                {PLATFORM_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="soc-name" className="block text-xs font-bold text-[#F0DC9B] mb-1">
                नाम *
              </label>
              <input
                id="soc-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="YouTube"
                className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="soc-handle" className="block text-xs font-bold text-[#F0DC9B] mb-1">
              हैंडल / यूजरनेम
            </label>
            <input
              id="soc-handle"
              type="text"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="@mithilanetwork"
              className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none"
            />
          </div>

          <div>
            <label htmlFor="soc-url" className="block text-xs font-bold text-[#F0DC9B] mb-1">
              लिंक (URL) *
            </label>
            <input
              id="soc-url"
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://youtube.com/@mithilanetwork"
              className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none"
            />
          </div>

          <div>
            <label htmlFor="soc-desc" className="block text-xs font-bold text-[#F0DC9B] mb-1">
              छोटा विवरण
            </label>
            <input
              id="soc-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="यहाँ क्या शेयर किया जाता है..."
              className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none"
            />
          </div>

          <div>
            <label htmlFor="soc-btn" className="block text-xs font-bold text-[#F0DC9B] mb-1">
              बटन टेक्स्ट
            </label>
            <input
              id="soc-btn"
              type="text"
              value={actionLabel}
              onChange={(e) => setActionLabel(e.target.value)}
              placeholder="Follow करें"
              className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none"
            />
          </div>

          {editingLink && confirmDelete && (
            <div className="p-3 rounded-[10px] bg-[#331A18] border border-[#5A2A27] flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#F4A6A0]">लिंक हटाएँ?</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-[7px] bg-[#0E2B21] border border-[#214A3B] text-[#F5F0E1] cursor-pointer"
                >
                  नहीं
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(editingLink.id);
                    onClose();
                  }}
                  className="px-2.5 py-1 text-xs font-semibold rounded-[7px] bg-[#C94B42] text-white cursor-pointer"
                >
                  हाँ, हटाएँ
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#18382C]">
            {editingLink ? (
              <button
                type="button"
                onClick={() => setConfirmDelete((p) => !p)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E06B62] hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                हटाएँ
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-[10px] bg-[#071A14] border border-[#214A3B] text-[#F5F0E1] text-xs font-bold hover:bg-[#14382B] cursor-pointer"
              >
                रद्द करें
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-[10px] bg-[#D4A843] hover:bg-[#E5BE62] text-[#04110D] text-xs font-extrabold cursor-pointer"
              >
                सहेजें
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
