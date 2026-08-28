import React, { useState } from 'react';
import { useRiqqa } from '../context/RiqqaContext';
import { ThemeType, LayoutType, DensityType } from '../types';
import {
  Palette,
  Layout,
  Eye,
  EyeOff,
  History,
  Download,
  Upload,
  RefreshCw,
  Sparkles,
  Check,
  Moon,
  Sun,
  ShieldAlert,
  AlertTriangle,
  Loader2,
  X,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { motion } from 'motion/react';

export const DesignControlView: React.FC = () => {
  const {
    state,
    updateUISchema,
    saveUIVersion,
    restoreUIVersion,
    importBackup,
    resetToZeroStart,
    sendMessage,
  } = useRiqqa();

  const [versionName, setVersionName] = useState('');
  const [versionNote, setVersionNote] = useState('');
  const [isSavingVersion, setIsSavingVersion] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [pendingImportData, setPendingImportData] = useState<any | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [showSuccessToast, setShowSuccessToast] = useState<string | null>(null);

  const currentTheme = state.uiSchema?.theme || 'warm-light';
  const currentLayout = state.uiSchema?.layoutType || 'minimal';
  const currentDensity = state.uiSchema?.density || 'comfortable';

  const themes: { id: ThemeType; label: string; preview: string; description: string }[] = [
    {
      id: 'warm-light',
      label: 'الدفء والأصالة (Warm Light)',
      preview: 'bg-[#FAF8F5] border-[#C28B5E] text-[#2C2621]',
      description: 'ألوان ترابية دافئة ومريحة للعين',
    },
    {
      id: 'luxury-dark',
      label: 'الفخامة الداكنة (Luxury Dark)',
      preview: 'bg-[#121316] border-[#D4AF37] text-[#F4F4F6]',
      description: 'خلفية داكنة فخمة مع لمسات ذهبية ملكية',
    },
    {
      id: 'emerald-calm',
      label: 'الزمرد والهدوء (Emerald Calm)',
      preview: 'bg-[#F4F8F6] border-[#2D8A68] text-[#1A3026]',
      description: 'درجات الطبيعة والسكينة الخضراء',
    },
    {
      id: 'soft-rose',
      label: 'الرقة والزهور (Soft Rose)',
      preview: 'bg-[#FAF6F7] border-[#B8586E] text-[#332125]',
      description: 'لمسات أنثوية راقية وهادئة',
    },
    {
      id: 'modern-minimal',
      label: 'البساطة العصرية (Modern Minimal)',
      preview: 'bg-[#F9FAFB] border-[#3B82F6] text-[#111827]',
      description: 'أبيض نقي وأزرق تقني دقيق',
    },
  ];

  const layouts: { id: LayoutType; label: string; desc: string }[] = [
    { id: 'minimal', label: 'بسيط وهادئ (Minimal)', desc: 'تركيز على الأساسيات والمساحات المريحة' },
    { id: 'dashboard', label: 'لوحة قيادة مركزية (Dashboard Hub)', desc: 'عرض ملخص لكافة المجالات والبطاقات' },
    { id: 'cards', label: 'شبكة بطاقات (Cards Grid)', desc: 'تنظيم بصري متكامل للبيانات والسجلات' },
    { id: 'compact-list', label: 'قوائم مدمجة (Compact List)', desc: 'كثافة معلوماتية عالية وسريعة القراءة' },
  ];

  const densities: { id: DensityType; label: string }[] = [
    { id: 'spacious', label: 'رحبة وواسعة (Spacious)' },
    { id: 'comfortable', label: 'مريحة ومتوازنة (Comfortable)' },
    { id: 'compact', label: 'مكثفة ومدمجة (Compact)' },
  ];

  const handleToggleDomainVisibility = async (domainId: string, currentVal: boolean) => {
    const newDomains = state.domains.map((d) =>
      d.id === domainId ? { ...d, isVisible: !currentVal } : d
    );
    const visibleIds = newDomains.filter((d) => d.isVisible).map((d) => d.id);
    await updateUISchema({ visibleDomainIds: visibleIds });
  };

  const handleSaveVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!versionName.trim()) return;
    setIsSavingVersion(true);
    try {
      await saveUIVersion(versionName, versionNote);
      setVersionName('');
      setVersionNote('');
    } finally {
      setIsSavingVersion(false);
    }
  };

  const handleExportBackup = () => {
    const jsonStr = JSON.stringify(state, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `riqqa_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.messages)) {
          setImportError('ملف النسخة الاحتياطية غير متوافق مع بنية بيانات رِقّة.');
          return;
        }
        setPendingImportData(parsed);
      } catch (err) {
        setImportError('تعذر قراءة الملف: الملف المرفوع ليس بتنسيق JSON صحيح.');
      }
    };
    reader.readAsText(file);
    // Reset file input so user can reselect if needed
    e.target.value = '';
  };

  const handleConfirmImport = async () => {
    if (!pendingImportData) return;
    try {
      await importBackup(pendingImportData);
      setPendingImportData(null);
      setShowSuccessToast('تمت استعادة النسخة الاحتياطية بنجاح.');
      setTimeout(() => setShowSuccessToast(null), 4000);
    } catch (err: any) {
      setImportError('حدث خطأ أثناء استيراد النسخة: ' + (err.message || 'خطأ غير معروف'));
    }
  };

  const handleExecuteReset = async () => {
    setIsResetting(true);
    try {
      await resetToZeroStart();
      setShowResetModal(false);
      setShowSuccessToast('تمت إعادة التهيئة إلى نقطة البداية (Zero-Start) بنجاح.');
      setTimeout(() => setShowSuccessToast(null), 4000);
    } catch (err: any) {
      setImportError('فشل تصفير النظام: ' + (err.message || 'خطأ غير معروف'));
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div id="design-control-view" className="max-w-6xl mx-auto px-4 py-4 space-y-8">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
              <Palette className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
              التحكم في التصميم والمظهر (UI Engine)
            </h2>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            يمكنك تغيير المظهر يدويًا هنا، أو يمكنك ببساطة الطلب من رِقّة في المحادثة لتغير التصميم تلقائيًا
          </p>
        </div>

        <button
          onClick={() => {
            const nextTheme = currentTheme === 'luxury-dark' ? 'warm-light' : 'luxury-dark';
            updateUISchema({ theme: nextTheme });
          }}
          className="px-4 py-2 rounded-2xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-medium transition flex items-center gap-2"
        >
          {currentTheme === 'luxury-dark' ? (
            <>
              <Sun className="w-4 h-4 text-amber-500" />
              <span>التحويل للوضع الفاتح</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-indigo-400" />
              <span>التحويل للوضع الداكن</span>
            </>
          )}
        </button>
      </div>

      {/* 1. Themes Selector */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <Palette className="w-4 h-4 text-rose-500" />
          <span>الثيمات والأنماط اللونية</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {themes.map((t) => {
            const isSelected = currentTheme === t.id;
            return (
              <button
                key={t.id}
                onClick={() => updateUISchema({ theme: t.id })}
                className={`p-4 rounded-2xl border text-right transition flex items-start justify-between shadow-2xs ${
                  isSelected
                    ? 'border-amber-600 ring-2 ring-amber-500/20 bg-white dark:bg-zinc-900'
                    : 'border-zinc-200 dark:border-zinc-800 bg-white/60 dark:bg-zinc-900/60 hover:border-zinc-300'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-3.5 h-3.5 rounded-full border ${t.preview}`} />
                    <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      {t.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {t.description}
                  </p>
                </div>
                {isSelected && <Check className="w-4 h-4 text-amber-600 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Layouts & Density */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Layout Style */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Layout className="w-4 h-4 text-emerald-500" />
            <span>هيكل الواجهة (Layout Type)</span>
          </h3>

          <div className="space-y-2">
            {layouts.map((l) => (
              <button
                key={l.id}
                onClick={() => updateUISchema({ layoutType: l.id })}
                className={`w-full p-3 rounded-2xl border text-right transition flex items-center justify-between ${
                  currentLayout === l.id
                    ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-300 font-bold'
                    : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <div>
                  <span className="text-xs block">{l.label}</span>
                  <span className="text-[10px] text-zinc-400 font-normal">{l.desc}</span>
                </div>
                {currentLayout === l.id && <Check className="w-4 h-4 text-emerald-600" />}
              </button>
            ))}
          </div>
        </div>

        {/* Density & Spacing */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-500" />
            <span>كثافة العناصر والمسافات (Density)</span>
          </h3>

          <div className="space-y-2">
            {densities.map((d) => (
              <button
                key={d.id}
                onClick={() => updateUISchema({ density: d.id })}
                className={`w-full p-3 rounded-2xl border text-right transition flex items-center justify-between ${
                  currentDensity === d.id
                    ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-900 dark:text-indigo-300 font-bold'
                    : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <span className="text-xs">{d.label}</span>
                {currentDensity === d.id && <Check className="w-4 h-4 text-indigo-600" />}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Domain Visibility Manager (Hide without deleting data) */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Eye className="w-4 h-4 text-sky-500" />
              <span>إدارة إظهار وإخفاء الأقسام (Domain Visibility)</span>
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              إخفاء أي قسم لا يحذف بياناته أو سجلاته إطلاقًا
            </p>
          </div>
        </div>

        {state.domains.length === 0 ? (
          <p className="text-xs text-zinc-400 py-3">
            لم يتم إنشاء أي مجالات بعد في التطبيق.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2">
            {state.domains.map((dom) => (
              <div
                key={dom.id}
                className="p-3 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 rounded-2xl flex items-center justify-between"
              >
                <div>
                  <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 block">
                    {dom.nameAr}
                  </span>
                  <span className="text-[10px] text-zinc-400">
                    {dom.isVisible ? 'ظاهر في الواجهة' : 'مخفي من الواجهة'}
                  </span>
                </div>
                <button
                  onClick={() => handleToggleDomainVisibility(dom.id, dom.isVisible)}
                  className={`p-2 rounded-xl transition ${
                    dom.isVisible
                      ? 'bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300'
                      : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-500'
                  }`}
                  title={dom.isVisible ? 'إخفاء من الواجهة' : 'إظهار في الواجهة'}
                >
                  {dom.isVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. UI Version History & Snapshots */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <History className="w-4 h-4 text-amber-500" />
              <span>سجل إصدارات التصميم (UI Version History)</span>
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              حفظ واسترجاع لقطات كاملة من شكل وترتيب الواجهة بنقرة واحدة
            </p>
          </div>
        </div>

        {/* Save Version Form */}
        <form onSubmit={handleSaveVersion} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            required
            value={versionName}
            onChange={(e) => setVersionName(e.target.value)}
            placeholder="اسم الإصدار (مثال: نسختي الليلية، ترتيب خفيف)"
            className="flex-1 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 outline-none"
          />
          <input
            type="text"
            value={versionNote}
            onChange={(e) => setVersionNote(e.target.value)}
            placeholder="ملاحظة سريعة (اختياري)"
            className="flex-1 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 outline-none"
          />
          <button
            type="submit"
            disabled={isSavingVersion}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-medium shadow-xs transition shrink-0"
          >
            حفظ لقطة التصميم
          </button>
        </form>

        {/* Saved Versions List */}
        {state.uiVersions.length > 0 && (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 pt-2 text-xs">
            {state.uiVersions.map((ver) => (
              <div
                key={ver.id}
                className="py-2.5 flex items-center justify-between gap-4"
              >
                <div>
                  <span className="font-bold text-zinc-800 dark:text-zinc-200 block">
                    {ver.name}
                  </span>
                  {ver.note && <span className="text-zinc-400">{ver.note} • </span>}
                  <span className="text-[10px] text-zinc-400 font-mono">
                    {new Date(ver.createdAt).toLocaleString('ar-EG')}
                  </span>
                </div>
                <button
                  onClick={() => restoreUIVersion(ver.id)}
                  className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 hover:bg-amber-100 border border-amber-200 dark:border-amber-900 text-xs font-medium transition"
                >
                  استرجاع هذا الشكل
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5. Backup, Export & Reset */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <Download className="w-4 h-4 text-zinc-500" />
          <span>النسخ الاحتياطي وإعادة الضبط</span>
        </h3>

        {/* Error / Success Banners */}
        {importError && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-2xl flex items-center justify-between text-xs text-rose-700 dark:text-rose-300">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{importError}</span>
            </div>
            <button onClick={() => setImportError(null)} className="p-1 hover:bg-rose-100 rounded-lg">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {showSuccessToast && (
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{showSuccessToast}</span>
            </div>
            <button onClick={() => setShowSuccessToast(null)} className="p-1 hover:bg-emerald-100 rounded-lg">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            id="export-backup-btn"
            onClick={handleExportBackup}
            className="px-4 py-2.5 rounded-2xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-medium transition flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>تصدير نسخة احتياطية كاملة (JSON)</span>
          </button>

          <label className="px-4 py-2.5 rounded-2xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-medium transition flex items-center gap-2 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>استيراد نسخة احتياطية</span>
            <input
              type="file"
              accept=".json"
              onChange={handleImportBackup}
              className="hidden"
            />
          </label>

          <button
            id="zero-start-btn"
            onClick={() => setShowResetModal(true)}
            className="px-4 py-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50 text-xs font-medium transition flex items-center gap-2"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>إعادة التعيين للصفر (Zero Start)</span>
          </button>
        </div>
      </div>

      {/* Zero-Start Confirmation Modal */}
      {showResetModal && (
        <div
          id="zero-start-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-rose-200 dark:border-rose-900/40 p-6 overflow-hidden text-right space-y-4"
          >
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <div className="p-3 bg-rose-100 dark:bg-rose-950/60 rounded-2xl">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                  إعادة التعيين للصفر (Zero-Start)
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  تصفير شامل والبدء بنواة أولية نظيفة
                </p>
              </div>
            </div>

            <div className="p-4 bg-rose-50/70 dark:bg-rose-950/30 rounded-2xl border border-rose-100 dark:border-rose-900/30 text-xs text-zinc-700 dark:text-zinc-300 space-y-2">
              <p className="font-semibold text-rose-900 dark:text-rose-200">
                هل أنت متأكد من رغبتك في إعادة تعيين نظام «رِقّة» بالكامل؟
              </p>
              <ul className="list-disc list-inside space-y-1 text-zinc-600 dark:text-zinc-400">
                <li>سيتم مسح جميع سجلات المحادثات السابقة.</li>
                <li>سيتم مسح كافة المجالات والحقول والسجلات المنشأة.</li>
                <li>سيتم تصفير عناصر الذاكرة والفهم الشخصي المستخلصة.</li>
                <li>ستبدأ رِقّة معك من جديد تمامًا بنواة استكشافية خالية.</li>
              </ul>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isResetting}
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition"
              >
                إلغاء وتراجع
              </button>
              <button
                type="button"
                id="confirm-zero-start-execute-btn"
                disabled={isResetting}
                onClick={handleExecuteReset}
                className="px-5 py-2.5 rounded-xl text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 shadow-md shadow-rose-600/20 transition flex items-center gap-2 disabled:opacity-50"
              >
                {isResetting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري التصفير...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>نعم، ابدأ من الصفر الآن</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Backup Import Confirmation Modal */}
      {pendingImportData && (
        <div
          id="import-backup-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-amber-200 dark:border-amber-900/40 p-6 overflow-hidden text-right space-y-4"
          >
            <div className="flex items-center gap-3 text-amber-600 dark:text-amber-400">
              <div className="p-3 bg-amber-100 dark:bg-amber-950/60 rounded-2xl">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                  استيراد نسخة احتياطية
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  تأكيد استبدال البيانات الحالية
                </p>
              </div>
            </div>

            <div className="p-4 bg-amber-50/70 dark:bg-amber-950/30 rounded-2xl border border-amber-100 dark:border-amber-900/30 text-xs text-zinc-700 dark:text-zinc-300 space-y-2">
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                الملف المرفوع يحتوي على:
              </p>
              <div className="grid grid-cols-2 gap-2 font-mono text-[11px] pt-1">
                <div className="bg-white/80 dark:bg-zinc-800 p-2 rounded-xl border border-amber-100 dark:border-zinc-700">
                  المجالات: {pendingImportData.domains?.length || 0}
                </div>
                <div className="bg-white/80 dark:bg-zinc-800 p-2 rounded-xl border border-amber-100 dark:border-zinc-700">
                  الذاكرة: {pendingImportData.memory?.length || 0}
                </div>
                <div className="bg-white/80 dark:bg-zinc-800 p-2 rounded-xl border border-amber-100 dark:border-zinc-700">
                  السجلات: {pendingImportData.records?.length || 0}
                </div>
                <div className="bg-white/80 dark:bg-zinc-800 p-2 rounded-xl border border-amber-100 dark:border-zinc-700">
                  الرسائل: {pendingImportData.messages?.length || 0}
                </div>
              </div>
              <p className="text-amber-700 dark:text-amber-300 pt-1">
                سيؤدي الاستيراد إلى استبدال الحالة الحالية بالكامل بمحتويات هذا الملف.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPendingImportData(null)}
                className="px-4 py-2.5 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition"
              >
                إلغاء
              </button>
              <button
                type="button"
                id="confirm-import-backup-btn"
                onClick={handleConfirmImport}
                className="px-5 py-2.5 rounded-xl text-xs font-medium text-white bg-amber-600 hover:bg-amber-700 shadow-md shadow-amber-600/20 transition flex items-center gap-2"
              >
                <Upload className="w-4 h-4" />
                <span>استيراد واستبدال الآن</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};
