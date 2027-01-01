import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { UPDATE_CATEGORY_LABELS, type NetworkUpdate, type UpdateCategory } from '../types';
import { isValidHttpOrHashUrl } from '../utils/format';

interface UpdateEditorModalProps {
  open: boolean;
  editingUpdate: NetworkUpdate | null;
  onClose: () => void;
  onSave: (update: NetworkUpdate) => void;
}

export function UpdateEditorModal({
  open,
  editingUpdate,
  onClose,
  onSave,
}: UpdateEditorModalProps) {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [category, setCategory] = useState<UpdateCategory>('notice');
  const [source, setSource] = useState('Mithila Network');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [link, setLink] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [pinned, setPinned] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingUpdate) {
      setTitle(editingUpdate.title);
      setSummary(editingUpdate.summary);
      setDetails(editingUpdate.details);
      setCategory(editingUpdate.category);
      setSource(editingUpdate.source);
      setDate(editingUpdate.date);
      setLink(editingUpdate.link ?? '');
      setLinkLabel(editingUpdate.linkLabel ?? '');
      setPinned(Boolean(editingUpdate.pinned));
    } else {
      setTitle('');
      setSummary('');
      setDetails('');
      setCategory('notice');
      setSource('Mithila Network');
      setDate(new Date().toISOString().slice(0, 10));
      setLink('');
      setLinkLabel('');
      setPinned(false);
    }
    setError('');
  }, [open, editingUpdate]);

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
    if (!title.trim()) {
      setError('कृपया अपडेट का शीर्षक दर्ज करें।');
      return;
    }
    if (!summary.trim()) {
      setError('कृपया संक्षिप्त विवरण दर्ज करें।');
      return;
    }
    if (link.trim() && !isValidHttpOrHashUrl(link)) {
      setError('कृपया सही लिंक दर्ज करें (https:// से शुरू)।');
      return;
    }

    onSave({
      id: editingUpdate?.id ?? `upd-${Date.now()}`,
      title: title.trim(),
      summary: summary.trim(),
      details: details.trim() || summary.trim(),
      category,
      source: source.trim() || 'Mithila Network',
      date: date || new Date().toISOString().slice(0, 10),
      link: link.trim() || undefined,
      linkLabel: linkLabel.trim() || (link.trim() ? 'लिंक खोलें' : undefined),
      pinned,
      order: editingUpdate?.order,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020B08]/80 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-[18px] bg-[#0E2B21] border border-[#214A3B] mithila-shadow overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mithila-band shrink-0" />
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#18382C]">
          <h2 id="editor-modal-title" className="text-lg font-extrabold text-[#F5F0E1]">
            {editingUpdate ? 'अपडेट संपादित करें' : 'नया अपडेट जोड़ें'}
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

          <div>
            <label htmlFor="upd-title" className="block text-xs font-bold text-[#F0DC9B] mb-1">
              शीर्षक *
            </label>
            <input
              id="upd-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="उदा. LNMU Part 3 परीक्षा कार्यक्रम जारी"
              className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="upd-cat" className="block text-xs font-bold text-[#F0DC9B] mb-1">
                श्रेणी
              </label>
              <select
                id="upd-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as UpdateCategory)}
                className="w-full px-3 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] focus:border-[#D4A843] outline-none"
              >
                {Object.entries(UPDATE_CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="upd-date" className="block text-xs font-bold text-[#F0DC9B] mb-1">
                तारीख
              </label>
              <input
                id="upd-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] focus:border-[#D4A843] outline-none tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="upd-source" className="block text-xs font-bold text-[#F0DC9B] mb-1">
              स्रोत / विभाग
            </label>
            <input
              id="upd-source"
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Mithila Network, LNMU, BSEB..."
              className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none"
            />
          </div>

          <div>
            <label htmlFor="upd-summary" className="block text-xs font-bold text-[#F0DC9B] mb-1">
              संक्षिप्त विवरण *
            </label>
            <textarea
              id="upd-summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="लिस्ट में दिखने वाली 1-2 लाइन की मुख्य जानकारी"
              className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none resize-y"
            />
          </div>

          <div>
            <label htmlFor="upd-details" className="block text-xs font-bold text-[#F0DC9B] mb-1">
              पूरा विवरण
            </label>
            <textarea
              id="upd-details"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="पूरी सूचना या निर्देश लिखें..."
              className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="upd-link" className="block text-xs font-bold text-[#F0DC9B] mb-1">
                लिंक (वैकल्पिक)
              </label>
              <input
                id="upd-link"
                type="text"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none"
              />
            </div>
            <div>
              <label htmlFor="upd-link-label" className="block text-xs font-bold text-[#F0DC9B] mb-1">
                बटन का नाम
              </label>
              <input
                id="upd-link-label"
                type="text"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="नोटिस देखें"
                className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#F0DC9B] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="w-4 h-4 accent-[#D4A843]"
            />
            इस अपडेट को सबसे ऊपर पिन करें
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#18382C]">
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
              {editingUpdate ? 'बदलाव सहेजें' : 'अपडेट प्रकाशित करें'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
