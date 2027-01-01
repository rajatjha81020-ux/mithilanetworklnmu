import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  GripVertical,
  LogOut,
  Pencil,
  Plus,
  Shield,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { OWNER_EMAIL } from '../lib/firebase';
import { SCHEMA_LIMITS } from '../lib/validation';
import { UPDATE_CATEGORY_LABELS, type AdminMember, type NetworkUpdate, type SocialLinkItem } from '../types';
import { SocialIcon } from './SocialIcon';

type AdminTab = 'updates' | 'social' | 'admins';

interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  authReady: boolean;
  userEmail: string | null;
  userDisplayName: string | null;
  isAdmin: boolean;
  signingIn: boolean;
  authError: string | null;
  authErrorCode: string | null;
  onSignIn: () => void;
  onSignInRedirect: () => void;
  onCopyText: (text: string, label: string) => void;
  onSignOut: () => void;
  hasRemoteData: boolean;
  seeding: boolean;
  onSeedDefaults: () => void;
  updates: NetworkUpdate[];
  socialLinks: SocialLinkItem[];
  admins: AdminMember[];
  adminsLoading: boolean;
  updatesOrderDirty: boolean;
  socialOrderDirty: boolean;
  savingOrder: boolean;
  onReorderUpdates: (next: NetworkUpdate[]) => void;
  onSaveUpdatesOrder: () => void;
  onEditUpdate: (item: NetworkUpdate) => void;
  onNewUpdate: () => void;
  onDeleteUpdate: (id: string) => void;
  onReorderSocial: (next: SocialLinkItem[]) => void;
  onSaveSocialOrder: () => void;
  onEditSocial: (item: SocialLinkItem) => void;
  onNewSocial: () => void;
  onDeleteSocial: (id: string) => void;
  onAddAdmin: (email: string, displayName: string) => Promise<void>;
  onRemoveAdmin: (adminId: string) => Promise<void>;
}

function reorderList<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || toIndex >= list.length) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function AdminModal({
  open,
  onClose,
  authReady,
  userEmail,
  userDisplayName,
  isAdmin,
  signingIn,
  authError,
  authErrorCode,
  onSignIn,
  onSignInRedirect,
  onCopyText,
  onSignOut,
  hasRemoteData,
  seeding,
  onSeedDefaults,
  updates,
  socialLinks,
  admins,
  adminsLoading,
  updatesOrderDirty,
  socialOrderDirty,
  savingOrder,
  onReorderUpdates,
  onSaveUpdatesOrder,
  onEditUpdate,
  onNewUpdate,
  onDeleteUpdate,
  onReorderSocial,
  onSaveSocialOrder,
  onEditSocial,
  onNewSocial,
  onDeleteSocial,
  onAddAdmin,
  onRemoveAdmin,
}: AdminModalProps) {
  const [tab, setTab] = useState<AdminTab>('updates');
  const [dragUpdateIdx, setDragUpdateIdx] = useState<number | null>(null);
  const [dropUpdateIdx, setDropUpdateIdx] = useState<number | null>(null);
  const [dragSocialIdx, setDragSocialIdx] = useState<number | null>(null);
  const [dropSocialIdx, setDropSocialIdx] = useState<number | null>(null);

  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [adminError, setAdminError] = useState('');
  const [addingAdmin, setAddingAdmin] = useState(false);
  const [confirmRemoveAdminId, setConfirmRemoveAdminId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleAddAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedEmail = newAdminEmail.trim().toLowerCase();
    if (!SCHEMA_LIMITS.admin.emailPattern.test(cleanedEmail)) {
      setAdminError('कृपया सही Google ईमेल पता दर्ज करें।');
      return;
    }
    setAdminError('');
    setAddingAdmin(true);
    try {
      await onAddAdmin(cleanedEmail, newAdminName.trim());
      setNewAdminEmail('');
      setNewAdminName('');
    } catch {
      setAdminError('नया एडमिन जोड़ने में समस्या आई। कृपया पुनः प्रयास करें।');
    } finally {
      setAddingAdmin(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020B08]/80 p-3 sm:p-5 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-[20px] bg-[#0E2B21] border border-[#214A3B] mithila-shadow overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mithila-band shrink-0" />

        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#18382C] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-[11px] bg-[#D4A843] text-[#04110D] grid place-items-center shrink-0">
              <Shield className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 id="admin-modal-title" className="text-base sm:text-lg font-extrabold text-[#F5F0E1] truncate">
                Admin पैनल — Mithila Network
              </h2>
              {userEmail && (
                <p className="text-[11px] text-[#A9BDB2] truncate">
                  {userDisplayName ? `${userDisplayName} · ` : ''}
                  {userEmail}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {userEmail && (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] bg-[#071A14] border border-[#214A3B] text-[#A9BDB2] hover:text-[#F4A6A0] hover:border-[#5A2A27] text-xs font-bold transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">लॉगआउट</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="बंद करें"
              className="w-9 h-9 rounded-[10px] grid place-items-center bg-[#14382B] text-[#F0DC9B] hover:bg-[#1C4D3B] border border-[#214A3B] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!authReady ? (
          <div className="p-10 text-center text-sm text-[#A9BDB2]">जाँच हो रही है...</div>
        ) : !userEmail ? (
          <div className="p-8 sm:p-10 text-center">
            <h3 className="text-lg font-extrabold text-[#F5F0E1]">Admin लॉगिन करें</h3>
            <p className="text-sm text-[#A9BDB2] mt-2 max-w-md mx-auto leading-relaxed">
              अपडेट जोड़ने, Drag & Drop से क्रम बदलने, सोशल लिंक संपादित करने और नए Admin जोड़ने के लिए अपने अधिकृत Google खाते से साइन इन करें।
            </p>

            {authError && (
              <div className="mt-5 max-w-lg mx-auto text-left p-4 rounded-[12px] bg-[#331A18] border border-[#5A2A27] space-y-2.5">
                <p className="text-xs font-bold text-[#F4A6A0] leading-relaxed">{authError}</p>
                {authErrorCode === 'auth/unauthorized-domain' && typeof window !== 'undefined' && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <code className="px-2.5 py-1.5 rounded-[7px] bg-[#071A14] border border-[#214A3B] text-[11px] text-[#F0DC9B] break-all">
                      {window.location.hostname}
                    </code>
                    <button
                      type="button"
                      onClick={() => onCopyText(window.location.hostname, 'डोमेन कॉपी हो गया')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[7px] bg-[#14382B] hover:bg-[#1C4D3B] border border-[#214A3B] text-[11px] font-bold text-[#F0DC9B] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      डोमेन कॉपी करें
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[12px] bg-[#D4A843] hover:bg-[#E5BE62] disabled:opacity-60 text-[#04110D] text-sm font-extrabold transition-colors cursor-pointer"
              >
                {signingIn ? 'साइन इन हो रहा है...' : 'Google से Admin लॉगिन करें'}
              </button>
              {authErrorCode === 'auth/popup-blocked' && (
                <button
                  type="button"
                  onClick={onSignInRedirect}
                  disabled={signingIn}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[12px] bg-[#14382B] hover:bg-[#1C4D3B] border border-[#214A3B] disabled:opacity-60 text-[#F0DC9B] text-xs font-bold transition-colors cursor-pointer"
                >
                  Redirect से लॉगिन करें
                </button>
              )}
            </div>
          </div>
        ) : !isAdmin ? (
          <div className="p-8 sm:p-10 text-center">
            <h3 className="text-lg font-extrabold text-[#E06B62]">यह खाता Admin सूची में नहीं है</h3>
            <p className="text-sm text-[#A9BDB2] mt-2 max-w-md mx-auto leading-relaxed">
              वर्तमान ईमेल <strong className="text-[#F5F0E1]">{userEmail}</strong> को अभी Admin अनुमति नहीं मिली है। कृपया किसी मौजूदा Admin से अपना ईमेल जुड़वाएँ या अधिकृत खाते से लॉगिन करें।
            </p>
            <button
              type="button"
              onClick={onSignOut}
              className="mt-5 px-5 py-2.5 rounded-[10px] bg-[#14382B] hover:bg-[#1C4D3B] border border-[#214A3B] text-[#F0DC9B] text-xs font-bold cursor-pointer"
            >
              दूसरा खाता चुनें
            </button>
          </div>
        ) : (
          <>
            {!hasRemoteData && (
              <div className="px-5 sm:px-6 py-3 bg-[#1A331F] border-b border-[#2D5A36] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
                <p className="text-xs font-semibold text-[#F0DC9B]">
                  डेटाबेस में अभी डिफ़ॉल्ट अपडेट व लिंक सेव नहीं हैं। एक क्लिक में सेव करें ताकि सभी बदलाव ऑनलाइन सुरक्षित रहें।
                </p>
                <button
                  type="button"
                  onClick={onSeedDefaults}
                  disabled={seeding}
                  className="px-3.5 py-2 rounded-[9px] bg-[#D4A843] hover:bg-[#E5BE62] disabled:opacity-60 text-[#04110D] text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0"
                >
                  {seeding ? 'सेव हो रहा है...' : 'डेटाबेस में सेव करें'}
                </button>
              </div>
            )}

            {/* Tabs */}
            <div className="px-5 sm:px-6 pt-4 pb-3 border-b border-[#18382C] flex items-center gap-1.5 overflow-x-auto shrink-0">
              {[
                { id: 'updates' as const, label: `अपडेट क्रम (${updates.length})` },
                { id: 'social' as const, label: `सोशल लिंक (${socialLinks.length})` },
                { id: 'admins' as const, label: `एडमिन (${admins.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-3.5 py-2 rounded-[9px] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    tab === t.id
                      ? 'bg-[#D4A843] text-[#04110D]'
                      : 'bg-[#071A14] text-[#A9BDB2] hover:bg-[#14382B] hover:text-[#F5F0E1] border border-[#214A3B]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="p-5 sm:p-6 overflow-y-auto flex-1 bg-[#071A14]">
              {tab === 'updates' && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <p className="text-xs text-[#A9BDB2]">
                      कार्ड को खींचकर (Drag & Drop) या तीर बटन से ऊपर-नीचे करें, फिर क्रम सहेजें।
                    </p>
                    <div className="flex items-center gap-2">
                      {updatesOrderDirty && hasRemoteData && (
                        <button
                          type="button"
                          onClick={onSaveUpdatesOrder}
                          disabled={savingOrder}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[9px] bg-[#1D6E52] hover:bg-[#258665] text-[#F5F0E1] text-xs font-bold cursor-pointer disabled:opacity-60"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {savingOrder ? 'सहेज रहे...' : 'क्रम सहेजें'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onNewUpdate}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[9px] bg-[#D4A843] hover:bg-[#E5BE62] text-[#04110D] text-xs font-extrabold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        नया अपडेट
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {updates.map((item, idx) => (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={() => setDragUpdateIdx(idx)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (dropUpdateIdx !== idx) setDropUpdateIdx(idx);
                        }}
                        onDragLeave={() => {
                          if (dropUpdateIdx === idx) setDropUpdateIdx(null);
                        }}
                        onDrop={() => {
                          if (dragUpdateIdx !== null && dragUpdateIdx !== idx) {
                            onReorderUpdates(reorderList(updates, dragUpdateIdx, idx));
                          }
                          setDragUpdateIdx(null);
                          setDropUpdateIdx(null);
                        }}
                        onDragEnd={() => {
                          setDragUpdateIdx(null);
                          setDropUpdateIdx(null);
                        }}
                        className={`bg-[#0E2B21] border rounded-[13px] px-3.5 py-3 flex items-center gap-3 transition-colors ${
                          dropUpdateIdx === idx && dragUpdateIdx !== idx
                            ? 'border-[#D4A843] bg-[#163F30]'
                            : 'border-[#214A3B]'
                        } ${dragUpdateIdx === idx ? 'opacity-55' : ''}`}
                      >
                        <span
                          className="text-[#8CA69A] cursor-grab active:cursor-grabbing shrink-0"
                          title="खींचकर क्रम बदलें"
                        >
                          <GripVertical className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-semibold text-[#A9BDB2] truncate">
                            {UPDATE_CATEGORY_LABELS[item.category]} · {item.source}
                            {item.pinned ? ' · पिन किया गया' : ''}
                          </p>
                          <p className="text-sm font-bold text-[#F5F0E1] truncate">{item.title}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => onReorderUpdates(reorderList(updates, idx, idx - 1))}
                            aria-label="ऊपर ले जाएँ"
                            className="w-8 h-8 rounded-[8px] border border-[#214A3B] bg-[#071A14] grid place-items-center text-[#F0DC9B] hover:bg-[#14382B] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === updates.length - 1}
                            onClick={() => onReorderUpdates(reorderList(updates, idx, idx + 1))}
                            aria-label="नीचे ले जाएँ"
                            className="w-8 h-8 rounded-[8px] border border-[#214A3B] bg-[#071A14] grid place-items-center text-[#F0DC9B] hover:bg-[#14382B] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditUpdate(item)}
                            aria-label="संपादित करें"
                            className="w-8 h-8 rounded-[8px] border border-[#214A3B] bg-[#071A14] grid place-items-center text-[#F0DC9B] hover:bg-[#14382B] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteUpdate(item.id)}
                            aria-label="हटाएँ"
                            className="w-8 h-8 rounded-[8px] border border-[#214A3B] bg-[#071A14] grid place-items-center text-[#E06B62] hover:bg-[#331A18] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'social' && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <p className="text-xs text-[#A9BDB2]">
                      सोशल मीडिया कार्ड को Drag & Drop या तीर से व्यवस्थित करें।
                    </p>
                    <div className="flex items-center gap-2">
                      {socialOrderDirty && hasRemoteData && (
                        <button
                          type="button"
                          onClick={onSaveSocialOrder}
                          disabled={savingOrder}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[9px] bg-[#1D6E52] hover:bg-[#258665] text-[#F5F0E1] text-xs font-bold cursor-pointer disabled:opacity-60"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {savingOrder ? 'सहेज रहे...' : 'क्रम सहेजें'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onNewSocial}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[9px] bg-[#D4A843] hover:bg-[#E5BE62] text-[#04110D] text-xs font-extrabold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        नया लिंक
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {socialLinks.map((social, idx) => (
                      <div
                        key={social.id}
                        draggable
                        onDragStart={() => setDragSocialIdx(idx)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (dropSocialIdx !== idx) setDropSocialIdx(idx);
                        }}
                        onDragLeave={() => {
                          if (dropSocialIdx === idx) setDropSocialIdx(null);
                        }}
                        onDrop={() => {
                          if (dragSocialIdx !== null && dragSocialIdx !== idx) {
                            onReorderSocial(reorderList(socialLinks, dragSocialIdx, idx));
                          }
                          setDragSocialIdx(null);
                          setDropSocialIdx(null);
                        }}
                        onDragEnd={() => {
                          setDragSocialIdx(null);
                          setDropSocialIdx(null);
                        }}
                        className={`bg-[#0E2B21] border rounded-[13px] px-3.5 py-3 flex items-center gap-3 transition-colors ${
                          dropSocialIdx === idx && dragSocialIdx !== idx
                            ? 'border-[#D4A843] bg-[#163F30]'
                            : 'border-[#214A3B]'
                        } ${dragSocialIdx === idx ? 'opacity-55' : ''}`}
                      >
                        <span
                          className="text-[#8CA69A] cursor-grab active:cursor-grabbing shrink-0"
                          title="खींचकर क्रम बदलें"
                        >
                          <GripVertical className="w-4 h-4" />
                        </span>
                        <SocialIcon platform={social.platform} className="w-4 h-4" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[#F5F0E1] truncate">{social.name}</p>
                          <p className="text-[11px] text-[#A9BDB2] truncate">{social.url}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => onReorderSocial(reorderList(socialLinks, idx, idx - 1))}
                            aria-label="ऊपर ले जाएँ"
                            className="w-8 h-8 rounded-[8px] border border-[#214A3B] bg-[#071A14] grid place-items-center text-[#F0DC9B] hover:bg-[#14382B] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === socialLinks.length - 1}
                            onClick={() => onReorderSocial(reorderList(socialLinks, idx, idx + 1))}
                            aria-label="नीचे ले जाएँ"
                            className="w-8 h-8 rounded-[8px] border border-[#214A3B] bg-[#071A14] grid place-items-center text-[#F0DC9B] hover:bg-[#14382B] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditSocial(social)}
                            aria-label="संपादित करें"
                            className="w-8 h-8 rounded-[8px] border border-[#214A3B] bg-[#071A14] grid place-items-center text-[#F0DC9B] hover:bg-[#14382B] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSocial(social.id)}
                            aria-label="हटाएँ"
                            className="w-8 h-8 rounded-[8px] border border-[#214A3B] bg-[#071A14] grid place-items-center text-[#E06B62] hover:bg-[#331A18] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'admins' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleAddAdminSubmit}
                    className="bg-[#0E2B21] border border-[#214A3B] rounded-[14px] p-4 space-y-3"
                  >
                    <h3 className="text-sm font-extrabold text-[#F5F0E1] flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-[#D4A843]" />
                      नया Admin जोड़ें
                    </h3>
                    <p className="text-xs text-[#A9BDB2]">
                      जिस व्यक्ति का Google ईमेल आप यहाँ जोड़ेंगे, वह अपने Google खाते से साइन इन करके अपडेट और सोशल मीडिया लिंक मैनेज कर सकेगा।
                    </p>
                    {adminError && (
                      <p className="text-xs font-semibold text-[#F4A6A0] bg-[#331A18] border border-[#5A2A27] rounded-[9px] px-3 py-2">
                        {adminError}
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="email"
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        placeholder="newadmin@gmail.com"
                        required
                        className="px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none"
                      />
                      <input
                        type="text"
                        value={newAdminName}
                        onChange={(e) => setNewAdminName(e.target.value)}
                        placeholder="नाम (वैकल्पिक)"
                        className="px-3.5 py-2.5 text-sm rounded-[10px] border border-[#214A3B] bg-[#071A14] text-[#F5F0E1] placeholder:text-[#6E897C] focus:border-[#D4A843] outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={addingAdmin}
                      className="px-4 py-2 rounded-[10px] bg-[#D4A843] hover:bg-[#E5BE62] disabled:opacity-60 text-[#04110D] text-xs font-extrabold cursor-pointer"
                    >
                      {addingAdmin ? 'जोड़ रहे हैं...' : 'Admin सूची में जोड़ें'}
                    </button>
                  </form>

                  <div className="bg-[#0E2B21] border border-[#214A3B] rounded-[14px] overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#18382C]">
                      <h3 className="text-xs font-extrabold text-[#F0DC9B]">मौजूदा एडमिन सूची</h3>
                    </div>

                    {adminsLoading ? (
                      <div className="p-6 text-center text-xs text-[#A9BDB2]">लोड हो रहा है...</div>
                    ) : (
                      <div className="divide-y divide-[#18382C]">
                        <div className="px-4 py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#F5F0E1] truncate">
                              मुख्य एडमिन (Owner)
                            </p>
                            <p className="text-xs text-[#A9BDB2] truncate">{OWNER_EMAIL}</p>
                          </div>
                          <span className="text-[11px] font-bold text-[#D4A843] shrink-0">
                            Owner
                          </span>
                        </div>

                        {admins
                          .filter((a) => a.email.toLowerCase() !== OWNER_EMAIL)
                          .map((admin) => (
                            <div
                              key={admin.id}
                              className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-[#F5F0E1] truncate">
                                  {admin.displayName}
                                </p>
                                <p className="text-xs text-[#A9BDB2] truncate">{admin.email}</p>
                              </div>

                              {confirmRemoveAdminId === admin.id ? (
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setConfirmRemoveAdminId(null)}
                                    className="px-2.5 py-1 rounded-[7px] bg-[#071A14] border border-[#214A3B] text-[#F5F0E1] text-xs font-semibold cursor-pointer"
                                  >
                                    नहीं
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await onRemoveAdmin(admin.id);
                                      setConfirmRemoveAdminId(null);
                                    }}
                                    className="px-2.5 py-1 rounded-[7px] bg-[#C94B42] text-white text-xs font-semibold cursor-pointer"
                                  >
                                    हटाएँ
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmRemoveAdminId(admin.id)}
                                  className="inline-flex items-center gap-1 text-xs font-bold text-[#E06B62] hover:underline cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  हटाएँ
                                </button>
                              )}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
