import { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import {
  DEFAULT_COLLEGE_JOIN_LABEL,
  DEFAULT_COLLEGE_JOIN_URL,
  DEFAULT_WHATSAPP_CHANNEL_URL,
} from '../data/collegesData';
import type { CollegeInfo, CollegeLinks } from '../types';
import { isValidHttpOrHashUrl } from '../utils/format';

interface CollegeLinksEditorModalProps {
  open: boolean;
  college: CollegeInfo | null;
  existingLinks?: CollegeLinks;
  onClose: () => void;
  onSave: (links: CollegeLinks) => void;
  onReset: (collegeId: string) => void;
}

export function CollegeLinksEditorModal({
  open,
  college,
  existingLinks,
  onClose,
  onSave,
  onReset,
}: CollegeLinksEditorModalProps) {
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [joinUrl, setJoinUrl] = useState('');
  const [joinLabel, setJoinLabel] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !college) return;
    setWhatsappUrl(existingLinks?.whatsappUrl ?? '');
    setJoinUrl(existingLinks?.joinUrl ?? '');
    setJoinLabel(existingLinks?.joinLabel ?? '');
    setError('');
  }, [open, college, existingLinks]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || !college) return null;

  const hasCustomLinks = Boolean(
    existingLinks?.whatsappUrl || existingLinks?.joinUrl || existingLinks?.joinLabel
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const wa = whatsappUrl.trim();
    const join = joinUrl.trim();
    const label = joinLabel.trim();

    if (wa && !isValidHttpOrHashUrl(wa)) {
      setError('कृपया सही WhatsApp लिंक दर्ज करें (https:// से शुरू)।');
      return;
    }
    if (join && !isValidHttpOrHashUrl(join)) {
      setError('कृपया सही जॉइन लिंक दर्ज करें (https:// से शुरू)।');
      return;
    }

    onSave({
      collegeId: college.id,
      whatsappUrl: wa || undefined,
      joinUrl: join || undefined,
      joinLabel: label || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020B08]/80 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="college-links-editor-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-[18px] bg-[#0E2B21] border border-[#214A3B] mithila-shadow overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mithila-band shrink-0" />
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#18382C]">
          <div className="min-w-0">
            <h2 id="college-links-editor-title" className="text-lg font-extrabold text-[#F5F0E1]">
              कॉलेज WhatsApp व जॉइन लिंक
            </h2>
            <p className="text-xs text-[#D4A843] truncate mt-0.5">{college.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="बंद करें"
            className="w-9 h-9 rounded-[10px] grid place-items-center bg-[#14382B] text-[#F0DC9B] hover:bg-[#1C4D3B] border border-[#214A3B] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          <p className="text-xs text-[#A9BDB2] leading-relaxed">
            ये गैर-आधिकारिक (Unofficial) छात्र सहायता लिंक हैं। खाली छोड़ने पर Mithila Network का डिफ़ॉल्ट WhatsApp चैनल व ग्रुप लिंक दिखेगा।
          </p>

          {error && (
            <p className="text-xs font-semibold text-[#F4A6A0] bg-[#331A18] border border-[#5A2A27] rounded-[10px] px-3 py-2">
              {error}
            </p>
          )}

          <div>
            <label htmlFor="cl-wa-url" className="block text-xs font-bold text-[#F0DC9B] mb-1">
              WhatsApp चैनल / ग्रुप लिंक (Unofficial)
            </label>
            <input
              id="cl-wa-url"
              type="text"
              value={whatsappUrl}
              onChange={(e) => setWhatsappUrl(e.target.value)}
              placeholder={DEFAULT_WHATSAPP_CHANNEL_URL}
              maxLength={500}
              className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none"
            />
          </div>

          <div>
            <label htmlFor="cl-join-url" className="block text-xs font-bold text-[#F0DC9B] mb-1">
              कॉलेज ग्रुप / Telegram जॉइन लिंक (Unofficial)
            </label>
            <input
              id="cl-join-url"
              type="text"
              value={joinUrl}
              onChange={(e) => setJoinUrl(e.target.value)}
              placeholder={DEFAULT_COLLEGE_JOIN_URL}
              maxLength={500}
              className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none"
            />
          </div>

          <div>
            <label htmlFor="cl-join-label" className="block text-xs font-bold text-[#F0DC9B] mb-1">
              जॉइन बटन का नाम (वैकल्पिक)
            </label>
            <input
              id="cl-join-label"
              type="text"
              value={joinLabel}
              onChange={(e) => setJoinLabel(e.target.value)}
              placeholder={DEFAULT_COLLEGE_JOIN_LABEL}
              maxLength={40}
              className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-[#18382C]">
            <div>
              {hasCustomLinks && (
                <button
                  type="button"
                  onClick={() => {
                    onReset(college.id);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] bg-[#071A14] border border-[#214A3B] text-[#E6D39D] text-xs font-bold hover:bg-[#14382B] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  डिफ़ॉल्ट करें
                </button>
              )}
            </div>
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
                className="px-5 py-2 rounded-[10px] bg-[#D4A843] hover:bg-[#E5BE62] text-[#04110D] text-xs font-extrabold transition-colors cursor-pointer"
              >
                लिंक सहेजें
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
