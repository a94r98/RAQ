import React, { useState, useEffect } from 'react';
import { Domain, Field, RecordItem } from '../types';
import { useRiqqa } from '../context/RiqqaContext';
import { X, Plus, Star, Check, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface RecordModalProps {
  domain: Domain;
  fields: Field[];
  recordToEdit?: RecordItem | null;
  onClose: () => void;
}

export const RecordModal: React.FC<RecordModalProps> = ({
  domain,
  fields,
  recordToEdit,
  onClose,
}) => {
  const { createRecord, updateRecord } = useRiqqa();
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (recordToEdit) {
      setFormData(recordToEdit.data || {});
      setTags(recordToEdit.tags || []);
    } else {
      // defaults
      const initial: Record<string, any> = {};
      fields.forEach((f) => {
        if (f.type === 'date') initial[f.key] = new Date().toISOString().split('T')[0];
        if (f.type === 'boolean') initial[f.key] = false;
        if (f.type === 'rating') initial[f.key] = 5;
        if (f.type === 'select' && f.options && f.options.length > 0) initial[f.key] = f.options[0];
      });
      setFormData(initial);
      setTags([]);
    }
  }, [recordToEdit, fields]);

  const handleChange = (key: string, value: any) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (t: string) => {
    setTags(tags.filter((x) => x !== t));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (recordToEdit) {
        await updateRecord(recordToEdit.id, formData);
      } else {
        await createRecord(domain.id, formData, tags);
      }
      onClose();
    } catch (err) {
      console.error('Error saving record:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      id="record-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-lg bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-zinc-200 dark:border-zinc-800 p-4 sm:p-6 text-right max-h-[85dvh] flex flex-col my-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800 shrink-0">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100">
              {recordToEdit ? 'تعديل السجل' : `إضافة سجل جديد في ${domain.nameAr}`}
            </h3>
            <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
              تعبئة الحقول الديناميكية الخاصة بهذا المجال
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {fields.map((field) => {
            const val = formData[field.key];

            if (field.type === 'boolean') {
              return (
                <div key={field.id} className="flex items-center justify-between p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl">
                  <label className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                    {field.label}
                  </label>
                  <button
                    type="button"
                    onClick={() => handleChange(field.key, !val)}
                    className={`w-11 h-6 flex items-center rounded-full p-1 transition ${
                      val ? 'bg-amber-600 justify-start' : 'bg-zinc-300 dark:bg-zinc-700 justify-end'
                    }`}
                  >
                    <div className="w-4 h-4 bg-white rounded-full shadow-xs" />
                  </button>
                </div>
              );
            }

            if (field.type === 'rating') {
              const ratingVal = typeof val === 'number' ? val : 5;
              return (
                <div key={field.id} className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    {field.label}
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => handleChange(field.key, star)}
                        className={`p-1.5 rounded-lg transition ${
                          star <= ratingVal
                            ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40'
                            : 'text-zinc-300 dark:text-zinc-700'
                        }`}
                      >
                        <Star className="w-6 h-6 fill-current" />
                      </button>
                    ))}
                    <span className="text-xs text-zinc-500 dark:text-zinc-400 mr-2">
                      {ratingVal} من 5
                    </span>
                  </div>
                </div>
              );
            }

            if (field.type === 'select') {
              return (
                <div key={field.id} className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    {field.label}
                  </label>
                  <select
                    value={val || ''}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-amber-500"
                  >
                    {(field.options || []).map((opt, i) => (
                      <option key={i} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              );
            }

            return (
              <div key={field.id} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    {field.label} {field.required && <span className="text-rose-500">*</span>}
                  </label>
                  {field.unit && (
                    <span className="text-[11px] text-zinc-400 font-mono">
                      الوحدة: {field.unit}
                    </span>
                  )}
                </div>
                <input
                  type={field.type === 'number' || field.type === 'currency' ? 'number' : field.type}
                  required={field.required}
                  value={val !== undefined ? val : ''}
                  onChange={(e) =>
                    handleChange(
                      field.key,
                      field.type === 'number' || field.type === 'currency'
                        ? parseFloat(e.target.value) || 0
                        : e.target.value
                    )
                  }
                  placeholder={field.placeholder || `أدخل ${field.label}`}
                  className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-amber-500"
                />
              </div>
            );
          })}

          {/* Tags */}
          <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-zinc-400" />
              الوسوم والتصنيفات (اختياري)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                placeholder="أضف وسمًا (مثال: عاجل، تسوق، صحة)"
                className="flex-1 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 outline-none"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="px-3 py-2 bg-zinc-200 dark:bg-zinc-700 rounded-xl text-xs text-zinc-800 dark:text-zinc-200"
              >
                إضافة
              </button>
            </div>

            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {tags.map((t, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40"
                  >
                    #{t}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(t)}
                      className="hover:text-rose-500"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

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
              {saving ? 'جاري الحفظ...' : recordToEdit ? 'حفظ التعديلات' : 'إضافة السجل'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
