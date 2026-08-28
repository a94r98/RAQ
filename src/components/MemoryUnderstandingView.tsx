import React, { useState } from 'react';
import { useRiqqa } from '../context/RiqqaContext';
import { MemoryItem, MemoryCategory } from '../types';
import {
  Brain,
  Search,
  Plus,
  Trash2,
  Lock,
  Eye,
  Shield,
  Sparkles,
  User,
  Heart,
  Target,
  Zap,
  Activity,
  History,
  CheckCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const MemoryUnderstandingView: React.FC = () => {
  const { state, saveMemoryItem, deleteMemoryItem, sendMessage } = useRiqqa();

  const [activeSubTab, setActiveSubTab] = useState<'memory' | 'understanding' | 'audit'>('memory');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Manual Add Memory Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState<MemoryCategory>('fact');
  const [newImportance, setNewImportance] = useState<any>('medium');
  const [newSensitivity, setNewSensitivity] = useState<any>('normal');

  const categories: { key: string; label: string; icon: string }[] = [
    { key: 'all', label: 'الكل', icon: '✨' },
    { key: 'identity', label: 'الهوية', icon: '👤' },
    { key: 'preference', label: 'التفضيلات', icon: '💡' },
    { key: 'priority', label: 'الأولويات', icon: '🎯' },
    { key: 'goal', label: 'الأهداف', icon: '🏆' },
    { key: 'routine', label: 'الروتين', icon: '⏰' },
    { key: 'health', label: 'الصحة والنوم', icon: '🌿' },
    { key: 'work', label: 'العمل', icon: '💼' },
    { key: 'finance', label: 'المال', icon: '💰' },
    { key: 'relationship', label: 'العلاقات', icon: '🤝' },
    { key: 'fact', label: 'حقائق عامة', icon: '📌' },
  ];

  const filteredMemories = state.memory
    .filter((m) => selectedCategory === 'all' || m.category === selectedCategory)
    .filter((m) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        m.content.toLowerCase().includes(q) ||
        (m.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });

  const handleCreateMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim()) return;
    await saveMemoryItem(newCategory, newContent, newImportance, newSensitivity);
    setIsAddModalOpen(false);
    setNewContent('');
  };

  const identity = state.understanding.identity || {};
  const preferences = state.understanding.preferences || {};

  return (
    <div id="memory-understanding-view" className="max-w-6xl mx-auto px-4 py-4 space-y-6">
      {/* Sub Navigation */}
      <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubTab('memory')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition ${
              activeSubTab === 'memory'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <Brain className="w-4 h-4" />
            <span>الذاكرة المستمرة ({state.memory.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('understanding')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition ${
              activeSubTab === 'understanding'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>محرك الفهم الشخصي</span>
          </button>

          <button
            onClick={() => setActiveSubTab('audit')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition ${
              activeSubTab === 'audit'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <History className="w-4 h-4" />
            <span>سجل الأنشطة ({state.auditLogs.length})</span>
          </button>
        </div>

        {activeSubTab === 'memory' && (
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-xs font-medium transition flex items-center gap-1.5 border border-indigo-200 dark:border-indigo-800"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>إضافة ذكرى يدوية</span>
          </button>
        )}
      </div>

      {/* Subtab 1: Memory Items Browser */}
      {activeSubTab === 'memory' && (
        <div className="space-y-4">
          {/* Search & Category Filter */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-zinc-400 absolute right-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث في ذكريات ومعلومات رِقّة..."
                className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl pr-9 pl-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto w-full no-scrollbar pb-1">
              {categories.map((cat) => (
                <button
                  key={cat.key}
                  onClick={() => setSelectedCategory(cat.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition flex items-center gap-1.5 border ${
                    selectedCategory === cat.key
                      ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-transparent'
                      : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Memories List */}
          {filteredMemories.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-3xl p-10 text-center space-y-2">
              <Brain className="w-10 h-10 text-zinc-300 dark:text-zinc-700 mx-auto" />
              <h4 className="text-sm font-bold text-zinc-700 dark:text-zinc-300">
                الذاكرة نقية تمامًا
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
                رِقّة تحفظ فقط المعلومات التي تخبرها بها صراحة أو توافق على تذكرها أثناء الحوار.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredMemories.map((mem) => (
                <motion.div
                  key={mem.id}
                  layout
                  className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/40">
                        {mem.category}
                      </span>
                      <div className="flex items-center gap-2">
                        {mem.sensitivity === 'private' && (
                          <span
                            title="خاص وحساس"
                            className="text-rose-500 flex items-center gap-0.5 text-[10px]"
                          >
                            <Lock className="w-3 h-3" />
                            خاص
                          </span>
                        )}
                        <span className="text-[10px] text-zinc-400 font-mono">
                          {new Date(mem.createdAt).toLocaleDateString('ar-EG')}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed font-medium">
                      {mem.content}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800 text-[11px]">
                    <span className="text-zinc-400">
                      المصدر: {mem.source === 'chat' ? 'المحادثة' : 'إدخال يدوي'}
                    </span>
                    <button
                      onClick={() => deleteMemoryItem(mem.id)}
                      className="text-zinc-400 hover:text-rose-600 transition flex items-center gap-1"
                      title="نسيان هذه المعلومة"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>مسح / نسيان</span>
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Subtab 2: Understanding Engine */}
      {activeSubTab === 'understanding' && (
        <div className="space-y-6">
          {/* Identity Transparency Card */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  بيانات الهوية المصرح بها
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  رِقّة لا تفترض أي معلومة شخصية قبل أن تخبرها بها صراحة
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl">
                <span className="text-zinc-400 block mb-1 text-[11px]">الاسم:</span>
                <span className="font-bold text-zinc-800 dark:text-zinc-200">
                  {identity.name || 'غير معروف بعد (لم تخبر رِقّة)'}
                </span>
              </div>

              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl">
                <span className="text-zinc-400 block mb-1 text-[11px]">العمر:</span>
                <span className="font-bold text-zinc-800 dark:text-zinc-200">
                  {identity.age ? `${identity.age} سنة` : 'غير محدد'}
                </span>
              </div>

              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl">
                <span className="text-zinc-400 block mb-1 text-[11px]">المهنة / العمل:</span>
                <span className="font-bold text-zinc-800 dark:text-zinc-200">
                  {identity.occupation || 'غير محدد'}
                </span>
              </div>

              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl">
                <span className="text-zinc-400 block mb-1 text-[11px]">المدينة / الموقع:</span>
                <span className="font-bold text-zinc-800 dark:text-zinc-200">
                  {identity.city || 'غير محدد'}
                </span>
              </div>
            </div>
          </div>

          {/* Preferences & Personality */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Tone & Communication */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2.5 text-zinc-900 dark:text-zinc-100 font-bold text-sm">
                <Heart className="w-4 h-4 text-rose-500" />
                <span>أسلوب رِقّة وتفضيلات التخاطب</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800">
                  <span className="text-zinc-500">النبرة المعتمدة:</span>
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">
                    {preferences.tone || 'دافئ وذكي وهادئ'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800">
                  <span className="text-zinc-500">اللهجة:</span>
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">
                    {preferences.dialect || 'عراقي طبيعي محترم'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-zinc-500">صيغة المخاطبة:</span>
                  <span className="font-medium text-emerald-600 dark:text-emerald-400 font-semibold">
                    المذكر دائمًا (شاب) • ورِقّة مؤنث
                  </span>
                </div>
              </div>
            </div>

            {/* Current Focus & Priorities */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2.5 text-zinc-900 dark:text-zinc-100 font-bold text-sm">
                <Target className="w-4 h-4 text-amber-500" />
                <span>الأولويات الحالية</span>
              </div>
              {state.understanding.currentPriorities?.length > 0 ? (
                <ul className="space-y-1.5 text-xs">
                  {state.understanding.currentPriorities.map((p, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-zinc-400">
                  لم يتم تحديد أولويات حالية بعد.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Subtab 3: Audit Logs */}
      {activeSubTab === 'audit' && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              سجل الشفافية والعمليات (Audit Trail)
            </h3>
            <span className="text-xs text-zinc-400">
              توثيق لجميع العمليات البرمجية وتعديلات البيانات
            </span>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
            {state.auditLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`p-1.5 rounded-lg ${
                      log.actor === 'agent'
                        ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {log.actor === 'agent' ? <Sparkles className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
                  </span>
                  <div>
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200 block">
                      {log.action}
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      الهدف: {log.target}
                    </span>
                  </div>
                </div>
                <span className="text-[10px] text-zinc-400 font-mono">
                  {new Date(log.timestamp).toLocaleTimeString('ar-EG')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Manual Memory Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-800 p-6 text-right"
          >
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 mb-3">
              إضافة معلومة جديدة إلى ذاكرة رِقّة
            </h3>

            <form onSubmit={handleCreateMemory} className="space-y-3">
              <div>
                <label className="text-xs text-zinc-600 dark:text-zinc-400 block mb-1">
                  المعلومة أو الذكرى
                </label>
                <textarea
                  required
                  rows={3}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="مثال: يفضل شرب القهوة بدون سكر، أو يستيقظ الساعة 7 صباحًا"
                  className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl p-2.5 text-xs text-zinc-900 dark:text-zinc-100 outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-zinc-600 dark:text-zinc-400 block mb-1">
                    التصنيف
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl p-2 text-xs text-zinc-900 dark:text-zinc-100 outline-none"
                  >
                    <option value="preference">تفضيل (Preference)</option>
                    <option value="identity">هوية (Identity)</option>
                    <option value="routine">روتين (Routine)</option>
                    <option value="health">صحة (Health)</option>
                    <option value="work">عمل (Work)</option>
                    <option value="finance">مال (Finance)</option>
                    <option value="fact">حقيقة عامة (Fact)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs text-zinc-600 dark:text-zinc-400 block mb-1">
                    مستوى الخصوصية
                  </label>
                  <select
                    value={newSensitivity}
                    onChange={(e) => setNewSensitivity(e.target.value as any)}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl p-2 text-xs text-zinc-900 dark:text-zinc-100 outline-none"
                  >
                    <option value="normal">عادي (Normal)</option>
                    <option value="sensitive">حساس (Sensitive)</option>
                    <option value="private">خاص جدًا (Private)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs text-zinc-600 dark:text-zinc-400"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm"
                >
                  حفظ في الذاكرة
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};
