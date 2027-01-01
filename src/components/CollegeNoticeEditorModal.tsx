import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  COLLEGE_BY_ID,
  COLLEGE_DISTRICTS,
  COLLEGE_TYPES,
  LNMU_COLLEGES,
} from '../data/collegesData';
import {
  COLLEGE_DISTRICT_LABELS,
  COLLEGE_NOTICE_TYPE_LABELS,
  COLLEGE_TYPE_LABELS,
  type CollegeDistrict,
  type CollegeNotice,
  type CollegeNoticeType,
  type CollegeType,
} from '../types';
import { isValidHttpOrHashUrl } from '../utils/format';

interface CollegeNoticeEditorModalProps {
  open: boolean;
  editingNotice: CollegeNotice | null;
  defaultCollegeId?: string;
  onClose: () => void;
  onSave: (notice: CollegeNotice) => void;
}

export function CollegeNoticeEditorModal({
  open,
  editingNotice,
  defaultCollegeId,
  onClose,
  onSave,
}: CollegeNoticeEditorModalProps) {
  const [districtFilter, setDistrictFilter] = useState<'all' | CollegeDistrict>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | CollegeType>('all');
  const [collegeId, setCollegeId] = useState<string>('');
  const [noticeType, setNoticeType] = useState<CollegeNoticeType>('admission');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [link, setLink] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [pinned, setPinned] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingNotice) {
      setDistrictFilter(editingNotice.district);
      setTypeFilter(editingNotice.collegeType);
      setCollegeId(editingNotice.collegeId);
      setNoticeType(editingNotice.noticeType);
      setTitle(editingNotice.title);
      setSummary(editingNotice.summary);
      setDetails(editingNotice.details);
      setDate(editingNotice.date);
      setLink(editingNotice.link ?? '');
      setLinkLabel(editingNotice.linkLabel ?? '');
      setPinned(Boolean(editingNotice.pinned));
    } else {
      const preset = defaultCollegeId ? COLLEGE_BY_ID[defaultCollegeId] : undefined;
      setDistrictFilter(preset ? preset.district : 'all');
      setTypeFilter(preset ? preset.type : 'all');
      setCollegeId(preset ? preset.id : LNMU_COLLEGES[0].id);
      setNoticeType('admission');
      setTitle('');
      setSummary('');
      setDetails('');
      setDate(new Date().toISOString().slice(0, 10));
      setLink('');
      setLinkLabel('');
      setPinned(false);
    }
    setError('');
  }, [open, editingNotice, defaultCollegeId]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const filteredColleges = useMemo(() => {
    return LNMU_COLLEGES.filter((c) => {
      if (districtFilter !== 'all' && c.district !== districtFilter) return false;
      if (typeFilter !== 'all' && c.type !== typeFilter) return false;
      return true;
    });
  }, [districtFilter, typeFilter]);

  useEffect(() => {
    if (!open) return;
    if (filteredColleges.length > 0 && !filteredColleges.some((c) => c.id === collegeId)) {
      setCollegeId(filteredColleges[0].id);
    }
  }, [filteredColleges, collegeId, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const college = COLLEGE_BY_ID[collegeId];
    if (!college) {
      setError('कृपया सही कॉलेज चुनें।');
      return;
    }
    if (!title.trim()) {
      setError('कृपया नोटिस का शीर्षक दर्ज करें।');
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
      id: editingNotice?.id ?? `cn-${Date.now()}`,
      collegeId: college.id,
      collegeName: college.name,
      district: college.district,
      collegeType: college.type,
      noticeType,
      title: title.trim(),
      summary: summary.trim(),
      details: details.trim() || summary.trim(),
      date: date || new Date().toISOString().slice(0, 10),
      link: link.trim() || undefined,
      linkLabel: linkLabel.trim() || (link.trim() ? 'नोटिस देखें' : undefined),
      pinned,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020B08]/80 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="college-notice-editor-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-[18px] bg-[#0E2B21] border border-[#214A3B] mithila-shadow overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mithila-band shrink-0" />
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#18382C]">
          <h2 id="college-notice-editor-title" className="text-lg font-extrabold text-[#F5F0E1]">
            {editingNotice ? 'कॉलेज नोटिस संपादित करें' : 'नया कॉलेज नोटिस जोड़ें'}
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
              <label htmlFor="cn-district" className="block text-xs font-bold text-[#F0DC9B] mb-1">
                जिला (फ़िल्टर)
              </label>
              <select
                id="cn-district"
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value as 'all' | CollegeDistrict)}
                className="w-full px-3 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] focus:border-[#D4A843] outline-none"
              >
                <option value="all">सभी जिले</option>
                {COLLEGE_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {COLLEGE_DISTRICT_LABELS[d]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cn-ctype" className="block text-xs font-bold text-[#F0DC9B] mb-1">
                कॉलेज प्रकार (फ़िल्टर)
              </label>
              <select
                id="cn-ctype"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | CollegeType)}
                className="w-full px-3 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] focus:border-[#D4A843] outline-none"
              >
                <option value="all">सभी प्रकार</option>
                {COLLEGE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {COLLEGE_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="cn-college" className="block text-xs font-bold text-[#F0DC9B] mb-1">
              कॉलेज चुनें * ({filteredColleges.length})
            </label>
            <select
              id="cn-college"
              value={collegeId}
              onChange={(e) => setCollegeId(e.target.value)}
              className="w-full px-3 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] focus:border-[#D4A843] outline-none"
            >
              {filteredColleges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.type})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cn-ntype" className="block text-xs font-bold text-[#F0DC9B] mb-1">
                नोटिस का प्रकार *
              </label>
              <select
                id="cn-ntype"
                value={noticeType}
                onChange={(e) => setNoticeType(e.target.value as CollegeNoticeType)}
                className="w-full px-3 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] focus:border-[#D4A843] outline-none"
              >
                {(Object.entries(COLLEGE_NOTICE_TYPE_LABELS) as [CollegeNoticeType, string][]).map(
                  ([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  )
                )}
              </select>
            </div>
            <div>
              <label htmlFor="cn-date" className="block text-xs font-bold text-[#F0DC9B] mb-1">
                तारीख
              </label>
              <input
                id="cn-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] focus:border-[#D4A843] outline-none tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cn-title" className="block text-xs font-bold text-[#F0DC9B] mb-1">
              नोटिस शीर्षक *
            </label>
            <input
              id="cn-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="उदा. UG Semester 2 इंटरनल परीक्षा सूचना"
              maxLength={200}
              className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none"
            />
          </div>

          <div>
            <label htmlFor="cn-summary" className="block text-xs font-bold text-[#F0DC9B] mb-1">
              संक्षिप्त विवरण *
            </label>
            <textarea
              id="cn-summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="लिस्ट में दिखने वाली 1-2 लाइन की मुख्य जानकारी"
              maxLength={500}
              className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none resize-y"
            />
          </div>

          <div>
            <label htmlFor="cn-details" className="block text-xs font-bold text-[#F0DC9B] mb-1">
              पूरा विवरण
            </label>
            <textarea
              id="cn-details"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="पूरी सूचना, समय-सारणी या आवश्यक दस्तावेज़ लिखें..."
              maxLength={4000}
              className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cn-link" className="block text-xs font-bold text-[#F0DC9B] mb-1">
                PDF / नोटिस लिंक (वैकल्पिक)
              </label>
              <input
                id="cn-link"
                type="text"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://..."
                maxLength={500}
                className="w-full px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none"
              />
            </div>
            <div>
              <label htmlFor="cn-link-label" className="block text-xs font-bold text-[#F0DC9B] mb-1">
                बटन का नाम
              </label>
              <input
                id="cn-link-label"
                type="text"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="PDF देखें"
                maxLength={60}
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
            इस नोटिस को सबसे ऊपर पिन करें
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
              {editingNotice ? 'बदलाव सहेजें' : 'नोटिस प्रकाशित करें'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
