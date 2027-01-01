import { useEffect, useState } from 'react';
import { Bookmark, Check, Copy, ExternalLink, Pencil, Trash2, X } from 'lucide-react';
import { UPDATE_CATEGORY_LABELS, type NetworkUpdate } from '../types';
import { formatDateHindi, safeExternalHref } from '../utils/format';

interface UpdateModalProps {
  update: NetworkUpdate | null;
  isBookmarked: boolean;
  isAdmin: boolean;
  onClose: () => void;
  onToggleBookmark: (id: string) => void;
  onEdit: (update: NetworkUpdate) => void;
  onDelete: (id: string) => void;
  onCopy: (text: string, label: string) => void;
}

export function UpdateModal({
  update,
  isBookmarked,
  isAdmin,
  onClose,
  onToggleBookmark,
  onEdit,
  onDelete,
  onCopy,
}: UpdateModalProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setConfirmDelete(false);
  }, [update?.id]);

  useEffect(() => {
    if (!update) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [update, onClose]);

  if (!update) return null;

  const href = safeExternalHref(update.link);
  const isAnchor = href?.startsWith('#');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020B08]/80 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-[18px] bg-[#0E2B21] border border-[#214A3B] mithila-shadow overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mithila-band shrink-0" />

        <div className="p-6 overflow-y-auto flex-1">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#A9BDB2]">
              <span className="text-[#D4A843]">{UPDATE_CATEGORY_LABELS[update.category]}</span>
              <span aria-hidden="true">·</span>
              <span>{update.source}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatDateHindi(update.date)}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="बंद करें"
              className="w-9 h-9 rounded-[10px] grid place-items-center bg-[#14382B] text-[#F0DC9B] hover:bg-[#1C4D3B] border border-[#214A3B] transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <h2 id="update-modal-title" className="text-xl font-extrabold text-[#F5F0E1] leading-snug mb-3">
            {update.title}
          </h2>

          <p className="text-sm font-medium text-[#E6E0CE] mb-3 leading-relaxed">
            {update.summary}
          </p>

          <p className="text-sm text-[#A9BDB2] whitespace-pre-line leading-relaxed">
            {update.details}
          </p>

          {isAdmin && confirmDelete && (
            <div className="mt-5 p-4 rounded-[12px] bg-[#331A18] border border-[#5A2A27] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs font-semibold text-[#F4A6A0]">
                क्या आप इस अपडेट को हटाना चाहते हैं?
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-1.5 rounded-[8px] bg-[#0E2B21] text-[#F5F0E1] text-xs font-semibold border border-[#214A3B] hover:bg-[#14382B] cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(update.id);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-[8px] bg-[#C94B42] text-white text-xs font-semibold hover:bg-[#B03D35] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  हाँ, हटाएँ
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-[#071A14] border-t border-[#214A3B] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {href && (
              <a
                href={href}
                target={isAnchor ? undefined : '_blank'}
                rel={isAnchor ? undefined : 'noopener noreferrer'}
                onClick={() => {
                  if (isAnchor) onClose();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#D4A843] hover:bg-[#E5BE62] text-[#04110D] text-xs font-extrabold transition-colors whitespace-nowrap"
              >
                {update.linkLabel || 'लिंक खोलें'}
                {!isAnchor && <ExternalLink className="w-3.5 h-3.5" />}
              </a>
            )}
            <button
              type="button"
              onClick={() => onToggleBookmark(update.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                isBookmarked
                  ? 'bg-[#1D6E52] text-[#F5F0E1] border-[#2C8E6C]'
                  : 'bg-[#0E2B21] text-[#F0DC9B] border-[#214A3B] hover:bg-[#14382B]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
              {isBookmarked ? 'सहेजा गया' : 'सहेजें'}
            </button>
            <button
              type="button"
              onClick={() =>
                onCopy(
                  `${update.title}\n${update.summary}${href && !isAnchor ? `\n${href}` : ''}`,
                  'अपडेट विवरण कॉपी हो गया'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#0E2B21] text-[#F0DC9B] border border-[#214A3B] hover:bg-[#14382B] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              कॉपी करें
            </button>
          </div>

          {isAdmin && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(update);
                }}
                aria-label="अपडेट संपादित करें"
                className="w-9 h-9 rounded-[10px] grid place-items-center bg-[#0E2B21] border border-[#214A3B] text-[#F0DC9B] hover:bg-[#14382B] transition-colors cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete((prev) => !prev)}
                aria-label="अपडेट हटाएँ"
                className="w-9 h-9 rounded-[10px] grid place-items-center bg-[#0E2B21] border border-[#214A3B] text-[#E06B62] hover:bg-[#331A18] transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
