import React, { useEffect } from 'react';
import { RiqqaProvider, useRiqqa } from './context/RiqqaContext';
import { Header } from './components/Header';
import { ChatView } from './components/ChatView';
import { DynamicWorkspace } from './components/DynamicWorkspace';
import { MemoryUnderstandingView } from './components/MemoryUnderstandingView';
import { DesignControlView } from './components/DesignControlView';
import { ConfirmationModal } from './components/ConfirmationModal';
import { Loader2 } from 'lucide-react';

const AppContent: React.FC = () => {
  const { state, loading, activeTab } = useRiqqa();

  const currentTheme = state.uiSchema?.theme || 'warm-light';
  const isDark = currentTheme === 'luxury-dark';

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] text-zinc-800">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-700 mx-auto animate-pulse">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
          <h2 className="text-lg font-bold">جاري تهيئة رِقّة...</h2>
          <p className="text-xs text-zinc-500">نظام حياتك الشخصي الذكي</p>
        </div>
      </div>
    );
  }

  return (
    <div
      id="riqqa-app-root"
      className={`min-h-screen theme-${currentTheme} transition-colors duration-300 ${
        isDark ? 'bg-[#121316] text-[#F4F4F6]' : 'bg-[#FAF8F5] text-[#2C2621]'
      }`}
    >
      <Header />

      <main className={`transition-all duration-300 ${activeTab === 'chat' ? 'overflow-hidden' : 'pb-20 md:pb-10'}`}>
        {activeTab === 'chat' && <ChatView />}
        {activeTab === 'workspace' && <DynamicWorkspace />}
        {activeTab === 'memory' && <MemoryUnderstandingView />}
        {activeTab === 'design' && <DesignControlView />}
      </main>

      <ConfirmationModal />
    </div>
  );
};

export default function App() {
  return (
    <RiqqaProvider>
      <AppContent />
    </RiqqaProvider>
  );
}
