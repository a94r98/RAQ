import React, { useState } from 'react';
import { useRiqqa } from '../context/RiqqaContext';
import {
  MessageSquare,
  LayoutGrid,
  Brain,
  Palette,
  Sparkles,
  RefreshCw,
  Sliders,
  ShieldAlert,
  Trash2,
  Loader2,
  Cloud,
  User as UserIcon,
  CheckCircle2,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AuthModal } from './AuthModal';
import riqqaAvatar from '../assets/images/riqqa_avatar_1787905726339.jpg';

export const Header: React.FC = () => {
  const { state, activeTab, setActiveTab, resetToZeroStart, user, isCloudSyncing } = useRiqqa();
  const [showResetModal, setShowResetModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const domainCount = state.domains.filter((d) => d.isVisible).length;
  const memoryCount = state.memory.length;
  const isAnonymous = user?.isAnonymous ?? true;

  const handleExecuteReset = async () => {
    setIsResetting(true);
    try {
      await resetToZeroStart();
      setShowResetModal(false);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <>
      <header
        id="main-app-header"
        className="sticky top-0 z-40 w-full backdrop-blur-md bg-white/85 dark:bg-zinc-950/85 border-b border-zinc-200/80 dark:border-zinc-800/80 transition-colors"
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
          {/* Brand & Identity */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl overflow-hidden border border-amber-300/60 dark:border-amber-500/40 shadow-xs shrink-0 ring-2 ring-amber-400/20">
              <img
                src={riqqaAvatar}
                alt="رِقّة"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                  رِقّة
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-medium bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/50">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  مساعدتك الشخصية
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 hidden sm:block">
                نظام حياتك الشخصي • رفيقة ذكية تصنع مساحتك معك خطوة بخطوة
              </p>
            </div>
          </div>

          {/* Tab Navigation (Desktop) */}
          <nav className="hidden md:flex items-center gap-1 bg-zinc-100/80 dark:bg-zinc-900/80 p-1 rounded-2xl border border-zinc-200/60 dark:border-zinc-800/60">
            <button
              id="tab-chat-btn"
              onClick={() => setActiveTab('chat')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                activeTab === 'chat'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs font-bold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <MessageSquare className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>المحادثة مع رِقّة</span>
            </button>

            <button
              id="tab-workspace-btn"
              onClick={() => setActiveTab('workspace')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                activeTab === 'workspace'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs font-bold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <LayoutGrid className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>مساحتي الشخصية</span>
              {domainCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold">
                  {domainCount}
                </span>
              )}
            </button>

            <button
              id="tab-memory-btn"
              onClick={() => setActiveTab('memory')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                activeTab === 'memory'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs font-bold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Brain className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>الذاكرة والفهم</span>
              {memoryCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 font-bold">
                  {memoryCount}
                </span>
              )}
            </button>

            <button
              id="tab-design-btn"
              onClick={() => setActiveTab('design')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                activeTab === 'design'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs font-bold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Palette className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span>التحكم والتصميم</span>
            </button>
          </nav>

          {/* Action buttons: Cloud Sync & Zero-Start */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Cloud Sync & Account Button */}
            <button
              id="cloud-auth-modal-btn"
              onClick={() => setShowAuthModal(true)}
              title="حالة المزامنة السحابية والحساب"
              className="px-2.5 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/90 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 transition text-xs flex items-center gap-1.5 font-medium shadow-2xs"
            >
              {isCloudSyncing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600 dark:text-amber-400" />
              ) : (
                <Cloud className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              )}
              <span className="text-[11px] sm:text-xs">
                {user && !isAnonymous ? (
                  user.email?.split('@')[0] || 'حسابي'
                ) : (
                  'سحابي ✓'
                )}
              </span>
            </button>

            <button
              id="zero-start-reset-btn"
              onClick={() => setShowResetModal(true)}
              title="إعادة التهيئة للصفر (Zero Start)"
              className="p-1.5 sm:p-2 rounded-xl text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition text-xs flex items-center gap-1.5 font-medium"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="hidden sm:inline">بدء من جديد</span>
            </button>
          </div>
        </div>
      </header>

      {/* Auth & Sync Modal */}
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />

      {/* Zero-Start Confirmation Modal */}
      {showResetModal && (
        <div
          id="header-zero-start-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="w-full max-w-md max-h-[85dvh] bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-rose-200 dark:border-rose-900/40 p-4 sm:p-6 overflow-y-auto text-right space-y-4 my-auto"
          >
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <div className="p-2.5 sm:p-3 bg-rose-100 dark:bg-rose-950/60 rounded-2xl shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100">
                  إعادة التهيئة للصفر (Zero-Start)
                </h3>
                <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
                  البدء من الصفر مع رِقّة ومسح البيانات السابقة
                </p>
              </div>
            </div>

            <div className="p-3.5 sm:p-4 bg-rose-50/70 dark:bg-rose-950/30 rounded-2xl border border-rose-100 dark:border-rose-900/30 text-xs text-zinc-700 dark:text-zinc-300 space-y-2">
              <p className="font-semibold text-rose-900 dark:text-rose-200">
                هل تريد تصفير النظام والبدء من جديد؟
              </p>
              <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed text-[11px]">
                سيتم مسح المحادثات السابقة والمجالات المنشأة والذاكرة المؤقتة لتبدأ معك رِقّة كصفحة بيضاء جديدة.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isResetting}
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition"
              >
                إلغاء
              </button>
              <button
                type="button"
                id="header-confirm-zero-start-btn"
                disabled={isResetting}
                onClick={handleExecuteReset}
                className="px-4 sm:px-5 py-2 rounded-xl text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 shadow-md shadow-rose-600/20 transition flex items-center gap-2 disabled:opacity-50"
              >
                {isResetting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري التصفير...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>نعم، ابدأ من الصفر</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (Fixed at bottom for easy thumb access) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-lg border-t border-zinc-200/80 dark:border-zinc-800/80 px-2 py-1 flex items-center justify-around shadow-lg">
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl text-[11px] transition ${
            activeTab === 'chat'
              ? 'text-amber-600 dark:text-amber-400 font-bold'
              : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          <MessageSquare className="w-5 h-5" />
          <span>المحادثة</span>
        </button>

        <button
          onClick={() => setActiveTab('workspace')}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl text-[11px] relative transition ${
            activeTab === 'workspace'
              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
              : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          <LayoutGrid className="w-5 h-5" />
          <span>مساحتي</span>
          {domainCount > 0 && (
            <span className="absolute top-0.5 right-2 w-2 h-2 rounded-full bg-emerald-500" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('memory')}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl text-[11px] relative transition ${
            activeTab === 'memory'
              ? 'text-indigo-600 dark:text-indigo-400 font-bold'
              : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          <Brain className="w-5 h-5" />
          <span>الذاكرة</span>
          {memoryCount > 0 && (
            <span className="absolute top-0.5 right-2 w-2 h-2 rounded-full bg-indigo-500" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('design')}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl text-[11px] transition ${
            activeTab === 'design'
              ? 'text-rose-600 dark:text-rose-400 font-bold'
              : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          <Sliders className="w-5 h-5" />
          <span>التحكم</span>
        </button>
      </nav>
    </>
  );
};
