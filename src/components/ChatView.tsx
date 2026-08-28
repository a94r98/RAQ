import React, { useState, useRef, useEffect } from 'react';
import { useRiqqa } from '../context/RiqqaContext';
import {
  Send,
  Sparkles,
  Brain,
  LayoutGrid,
  Palette,
  CheckCircle2,
} from 'lucide-react';
import { motion } from 'motion/react';
import riqqaAvatar from '../assets/images/riqqa_avatar_1787905726339.jpg';

export const ChatView: React.FC = () => {
  const {
    state,
    sendMessage,
    sending,
  } = useRiqqa();

  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [state.messages, sending]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || sending) return;
    const text = input;
    setInput('');
    await sendMessage(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const quickPrompts = [
    { label: 'أريد أرتب فلوسي ومصاريفي', icon: '💰' },
    { label: 'أريد أتابع نومي وراحتي', icon: '🌙' },
    { label: 'أريد أطور لياقتي ورياضتي', icon: '🏋️' },
    { label: 'أريد أرتب مهام الشغل', icon: '💼' },
    { label: 'أريد أفضفض وياچ..', icon: '🕊️' },
    { label: 'شنو تتذكرين عني؟', icon: '🧠' },
    { label: 'غيري شكل التطبيق إلى فاخر وداكن', icon: '✨' },
    { label: 'حللي وضعي الحالي', icon: '📊' },
  ];

  return (
    <div
      id="chat-view-container"
      className="flex flex-col h-[calc(100dvh-3.5rem)] md:h-[calc(100dvh-4rem)] max-w-4xl mx-auto px-3 sm:px-4 pt-1 sm:pt-2 pb-14 md:pb-3 overflow-hidden"
    >
      {/* Messages List - Independently Scrollable */}
      <div
        id="messages-scroll-area"
        className="flex-1 min-h-0 overflow-y-auto space-y-3.5 pr-1 pl-1 mb-1 scroll-smooth"
      >
        {state.messages.map((msg, index) => {
          const isAssistant = msg.role === 'assistant';

          return (
            <motion.div
              key={msg.id || index}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className={`flex items-start gap-3 ${
                isAssistant ? 'justify-start' : 'justify-end'
              }`}
            >
              {isAssistant && (
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden border border-amber-300/50 dark:border-amber-500/30 shadow-xs shrink-0 mt-0.5 ring-1 ring-amber-400/20">
                  <img
                    src={riqqaAvatar}
                    alt="رِقّة"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}

              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-4 transition-all shadow-xs leading-relaxed text-sm ${
                  isAssistant
                    ? 'bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 border border-zinc-200/80 dark:border-zinc-800/80'
                    : 'bg-amber-600 text-white rounded-br-xs font-normal'
                }`}
              >
                {/* Message Content */}
                <div className="whitespace-pre-wrap leading-relaxed">
                  {msg.content}
                </div>

                {/* Tool Executions Badges */}
                {msg.toolCalls && msg.toolCalls.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap gap-1.5">
                    {msg.toolCalls.map((tc, idx) => {
                      let label = `أداة: ${tc.name}`;
                      let icon = <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />;

                      if (tc.name === 'create_domain') {
                        label = `✨ تم إنشاء مجال: ${tc.result?.domain?.nameAr || 'جديد'}`;
                        icon = <LayoutGrid className="w-3.5 h-3.5 text-emerald-500" />;
                      } else if (tc.name === 'save_memory') {
                        label = `🧠 تم حفظ معلومة بالذاكرة`;
                        icon = <Brain className="w-3.5 h-3.5 text-indigo-500" />;
                      } else if (tc.name === 'delete_memory') {
                        label = `🗑️ تم مسح المعلومة من الذاكرة`;
                        icon = <Brain className="w-3.5 h-3.5 text-rose-500" />;
                      } else if (tc.name === 'update_ui_schema' || tc.name === 'restore_ui_version') {
                        label = `🎨 تم تعديل مظهر الواجهة`;
                        icon = <Palette className="w-3.5 h-3.5 text-rose-500" />;
                      } else if (tc.name === 'create_goal') {
                        label = `🎯 تم إنشاء هدف جديد`;
                      } else if (tc.name === 'create_record') {
                        label = `📝 تم تسجيل مدخلة جديدة`;
                      }

                      return (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700"
                        >
                          {icon}
                          <span>{label}</span>
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Message Timestamp */}
                <div className="mt-2 pt-1 border-t border-zinc-100 dark:border-zinc-800/60 flex items-center justify-end">
                  <div
                    className={`text-[10px] ${
                      isAssistant ? 'text-zinc-400' : 'text-amber-100'
                    }`}
                  >
                    {new Date(msg.timestamp).toLocaleTimeString('ar-EG', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
              </div>

              {!isAssistant && (
                <div className="w-8 h-8 rounded-full bg-zinc-700 dark:bg-zinc-600 flex items-center justify-center text-white text-xs font-medium shrink-0 mt-1">
                  أنت
                </div>
              )}
            </motion.div>
          );
        })}

        {/* Typing / Sending indicator */}
        {sending && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 justify-start"
          >
            <div className="w-8 h-8 rounded-full overflow-hidden border border-amber-400/40 shrink-0">
              <img src={riqqaAvatar} alt="رِقّة" className="w-full h-full object-cover" />
            </div>
            <div className="bg-white dark:bg-zinc-900 rounded-2xl p-3 px-4 border border-zinc-200/80 dark:border-zinc-800 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-bounce [animation-delay:0.2s]" />
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-bounce [animation-delay:0.4s]" />
              <span className="text-xs text-zinc-400 mr-2">رِقّة تفكر وترتب إجابتها...</span>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Fixed Bottom Dock: Suggestion Chips + Input Area */}
      <div className="shrink-0 pt-1.5 pb-1 bg-inherit">
        {/* Suggestion Chips */}
        <div className="pb-2 overflow-x-auto no-scrollbar flex items-center gap-2">
          {quickPrompts.map((p, i) => (
            <button
              key={i}
              id={`quick-prompt-${i}`}
              onClick={() => sendMessage(p.label)}
              disabled={sending}
              className="shrink-0 text-xs px-3 py-1.5 rounded-full bg-white dark:bg-zinc-900 hover:bg-amber-50 dark:hover:bg-amber-950/40 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-amber-300 dark:hover:border-amber-800 transition flex items-center gap-1.5 shadow-2xs"
            >
              <span>{p.icon}</span>
              <span>{p.label}</span>
            </button>
          ))}
        </div>

        {/* Input Area */}
        <div className="relative">
          <form
            onSubmit={handleSend}
            className="flex items-end gap-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-2 shadow-sm focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-500/20 transition"
          >
            {/* Text Area */}
            <textarea
              ref={textareaRef}
              id="chat-user-input"
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder=""
              className="flex-1 max-h-32 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 resize-none outline-none py-2 px-2 text-right"
            />

            {/* Send Button */}
            <button
              type="submit"
              id="chat-send-btn"
              disabled={!input.trim() || sending}
              className="p-2.5 rounded-xl bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm transition flex items-center justify-center shrink-0"
            >
              <Send className="w-5 h-5 rotate-180" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
