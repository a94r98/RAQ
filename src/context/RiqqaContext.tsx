import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { User } from 'firebase/auth';
import {
  FullAppState,
  Message,
  MemoryItem,
  Domain,
  Field,
  RecordItem,
  GoalItem,
  UISchema,
  UIVersion,
  AuditLogItem,
  ConfirmationRequest,
} from '../types';
import { api } from '../services/api';
import { firebaseService } from '../services/firebase';

interface RiqqaContextType {
  state: FullAppState;
  loading: boolean;
  sending: boolean;
  activeTab: 'chat' | 'workspace' | 'memory' | 'design';
  setActiveTab: (tab: 'chat' | 'workspace' | 'memory' | 'design') => void;
  sendMessage: (text: string) => Promise<void>;
  confirmAction: (confirmationId: string, approved: boolean) => Promise<void>;
  saveMemoryItem: (category: any, content: string, importance?: any, sensitivity?: any) => Promise<void>;
  deleteMemoryItem: (id: string) => Promise<void>;
  createRecord: (domainId: string, data: Record<string, any>, tags?: string[]) => Promise<void>;
  updateRecord: (id: string, data: Record<string, any>) => Promise<void>;
  deleteRecord: (id: string) => Promise<void>;
  createGoal: (goal: any) => Promise<void>;
  updateGoal: (id: string, goal: any) => Promise<void>;
  updateUISchema: (schema: Partial<UISchema>) => Promise<void>;
  saveUIVersion: (name: string, note?: string) => Promise<void>;
  restoreUIVersion: (id: string) => Promise<void>;
  resetToZeroStart: () => Promise<void>;
  importBackup: (backup: FullAppState) => Promise<void>;
  refreshState: () => Promise<void>;
  // Auth & Cloud Sync
  user: User | null;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (email: string, pass: string, name?: string) => Promise<void>;
  logoutUser: () => Promise<void>;
  isCloudSyncing: boolean;
  // Voice
  isListening: boolean;
  startVoiceInput: () => void;
  stopVoiceInput: () => void;
  voiceTranscript: string;
  setVoiceTranscript: (t: string) => void;
  voiceError: string | null;
  speakingMessageId: string | null;
  speakText: (text: string, messageId: string) => void;
}

const RiqqaContext = createContext<RiqqaContextType | undefined>(undefined);

export const RiqqaProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<FullAppState>({
    messages: [],
    memory: [],
    understanding: {
      identity: { otherFacts: {} },
      preferences: {
        tone: 'دافئ وذكي ومحترم',
        dialect: 'عراقي طبيعي',
        communicationStyle: 'سلس وهادئ',
        responseLength: 'balanced',
        uiTheme: 'warm-light',
        other: {},
      },
      currentPriorities: [],
      longTermPriorities: [],
      challenges: [],
      strengths: [],
      interests: [],
      habits: [],
      routines: [],
      responsibilities: [],
      relationships: [],
      lifeAreas: [],
    },
    domains: [],
    fields: [],
    records: [],
    goals: [],
    uiSchema: {
      activeView: 'chat',
      theme: 'warm-light',
      layoutType: 'minimal',
      density: 'comfortable',
      fontSize: 'base',
      visibleDomainIds: [],
      domainOrder: [],
      widgetSettings: {},
    },
    uiVersions: [],
    auditLogs: [],
    pendingConfirmation: null,
  });

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [activeTab, setActiveTabState] = useState<'chat' | 'workspace' | 'memory' | 'design'>('chat');

  // Voice recognition state
  const [isListening, setIsListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [recognitionInstance, setRecognitionInstance] = useState<any>(null);

  // Sync state with backend & Firestore
  const refreshState = useCallback(async () => {
    setIsCloudSyncing(true);
    try {
      // 1. Try fetching from Firestore first if user is logged in
      const currentUid = firebaseService.getCurrentUserId();
      if (currentUid) {
        const firestoreData = await firebaseService.loadUserState(currentUid);
        if (firestoreData && firestoreData.messages && firestoreData.messages.length > 0) {
          setState(firestoreData);
          if (firestoreData.uiSchema?.activeView) {
            setActiveTabState(firestoreData.uiSchema.activeView);
          }
          // Also sync to server session
          api.syncState(firestoreData).catch(console.warn);
          return;
        }
      }

      // 2. Fetch from API endpoint (which reads disk/server state)
      const data = await api.getState();
      setState(data);
      if (data.uiSchema?.activeView) {
        setActiveTabState(data.uiSchema.activeView);
      }

      // 3. If Firestore didn't have data, migrate server state to Firestore now
      if (currentUid && data) {
        firebaseService.saveUserState(currentUid, data).catch(console.warn);
      }
    } catch (err) {
      console.error('Error loading Riqqa state:', err);
    } finally {
      setIsCloudSyncing(false);
      setLoading(false);
    }
  }, []);

  // Initialize Firebase Auth listener
  useEffect(() => {
    const unsubscribe = firebaseService.initAuth((currentUser) => {
      setUser(currentUser);
      refreshState();
    });
    return () => unsubscribe();
  }, [refreshState]);

  // Save to Firestore whenever state changes significantly
  const persistState = useCallback((newState: FullAppState) => {
    setState(newState);
    const uid = firebaseService.getCurrentUserId();
    if (uid) {
      firebaseService.saveUserState(uid, newState).catch(console.warn);
    }
  }, []);

  const loginWithGoogle = async () => {
    const loggedUser = await firebaseService.loginWithGoogle();
    setUser(loggedUser);
    await refreshState();
  };

  const loginWithEmail = async (email: string, pass: string) => {
    const loggedUser = await firebaseService.loginWithEmail(email, pass);
    setUser(loggedUser);
    await refreshState();
  };

  const registerWithEmail = async (email: string, pass: string, name?: string) => {
    const newUser = await firebaseService.registerWithEmail(email, pass, name);
    setUser(newUser);
    // Save current state to the new account's Firestore doc
    await firebaseService.saveUserState(newUser.uid, state);
    await refreshState();
  };

  const logoutUser = async () => {
    await firebaseService.logout();
    await refreshState();
  };

  const setActiveTab = (tab: 'chat' | 'workspace' | 'memory' | 'design') => {
    setActiveTabState(tab);
    // sync active tab in schema
    api.updateUISchema({ activeView: tab }).catch(console.error);
    const updated = {
      ...state,
      uiSchema: {
        ...state.uiSchema,
        activeView: tab,
      },
    };
    persistState(updated);
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || sending) return;
    setSending(true);

    // Optimistic user message
    const tempUserMsg: Message = {
      id: `msg_${Date.now()}_u`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    const optimisticState: FullAppState = {
      ...state,
      messages: [...state.messages, tempUserMsg],
    };
    setState(optimisticState);

    try {
      const result = await api.sendMessage(text, state.messages);
      persistState(result.state);
    } catch (err) {
      console.error('Error in sendMessage:', err);
      const errorMsg: Message = {
        id: `err_${Date.now()}`,
        role: 'assistant',
        content: 'عذرًا، حدث خطأ بسيط في الاتصال. كلي إياها مرة ثانية وأنا أسمعك.',
        timestamp: new Date().toISOString(),
      };
      const failedState = {
        ...state,
        messages: [...state.messages, tempUserMsg, errorMsg],
      };
      setState(failedState);
    } finally {
      setSending(false);
    }
  };

  const confirmAction = async (confirmationId: string, approved: boolean) => {
    try {
      const res = await api.confirmAction(confirmationId, approved);
      persistState(res.state);
    } catch (err) {
      console.error('Error confirming action:', err);
    }
  };

  const saveMemoryItem = async (
    category: any,
    content: string,
    importance: 'low' | 'medium' | 'high' = 'medium',
    sensitivity: 'normal' | 'sensitive' | 'confidential' = 'normal'
  ) => {
    await api.saveMemory({ category, content, importance, sensitivity });
    await refreshState();
  };

  const deleteMemoryItem = async (id: string) => {
    await api.deleteMemory(id);
    await refreshState();
  };

  const createRecord = async (domainId: string, data: Record<string, any>, tags: string[] = []) => {
    await api.createRecord(domainId, data, tags);
    await refreshState();
  };

  const updateRecord = async (id: string, data: Record<string, any>) => {
    await api.updateRecord(id, data);
    await refreshState();
  };

  const deleteRecord = async (id: string) => {
    await api.deleteRecord(id);
    await refreshState();
  };

  const createGoal = async (goal: any) => {
    await api.createGoal(goal);
    await refreshState();
  };

  const updateGoal = async (id: string, goal: any) => {
    await api.updateGoal(id, goal);
    await refreshState();
  };

  const updateUISchema = async (schema: Partial<UISchema>) => {
    const updatedState = {
      ...state,
      uiSchema: { ...state.uiSchema, ...schema },
    };
    persistState(updatedState);
    await api.updateUISchema(schema);
  };

  const saveUIVersion = async (name: string, note?: string) => {
    await api.saveUIVersion(name, note);
    await refreshState();
  };

  const restoreUIVersion = async (id: string) => {
    await api.restoreUIVersion(id);
    await refreshState();
  };

  const resetToZeroStart = async () => {
    const fresh = await api.resetZeroStart();
    persistState(fresh);
    setActiveTabState('chat');
  };

  const importBackup = async (backup: FullAppState) => {
    const updated = await api.importBackup(backup);
    persistState(updated);
  };

  // Voice recognition setup
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

  const startVoiceInput = () => {
    setVoiceError(null);
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceError('خاصية تحويل الصوت إلى نص غير مدعومة في هذا المتصفح. يمكنك الكتابة مباشرة.');
      console.warn('SpeechRecognition is not supported on this browser/environment.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      // Try Iraqi Arabic with standard Arabic fallbacks
      recognition.lang = 'ar-IQ';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceError(null);
      };

      recognition.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        if (currentTranscript.trim()) {
          setVoiceTranscript(currentTranscript);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          setVoiceError('يرجى السماح للتطبيق بالوصول إلى الميكروفون من إعدادات المتصفح.');
        } else if (event.error === 'no-speech') {
          // just idle
        } else if (event.error === 'language-not-supported') {
          // fallback to ar-SA or ar
          try {
            recognition.lang = 'ar-SA';
            recognition.start();
            return;
          } catch {}
        } else {
          setVoiceError(`تعذر تسجيل الصوت (${event.error}). يمكنك المحاولة مجددًا أو الكتابة.`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
      setRecognitionInstance(recognition);
    } catch (err: any) {
      console.error('Error starting speech recognition:', err);
      setVoiceError('تعذر تشغيل الميكروفون. يرجى التأكد من إعطاء الإذن.');
      setIsListening(false);
    }
  };

  const stopVoiceInput = () => {
    if (recognitionInstance) {
      try {
        recognitionInstance.stop();
      } catch {}
      setIsListening(false);
    }
  };

  // Text-To-Speech function for Riqqa's voice response
  const speakText = (text: string, messageId: string) => {
    if (!('speechSynthesis' in window)) {
      alert('متصفحك لا يدعم قراءة النصوص صوتياً.');
      return;
    }

    if (speakingMessageId === messageId) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
      return;
    }

    window.speechSynthesis.cancel(); // Stop any previous speech

    // Clean markdown/special characters from text for natural speech
    const cleanText = text
      .replace(/[*_~`#\[\]\(\)]/g, '')
      .replace(/https?:\/\/\S+/g, '')
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'ar-SA';
    utterance.rate = 0.95; // Natural gentle pace
    utterance.pitch = 1.05; // Slightly warm female-friendly pitch

    const voices = window.speechSynthesis.getVoices();
    const arabicVoice = voices.find((v) => v.lang.startsWith('ar') || v.name.toLowerCase().includes('arabic') || v.name.toLowerCase().includes('tarik') || v.name.toLowerCase().includes('maged') || v.name.toLowerCase().includes('laila') || v.name.toLowerCase().includes('salma'));
    if (arabicVoice) {
      utterance.voice = arabicVoice;
    }

    utterance.onstart = () => setSpeakingMessageId(messageId);
    utterance.onend = () => setSpeakingMessageId(null);
    utterance.onerror = () => setSpeakingMessageId(null);

    window.speechSynthesis.speak(utterance);
  };

  return (
    <RiqqaContext.Provider
      value={{
        state,
        loading,
        sending,
        activeTab,
        setActiveTab,
        sendMessage,
        confirmAction,
        saveMemoryItem,
        deleteMemoryItem,
        createRecord,
        updateRecord,
        deleteRecord,
        createGoal,
        updateGoal,
        updateUISchema,
        saveUIVersion,
        restoreUIVersion,
        resetToZeroStart,
        importBackup,
        refreshState,
        user,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        logoutUser,
        isCloudSyncing,
        isListening,
        startVoiceInput,
        stopVoiceInput,
        voiceTranscript,
        setVoiceTranscript,
        voiceError,
        speakingMessageId,
        speakText,
      }}
    >
      {children}
    </RiqqaContext.Provider>
  );
};

export const useRiqqa = () => {
  const context = useContext(RiqqaContext);
  if (!context) {
    throw new Error('useRiqqa must be used within a RiqqaProvider');
  }
  return context;
};
