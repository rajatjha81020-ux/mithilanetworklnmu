import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Link2,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  ALL_COLLEGES_ID,
  COLLEGE_BY_ID,
  COLLEGE_DISTRICTS,
  COLLEGE_TYPES,
  DEFAULT_COLLEGE_JOIN_LABEL,
  DEFAULT_COLLEGE_JOIN_URL,
  DEFAULT_WHATSAPP_CHANNEL_URL,
  LNMU_COLLEGES,
} from '../data/collegesData';
import {
  COLLEGE_DISTRICT_LABELS,
  COLLEGE_NOTICE_TYPE_LABELS,
  COLLEGE_TYPE_LABELS,
  type CollegeDistrict,
  type CollegeInfo,
  type CollegeLinks,
  type CollegeNotice,
  type CollegeNoticeType,
  type CollegeType,
} from '../types';
import { formatDateHindi, safeExternalHref } from '../utils/format';

type NoticeTypeTab = 'all' | CollegeNoticeType;
type PageSubTab = 'notices' | 'directory';

const NOTICE_TYPE_COLOR_CLASSES: Record<CollegeNoticeType, string> = {
  admission: 'text-[#6EE7B7]',
  internal: 'text-[#F0DC9B]',
  practical: 'text-[#7DD3FC]',
  examination: 'text-[#D4A843]',
  holiday: 'text-[#F4A6A0]',
};

function isBulkNotice(n: CollegeNotice): boolean {
  return n.collegeId === ALL_COLLEGES_ID || n.district === 'All' || n.collegeType === 'All';
}

function noticeAppliesToCollege(n: CollegeNotice, college: CollegeInfo): boolean {
  if (n.collegeId === college.id) return true;
  if (n.collegeId === ALL_COLLEGES_ID) return true;
  if (n.district === 'All' && n.collegeType === 'All') return true;
  if (n.district === 'All' && n.collegeType === college.type) return true;
  if (n.collegeType === 'All' && n.district === college.district) return true;
  return false;
}

function getEffectiveCollegeLinks(collegeId: string, map: Record<string, CollegeLinks>) {
  const custom = map[collegeId];
  return {
    whatsappUrl: safeExternalHref(custom?.whatsappUrl || DEFAULT_WHATSAPP_CHANNEL_URL),
    joinUrl: safeExternalHref(custom?.joinUrl || DEFAULT_COLLEGE_JOIN_URL),
    joinLabel: custom?.joinLabel?.trim() || DEFAULT_COLLEGE_JOIN_LABEL,
    isCustom: Boolean(custom?.whatsappUrl || custom?.joinUrl || custom?.joinLabel),
  };
}

interface CollegeNoticePageProps {
  notices: CollegeNotice[];
  collegeLinks: Record<string, CollegeLinks>;
  loading: boolean;
  isAdmin: boolean;
  copiedId: string | null;
  onBackHome: () => void;
  onCopy: (text: string, label: string, id?: string) => void;
  onNewNotice: (presetCollegeId?: string) => void;
  onEditNotice: (notice: CollegeNotice) => void;
  onDeleteNotice: (id: string) => void;
  onEditCollegeLinks: (college: CollegeInfo) => void;
}

export function CollegeNoticePage({
  notices,
  collegeLinks,
  loading,
  isAdmin,
  copiedId,
  onBackHome,
  onCopy,
  onNewNotice,
  onEditNotice,
  onDeleteNotice,
  onEditCollegeLinks,
}: CollegeNoticePageProps) {
  const [subTab, setSubTab] = useState<PageSubTab>('notices');
  const [districtFilter, setDistrictFilter] = useState<'all' | CollegeDistrict>('all');
  const [collegeTypeFilter, setCollegeTypeFilter] = useState<'all' | CollegeType>('all');
  const [selectedCollegeId, setSelectedCollegeId] = useState<string>('all');
  const [noticeTypeTab, setNoticeTypeTab] = useState<NoticeTypeTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeNotice, setActiveNotice] = useState<CollegeNotice | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setConfirmDeleteId(null);
  }, [activeNotice?.id]);

  useEffect(() => {
    if (!activeNotice) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveNotice(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeNotice]);

  const matchingColleges = useMemo(() => {
    return LNMU_COLLEGES.filter((c) => {
      if (districtFilter !== 'all' && c.district !== districtFilter) return false;
      if (collegeTypeFilter !== 'all' && c.type !== collegeTypeFilter) return false;
      return true;
    });
  }, [districtFilter, collegeTypeFilter]);

  useEffect(() => {
    if (
      selectedCollegeId !== 'all' &&
      selectedCollegeId !== ALL_COLLEGES_ID &&
      !matchingColleges.some((c) => c.id === selectedCollegeId)
    ) {
      setSelectedCollegeId('all');
    }
  }, [matchingColleges, selectedCollegeId]);

  const selectedCollege =
    selectedCollegeId !== 'all' && selectedCollegeId !== ALL_COLLEGES_ID
      ? COLLEGE_BY_ID[selectedCollegeId]
      : undefined;

  const noticeCountsByCollege = useMemo(() => {
    const counts: Record<string, number> = {};
    LNMU_COLLEGES.forEach((college) => {
      counts[college.id] = notices.filter((n) => noticeAppliesToCollege(n, college)).length;
    });
    return counts;
  }, [notices]);

  const filteredNotices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notices.filter((n) => {
      if (selectedCollege) {
        if (!noticeAppliesToCollege(n, selectedCollege)) return false;
      } else if (selectedCollegeId === ALL_COLLEGES_ID) {
        if (!isBulkNotice(n)) return false;
      } else {
        if (districtFilter !== 'all' && n.district !== 'All' && n.district !== districtFilter) {
          return false;
        }
        if (
          collegeTypeFilter !== 'all' &&
          n.collegeType !== 'All' &&
          n.collegeType !== collegeTypeFilter
        ) {
          return false;
        }
      }
      if (noticeTypeTab !== 'all' && n.noticeType !== noticeTypeTab) return false;
      if (!q) return true;
      const haystack = `${n.title} ${n.summary} ${n.collegeName} ${n.district} ${COLLEGE_NOTICE_TYPE_LABELS[n.noticeType]}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [
    notices,
    districtFilter,
    collegeTypeFilter,
    selectedCollegeId,
    selectedCollege,
    noticeTypeTab,
    searchQuery,
  ]);

  const directoryColleges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matchingColleges.filter((c) => {
      if (!q) return true;
      const haystack = `${c.name} ${c.district} ${c.type} ${c.email ?? ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [matchingColleges, searchQuery]);

  const constituentCount = useMemo(
    () => LNMU_COLLEGES.filter((c) => c.type === 'Constituent').length,
    []
  );
  const affiliatedCount = useMemo(
    () => LNMU_COLLEGES.filter((c) => c.type === 'Affiliated').length,
    []
  );
  const bedCount = useMemo(
    () => LNMU_COLLEGES.filter((c) => c.type === 'B.Ed.').length,
    []
  );

  const resetFilters = () => {
    setDistrictFilter('all');
    setCollegeTypeFilter('all');
    setSelectedCollegeId('all');
    setNoticeTypeTab('all');
    setSearchQuery('');
  };

  const hasActiveFilters =
    districtFilter !== 'all' ||
    collegeTypeFilter !== 'all' ||
    selectedCollegeId !== 'all' ||
    noticeTypeTab !== 'all' ||
    Boolean(searchQuery.trim());

  const noticeTabs: Array<{ id: NoticeTypeTab; label: string }> = [
    { id: 'all', label: 'सभी नोटिस' },
    { id: 'admission', label: 'एडमिशन' },
    { id: 'internal', label: 'इंटरनल' },
    { id: 'practical', label: 'प्रैक्टिकल' },
    { id: 'examination', label: 'परीक्षा' },
    { id: 'holiday', label: 'छुट्टी' },
  ];

  const renderNoticeMetaScope = (notice: CollegeNotice) => {
    if (notice.collegeId === ALL_COLLEGES_ID || (notice.district === 'All' && notice.collegeType === 'All')) {
      return `सभी कॉलेज (${LNMU_COLLEGES.length})`;
    }
    if (notice.collegeType === 'All' && notice.district !== 'All') {
      return `सभी ${notice.district} कॉलेज`;
    }
    if (notice.district === 'All' && notice.collegeType !== 'All') {
      return `सभी ${notice.collegeType} कॉलेज`;
    }
    return notice.district;
  };

  return (
    <div>
      {/* Hero Banner */}
      <section className="mithila-hero border-b border-[#214A3B] py-8 md:py-10">
        <div className="w-[min(1220px,calc(100%-28px))] mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F0DC9B] hover:text-[#D4A843] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              होम पेज पर लौटें
            </button>

            {isAdmin && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNewNotice(ALL_COLLEGES_ID)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#14382B] hover:bg-[#1C4D3B] border border-[#D4A843]/50 text-[#F0DC9B] text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 text-[#D4A843]" />
                  सभी कॉलेजों के लिए नोटिस
                </button>
                <button
                  type="button"
                  onClick={() => onNewNotice(selectedCollege?.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#D4A843] hover:bg-[#E5BE62] text-[#04110D] text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  नया कॉलेज नोटिस जोड़ें
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.75fr] gap-6 items-end">
            <div>
              <p className="text-xs font-bold text-[#D4A843] tracking-wide mb-2">
                LNMU कॉलेज नोटिस बोर्ड · Student Support (गैर-आधिकारिक)
              </p>
              <h1 className="text-[clamp(26px,3.6vw,40px)] leading-[1.16] font-extrabold text-[#F5F0E1]">
                कॉलेज अनुसार{' '}
                <span className="text-[#D4A843]">सभी नोटिस देखें</span>
              </h1>
              <p className="text-sm text-[#A9BDB2] mt-2.5 max-w-[64ch] leading-relaxed">
                दरभंगा, मधुबनी, समस्तीपुर और बेगूसराय के सभी {LNMU_COLLEGES.length} कॉलेजों के एडमिशन, इंटरनल, प्रैक्टिकल, परीक्षा, छुट्टी के नोटिस तथा हर कॉलेज के अनौपचारिक (Unofficial) WhatsApp व जॉइन लिंक।
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-[14px] bg-[#0B231B] border border-[#285643] p-3">
                <strong className="text-xl font-extrabold text-[#D4A843] block tabular-nums">
                  {constituentCount}
                </strong>
                <span className="text-[11px] text-[#C6D5CD]">अंगीभूत</span>
              </div>
              <div className="rounded-[14px] bg-[#0B231B] border border-[#285643] p-3">
                <strong className="text-xl font-extrabold text-[#D4A843] block tabular-nums">
                  {affiliatedCount}
                </strong>
                <span className="text-[11px] text-[#C6D5CD]">संबद्ध</span>
              </div>
              <div className="rounded-[14px] bg-[#0B231B] border border-[#285643] p-3">
                <strong className="text-xl font-extrabold text-[#D4A843] block tabular-nums">
                  {bedCount}
                </strong>
                <span className="text-[11px] text-[#C6D5CD]">बी.एड.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-8 md:py-10">
        <div className="w-[min(1220px,calc(100%-28px))] mx-auto space-y-5">
          {/* Sub-tab Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="inline-flex items-center gap-1 p-1 rounded-[12px] bg-[#0B231B] border border-[#214A3B]"
              role="tablist"
              aria-label="कॉलेज नोटिस सेक्शन"
            >
              <button
                type="button"
                role="tab"
                aria-selected={subTab === 'notices'}
                onClick={() => setSubTab('notices')}
                className={`px-4 py-2 rounded-[9px] text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                  subTab === 'notices'
                    ? 'bg-[#D4A843] text-[#04110D]'
                    : 'text-[#A9BDB2] hover:bg-[#14382B] hover:text-[#F5F0E1]'
                }`}
              >
                कॉलेज नोटिस ({notices.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={subTab === 'directory'}
                onClick={() => setSubTab('directory')}
                className={`px-4 py-2 rounded-[9px] text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                  subTab === 'directory'
                    ? 'bg-[#D4A843] text-[#04110D]'
                    : 'text-[#A9BDB2] hover:bg-[#14382B] hover:text-[#F5F0E1]'
                }`}
              >
                कॉलेज सूची ({LNMU_COLLEGES.length})
              </button>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D4A843] hover:underline cursor-pointer"
              >
                फ़िल्टर साफ करें
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Panel */}
          <div className="bg-[#0E2B21] border border-[#214A3B] rounded-[16px] p-4 mithila-shadow space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label htmlFor="cn-filter-district" className="block text-[11px] font-bold text-[#E6D39D] mb-1">
                  जिला चुनें
                </label>
                <select
                  id="cn-filter-district"
                  value={districtFilter}
                  onChange={(e) => setDistrictFilter(e.target.value as 'all' | CollegeDistrict)}
                  className="w-full px-3 py-2 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] focus:border-[#D4A843] outline-none"
                >
                  <option value="all">सभी जिले (4)</option>
                  {COLLEGE_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {COLLEGE_DISTRICT_LABELS[d]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="cn-filter-type" className="block text-[11px] font-bold text-[#E6D39D] mb-1">
                  कॉलेज प्रकार
                </label>
                <select
                  id="cn-filter-type"
                  value={collegeTypeFilter}
                  onChange={(e) => setCollegeTypeFilter(e.target.value as 'all' | CollegeType)}
                  className="w-full px-3 py-2 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] focus:border-[#D4A843] outline-none"
                >
                  <option value="all">सभी प्रकार ({LNMU_COLLEGES.length})</option>
                  {COLLEGE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {COLLEGE_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>

              {subTab === 'notices' ? (
                <div>
                  <label htmlFor="cn-filter-college" className="block text-[11px] font-bold text-[#E6D39D] mb-1">
                    कॉलेज चुनें ({matchingColleges.length})
                  </label>
                  <select
                    id="cn-filter-college"
                    value={selectedCollegeId}
                    onChange={(e) => setSelectedCollegeId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] focus:border-[#D4A843] outline-none"
                  >
                    <option value="all">सभी कॉलेज</option>
                    <option value={ALL_COLLEGES_ID}>सिर्फ़ कॉमन (सभी कॉलेज एक साथ)</option>
                    {matchingColleges.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="flex items-end">
                  <p className="text-xs text-[#A9BDB2] pb-2">
                    <span className="font-bold text-[#F0DC9B] tabular-nums">{directoryColleges.length}</span> कॉलेज मिले
                  </p>
                </div>
              )}

              <div>
                <label htmlFor="cn-filter-search" className="block text-[11px] font-bold text-[#E6D39D] mb-1">
                  खोजें
                </label>
                <div className="flex items-center gap-2 px-3 py-2 rounded-[10px] border border-[#214A3B] bg-[#071A14] focus-within:border-[#D4A843]">
                  <Search className="w-4 h-4 text-[#D4A843] shrink-0" />
                  <input
                    id="cn-filter-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={subTab === 'notices' ? 'नोटिस या कॉलेज नाम...' : 'कॉलेज नाम या ईमेल...'}
                    className="w-full text-sm bg-transparent text-[#F5F0E1] placeholder:text-[#6E897C] outline-none min-w-0"
                  />
                </div>
              </div>
            </div>

            {subTab === 'notices' && (
              <div
                className="flex items-center gap-1 p-1 rounded-[11px] bg-[#071A14] border border-[#18382C] overflow-x-auto max-w-full"
                role="tablist"
                aria-label="नोटिस प्रकार चुनें"
              >
                {noticeTabs.map((tab) => {
                  const active = noticeTypeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setNoticeTypeTab(tab.id)}
                      className={`px-3 py-1.5 rounded-[8px] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#D4A843] text-[#04110D]'
                          : 'text-[#A9BDB2] hover:bg-[#14382B] hover:text-[#F5F0E1]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected College Quick Info Strip (with Unofficial WhatsApp & Group Join buttons) */}
          {subTab === 'notices' && selectedCollege && (() => {
            const links = getEffectiveCollegeLinks(selectedCollege.id, collegeLinks);
            return (
              <div className="bg-[#0B231B] border border-[#2A5945] rounded-[16px] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-[#D4A843] mb-1">
                    <span>{COLLEGE_TYPE_LABELS[selectedCollege.type]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#A9BDB2]">{selectedCollege.district}</span>
                  </div>
                  <h2 className="text-base font-extrabold text-[#F5F0E1]">{selectedCollege.name}</h2>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2 text-xs text-[#C6D5CD]">
                    {selectedCollege.website && safeExternalHref(selectedCollege.website) && (
                      <a
                        href={safeExternalHref(selectedCollege.website)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-[#D4A843] transition-colors"
                      >
                        <Globe className="w-3.5 h-3.5 text-[#D4A843]" />
                        वेबसाइट
                      </a>
                    )}
                    {selectedCollege.email && (
                      <a
                        href={`mailto:${selectedCollege.email}`}
                        className="inline-flex items-center gap-1 hover:text-[#D4A843] transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#D4A843]" />
                        {selectedCollege.email}
                      </a>
                    )}
                    {selectedCollege.phone && (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Phone className="w-3.5 h-3.5 text-[#D4A843]" />
                        {selectedCollege.phone}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    {links.whatsappUrl && (
                      <a
                        href={links.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] bg-[#1D6E52] hover:bg-[#258665] text-[#F5F0E1] text-xs font-extrabold transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp चैनल (Unofficial)
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {links.joinUrl && (
                      <a
                        href={links.joinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] bg-[#14382B] hover:bg-[#1C4D3B] border border-[#285643] text-[#F0DC9B] text-xs font-bold transition-colors whitespace-nowrap"
                      >
                        <Users className="w-3.5 h-3.5 text-[#D4A843]" />
                        {links.joinLabel} (Unofficial)
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => onEditCollegeLinks(selectedCollege)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[9px] bg-[#071A14] hover:bg-[#14382B] border border-[#214A3B] text-[#E6D39D] text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        <Link2 className="w-3.5 h-3.5 text-[#D4A843]" />
                        {links.isCustom ? 'लिंक बदलें' : 'कस्टम लिंक जोड़ें'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => onNewNotice(selectedCollege.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#D4A843] hover:bg-[#E5BE62] text-[#04110D] text-xs font-extrabold cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      इस कॉलेज का नोटिस जोड़ें
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedCollegeId('all')}
                    className="px-3.5 py-2 rounded-[10px] bg-[#14382B] hover:bg-[#1C4D3B] border border-[#214A3B] text-[#F0DC9B] text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    सभी कॉलेज
                  </button>
                </div>
              </div>
            );
          })()}

          {/* TAB 1: NOTICES LIST */}
          {subTab === 'notices' && (
            <div className="bg-[#0E2B21] border border-[#214A3B] rounded-[18px] mithila-shadow overflow-hidden">
              {loading ? (
                <div className="px-6 py-12 text-center text-sm text-[#A9BDB2]">
                  कॉलेज नोटिस लोड हो रहे हैं...
                </div>
              ) : filteredNotices.length === 0 ? (
                <div className="px-6 py-14 text-center space-y-3">
                  <Building2 className="w-8 h-8 text-[#D4A843] mx-auto opacity-80" />
                  <p className="text-sm font-bold text-[#F5F0E1]">
                    {notices.length === 0
                      ? 'अभी कोई कॉलेज नोटिस प्रकाशित नहीं किया गया है।'
                      : 'इस फ़िल्टर के अनुसार कोई कॉलेज नोटिस नहीं मिला।'}
                  </p>
                  <p className="text-xs text-[#A9BDB2] max-w-md mx-auto leading-relaxed">
                    {isAdmin
                      ? 'ऊपर या नीचे दिए गए बटन से एक कॉलेज या एक साथ सभी 147 कॉलेजों के लिए नोटिस जोड़ें।'
                      : 'आप “कॉलेज सूची” टैब में जाकर सभी 147 कॉलेजों की जानकारी, वेबसाइट और अनौपचारिक WhatsApp/ग्रुप जॉइन लिंक देख सकते हैं।'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => onNewNotice(ALL_COLLEGES_ID)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#14382B] hover:bg-[#1C4D3B] border border-[#D4A843]/50 text-[#F0DC9B] text-xs font-extrabold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#D4A843]" />
                          सभी कॉलेजों का नोटिस जोड़ें
                        </button>
                        <button
                          type="button"
                          onClick={() => onNewNotice(selectedCollege?.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#D4A843] hover:bg-[#E5BE62] text-[#04110D] text-xs font-extrabold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          पहला कॉलेज नोटिस जोड़ें
                        </button>
                      </>
                    )}
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="px-4 py-2 rounded-[10px] bg-[#14382B] text-[#F0DC9B] border border-[#214A3B] text-xs font-bold hover:bg-[#1C4D3B] cursor-pointer"
                      >
                        फ़िल्टर साफ करें
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSubTab('directory')}
                      className="px-4 py-2 rounded-[10px] bg-[#071A14] text-[#F0DC9B] border border-[#214A3B] text-xs font-bold hover:bg-[#14382B] cursor-pointer"
                    >
                      147 कॉलेजों की सूची देखें
                    </button>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-[#18382C]">
                  {filteredNotices.map((notice) => {
                    const href = safeExternalHref(notice.link);
                    const isAnchor = href?.startsWith('#');
                    const bulk = isBulkNotice(notice);
                    return (
                      <article
                        key={notice.id}
                        className="px-5 py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-[#123327] transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-[#A9BDB2] mb-1.5">
                            <span className={NOTICE_TYPE_COLOR_CLASSES[notice.noticeType]}>
                              {COLLEGE_NOTICE_TYPE_LABELS[notice.noticeType]}
                            </span>
                            <span aria-hidden="true">·</span>
                            {bulk ? (
                              <span className="text-[#D4A843] font-bold">
                                {renderNoticeMetaScope(notice)} · Common
                              </span>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setSelectedCollegeId(notice.collegeId)}
                                  className="hover:text-[#D4A843] transition-colors cursor-pointer text-left"
                                >
                                  {notice.collegeName}
                                </button>
                                <span aria-hidden="true">·</span>
                                <span>{notice.district}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{formatDateHindi(notice.date)}</span>
                            {notice.pinned && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#F0DC9B]">पिन किया गया</span>
                              </>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setActiveNotice(notice)}
                            className="text-left group cursor-pointer"
                          >
                            <h3 className="text-[15px] font-bold text-[#F5F0E1] group-hover:text-[#D4A843] transition-colors leading-snug">
                              {notice.title}
                            </h3>
                          </button>

                          <p className="text-xs md:text-[13px] text-[#A9BDB2] mt-1.5 leading-relaxed">
                            {notice.summary}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveNotice(notice)}
                              className="inline-flex items-center gap-1 text-xs font-bold text-[#D4A843] hover:text-[#F0DC9B] cursor-pointer whitespace-nowrap"
                            >
                              पूरा पढ़ें
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                            {href && !isAnchor && (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-[#14382B] hover:bg-[#1C4D3B] border border-[#255442] text-[#F0DC9B] text-xs font-bold transition-colors whitespace-nowrap"
                              >
                                {notice.linkLabel || 'नोटिस देखें'}
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => onEditNotice(notice)}
                              aria-label="नोटिस संपादित करें"
                              className="w-8 h-8 rounded-[9px] grid place-items-center bg-[#071A14] text-[#F0DC9B] border border-[#214A3B] hover:bg-[#14382B] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onCopy(
                                `${notice.title}\n${notice.collegeName} (${COLLEGE_NOTICE_TYPE_LABELS[notice.noticeType]})\n${notice.summary}${href && !isAnchor ? `\n${href}` : ''}`,
                                'नोटिस कॉपी हो गया',
                                notice.id
                              )
                            }
                            aria-label="नोटिस कॉपी करें"
                            className="w-8 h-8 rounded-[9px] grid place-items-center bg-[#071A14] text-[#A9BDB2] border border-[#214A3B] hover:bg-[#14382B] hover:text-[#F0DC9B] transition-colors cursor-pointer"
                          >
                            {copiedId === notice.id ? (
                              <Check className="w-3.5 h-3.5 text-[#6EE7B7]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: COLLEGE DIRECTORY (147 COLLEGES) */}
          {subTab === 'directory' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {directoryColleges.length === 0 ? (
                <div className="md:col-span-2 bg-[#0E2B21] border border-[#214A3B] rounded-[16px] p-10 text-center">
                  <p className="text-sm font-semibold text-[#F5F0E1]">इस खोज के अनुसार कोई कॉलेज नहीं मिला।</p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-3 px-4 py-2 rounded-[10px] bg-[#14382B] text-[#F0DC9B] border border-[#214A3B] text-xs font-bold hover:bg-[#1C4D3B] cursor-pointer"
                  >
                    सभी 147 कॉलेज दिखाएँ
                  </button>
                </div>
              ) : (
                directoryColleges.map((college) => {
                  const count = noticeCountsByCollege[college.id] ?? 0;
                  const webHref = safeExternalHref(college.website);
                  const links = getEffectiveCollegeLinks(college.id, collegeLinks);
                  return (
                    <div
                      key={college.id}
                      className="bg-[#0E2B21] border border-[#214A3B] hover:border-[#346954] rounded-[16px] p-4 mithila-shadow flex flex-col justify-between gap-3 transition-colors"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold mb-1.5">
                          <span className="text-[#D4A843]">
                            {college.type} · <span className="text-[#A9BDB2]">{college.district}</span>
                          </span>
                          <span className="flex items-center gap-2">
                            {isAdmin && links.isCustom && (
                              <span className="text-[#F0DC9B]">कस्टम लिंक</span>
                            )}
                            {count > 0 && (
                              <span className="text-[#6EE7B7] tabular-nums">{count} नोटिस</span>
                            )}
                          </span>
                        </div>
                        <h3 className="text-[14px] font-bold text-[#F5F0E1] leading-snug">
                          {college.name}
                        </h3>

                        <div className="mt-2 space-y-1 text-xs text-[#A9BDB2]">
                          {college.email && (
                            <p className="truncate">
                              <a
                                href={`mailto:${college.email}`}
                                className="inline-flex items-center gap-1.5 hover:text-[#D4A843] transition-colors"
                              >
                                <Mail className="w-3 h-3 shrink-0 text-[#D4A843]" />
                                <span className="truncate">{college.email}</span>
                              </a>
                            </p>
                          )}
                          {college.phone && (
                            <p className="inline-flex items-center gap-1.5 tabular-nums">
                              <Phone className="w-3 h-3 shrink-0 text-[#D4A843]" />
                              {college.phone}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2 pt-2.5 border-t border-[#18382C]">
                        {/* Unofficial WhatsApp Channel & College Join buttons */}
                        <div className="flex flex-wrap items-center gap-2">
                          {links.whatsappUrl && (
                            <a
                              href={links.whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[9px] bg-[#1D6E52] hover:bg-[#258665] text-[#F5F0E1] text-[11px] font-extrabold transition-colors whitespace-nowrap"
                            >
                              <MessageCircle className="w-3 h-3" />
                              WhatsApp (Unofficial)
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                          {links.joinUrl && (
                            <a
                              href={links.joinUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[9px] bg-[#14382B] hover:bg-[#1C4D3B] border border-[#285643] text-[#F0DC9B] text-[11px] font-bold transition-colors whitespace-nowrap"
                            >
                              <Users className="w-3 h-3 text-[#D4A843]" />
                              {links.joinLabel} (Unofficial)
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>

                        {/* Notices, Website & Admin actions */}
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCollegeId(college.id);
                              setSubTab('notices');
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] bg-[#D4A843] hover:bg-[#E5BE62] text-[#04110D] text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            नोटिस देखें
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                          {webHref && (
                            <a
                              href={webHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[9px] bg-[#071A14] hover:bg-[#14382B] border border-[#214A3B] text-[#F0DC9B] text-xs font-bold transition-colors whitespace-nowrap"
                            >
                              वेबसाइट
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {isAdmin && (
                            <div className="ml-auto flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onEditCollegeLinks(college)}
                                aria-label={`${college.name} के WhatsApp व जॉइन लिंक बदलें`}
                                title="WhatsApp व जॉइन लिंक बदलें"
                                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-[9px] bg-[#071A14] hover:bg-[#14382B] border border-[#214A3B] text-[#E6D39D] text-[11px] font-bold cursor-pointer whitespace-nowrap"
                              >
                                <Link2 className="w-3 h-3 text-[#D4A843]" />
                                लिंक
                              </button>
                              <button
                                type="button"
                                onClick={() => onNewNotice(college.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[9px] bg-[#071A14] hover:bg-[#14382B] border border-[#214A3B] text-[#F0DC9B] text-[11px] font-bold cursor-pointer whitespace-nowrap"
                              >
                                <Plus className="w-3 h-3 text-[#D4A843]" />
                                नोटिस
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Student Support Disclaimer Note */}
          <p className="text-[11px] text-[#8DA89A] pt-2 leading-relaxed">
            नोट: यह कॉलेज सूची, नोटिस बोर्ड तथा WhatsApp/जॉइन लिंक केवल छात्र सहायता (Student Support) के लिए गैर-आधिकारिक (Unofficial) रूप से बनाए गए हैं; यह LNMU या किसी कॉलेज की आधिकारिक वेबसाइट/चैनल नहीं है। कृपया अंतिम तिथि व आधिकारिक पुष्टि हमेशा संबंधित कॉलेज या विश्वविद्यालय की वेबसाइट से करें।
          </p>
        </div>
      </section>

      {/* Notice Detail Modal */}
      {activeNotice && (() => {
        const href = safeExternalHref(activeNotice.link);
        const isAnchor = href?.startsWith('#');
        const confirmDelete = confirmDeleteId === activeNotice.id;
        const bulk = isBulkNotice(activeNotice);

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#020B08]/80 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="college-notice-detail-title"
            onClick={() => setActiveNotice(null)}
          >
            <div
              className="w-full max-w-xl rounded-[18px] bg-[#0E2B21] border border-[#214A3B] mithila-shadow overflow-hidden max-h-[90vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mithila-band shrink-0" />
              <div className="p-6 overflow-y-auto flex-1">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#A9BDB2]">
                    <span className={NOTICE_TYPE_COLOR_CLASSES[activeNotice.noticeType]}>
                      {COLLEGE_NOTICE_TYPE_LABELS[activeNotice.noticeType]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{renderNoticeMetaScope(activeNotice)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatDateHindi(activeNotice.date)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveNotice(null)}
                    aria-label="बंद करें"
                    className="w-9 h-9 rounded-[10px] grid place-items-center bg-[#14382B] text-[#F0DC9B] hover:bg-[#1C4D3B] border border-[#214A3B] shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs font-bold text-[#D4A843] mb-1">
                  {bulk
                    ? activeNotice.collegeName
                    : `${activeNotice.collegeName} (${activeNotice.collegeType})`}
                </p>
                <h2
                  id="college-notice-detail-title"
                  className="text-xl font-extrabold text-[#F5F0E1] leading-snug mb-3"
                >
                  {activeNotice.title}
                </h2>
                <p className="text-sm font-medium text-[#E6E0CE] mb-3 leading-relaxed">
                  {activeNotice.summary}
                </p>
                <p className="text-sm text-[#A9BDB2] whitespace-pre-line leading-relaxed">
                  {activeNotice.details}
                </p>

                {isAdmin && confirmDelete && (
                  <div className="mt-5 p-4 rounded-[12px] bg-[#331A18] border border-[#5A2A27] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs font-semibold text-[#F4A6A0]">
                      क्या आप इस कॉलेज नोटिस को हटाना चाहते हैं?
                    </p>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-1.5 rounded-[8px] bg-[#0E2B21] text-[#F5F0E1] text-xs font-semibold border border-[#214A3B] hover:bg-[#14382B] cursor-pointer"
                      >
                        रद्द करें
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteNotice(activeNotice.id);
                          setActiveNotice(null);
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
                  {href && !isAnchor && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#D4A843] hover:bg-[#E5BE62] text-[#04110D] text-xs font-extrabold transition-colors whitespace-nowrap"
                    >
                      {activeNotice.linkLabel || 'नोटिस खोलें'}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onCopy(
                        `${activeNotice.title}\n${activeNotice.collegeName} (${COLLEGE_NOTICE_TYPE_LABELS[activeNotice.noticeType]})\n${activeNotice.summary}${href && !isAnchor ? `\n${href}` : ''}`,
                        'नोटिस विवरण कॉपी हो गया'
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
                        const target = activeNotice;
                        setActiveNotice(null);
                        onEditNotice(target);
                      }}
                      aria-label="नोटिस संपादित करें"
                      className="w-9 h-9 rounded-[10px] grid place-items-center bg-[#0E2B21] border border-[#214A3B] text-[#F0DC9B] hover:bg-[#14382B] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDeleteId((prev) => (prev === activeNotice.id ? null : activeNotice.id))
                      }
                      aria-label="नोटिस हटाएँ"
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
      })()}
    </div>
  );
}
