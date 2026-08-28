import React from 'react';
import { useRiqqa } from '../context/RiqqaContext';
import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const ConfirmationModal: React.FC = () => {
  const { state, confirmAction } = useRiqqa();
  const req = state.pendingConfirmation;

  if (!req) return null;

  return (
    <AnimatePresence>
      <div
        id="confirmation-modal-backdrop"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
      >
        <motion.div
          id="confirmation-modal-box"
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="w-full max-w-md max-h-[85dvh] bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-amber-200 dark:border-amber-900/40 p-4 sm:p-6 overflow-y-auto text-right my-auto space-y-4"
        >
          <div className="flex items-center gap-3 text-amber-600 dark:text-amber-400">
            <div className="p-2.5 sm:p-3 bg-amber-100 dark:bg-amber-950/60 rounded-2xl shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100">
                تأكيد عملية حساسة
              </h3>
              <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
                رِقّة تطلب موافقتك الصريحة قبل المتابعة
              </p>
            </div>
          </div>

          <div className="p-3.5 sm:p-4 bg-amber-50/70 dark:bg-amber-950/30 rounded-2xl border border-amber-100 dark:border-amber-900/30">
            <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
              {req.title}
            </h4>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
              {req.description}
            </p>
          </div>

          <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
            لن يتم إجراء أي تعديل أو حذف في قاعدة البيانات بدون موافقتك.
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              id="confirm-reject-btn"
              onClick={() => confirmAction(req.id, false)}
              className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition flex items-center gap-1.5"
            >
              <XCircle className="w-4 h-4" />
              إلغاء ورفض
            </button>
            <button
              id="confirm-accept-btn"
              onClick={() => confirmAction(req.id, true)}
              className="px-4 sm:px-5 py-2 rounded-xl text-xs font-medium text-white bg-amber-600 hover:bg-amber-700 shadow-md shadow-amber-600/20 transition flex items-center gap-1.5"
            >
              <CheckCircle className="w-4 h-4" />
              موافق وتأكيد
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
