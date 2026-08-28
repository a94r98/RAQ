import React, { useState } from 'react';
import { useRiqqa } from '../context/RiqqaContext';
import { Domain, Field, RecordItem, GoalItem } from '../types';
import { RecordModal } from './RecordModal';
import { GoalModal } from './GoalModal';
import {
  Plus,
  Search,
  Trash2,
  Edit2,
  Calendar,
  Sparkles,
  LayoutGrid,
  Table as TableIcon,
  List,
  Target,
  CheckCircle2,
  Circle,
  Tag,
  Star,
  Layers,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const DynamicWorkspace: React.FC = () => {
  const {
    state,
    deleteRecord,
    deleteGoal,
    updateGoal,
    sendMessage,
    setActiveTab,
    confirmAction,
    createRecord,
  } = useRiqqa();

  const visibleDomains = state.domains.filter((d) => d.isVisible);
  const [selectedDomainId, setSelectedDomainId] = useState<string>(
    visibleDomains[0]?.id || ''
  );

  // Sync selected domain if domains change
  React.useEffect(() => {
    if (visibleDomains.length > 0 && (!selectedDomainId || !visibleDomains.some(d => d.id === selectedDomainId))) {
      setSelectedDomainId(visibleDomains[0].id);
    }
  }, [visibleDomains, selectedDomainId]);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeViewMode, setActiveViewMode] = useState<'cards' | 'table' | 'list'>('cards');
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [recordToEdit, setRecordToEdit] = useState<RecordItem | null>(null);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [goalToEdit, setGoalToEdit] = useState<GoalItem | null>(null);

  // Quick field creator state
  const [showAddField, setShowAddField] = useState(false);
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldKey, setNewFieldKey] = useState('');
  const [newFieldType, setNewFieldType] = useState<any>('text');
  const [newFieldUnit, setNewFieldUnit] = useState('');

  const currentDomain = state.domains.find((d) => d.id === selectedDomainId);
  const currentFields = state.fields.filter((f) => f.domainId === selectedDomainId);
  const currentRecords = state.records
    .filter((r) => r.domainId === selectedDomainId)
    .filter((r) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const matchTag = (r.tags || []).some((t) => t.toLowerCase().includes(q));
      const matchData = Object.values(r.data || {}).some((v) =>
        String(v).toLowerCase().includes(q)
      );
      return matchTag || matchData;
    });

  const domainGoals = state.goals.filter(
    (g) => g.domainId === selectedDomainId || (!g.domainId && selectedDomainId === visibleDomains[0]?.id)
  );

  const handleAddCustomField = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentDomain || !newFieldLabel.trim()) return;
    const key = newFieldKey.trim() || `f_${Date.now()}`;
    await sendMessage(
      `أريد إضافة حقل جديد اسمه «${newFieldLabel}» من نوع ${newFieldType} في مجال ${currentDomain.nameAr}`
    );
    setShowAddField(false);
    setNewFieldLabel('');
    setNewFieldKey('');
    setNewFieldUnit('');
  };

  const handleToggleMilestone = async (goal: GoalItem, mIndex: number) => {
    const newMilestones = [...goal.milestones];
    newMilestones[mIndex].done = !newMilestones[mIndex].done;
    const doneCount = newMilestones.filter((m) => m.done).length;
    const newProgress = Math.round((doneCount / newMilestones.length) * 100);
    await updateGoal(goal.id, {
      milestones: newMilestones,
      progress: newProgress,
      status: newProgress === 100 ? 'completed' : 'in_progress',
    });
  };

  const handleToggleAction = async (goal: GoalItem, aIndex: number) => {
    const newActions = [...goal.actions];
    newActions[aIndex].done = !newActions[aIndex].done;
    await updateGoal(goal.id, { actions: newActions });
  };

  // Zero-Start Empty State
  if (visibleDomains.length === 0) {
    return (
      <div id="zero-start-workspace" className="max-w-4xl mx-auto px-4 py-12 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-8 sm:p-12 shadow-sm"
        >
          <div className="w-16 h-16 rounded-3xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900/50 flex items-center justify-center text-amber-600 dark:text-amber-400 mx-auto mb-6 shadow-xs">
            <Sparkles className="w-8 h-8" />
          </div>

          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-3">
            مساحتك الشخصية نظيفة ومستعدة
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md mx-auto leading-relaxed mb-8">
            وفقًا لمبدأ البداية من الصفر (Zero-Start)، لا توجد أي أقسام أو جداول مفروضة مسبقًا. تحدث مع رِقّة لتقترح وتبني معك أي مجال تريده بدقة.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg mx-auto text-right mb-8">
            <button
              onClick={() => {
                setActiveTab('chat');
                sendMessage('أريد بناء مساحة خاصة بأموري المالية ومصاريفي');
              }}
              className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 hover:bg-amber-50 dark:hover:bg-amber-950/40 border border-zinc-200 dark:border-zinc-800 hover:border-amber-300 dark:hover:border-amber-800 transition flex items-center justify-between group"
            >
              <div>
                <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                  💰 المال والمصاريف
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  متابعة المصاريف، الميزانية والادخار
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-amber-600 transition -rotate-180" />
            </button>

            <button
              onClick={() => {
                setActiveTab('chat');
                sendMessage('أريد أتابع نومي وساعات راحتي');
              }}
              className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-zinc-200 dark:border-zinc-800 hover:border-indigo-300 dark:hover:border-indigo-800 transition flex items-center justify-between group"
            >
              <div>
                <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                  🌙 النوم والراحة
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  متابعة ساعات وجودة النوم اليومي
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-indigo-600 transition -rotate-180" />
            </button>

            <button
              onClick={() => {
                setActiveTab('chat');
                sendMessage('أريد أسوي مساحة للرياضة والنشاط البدني');
              }}
              className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-zinc-200 dark:border-zinc-800 hover:border-emerald-300 dark:hover:border-emerald-800 transition flex items-center justify-between group"
            >
              <div>
                <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                  🏋️ الرياضة واللياقة
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  التمارين، الأوزان، والأداء البدني
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-emerald-600 transition -rotate-180" />
            </button>

            <button
              onClick={() => {
                setActiveTab('chat');
                sendMessage('أريد أرتب مهام ومشاريع العمل');
              }}
              className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 hover:bg-sky-50 dark:hover:bg-sky-950/40 border border-zinc-200 dark:border-zinc-800 hover:border-sky-300 dark:hover:border-sky-800 transition flex items-center justify-between group"
            >
              <div>
                <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                  💼 العمل والمهام
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  إدارة الأولويات ومشاريعك اليومية
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-sky-600 transition -rotate-180" />
            </button>
          </div>

          <button
            onClick={() => setActiveTab('chat')}
            className="px-6 py-3 rounded-2xl bg-amber-600 text-white font-medium hover:bg-amber-700 shadow-md shadow-amber-600/20 transition inline-flex items-center gap-2 text-sm"
          >
            <Sparkles className="w-4 h-4" />
            <span>ابدأ الحوار مع رِقّة لإنشاء مساحتك</span>
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div id="dynamic-workspace-container" className="max-w-6xl mx-auto px-4 py-4 space-y-6">
      {/* Domain Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar border-b border-zinc-200 dark:border-zinc-800">
        {visibleDomains.map((domain) => {
          const isSelected = domain.id === selectedDomainId;
          const recCount = state.records.filter((r) => r.domainId === domain.id).length;

          return (
            <button
              key={domain.id}
              onClick={() => setSelectedDomainId(domain.id)}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-sm font-medium transition-all shrink-0 border ${
                isSelected
                  ? 'bg-amber-600 text-white border-amber-600 shadow-sm shadow-amber-600/20'
                  : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-amber-300 dark:hover:border-amber-800'
              }`}
            >
              <span>{domain.nameAr}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {recCount}
              </span>
            </button>
          );
        })}

        <button
          onClick={() => {
            setActiveTab('chat');
            sendMessage('أريد إنشاء مجال جديد في حياتي');
          }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-dashed border-amber-300 dark:border-amber-800/60 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>مجال جديد عبر رِقّة</span>
        </button>
      </div>

      {currentDomain && (
        <div className="space-y-6">
          {/* Domain Action Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-xs">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                  {currentDomain.nameAr}
                </h2>
                <span className="text-xs text-zinc-400 font-mono px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 rounded-md">
                  {currentDomain.name}
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {currentDomain.description || 'مساحة منظمة ديناميكيًا حسب أسلوب حياتك'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                id="add-record-btn"
                onClick={() => {
                  setRecordToEdit(null);
                  setIsRecordModalOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium shadow-xs transition flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة سجل</span>
              </button>

              <button
                onClick={() => {
                  setGoalToEdit(null);
                  setIsGoalModalOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-medium transition flex items-center gap-1.5"
              >
                <Target className="w-3.5 h-3.5 text-amber-600" />
                <span>ربط هدف</span>
              </button>

              <button
                onClick={() => setShowAddField(!showAddField)}
                className="px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-medium transition flex items-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5 text-indigo-500" />
                <span>إضافة حقل ديناميكي</span>
              </button>

              <button
                onClick={() =>
                  sendMessage(`أريد حذف مجال ${currentDomain.nameAr} من فضلك`)
                }
                title="طلب حذف المجال (يتطلب تأكيدًا)"
                className="p-2 rounded-xl text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Add Custom Field Form (Expanded) */}
          <AnimatePresence>
            {showAddField && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleAddCustomField}
                className="bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/40 rounded-2xl p-4 overflow-hidden"
              >
                <div className="flex items-center gap-2 text-indigo-800 dark:text-indigo-300 font-bold text-xs mb-3">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>توسيع المخطط (Dynamic Schema Expansion)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-3">
                  <div>
                    <label className="text-[11px] text-zinc-600 dark:text-zinc-400 mb-1 block">
                      اسم الحقل بالعربية *
                    </label>
                    <input
                      type="text"
                      required
                      value={newFieldLabel}
                      onChange={(e) => setNewFieldLabel(e.target.value)}
                      placeholder="مثال: التكلفة، معدل النبض، الموقع"
                      className="w-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-zinc-600 dark:text-zinc-400 mb-1 block">
                      نوع البيانات
                    </label>
                    <select
                      value={newFieldType}
                      onChange={(e) => setNewFieldType(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 outline-none"
                    >
                      <option value="text">نص (Text)</option>
                      <option value="number">رقم (Number)</option>
                      <option value="currency">مبلغ مالي (Currency)</option>
                      <option value="date">تاريخ (Date)</option>
                      <option value="rating">تقييم نجوم (Rating)</option>
                      <option value="boolean">نعم / لا (Boolean)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] text-zinc-600 dark:text-zinc-400 mb-1 block">
                      الوحدة (اختياري)
                    </label>
                    <input
                      type="text"
                      value={newFieldUnit}
                      onChange={(e) => setNewFieldUnit(e.target.value)}
                      placeholder="مثال: د.ع، دقيقة، كغم"
                      className="w-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 outline-none"
                    />
                  </div>
                  <div className="flex items-end gap-2">
                    <button
                      type="submit"
                      className="flex-1 bg-indigo-600 text-white rounded-xl py-1.5 text-xs font-medium hover:bg-indigo-700 transition"
                    >
                      إضافة الحقل
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddField(false)}
                      className="px-3 py-1.5 bg-zinc-200 dark:bg-zinc-700 rounded-xl text-xs text-zinc-700 dark:text-zinc-300"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Search & Layout View Selector */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-zinc-400 absolute right-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث في السجلات والوسوم..."
                className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl pr-9 pl-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-900 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 self-end sm:self-auto">
              <button
                onClick={() => setActiveViewMode('cards')}
                className={`p-1.5 rounded-lg text-xs transition ${
                  activeViewMode === 'cards'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs'
                    : 'text-zinc-500'
                }`}
                title="عرض البطاقات"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setActiveViewMode('table')}
                className={`p-1.5 rounded-lg text-xs transition ${
                  activeViewMode === 'table'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs'
                    : 'text-zinc-500'
                }`}
                title="عرض الجدول"
              >
                <TableIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => setActiveViewMode('list')}
                className={`p-1.5 rounded-lg text-xs transition ${
                  activeViewMode === 'list'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs'
                    : 'text-zinc-500'
                }`}
                title="عرض القائمة"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Goals Section (If any) */}
          {domainGoals.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                <Target className="w-4 h-4 text-amber-600" />
                <span>أهداف هذا المجال ({domainGoals.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {domainGoals.map((goal) => (
                  <div
                    key={goal.id}
                    className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3 shadow-2xs"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                        {goal.title}
                      </h4>
                      <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                        {goal.progress}%
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-600 transition-all duration-500 rounded-full"
                        style={{ width: `${goal.progress}%` }}
                      />
                    </div>

                    {/* Milestones */}
                    {goal.milestones && goal.milestones.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <span className="text-[11px] font-medium text-zinc-500 block">
                          المعالم:
                        </span>
                        {goal.milestones.map((m, idx) => (
                          <button
                            key={m.id || idx}
                            onClick={() => handleToggleMilestone(goal, idx)}
                            className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 w-full text-right hover:text-amber-600 transition"
                          >
                            {m.done ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-zinc-400 shrink-0" />
                            )}
                            <span className={m.done ? 'line-through opacity-60' : ''}>
                              {m.title}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Records Display */}
          {currentRecords.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-3xl p-8 text-center space-y-3">
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                لا توجد سجلات في هذا المجال حتى الآن.
              </p>
              <button
                onClick={() => {
                  setRecordToEdit(null);
                  setIsRecordModalOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-200 transition inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة أول سجل</span>
              </button>
            </div>
          ) : activeViewMode === 'table' ? (
            /* Table View */
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-x-auto shadow-2xs">
              <table className="w-full text-right text-xs">
                <thead className="bg-zinc-50 dark:bg-zinc-800/70 border-b border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300">
                  <tr>
                    {currentFields.map((f) => (
                      <th key={f.id} className="p-3 font-semibold">
                        {f.label} {f.unit && `(${f.unit})`}
                      </th>
                    ))}
                    <th className="p-3 font-semibold">الوسوم</th>
                    <th className="p-3 font-semibold">التاريخ</th>
                    <th className="p-3 font-semibold text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                  {currentRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition">
                      {currentFields.map((f) => {
                        const val = rec.data?.[f.key];
                        return (
                          <td key={f.id} className="p-3 text-zinc-800 dark:text-zinc-200">
                            {f.type === 'rating' ? (
                              <div className="flex items-center gap-1 text-amber-500">
                                <Star className="w-3.5 h-3.5 fill-current" />
                                <span>{val || 5}/5</span>
                              </div>
                            ) : f.type === 'currency' ? (
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                {Number(val || 0).toLocaleString()} {f.unit || 'د.ع'}
                              </span>
                            ) : f.type === 'boolean' ? (
                              val ? 'نعم' : 'لا'
                            ) : (
                              String(val !== undefined ? val : '—')
                            )}
                          </td>
                        );
                      })}
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          {(rec.tags || []).map((t, idx) => (
                            <span
                              key={idx}
                              className="px-1.5 py-0.5 rounded text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                            >
                              #{t}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-3 text-zinc-400 font-mono text-[11px]">
                        {new Date(rec.createdAt).toLocaleDateString('ar-EG')}
                      </td>
                      <td className="p-3 text-left">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => {
                              setRecordToEdit(rec);
                              setIsRecordModalOpen(true);
                            }}
                            className="p-1 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => deleteRecord(rec.id)}
                            className="p-1 rounded text-zinc-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            /* Cards View & List View */
            <div
              className={`grid gap-3 ${
                activeViewMode === 'cards'
                  ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                  : 'grid-cols-1'
              }`}
            >
              {currentRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs space-y-3 hover:border-zinc-300 dark:hover:border-zinc-700 transition"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
                    <span className="text-[11px] text-zinc-400 font-mono">
                      {new Date(rec.createdAt).toLocaleDateString('ar-EG', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setRecordToEdit(rec);
                          setIsRecordModalOpen(true);
                        }}
                        className="p-1 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteRecord(rec.id)}
                        className="p-1 rounded text-zinc-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    {currentFields.map((f) => {
                      const val = rec.data?.[f.key];
                      if (val === undefined || val === '') return null;

                      return (
                        <div
                          key={f.id}
                          className="flex items-center justify-between gap-2 py-0.5"
                        >
                          <span className="text-zinc-500 dark:text-zinc-400">
                            {f.label}:
                          </span>
                          <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                            {f.type === 'rating' ? (
                              <span className="inline-flex items-center gap-1 text-amber-500">
                                <Star className="w-3.5 h-3.5 fill-current" />
                                {val}/5
                              </span>
                            ) : f.type === 'currency' ? (
                              <span className="text-emerald-600 dark:text-emerald-400">
                                {Number(val).toLocaleString()} {f.unit || 'د.ع'}
                              </span>
                            ) : (
                              String(val)
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {rec.tags && rec.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                      {rec.tags.map((t, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-full text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Record Modal */}
      {isRecordModalOpen && currentDomain && (
        <RecordModal
          domain={currentDomain}
          fields={currentFields}
          recordToEdit={recordToEdit}
          onClose={() => {
            setIsRecordModalOpen(false);
            setRecordToEdit(null);
          }}
        />
      )}

      {/* Goal Modal */}
      {isGoalModalOpen && (
        <GoalModal
          domains={visibleDomains}
          goalToEdit={goalToEdit}
          onClose={() => {
            setIsGoalModalOpen(false);
            setGoalToEdit(null);
          }}
        />
      )}
    </div>
  );
};
