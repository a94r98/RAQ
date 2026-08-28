import React, { useState, useEffect } from 'react';
import { Domain, GoalItem } from '../types';
import { useRiqqa } from '../context/RiqqaContext';
import { X, Target, Plus, Check } from 'lucide-react';
import { motion } from 'motion/react';

interface GoalModalProps {
  domains: Domain[];
  goalToEdit?: GoalItem | null;
  onClose: () => void;
}

export const GoalModal: React.FC<GoalModalProps> = ({
  domains,
  goalToEdit,
  onClose,
}) => {
  const { createGoal, updateGoal } = useRiqqa();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [domainId, setDomainId] = useState<string>('');
  const [targetDate, setTargetDate] = useState('');
  const [milestones, setMilestones] = useState<string[]>([]);
  const [milestoneInput, setMilestoneInput] = useState('');
  const [actions, setActions] = useState<string[]>([]);
  const [actionInput, setActionInput] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (goalToEdit) {
      setTitle(goalToEdit.title);
      setDescription(goalToEdit.description || '');
      setDomainId(goalToEdit.domainId || '');
      setTargetDate(goalToEdit.targetDate || '');
      setMilestones((goalToEdit.milestones || []).map((m) => m.title));
      setActions((goalToEdit.actions || []).map((a) => a.title));
    }
  }, [goalToEdit]);

  const handleAddMilestone = () => {
    if (milestoneInput.trim()) {
      setMilestones([...milestones, milestoneInput.trim()]);
      setMilestoneInput('');
    }
  };

  const handleAddAction = () => {
    if (actionInput.trim()) {
      setActions([...actions, actionInput.trim()]);
      setActionInput('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);

    try {
      if (goalToEdit) {
        await updateGoal(goalToEdit.id, {
          title,
          description,
          domainId: domainId || undefined,
          targetDate: targetDate || undefined,
        });
      } else {
        await createGoal({
          title,
          description,
          domainId: domainId || undefined,
          targetDate: targetDate || undefined,
          milestones,
          actions,
        });
      }
      onClose();
    } catch (err) {
      console.error('Error saving goal:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      id="goal-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-lg bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-zinc-200 dark:border-zinc-800 p-4 sm:p-6 text-right max-h-[85dvh] flex flex-col my-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100">
                {goalToEdit ? 'تعديل الهدف' : 'إنشاء هدف شخصي جديد'}
              </h3>
              <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
                خطة تطوير وتتبع خطوات عملية لتحقيق طموحك
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              عنوان الهدف <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: توفير 2 مليون دينار، قراءة 12 كتاب، أو الانتظام بالجيم"
              className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-amber-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              شرح وتفاصيل الهدف
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="اكتب دوافعك والنتيجة التي تريد الوصول إليها..."
              className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-amber-500 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                المجال المرتبط (اختياري)
              </label>
              <select
                value={domainId}
                onChange={(e) => setDomainId(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none"
              >
                <option value="">هدف عام في الحياة</option>
                {domains.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nameAr}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                التاريخ المستهدف
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none"
              />
            </div>
          </div>

          {!goalToEdit && (
            <>
              {/* Milestones */}
              <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  المعالم والمحطات الرئيسية (Milestones)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={milestoneInput}
                    onChange={(e) => setMilestoneInput(e.target.value)}
                    placeholder="مثال: إنجاز أول 30%"
                    className="flex-1 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddMilestone}
                    className="px-3 py-2 bg-zinc-200 dark:bg-zinc-700 rounded-xl text-xs text-zinc-800 dark:text-zinc-200"
                  >
                    إضافة
                  </button>
                </div>
                {milestones.length > 0 && (
                  <ul className="space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                    {milestones.map((m, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Actions */}
              <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  الخطوات العملية الفورية (Action Steps)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={actionInput}
                    onChange={(e) => setActionInput(e.target.value)}
                    placeholder="مثال: الاشتراك في النادي هذا الأسبوع"
                    className="flex-1 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddAction}
                    className="px-3 py-2 bg-zinc-200 dark:bg-zinc-700 rounded-xl text-xs text-zinc-800 dark:text-zinc-200"
                  >
                    إضافة
                  </button>
                </div>
                {actions.length > 0 && (
                  <ul className="space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                    {actions.map((a, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 shadow-md shadow-amber-600/20 transition flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              {saving ? 'جاري الحفظ...' : goalToEdit ? 'حفظ التعديلات' : 'تثبيت الهدف'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
