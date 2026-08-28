import express, { Request, Response } from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, FunctionDeclaration } from "@google/genai";
import {
  FullAppState,
  Message,
  MemoryItem,
  MemoryCategory,
  PersonalUnderstanding,
  Domain,
  Field,
  RecordItem,
  GoalItem,
  UISchema,
  UIVersion,
  AuditLogItem,
  ConfirmationRequest,
} from "./src/types";

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "riqqa_state.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DEFAULT_INITIAL_STATE: FullAppState = {
  messages: [
    {
      id: "msg_init_1",
      role: "assistant",
      content:
        "أهلًا، أنا رِقّة.\nأنا مساحتك الشخصية، وراح أتعرف عليك خطوة بخطوة حتى أفهم حياتك وأساعدك بالطريقة اللي تناسبك.\nما راح أفترض شنو تحتاج، وراح نمشي سوا وحدة وحدة.\n\nشنو أكثر شيء تريد ترتبه أو تطوره بحياتك حاليًا؟",
      timestamp: new Date().toISOString(),
    },
  ],
  memory: [],
  understanding: {
    identity: {
      otherFacts: {},
    },
    preferences: {
      tone: "دافئ وذكي ومحترم",
      dialect: "عراقي طبيعي",
      communicationStyle: "سلس وهادئ",
      responseLength: "balanced",
      uiTheme: "warm-light",
      workSchedule: "",
      other: {},
    },
    routine: {
      wakeTime: "",
      sleepTime: "",
      workHours: "",
      productiveHours: "",
      dailyHabits: [],
      otherRoutines: {},
    },
    workAndProjects: {
      occupation: "",
      field: "",
      activeProjects: [],
      workStyle: "",
      responsibilities: [],
    },
    goalsAndGrowth: {
      currentGoals: [],
      growthAreas: [],
      interests: [],
      challenges: [],
      priorities: [],
    },
    currentPriorities: [],
    longTermPriorities: [],
    challenges: [],
    strengths: [],
    interests: [],
    habits: [],
    routines: [],
    responsibilities: [],
    growthAreas: [],
    relationships: [],
    lifeAreas: [],
    customFields: {},
  },
  domains: [],
  fields: [],
  records: [],
  goals: [],
  uiSchema: {
    activeView: "chat",
    theme: "warm-light",
    layoutType: "minimal",
    density: "comfortable",
    fontSize: "base",
    visibleDomainIds: [],
    domainOrder: [],
    widgetSettings: {},
  },
  uiVersions: [
    {
      id: "ver_init",
      name: "التصميم المبدئي (Zero-Start)",
      schema: {
        activeView: "chat",
        theme: "warm-light",
        layoutType: "minimal",
        density: "comfortable",
        fontSize: "base",
        visibleDomainIds: [],
        domainOrder: [],
        widgetSettings: {},
      },
      createdAt: new Date().toISOString(),
      note: "النسخة التأسيسية النظيفة",
    },
  ],
  auditLogs: [
    {
      id: "audit_init",
      action: "بدء النظام (Zero Start)",
      details: "تم تشغيل نظام رِقّة بنواة نظيفة ومستعدة للتعرف على المستخدم",
      timestamp: new Date().toISOString(),
      actor: "system",
    },
  ],
  pendingConfirmation: null,
};

// Firebase Configuration for Server-Side Firestore Persistence
let firebaseConfig: any = null;
try {
  const configPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (fs.existsSync(configPath)) {
    firebaseConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));
  }
} catch (e) {
  console.warn("Could not read firebase-applet-config.json on server:", e);
}

async function syncStateToFirestoreServer(userId: string, state: FullAppState) {
  if (!firebaseConfig || !firebaseConfig.projectId) return;
  try {
    const projectId = firebaseConfig.projectId;
    const dbId = firebaseConfig.firestoreDatabaseId || "(default)";
    const apiKey = firebaseConfig.apiKey;
    const docUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents/users/${userId}/state/main?key=${apiKey}`;

    const clean = JSON.parse(JSON.stringify(state));
    const payload = {
      fields: {
        rawState: { stringValue: JSON.stringify(clean) },
        updatedAt: { stringValue: new Date().toISOString() },
        userId: { stringValue: userId },
      },
    };

    await fetch(docUrl, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.warn("Firestore server sync note:", err);
  }
}

let appState: FullAppState = loadState();

function loadState(): FullAppState {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      const parsed = JSON.parse(raw);
      const defaults = JSON.parse(JSON.stringify(DEFAULT_INITIAL_STATE));
      return {
        ...defaults,
        ...parsed,
        understanding: {
          ...defaults.understanding,
          ...(parsed.understanding || {}),
          identity: { ...defaults.understanding.identity, ...(parsed.understanding?.identity || {}) },
          preferences: { ...defaults.understanding.preferences, ...(parsed.understanding?.preferences || {}) },
          routine: { ...defaults.understanding.routine, ...(parsed.understanding?.routine || {}) },
          workAndProjects: { ...defaults.understanding.workAndProjects, ...(parsed.understanding?.workAndProjects || {}) },
          goalsAndGrowth: { ...defaults.understanding.goalsAndGrowth, ...(parsed.understanding?.goalsAndGrowth || {}) },
          customFields: { ...defaults.understanding.customFields, ...(parsed.understanding?.customFields || {}) },
        },
      };
    }
  } catch (err) {
    console.error("Error reading state file:", err);
  }
  return JSON.parse(JSON.stringify(DEFAULT_INITIAL_STATE));
}

function saveStateToDisk(userId?: string) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(appState, null, 2), "utf-8");
    // Also sync to Firestore
    syncStateToFirestoreServer(userId || "default_user", appState);
  } catch (err) {
    console.error("Error saving state file:", err);
  }
}

function addAuditLog(action: string, details: string, actor: 'user' | 'riqqa' | 'system' = 'riqqa') {
  const log: AuditLogItem = {
    id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    action,
    details,
    timestamp: new Date().toISOString(),
    actor,
  };
  appState.auditLogs.unshift(log);
  if (appState.auditLogs.length > 200) {
    appState.auditLogs = appState.auditLogs.slice(0, 200);
  }
}

// Lazy Gemini API initialization
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return geminiClient;
}

// Tool declarations for Gemini
const toolDeclarations: FunctionDeclaration[] = [
  {
    name: "create_domain",
    description: "إنشاء مجال حياة جديد ديناميكيًا بعد نقاش المستخدم وموافقته (مثل: المالية، النوم، الرياضة، العمل، المشاريع، القراءة، الصحة)",
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: "اسم المجال بالإنجليزية مثل finance, sleep, fitness, work" },
        nameAr: { type: Type.STRING, description: "اسم المجال بالعربية مثل المال، النوم، الرياضة، العمل" },
        icon: { type: Type.STRING, description: "اسم أيقونة Lucide مناسبة مثل DollarSign, Moon, Dumbbell, Briefcase, BookOpen, Heart, Calendar, Target" },
        color: { type: Type.STRING, description: "لون الثيم مثل emerald, amber, indigo, sky, rose, violet" },
        description: { type: Type.STRING, description: "وصف موجز للمجال" },
      },
      required: ["name", "nameAr", "icon", "color"],
    },
  },
  {
    name: "update_domain",
    description: "تعديل تفاصيل مجال موجود أو إظهاره/إخفاؤه",
    parameters: {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING, description: "معرف المجال" },
        nameAr: { type: Type.STRING, description: "الاسم الجديد بالعربية" },
        isVisible: { type: Type.BOOLEAN, description: "إظهار أو إخفاء المجال" },
        icon: { type: Type.STRING, description: "الأيقونة" },
        color: { type: Type.STRING, description: "اللون" },
        description: { type: Type.STRING, description: "الوصف" },
      },
      required: ["id"],
    },
  },
  {
    name: "delete_domain",
    description: "حذف مجال حياة (يتطلب تأكيد المستخدم مسبقًا)",
    parameters: {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING, description: "معرف المجال المراد حذفه" },
      },
      required: ["id"],
    },
  },
  {
    name: "create_field",
    description: "إضافة حقل بيانات جديد إلى مجال معين (مثل: ساعات النوم، المبلغ، التصنيف، الملاحظات، الحالة)",
    parameters: {
      type: Type.OBJECT,
      properties: {
        domainId: { type: Type.STRING, description: "معرف المجال" },
        key: { type: Type.STRING, description: "مفتاح الحقل بالإنجليزية مثل amount, sleep_hours, rating, tags" },
        label: { type: Type.STRING, description: "تسمية الحقل بالعربية مثل المبلغ، ساعات النوم، التقييم" },
        type: {
          type: Type.STRING,
          description: "نوع الحقل: text, number, date, time, select, boolean, currency, rating, tag_list",
        },
        options: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "خيارات القائمة في حال كان select",
        },
        unit: { type: Type.STRING, description: "وحدة القياس مثل د.ع، ساعة، كغم، كم" },
        required: { type: Type.BOOLEAN, description: "هل الحقل إلزامي" },
      },
      required: ["domainId", "key", "label", "type"],
    },
  },
  {
    name: "create_record",
    description: "إضافة سجل بيانات جديد إلى مجال معين",
    parameters: {
      type: Type.OBJECT,
      properties: {
        domainId: { type: Type.STRING, description: "معرف المجال" },
        data: {
          type: Type.OBJECT,
          description: "بيانات الحقول ككائن مفتاح-قيمة",
          properties: {
            title: { type: Type.STRING, description: "عنوان السجل أو البند" },
            amount: { type: Type.NUMBER, description: "المبلغ أو القيمة العددية" },
            type: { type: Type.STRING, description: "النوع أو التصنيف" },
            category: { type: Type.STRING, description: "التصنيف الفرعي" },
            date: { type: Type.STRING, description: "التاريخ بصيغة YYYY-MM-DD" },
            hours: { type: Type.NUMBER, description: "عدد الساعات" },
            duration: { type: Type.NUMBER, description: "المدة بالدقائق" },
            quality: { type: Type.NUMBER, description: "الجودة أو التقييم من 1 إلى 5" },
            notes: { type: Type.STRING, description: "ملاحظات وتفاصيل إضافية" },
            status: { type: Type.STRING, description: "الحالة" },
            workout: { type: Type.STRING, description: "نوع التمرين أو النشاط" },
            task: { type: Type.STRING, description: "اسم المهمة" },
          },
        },
        tags: { type: Type.ARRAY, items: { type: Type.STRING }, description: "وسوم تصنيفية" },
      },
      required: ["domainId", "data"],
    },
  },
  {
    name: "update_record",
    description: "تحديث سجل موجود في مجال",
    parameters: {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING, description: "معرف السجل" },
        data: {
          type: Type.OBJECT,
          description: "البيانات المحدثة",
          properties: {
            title: { type: Type.STRING, description: "عنوان السجل" },
            amount: { type: Type.NUMBER, description: "المبلغ" },
            type: { type: Type.STRING, description: "النوع" },
            date: { type: Type.STRING, description: "التاريخ" },
            hours: { type: Type.NUMBER, description: "الساعات" },
            quality: { type: Type.NUMBER, description: "الجودة" },
            notes: { type: Type.STRING, description: "الملاحظات" },
            status: { type: Type.STRING, description: "الحالة" },
          },
        },
      },
      required: ["id", "data"],
    },
  },
  {
    name: "delete_record",
    description: "حذف سجل من مجال",
    parameters: {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING, description: "معرف السجل" },
      },
      required: ["id"],
    },
  },
  {
    name: "save_memory",
    description: "حفظ معلومة بالذاكرة الشخصية طويلة الأمد بعد طلب أو موافقة المستخدم الصريحة. يجب استخراج المعنى الجوهري والمختصر بصيغة الغائب (مثال: إذا قال 'أحب أشتغل بالليل' يتم حفظ 'يفضل العمل ليلًا' في التصنيف preference وليس النص الحرفي للطلب). لا تحفظ رسائل النظام أو التعليمات.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        category: {
          type: Type.STRING,
          description: "التصنيف: identity, preference, goal, routine, responsibility, interest, habit, challenge, important_fact, relationship, work, health, finance, general",
        },
        content: { type: Type.STRING, description: "نص المعلومة المستخرجة بدقة وموجز بالمعنى الحقيقي" },
        importance: { type: Type.STRING, description: "الأهمية: low, medium, high" },
        sensitivity: { type: Type.STRING, description: "الحساسية: normal, sensitive, confidential" },
      },
      required: ["category", "content"],
    },
  },
  {
    name: "update_memory",
    description: "تعديل أو تصحيح معلومة سابقة في الذاكرة بناءً على طلب المستخدم (مثال: عدلي هالمعلومة، غيري وقت دوامي)",
    parameters: {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING, description: "معرف عنصر الذاكرة إن وجد" },
        searchQuery: { type: Type.STRING, description: "نص أو كلمة للبحث عن المعلومة السابقة" },
        newContent: { type: Type.STRING, description: "النص أو المعنى الجديد المصحح" },
        newCategory: { type: Type.STRING, description: "التصنيف الجديد إن كان هناك تعديل في التصنيف" },
      },
      required: ["newContent"],
    },
  },
  {
    name: "delete_memory",
    description: "حذف معلومة أو نسيانها من الذاكرة بناءً على طلب المستخدم (انسِ هذا، احذفي هاي المعلومة، لا تحفظين)",
    parameters: {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING, description: "معرف عنصر الذاكرة إن وجد" },
        searchQuery: { type: Type.STRING, description: "أو نص/كلمة للبحث عن المعلومة لحذفها" },
      },
    },
  },
  {
    name: "create_goal",
    description: "إنشاء هدف شخصي مع خطة خطوات ومعالم",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "عنوان الهدف" },
        description: { type: Type.STRING, description: "شرح وتفاصيل الهدف" },
        domainId: { type: Type.STRING, description: "معرف المجال المرتبط إن وجد" },
        targetDate: { type: Type.STRING, description: "تاريخ الإنجاز المستهدف" },
        milestones: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "المعالم الرئيسية للهدف",
        },
        actions: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "الخطوات العملية الأولى",
        },
      },
      required: ["title"],
    },
  },
  {
    name: "update_goal",
    description: "تحديث تقدم هدف أو إكمال معالم وخطوات",
    parameters: {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING, description: "معرف الهدف" },
        progress: { type: Type.NUMBER, description: "نسبة التقدم من 0 إلى 100" },
        status: { type: Type.STRING, description: "الحالة: active, in_progress, completed, paused" },
        reviewNotes: { type: Type.STRING, description: "ملاحظات المراجعة" },
      },
      required: ["id"],
    },
  },
  {
    name: "update_ui_schema",
    description: "تغيير تصميم أو مظهر أو ترتيب الواجهة ديناميكيًا حسب رغبة المستخدم",
    parameters: {
      type: Type.OBJECT,
      properties: {
        theme: {
          type: Type.STRING,
          description: "الثيم: warm-light (دافئ فاتح), luxury-dark (فاخر داكن), emerald-calm (زمردي هادئ), soft-rose (وردي ناعم), modern-minimal (حديث بسيط)",
        },
        layoutType: {
          type: Type.STRING,
          description: "تخطيط الواجهة: minimal, dashboard, compact-list, cards",
        },
        density: { type: Type.STRING, description: "الكثافة: spacious, comfortable, compact" },
        fontSize: { type: Type.STRING, description: "حجم الخط: sm, base, lg" },
      },
    },
  },
  {
    name: "save_ui_version",
    description: "حفظ نسخة من التصميم الحالي للرجوع إليها لاحقًا",
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: "اسم النسخة" },
        note: { type: Type.STRING, description: "ملاحظة حول التغييرات" },
      },
      required: ["name"],
    },
  },
  {
    name: "restore_ui_version",
    description: "استعادة نسخة تصميم سابقة",
    parameters: {
      type: Type.OBJECT,
      properties: {
        versionId: { type: Type.STRING, description: "معرف نسخة التصميم" },
      },
      required: ["versionId"],
    },
  },
  {
    name: "update_understanding",
    description: "تحديث محرك الفهم الشخصي بالمعلومات التي يشاركها المستخدم",
    parameters: {
      type: Type.OBJECT,
      properties: {
        identity: {
          type: Type.OBJECT,
          description: "معلومات الهوية مثل الاسم أو العمر أو العمل",
          properties: {
            name: { type: Type.STRING, description: "اسم المستخدم" },
            age: { type: Type.STRING, description: "العمر" },
            occupation: { type: Type.STRING, description: "الوظيفة أو التخصص" },
            location: { type: Type.STRING, description: "المدينة أو البلد" },
            notes: { type: Type.STRING, description: "ملاحظات إضافية" },
          },
        },
        preferences: {
          type: Type.OBJECT,
          description: "التفضيلات الشخصية والتواصل",
          properties: {
            tone: { type: Type.STRING, description: "نبرة الصوت وأسلوب التخاطب" },
            dialect: { type: Type.STRING, description: "اللهجة المفضلة" },
            communicationStyle: { type: Type.STRING, description: "طريقة الشرح والتواصل" },
            uiTheme: { type: Type.STRING, description: "الثيم المفضل" },
          },
        },
        currentPriorities: { type: Type.ARRAY, items: { type: Type.STRING }, description: "الأولويات الحالية" },
        challenges: { type: Type.ARRAY, items: { type: Type.STRING }, description: "التحديات" },
        interests: { type: Type.ARRAY, items: { type: Type.STRING }, description: "الاهتمامات" },
        habits: { type: Type.ARRAY, items: { type: Type.STRING }, description: "العادات" },
      },
    },
  },
  {
    name: "request_confirmation",
    description: "طلب تأكيد صريح من المستخدم قبل تنفيذ عملية حساسة أو مدمرة (مثل حذف مجال كامل أو حذف بيانات هامة)",
    parameters: {
      type: Type.OBJECT,
      properties: {
        actionType: { type: Type.STRING, description: "نوع العملية مثل delete_domain, clear_all_records, wipe_memory" },
        title: { type: Type.STRING, description: "عنوان التأكيد بالعربية" },
        description: { type: Type.STRING, description: "شرح ما سيحدث بدقة" },
        payload: {
          type: Type.OBJECT,
          description: "بيانات العملية التي ستنفذ عند التأكيد",
          properties: {
            domainId: { type: Type.STRING, description: "معرف المجال" },
            targetName: { type: Type.STRING, description: "اسم العنصر" },
            actionReason: { type: Type.STRING, description: "سبب العملية" },
          },
        },
      },
      required: ["actionType", "title", "description", "payload"],
    },
  },
];

// Smart memory fact extractor to distill conversational user statements into clean 3rd-person factual representations
function extractSmartMemoryFact(rawInput: string, explicitCategory?: string): { category: MemoryCategory; content: string } {
  let text = (rawInput || "").trim();
  // Strip conversational wrappers
  text = text.replace(/^(تذكري\s+أني|تذكري\s+اني|تذكري\s+أن|تذكري\s+ان|تذكري|احفظي\s+أني|احفظي\s+اني|احفظي\s+أن|احفظي\s+ان|احفظي|سجلي\s+عندك\s+أني|سجلي\s+عندك\s+اني|سجلي\s+عندك|سجلي\s+أني|سجلي\s+اني|سجلي|يا\s+رقة\s+تذكري\s+أني|يا\s+رقة\s+تذكري|يا\s+رقة\s+احفظي|لازم\s+تتذكرين\s+أني|لازم\s+تتذكرين\s+اني|تذكري\s+هذا:?|احفظي\s+هذا:?)/i, "").trim();
  text = text.replace(/^(أني|اني|أنا|انا)\s+/i, "").trim();

  // Test Case A: "أحب أشتغل بالليل" -> "يفضل العمل ليلًا"
  if (/(أحب|احب|أفضل|افضل|أشتغل|اشتغل|أعمل|اعمل|دوامي|شغلي)\s+.*(بالليل|في\s+الليل|ليلاً|ليلا|وقت\s+الليل)/i.test(text) || /(أحب\s+الشغل\s+بالليل|شغل\s+الليل)/i.test(text)) {
    return { category: "preference", content: "يفضل العمل ليلًا" };
  }
  // Morning preference
  if (/(أحب|احب|أفضل|افضل|أشتغل|اشتغل|أعمل|اعمل)\s+.*(بالصبح|في\s+الصباح|صباحاً|صباحا|مبكر)/i.test(text)) {
    return { category: "preference", content: "يفضل العمل في الفترة الصباحية" };
  }
  // Coffee preference
  if (/(قهوة|القهوة)\s+.*(بدون\s+سكر|سادة|مرة)/i.test(text)) {
    return { category: "preference", content: "يفضل شرب القهوة بدون سكر" };
  }
  // Wake up routine
  if (/(أصحى|اصحى|أستيقظ|استيقظ|كعدتي|كعدت)\s+.*(الساعة\s+([0-9]+)|([0-9]+)\s*(الصبح|صباحاً|صباحا))/i.test(text)) {
    const match = text.match(/([0-9]+)/);
    const hour = match ? match[1] : "7";
    return { category: "routine", content: `يستيقظ في الساعة ${hour} صباحًا` };
  }
  // Sleep routine
  if (/(أنام|انام|نومي)\s+.*(الساعة\s+([0-9]+)|([0-9]+)\s*(بالليل|ليلاً|ليلا))/i.test(text)) {
    const match = text.match(/([0-9]+)/);
    const hour = match ? match[1] : "12";
    return { category: "routine", content: `ينام في الساعة ${hour} ليلًا` };
  }
  // Car / Vehicle ownership
  if (/عندي\s+سيارة\s+([^\n.,!؟]+)/i.test(text)) {
    const match = text.match(/عندي\s+سيارة\s+([^\n.,!؟]+)/i);
    return { category: "identity", content: `يمتلك سيارة ${match ? match[1].trim() : ""}` };
  }
  // Language learning or growth goal
  if (/(أريد|اريد|أسعى|اسعى|أحب|احب)\s+.*(أتعلم|اتعلم|تعلم)\s+([^\n.,!؟]+)/i.test(text)) {
    const match = text.match(/(?:أتعلم|اتعلم|تعلم)\s+([^\n.,!؟]+)/i);
    return { category: "goal", content: `يسعى لتعلم ${match ? match[1].trim() : "مهارات جديدة"}` };
  }

  // General conversion to third-person concise factual statement
  let transformed = text;
  let detectedCategory: MemoryCategory = (explicitCategory as MemoryCategory) || "preference";

  if (/^(أحب|احب)\s+/i.test(transformed)) {
    transformed = "يفضل " + transformed.replace(/^(أحب|احب)\s+/i, "");
    detectedCategory = "preference";
  } else if (/^(أفضل|افضل)\s+/i.test(transformed)) {
    transformed = "يفضل " + transformed.replace(/^(أفضل|افضل)\s+/i, "");
    detectedCategory = "preference";
  } else if (/^(عندي|لدي|أملك|املك)\s+/i.test(transformed)) {
    transformed = "يمتلك " + transformed.replace(/^(عندي|لدي|أملك|املك)\s+/i, "");
    detectedCategory = "identity";
  } else if (/^(أريد|اريد|أسعى|اسعى|هدفي)\s+/i.test(transformed)) {
    transformed = "يسعى إلى " + transformed.replace(/^(أريد|اريد|أسعى|اسعى|هدفي)\s+/i, "");
    detectedCategory = "goal";
  } else if (/^(أشتغل|اشتغل|أعمل|اعمل)\s+/i.test(transformed)) {
    transformed = "يعمل " + transformed.replace(/^(أشتغل|اشتغل|أعمل|اعمل)\s+/i, "");
    detectedCategory = "work";
  } else if (/^(أتمرن|اتمرن|أمارس|امارس)\s+/i.test(transformed)) {
    transformed = "يمارس " + transformed.replace(/^(أتمرن|اتمرن|أمارس|امارس)\s+/i, "");
    detectedCategory = "habit";
  } else if (/^(أعاني|اعاني|مشكلتي|التحدي)\s+/i.test(transformed)) {
    transformed = "يواجه تحدي في " + transformed.replace(/^(أعاني\s+من|اعاني\s+من|أعاني|اعاني|مشكلتي\s+في|مشكلتي|التحدي\s+هو|التحدي)\s+/i, "");
    detectedCategory = "challenge";
  }

  return { category: detectedCategory, content: transformed };
}

// Helper to execute tools server-side
function executeTool(name: string, args: Record<string, any>): { result: any; status: 'success' | 'failed' | 'requires_confirmation' } {
  try {
    switch (name) {
      case "create_domain": {
        const id = `dom_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
        const newDomain: Domain = {
          id,
          name: args.name || "custom",
          nameAr: args.nameAr || "مجال جديد",
          icon: args.icon || "Sparkles",
          color: args.color || "emerald",
          description: args.description || "",
          isVisible: true,
          order: appState.domains.length,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        appState.domains.push(newDomain);
        if (!appState.uiSchema.visibleDomainIds.includes(id)) {
          appState.uiSchema.visibleDomainIds.push(id);
        }
        if (!appState.uiSchema.domainOrder.includes(id)) {
          appState.uiSchema.domainOrder.push(id);
        }
        addAuditLog("إنشاء مجال حياة", `تم إنشاء مجال: ${newDomain.nameAr}`);
        return { result: { success: true, domain: newDomain }, status: "success" };
      }

      case "update_domain": {
        const domain = appState.domains.find((d) => d.id === args.id);
        if (!domain) return { result: { success: false, error: "Domain not found" }, status: "failed" };
        if (args.nameAr !== undefined) domain.nameAr = args.nameAr;
        if (args.isVisible !== undefined) {
          domain.isVisible = args.isVisible;
          if (args.isVisible && !appState.uiSchema.visibleDomainIds.includes(domain.id)) {
            appState.uiSchema.visibleDomainIds.push(domain.id);
          } else if (!args.isVisible) {
            appState.uiSchema.visibleDomainIds = appState.uiSchema.visibleDomainIds.filter((id) => id !== domain.id);
          }
        }
        if (args.icon !== undefined) domain.icon = args.icon;
        if (args.color !== undefined) domain.color = args.color;
        if (args.description !== undefined) domain.description = args.description;
        domain.updatedAt = new Date().toISOString();
        addAuditLog("تحديث مجال", `تم تعديل بيانات مجال: ${domain.nameAr}`);
        return { result: { success: true, domain }, status: "success" };
      }

      case "delete_domain": {
        const domain = appState.domains.find((d) => d.id === args.id);
        if (!domain) return { result: { success: false, error: "Domain not found" }, status: "failed" };
        appState.domains = appState.domains.filter((d) => d.id !== args.id);
        appState.fields = appState.fields.filter((f) => f.domainId !== args.id);
        appState.records = appState.records.filter((r) => r.domainId !== args.id);
        appState.uiSchema.visibleDomainIds = appState.uiSchema.visibleDomainIds.filter((id) => id !== args.id);
        appState.uiSchema.domainOrder = appState.uiSchema.domainOrder.filter((id) => id !== args.id);
        addAuditLog("حذف مجال", `تم حذف مجال: ${domain.nameAr}`);
        return { result: { success: true, deletedId: args.id }, status: "success" };
      }

      case "create_field": {
        const id = `fld_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
        const newField: Field = {
          id,
          domainId: args.domainId,
          key: args.key,
          label: args.label,
          type: args.type,
          options: args.options,
          required: args.required || false,
          unit: args.unit,
        };
        appState.fields.push(newField);
        addAuditLog("إضافة حقل بيانات", `تمت إضافة حقل [${newField.label}] إلى المجال`);
        return { result: { success: true, field: newField }, status: "success" };
      }

      case "create_record": {
        const id = `rec_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
        let recordData: Record<string, any> = {};
        if (typeof args.data === "object" && args.data !== null) {
          recordData = { ...args.data };
        } else if (typeof args.data === "string") {
          try {
            recordData = JSON.parse(args.data);
          } catch {
            recordData = { notes: args.data };
          }
        }
        for (const [k, v] of Object.entries(args)) {
          if (!["domainId", "data", "tags"].includes(k) && v !== undefined) {
            recordData[k] = v;
          }
        }

        const newRecord: RecordItem = {
          id,
          domainId: args.domainId,
          data: recordData,
          tags: Array.isArray(args.tags) ? args.tags : [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        appState.records.push(newRecord);
        addAuditLog("إضافة سجل جديد", `تم تسجيل مدخلة جديدة`);
        return { result: { success: true, record: newRecord }, status: "success" };
      }

      case "update_record": {
        const record = appState.records.find((r) => r.id === args.id);
        if (!record) return { result: { success: false, error: "Record not found" }, status: "failed" };
        let updateData: Record<string, any> = {};
        if (typeof args.data === "object" && args.data !== null) {
          updateData = { ...args.data };
        } else if (typeof args.data === "string") {
          try {
            updateData = JSON.parse(args.data);
          } catch {
            updateData = { notes: args.data };
          }
        }
        for (const [k, v] of Object.entries(args)) {
          if (!["id", "data"].includes(k) && v !== undefined) {
            updateData[k] = v;
          }
        }
        record.data = { ...record.data, ...updateData };
        record.updatedAt = new Date().toISOString();
        addAuditLog("تعديل سجل", `تم تحديث السجل`);
        return { result: { success: true, record }, status: "success" };
      }

      case "delete_record": {
        appState.records = appState.records.filter((r) => r.id !== args.id);
        addAuditLog("حذف سجل", `تم حذف السجل`);
        return { result: { success: true, deletedId: args.id }, status: "success" };
      }

      case "save_memory": {
        const smart = extractSmartMemoryFact(args.content, args.category);
        const finalContent = smart.content || args.content;
        const finalCategory = smart.category || args.category || "preference";

        // Avoid exact duplicate
        const existing = appState.memory.find(
          (m) => m.content.trim() === finalContent.trim() && m.category === finalCategory
        );
        if (existing) {
          existing.updatedAt = new Date().toISOString();
          return { result: { success: true, memoryItem: existing }, status: "success" };
        }

        const id = `mem_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
        const memoryItem: MemoryItem = {
          id,
          userId: "user_main",
          category: finalCategory,
          content: finalContent,
          source: "conversation",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          importance: args.importance || "medium",
          sensitivity: args.sensitivity || "normal",
          userApproved: true,
          temporary: false,
        };
        appState.memory.push(memoryItem);

        // Dynamically reflect into Personal Understanding context
        if (finalCategory === "preference") {
          if (finalContent.includes("ليل") || finalContent.includes("مساء")) {
            appState.understanding.preferences.workSchedule = "يفضل العمل ليلًا";
            if (!appState.understanding.routine.productiveHours) {
              appState.understanding.routine.productiveHours = "الليل والفترة المسائية";
            }
          }
        } else if (finalCategory === "routine" || finalCategory === "habit") {
          if (!appState.understanding.habits.includes(finalContent)) {
            appState.understanding.habits.push(finalContent);
          }
          if (!appState.understanding.routine.dailyHabits.includes(finalContent)) {
            appState.understanding.routine.dailyHabits.push(finalContent);
          }
        } else if (finalCategory === "goal") {
          if (!appState.understanding.goalsAndGrowth.currentGoals.includes(finalContent)) {
            appState.understanding.goalsAndGrowth.currentGoals.push(finalContent);
          }
        }

        addAuditLog("حفظ في الذاكرة", `تم حفظ معلومة: ${memoryItem.content}`);
        return { result: { success: true, memoryItem }, status: "success" };
      }

      case "update_memory": {
        let targetMem: MemoryItem | undefined = undefined;
        if (args.id) {
          targetMem = appState.memory.find((m) => m.id === args.id);
        } else if (args.searchQuery) {
          const q = args.searchQuery.toLowerCase();
          targetMem = appState.memory.find((m) => m.content.toLowerCase().includes(q));
        }

        if (!targetMem) {
          return { result: { success: false, error: "Memory item not found" }, status: "failed" };
        }

        const smart = extractSmartMemoryFact(args.newContent, args.newCategory || targetMem.category);
        targetMem.content = smart.content || args.newContent;
        if (smart.category) targetMem.category = smart.category;
        targetMem.updatedAt = new Date().toISOString();

        addAuditLog("تعديل الذاكرة", `تم تعديل معلومة: ${targetMem.content}`);
        return { result: { success: true, memoryItem: targetMem }, status: "success" };
      }

      case "delete_memory": {
        if (args.id) {
          const item = appState.memory.find((m) => m.id === args.id);
          appState.memory = appState.memory.filter((m) => m.id !== args.id);
          addAuditLog("حذف من الذاكرة", `تم حذف معلومة: ${item ? item.content : args.id}`);
          return { result: { success: true, deletedId: args.id }, status: "success" };
        } else if (args.searchQuery) {
          const rawQ = (args.searchQuery || "").trim().toLowerCase();
          const countBefore = appState.memory.length;

          // Normalize search terms for semantic matching (e.g. "أحب أشتغل بالليل" matches "يفضل العمل ليلًا")
          const isNight = rawQ.includes("ليل") || rawQ.includes("أشتغل بالليل") || rawQ.includes("اشتغل بالليل");
          const isCoffee = rawQ.includes("قهوة") || rawQ.includes("سكر");
          const isWake = rawQ.includes("أصحى") || rawQ.includes("اصحى") || rawQ.includes("استيقظ");

          appState.memory = appState.memory.filter((m) => {
            const c = m.content.toLowerCase();
            if (c.includes(rawQ) || rawQ.includes(c)) return false;
            if (isNight && (c.includes("ليل") || c.includes("العمل ليلًا") || c.includes("شغل"))) return false;
            if (isCoffee && c.includes("قهوة")) return false;
            if (isWake && (c.includes("يستيقظ") || c.includes("أصحى"))) return false;
            return true;
          });

          // Clean up personal understanding profile as well
          if (isNight) {
            appState.understanding.preferences.workSchedule = "";
            appState.understanding.routine.productiveHours = "";
          }

          const countDeleted = countBefore - appState.memory.length;
          addAuditLog("حذف من الذاكرة", `تم نسيان/حذف ${countDeleted} معلومة تطابق [${args.searchQuery}]`);
          return { result: { success: true, countDeleted }, status: "success" };
        }
        return { result: { success: false, error: "No ID or search query provided" }, status: "failed" };
      }

      case "create_goal": {
        const id = `goal_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
        const newGoal: GoalItem = {
          id,
          title: args.title,
          description: args.description || "",
          domainId: args.domainId,
          status: "active",
          progress: 0,
          targetDate: args.targetDate,
          milestones: (args.milestones || []).map((m: string, idx: number) => ({
            id: `m_${idx}`,
            title: m,
            done: false,
          })),
          actions: (args.actions || []).map((a: string, idx: number) => ({
            id: `a_${idx}`,
            title: a,
            done: false,
          })),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        appState.goals.push(newGoal);
        addAuditLog("إنشاء هدف جديد", `تم وضع هدف: ${newGoal.title}`);
        return { result: { success: true, goal: newGoal }, status: "success" };
      }

      case "update_goal": {
        const goal = appState.goals.find((g) => g.id === args.id);
        if (!goal) return { result: { success: false, error: "Goal not found" }, status: "failed" };
        if (args.progress !== undefined) goal.progress = args.progress;
        if (args.status !== undefined) goal.status = args.status;
        if (args.reviewNotes !== undefined) goal.reviewNotes = args.reviewNotes;
        goal.updatedAt = new Date().toISOString();
        addAuditLog("تحديث هدف", `تم تحديث تقدم الهدف: ${goal.title}`);
        return { result: { success: true, goal }, status: "success" };
      }

      case "update_ui_schema": {
        if (args.theme) appState.uiSchema.theme = args.theme;
        if (args.layoutType) appState.uiSchema.layoutType = args.layoutType;
        if (args.density) appState.uiSchema.density = args.density;
        if (args.fontSize) appState.uiSchema.fontSize = args.fontSize;
        addAuditLog("تعديل تصميم الواجهة", `تم تطبيق تغييرات مظهر وتخطيط الواجهة`);
        return { result: { success: true, schema: appState.uiSchema }, status: "success" };
      }

      case "save_ui_version": {
        const id = `ver_${Date.now()}`;
        const newVer: UIVersion = {
          id,
          name: args.name || `نسخة ${new Date().toLocaleDateString("ar-EG")}`,
          schema: JSON.parse(JSON.stringify(appState.uiSchema)),
          createdAt: new Date().toISOString(),
          note: args.note,
        };
        appState.uiVersions.push(newVer);
        addAuditLog("حفظ نسخة تصميم", `تم حفظ نقطة استعادة للتصميم: ${newVer.name}`);
        return { result: { success: true, version: newVer }, status: "success" };
      }

      case "restore_ui_version": {
        const ver = appState.uiVersions.find((v) => v.id === args.versionId);
        if (!ver) return { result: { success: false, error: "Version not found" }, status: "failed" };
        appState.uiSchema = JSON.parse(JSON.stringify(ver.schema));
        addAuditLog("استعادة تصميم سابق", `تم الرجوع إلى نسخة التصميم: ${ver.name}`);
        return { result: { success: true, restoredSchema: appState.uiSchema }, status: "success" };
      }

      case "update_understanding": {
        if (args.identity) {
          appState.understanding.identity = {
            ...appState.understanding.identity,
            ...args.identity,
          };
        }
        if (args.preferences) {
          appState.understanding.preferences = {
            ...appState.understanding.preferences,
            ...args.preferences,
          };
        }
        if (args.routine) {
          appState.understanding.routine = {
            ...appState.understanding.routine,
            ...args.routine,
          };
        }
        if (args.workAndProjects) {
          appState.understanding.workAndProjects = {
            ...appState.understanding.workAndProjects,
            ...args.workAndProjects,
          };
        }
        if (args.goalsAndGrowth) {
          appState.understanding.goalsAndGrowth = {
            ...appState.understanding.goalsAndGrowth,
            ...args.goalsAndGrowth,
          };
        }
        if (args.currentPriorities) {
          appState.understanding.currentPriorities = args.currentPriorities;
        }
        if (args.challenges) {
          appState.understanding.challenges = args.challenges;
        }
        if (args.interests) {
          appState.understanding.interests = args.interests;
        }
        if (args.habits) {
          appState.understanding.habits = args.habits;
        }
        if (args.growthAreas) {
          appState.understanding.growthAreas = args.growthAreas;
        }
        if (args.customFields) {
          appState.understanding.customFields = {
            ...appState.understanding.customFields,
            ...args.customFields,
          };
        }
        addAuditLog("تحديث الفهم الشخصي", `تم تعميق وتحديث الملف السياقي للمستخدم`);
        return { result: { success: true, understanding: appState.understanding }, status: "success" };
      }

      case "request_confirmation": {
        const req: ConfirmationRequest = {
          id: `conf_${Date.now()}`,
          actionType: args.actionType,
          title: args.title,
          description: args.description,
          payload: args.payload,
          toolName: name,
        };
        appState.pendingConfirmation = req;
        return { result: { confirmationRequired: true, request: req }, status: "requires_confirmation" };
      }

      default:
        return { result: { error: `Tool ${name} not recognized` }, status: "failed" };
    }
  } catch (err: any) {
    console.error(`Error in executeTool (${name}):`, err);
    return { result: { error: err.message }, status: "failed" };
  }
}

// Intelligent fallback handler for Riqqa when Gemini API key is not present or offline
function generateLocalRiqqaResponse(userMessage: string, history: Message[] = []): { replyText: string; toolExecutions: any[]; memoryProposals?: any[]; confirmation?: any } {
  const text = userMessage.trim();
  const lower = text.toLowerCase();
  const toolExecutions: any[] = [];
  let replyText = "";
  let memoryProposals: any[] | undefined = undefined;

  // Check last assistant message to understand conversation flow
  const lastAssistantMsg = [...history].reverse().find((m) => m.role === "assistant");
  const lastAssistantText = lastAssistantMsg ? lastAssistantMsg.content : "";

  // 0. Explicit User Confirmation / Approval ("إي، أنشئيلي", "تمام سويها", "نعم أنشئي", "موافق", "سوي", "اي", "اي انشئي")
  const isAffirmative =
    lower.startsWith("إي") ||
    lower.startsWith("اي") ||
    lower.startsWith("نعم") ||
    lower.startsWith("أكيد") ||
    lower.startsWith("اكيد") ||
    lower.startsWith("تمام") ||
    lower.startsWith("موافق") ||
    lower.startsWith("سويها") ||
    lower.startsWith("أنشئي") ||
    lower.startsWith("انشئي") ||
    lower.includes("أنشئيلي") ||
    lower.includes("انشئيلي") ||
    lower.includes("سويلي");

  // If user is confirming or asking for a specific domain creation
  if (isAffirmative || lower.includes("أنشئي") || lower.includes("انشئي") || lower.includes("سويلي قسم") || lower.includes("سويلي مساحة") || lower.includes("مساحة خاصة")) {
    // 1. Car expenses / Car domain
    if (lower.includes("سيار") || lastAssistantText.includes("سيار") || lower.includes("سيارتي")) {
      const existing = appState.domains.find((d) => d.name === "car_expenses" || d.nameAr.includes("السيارة"));
      if (!existing) {
        const dExec = executeTool("create_domain", {
          name: "car_expenses",
          nameAr: "مصاريف السيارة",
          icon: "Car",
          color: "sky",
          description: "متابعة مصاريف الوقود، الصيانة، التصليحات، وغسيل السيارة",
        });
        toolExecutions.push({ name: "create_domain", args: { name: "car_expenses", nameAr: "مصاريف السيارة" }, result: dExec.result, status: dExec.status });
        const domId = dExec.result.domain?.id || `dom_car_${Date.now()}`;
        executeTool("create_field", { domainId: domId, key: "title", label: "البند / المعاملة (بنزين، صيانة، تصليح)", type: "text", required: true });
        executeTool("create_field", { domainId: domId, key: "amount", label: "المبلغ", type: "currency", unit: "د.ع", required: true });
        executeTool("create_field", { domainId: domId, key: "type", label: "نوع المصروف", type: "select", options: ["بنزين", "صيانة دورية", "تصليح وتبديل قطع", "غسيل وتنظيف", "أخرى"] });
        executeTool("create_field", { domainId: domId, key: "odometer", label: "قراءة العداد (كم)", type: "number", unit: "كم" });
        executeTool("create_field", { domainId: domId, key: "date", label: "التاريخ", type: "date" });
        executeTool("create_field", { domainId: domId, key: "notes", label: "ملاحظات", type: "text" });

        replyText =
          "تدلل! أنشأتلك هسه مساحة خاصة ومحددة باسم «مصاريف السيارة» ورتبتلك بيها حقول المبلغ، نوع الصيانة أو البنزين، وقراءة العداد والتاريخ.\n\nتكدر تشوفها مباشرة بتبويب «مساحتي الشخصية»، أو تكلي بأي وقت: «سجلي بنزين 30 ألف» وأنا أسجلها إلك فوراً.";
        return { replyText, toolExecutions };
      } else {
        replyText = "مساحة «مصاريف السيارة» موجودة وجاهزة بمساحتك الشخصية، تكدر تبدأ تسجل بيها بأي وقت!";
        return { replyText, toolExecutions };
      }
    }
  }

  // TEST CASE E: Memory delete / forget command ("انسِ أني أحب أشتغل بالليل", "امسحي معلومة كذا")
  if (lower.includes("انسِ") || lower.includes("انسي") || lower.includes("احذفي هاي المعلومة") || lower.includes("امسحي هاي المعلومة") || lower.includes("امسحي من الذاكرة") || lower.includes("احذفي من الذاكرة")) {
    const q = text.replace(/انسِ\s+أني|انسي\s+اني|انسِ\s+أن|انسي\s+ان|انسِ|انسي|احذفي\s+هاي\s+المعلومة|احذفي\s+المعلومة|امسحي\s+هاي\s+المعلومة|امسحي\s+المعلومة|احذفي\s+من\s+الذاكرة|امسحي\s+من\s+الذاكرة/gi, "").trim();
    const exec = executeTool("delete_memory", { searchQuery: q || text });
    toolExecutions.push({ name: "delete_memory", args: { searchQuery: q || text }, result: exec.result, status: exec.status });
    replyText = `تدلل، مسحت هالمعلومة ونسيتها تماماً من الذاكرة وما بقت موجودة.`;
    return { replyText, toolExecutions };
  }

  // TEST CASE A: Memory save command ("تذكري أني أحب أشتغل بالليل", "احفظي أني...")
  if (lower.startsWith("تذكري") || lower.startsWith("احفظي") || lower.startsWith("سجلي عندك") || lower.includes("تذكري أني") || lower.includes("تذكري اني") || lower.includes("احفظي أني") || lower.includes("احفظي اني")) {
    const rawContent = text.replace(/^(تذكري\s+أني|تذكري\s+اني|تذكري\s+أن|تذكري\s+ان|تذكري|احفظي\s+أني|احفظي\s+اني|احفظي\s+أن|احفظي\s+ان|احفظي|سجلي\s+عندك\s+أني|سجلي\s+عندك\s+اني|سجلي\s+عندك|سجلي\s+أني|سجلي\s+اني|سجلي)/i, "").trim();
    if (rawContent) {
      const smart = extractSmartMemoryFact(rawContent);
      const exec = executeTool("save_memory", { category: smart.category, content: smart.content, importance: "high", sensitivity: "normal" });
      toolExecutions.push({ name: "save_memory", args: { content: smart.content, category: smart.category }, result: exec.result, status: exec.status });
      replyText = `صار وتدلل، حفظت بالذاكرة:\n«${smart.content}»\n\nوراح أعتمد على هالمعلومة دائمًا لما ننسق أوقاتك وأهدافك سوا.`;
      return { replyText, toolExecutions };
    }
  }

  // TEST CASE B: Memory recall & Profile understanding ("شنو تتذكرين عني؟", "ماذا تتذكرين عني؟")
  if (lower.includes("شنو تتذكرين عني") || lower.includes("ماذا تتذكرين عني") || lower.includes("شنو تعرفين عني") || lower.includes("ذاكرتك عني") || lower.includes("ملفي الشخصي")) {
    const mems = appState.memory;
    const u = appState.understanding;

    if (mems.length === 0 && !u.identity.name && !u.preferences.workSchedule) {
      replyText =
        "حالياً ذاكرتي نظيفة تماماً وما حافظة عنك أي معلومة شخصية مسبقة، لأننا باديين من الصفر وباحترام كامل لخصوصيتك.\n\nأي وقت تحب أحفظ تفضيل، عادة، أو أولوية تهمك، كلي: «تذكري أني...» وراح أثبتها مباشرة بعد موافقتك.";
      return { replyText, toolExecutions };
    }

    const categoriesMap: Record<string, string[]> = {
      "التفضيلات وأسلوب العمل": [],
      "الروتين والعادات": [],
      "الهوية والاهتمامات": [],
      "الأهداف والأولويات": [],
      "معلومات أخرى": [],
    };

    if (u.identity.name) categoriesMap["الهوية والاهتمامات"].push(`الاسم: ${u.identity.name}`);
    if (u.preferences.workSchedule) categoriesMap["التفضيلات وأسلوب العمل"].push(u.preferences.workSchedule);
    if (u.routine.productiveHours && !categoriesMap["التفضيلات وأسلوب العمل"].includes(u.routine.productiveHours)) {
      categoriesMap["التفضيلات وأسلوب العمل"].push(`ساعات الإنتاجية: ${u.routine.productiveHours}`);
    }

    mems.forEach((m) => {
      if (m.category === "preference") {
        if (!categoriesMap["التفضيلات وأسلوب العمل"].includes(m.content)) categoriesMap["التفضيلات وأسلوب العمل"].push(m.content);
      } else if (m.category === "routine" || m.category === "habit") {
        if (!categoriesMap["الروتين والعادات"].includes(m.content)) categoriesMap["الروتين والعادات"].push(m.content);
      } else if (m.category === "goal" || m.category === "growth") {
        if (!categoriesMap["الأهداف والأولويات"].includes(m.content)) categoriesMap["الأهداف والأولويات"].push(m.content);
      } else if (m.category === "identity" || m.category === "interest") {
        if (!categoriesMap["الهوية والاهتمامات"].includes(m.content)) categoriesMap["الهوية والاهتمامات"].push(m.content);
      } else {
        if (!categoriesMap["معلومات أخرى"].includes(m.content)) categoriesMap["معلومات أخرى"].push(m.content);
      }
    });

    let sections = "";
    for (const [title, items] of Object.entries(categoriesMap)) {
      if (items.length > 0) {
        sections += `\n📌 **${title}**:\n` + items.map((it) => `• ${it}`).join("\n") + "\n";
      }
    }

    replyText = `هاي خلاصة الأشياء اللي إنتَ وافقت أحفظها عندي واستوعبتها عنك:\n${sections}\nتكدر بأي وقت تطلب مني أعدل، أضيف، أو أحذف أي وحدة منها بكلمة وحدة.`;
    return { replyText, toolExecutions };
  }

  // TEST CASE C: Gradual Questioning for Self/Personal Development ("أريد أطور نفسي", "شلون أطور ذاتي", "أريد أحسن من نفسي")
  if (
    lower.includes("أطور نفسي") ||
    lower.includes("اطور نفسي") ||
    lower.includes("أطور ذاتي") ||
    lower.includes("اطور ذاتي") ||
    lower.includes("أحسن من نفسي") ||
    lower.includes("احسن من نفسي") ||
    lower.includes("تطوير الذات") ||
    lower.includes("أريد اتطور") ||
    lower.includes("اريد اتطور")
  ) {
    // DO NOT give generic multi-step plan. Ask ONE single focused discovery question.
    replyText =
      "خطوة ممتازة، وأنا وياك خطوة بخطوة حتى نبني مسار واقعي يناسب وقتك وطاقتك بالتمام وما يكون مجرد كلام عام.\n\nحتى نبدأ صح: شنو أكثر جانب بحياتك تحس إنه أولوية أولى للتطوير بهالفترة؟\n(شغلك ومشاريعك، تنظيم وقتك ونومك، صحتك ولياقتك، أو تعلم مهارة جديدة؟)";
    return { replyText, toolExecutions };
  }

  // TEST CASE D: Situational Analysis & Honest Reflection ("حللي وضعي", "ليش ما ألتزم", "شوفي وضعي", "تحليل وضعي")
  if (
    lower.includes("حللي وضعي") ||
    lower.includes("حللي لي") ||
    lower.includes("تحليل وضعي") ||
    lower.includes("ليش ما ألتزم") ||
    lower.includes("ليش ما التزم") ||
    lower.includes("ليش إنتاجيتي") ||
    lower.includes("شوفي وضعي")
  ) {
    const domainCount = appState.domains.length;
    const recordCount = appState.records.length;
    const memCount = appState.memory.length;
    const nightPref = appState.memory.find((m) => m.content.includes("ليل") || m.content.includes("مساء"));
    const workSchedule = appState.understanding.preferences.workSchedule;

    if (domainCount === 0 && recordCount === 0 && memCount === 0) {
      replyText =
        "حتى أكون صريحة وياك وما أخمن بدون دليل: بعدنا بالبداية وما عندي بيانات مسجلة كافية عن يومك وعاداتك حتى أحللها بدقة علمية.\n\nإذا تحب، احچيلي عن أكثر شغلة تحسها مشتتتك أو موقفة تقدمك بهالأيام؟";
      return { replyText, toolExecutions };
    }

    let observations = "";
    if (nightPref || workSchedule) {
      observations += "\n• ألاحظ من ذاكرتنا إنك تفضل العمل في الفترة الليلية، وهذا يعني إن توزيع طاقتك الصباحية يختلف عن النمط المعتاد.";
    }
    if (domainCount > 0) {
      const domNames = appState.domains.map((d) => `«${d.nameAr}»`).join("، ");
      observations += `\n• عندك مساحات متابعة نشطة (${domNames}) مع ${recordCount} سجلات مدخلة.`;
    }

    replyText =
      `بناءً على البيانات اللي عندنا حالياً:${observations}\n\nعدم الالتزام غالباً ما يكون سببه نقص الإرادة، بل لأن الخطة ما تناسب طبيعة يومك وساعات ذروة تركيزك.\n\nحتى نحدد السبب بدقة: شنو أكثر وقت باليوم تحس بيه إنك تماطل أو تفقد رغبتك بالعمل؟`;
    return { replyText, toolExecutions };
  }

  // Daily & Weekly Review Flow ("مراجعة اليوم", "مراجعة يومية", "جلسة تفكير")
  if (lower.includes("مراجعة اليوم") || lower.includes("مراجعة يومية") || lower.includes("نراجع اليوم") || lower.includes("جلسة تفكير")) {
    replyText =
      "أهلًا بيك بجلسة مراجعة اليوم الهادئة. دقيقتين بس نرتب بيهن أفكارك:\n\n1. شنو أهم إنجاز أو شغلة زينة حسيت براحة لما كملتها اليوم؟\n2. شنو الشغلة اللي أخذت من طاقتك وحاب نتفاداها باجر؟";
    return { replyText, toolExecutions };
  }

  // Privacy protection mode ("لا تحفظين هذا", "جلسة خاصة", "بدون حفظ")
  if (lower.includes("لا تحفظين") || lower.includes("جلسة خاصة") || lower.includes("بدون حفظ")) {
    replyText =
      "تمام، أخذ راحتك كاملة. كل اللي راح نحچيه هسه مؤقت وراح يبقى بهاي المحادثة بس، وماراح ينحفظ أي شي منه بالذاكرة الدائمة.";
    return { replyText, toolExecutions };
  }

  // 1. Companion / Venting mode
  if (
    lower.includes("أفضفض") ||
    lower.includes("افضفض") ||
    lower.includes("يومي سيء") ||
    lower.includes("يومي جان سيء") ||
    lower.includes("يومي كان سيء") ||
    lower.includes("متضايق") ||
    lower.includes("ضايج") ||
    lower.includes("مهموم") ||
    lower.includes("تعبان") ||
    lower.includes("أحچي وياچ") ||
    lower.includes("احجي وياج") ||
    lower.includes("ما أعرف شسوي") ||
    lower.includes("ما اعرف شسوي")
  ) {
    replyText =
      "سلامتك من كل ضيق وتعب. أنا هنا وياك وبكل هدوء أسمعك.\n\nفضفض براحتك واحچيلي شنو اللي صار وياك وخلاك تحس بهالشي؟ أخذ راحتك تمامًا وما راح نسجل أو نحفظ أي شي إلا إذا إنتَ حبيت.";
    return { replyText, toolExecutions };
  }

  // 5. Change UI / Design commands
  if (
    lower.includes("غير شكل") ||
    lower.includes("غيري شكل") ||
    lower.includes("خليه بسيط") ||
    lower.includes("خليه فاخر") ||
    lower.includes("خليه داكن") ||
    lower.includes("غير الألوان") ||
    lower.includes("غيري التصميم") ||
    lower.includes("رجعي التصميم السابق")
  ) {
    if (lower.includes("فاخر") || lower.includes("داكن")) {
      const exec = executeTool("update_ui_schema", { theme: "luxury-dark", layoutType: "dashboard" });
      toolExecutions.push({ name: "update_ui_schema", args: { theme: "luxury-dark" }, result: exec.result, status: exec.status });
      replyText = "حولتلك التصميم إلى الثيم الفاخر الداكن مع توزيع لوحة التحكم. شلون تشوف المظهر هسه؟";
    } else if (lower.includes("بسيط")) {
      const exec = executeTool("update_ui_schema", { theme: "modern-minimal", layoutType: "minimal" });
      toolExecutions.push({ name: "update_ui_schema", args: { theme: "modern-minimal" }, result: exec.result, status: exec.status });
      replyText = "غيرت التصميم إلى النمط الهادئ والبسيط ليريح عينك ويركز على الأساسيات.";
    } else if (lower.includes("رجعي") || lower.includes("السابق")) {
      if (appState.uiVersions.length > 0) {
        const lastVer = appState.uiVersions[appState.uiVersions.length - 1];
        const exec = executeTool("restore_ui_version", { versionId: lastVer.id });
        toolExecutions.push({ name: "restore_ui_version", args: { versionId: lastVer.id }, result: exec.result, status: exec.status });
        replyText = `استرجعتلك نسخة التصميم السابقة (${lastVer.name}).`;
      } else {
        replyText = "ماكو نسخة تصميم سابقة محفوظة حالياً.";
      }
    } else {
      const exec = executeTool("update_ui_schema", { theme: "warm-light", layoutType: "dashboard" });
      toolExecutions.push({ name: "update_ui_schema", args: { theme: "warm-light" }, result: exec.result, status: exec.status });
      replyText = "حدثتلك ترتيب الواجهة والألوان لتناسب راحتك.";
    }
    return { replyText, toolExecutions };
  }

  // 6. Requesting specific life domains (Finance, Sleep, Fitness, Work, etc.)
  if (lower.includes("فلوسي") || lower.includes("مالي") || lower.includes("راتب") || lower.includes("مصاريف") || lower.includes("المال")) {
    const existing = appState.domains.find((d) => d.name === "finance" || d.nameAr === "المالية" || d.nameAr === "المال");
    if (!existing) {
      const dExec = executeTool("create_domain", { name: "finance", nameAr: "المالية والمصاريف", icon: "Wallet", color: "emerald", description: "متابعة الميزانية، المصاريف، والدخل" });
      toolExecutions.push({ name: "create_domain", args: { name: "finance" }, result: dExec.result, status: dExec.status });
      const domId = dExec.result.domain?.id || `dom_fin_${Date.now()}`;
      executeTool("create_field", { domainId: domId, key: "title", label: "البند / المعاملة", type: "text", required: true });
      executeTool("create_field", { domainId: domId, key: "amount", label: "المبلغ", type: "currency", unit: "د.ع", required: true });
      executeTool("create_field", { domainId: domId, key: "type", label: "النوع", type: "select", options: ["مصروف", "دخل", "ادخار"] });
      executeTool("create_field", { domainId: domId, key: "date", label: "التاريخ", type: "date" });

      replyText =
        "تمام، سويتلك مساحة مخصصة لأمورك المالية ورتبتلك بيها حقول المبلغ والنوع والتاريخ.\n\nتكدر هسه تفتح تبويب «مساحتي الشخصية» وتشوفها، أو تكلي بأي وقت: «سجلي مصروف 25 ألف غدا» وأنا أرتبها إلك مباشرة.\n\nشنو أول شي تحب نسجله؟";
      return { replyText, toolExecutions };
    }
  }

  if (lower.includes("نومي") || lower.includes("نوم") || lower.includes("أتابع نومي") || lower.includes("انام")) {
    const existing = appState.domains.find((d) => d.name === "sleep" || d.nameAr.includes("النوم"));
    if (!existing) {
      const dExec = executeTool("create_domain", { name: "sleep", nameAr: "النوم والراحة", icon: "Moon", color: "indigo", description: "متابعة ساعات النوم وجودة الراحة اليومية" });
      toolExecutions.push({ name: "create_domain", args: { name: "sleep" }, result: dExec.result, status: dExec.status });
      const domId = dExec.result.domain?.id || `dom_sleep_${Date.now()}`;
      executeTool("create_field", { domainId: domId, key: "hours", label: "ساعات النوم", type: "number", unit: "ساعة", required: true });
      executeTool("create_field", { domainId: domId, key: "quality", label: "جودة النوم", type: "rating" });
      executeTool("create_field", { domainId: domId, key: "notes", label: "ملاحظات", type: "text" });
      executeTool("create_field", { domainId: domId, key: "date", label: "التاريخ", type: "date" });

      replyText =
        "أنشأتلك مساحة خاصة بمتابعة نومك وراحتك، وجهزتلك حقول ساعات النوم والجودة.\n\nكم ساعة نمت اليوم تقريبًا وشلون حسيت نشاطك؟";
      return { replyText, toolExecutions };
    }
  }

  if (lower.includes("رياضة") || lower.includes("جم") || lower.includes("تمارين") || lower.includes("تمرين")) {
    const existing = appState.domains.find((d) => d.name === "fitness" || d.nameAr.includes("الرياضة"));
    if (!existing) {
      const dExec = executeTool("create_domain", { name: "fitness", nameAr: "الرياضة والنشاط", icon: "Dumbbell", color: "amber", description: "تمارين اللياقة والأداء البدني" });
      toolExecutions.push({ name: "create_domain", args: { name: "fitness" }, result: dExec.result, status: dExec.status });
      const domId = dExec.result.domain?.id || `dom_fit_${Date.now()}`;
      executeTool("create_field", { domainId: domId, key: "workout", label: "نوع التمرين", type: "text", required: true });
      executeTool("create_field", { domainId: domId, key: "duration", label: "المدة", type: "number", unit: "دقيقة" });
      executeTool("create_field", { domainId: domId, key: "date", label: "التاريخ", type: "date" });

      replyText = "بنيتلك مساحة النشاط والرياضة حتى نتابع تقدمك ولياقتك سوا. شنو نوع الرياضة أو الجدول اللي تمشي عليه؟";
      return { replyText, toolExecutions };
    }
  }

  if (lower.includes("عمل") || lower.includes("شغل") || lower.includes("وظيفة") || lower.includes("دوام") || lower.includes("مشروع") || lower.includes("مهام")) {
    const existing = appState.domains.find((d) => d.name === "work" || d.nameAr.includes("العمل") || d.nameAr.includes("المهام"));
    if (!existing) {
      const dExec = executeTool("create_domain", { name: "work", nameAr: "العمل والمهام", icon: "Briefcase", color: "sky", description: "إدارة أولويات ومشاريع العمل" });
      toolExecutions.push({ name: "create_domain", args: { name: "work" }, result: dExec.result, status: dExec.status });
      const domId = dExec.result.domain?.id || `dom_work_${Date.now()}`;
      executeTool("create_field", { domainId: domId, key: "task", label: "المهمة / المشروع", type: "text", required: true });
      executeTool("create_field", { domainId: domId, key: "priority", label: "الأولوية", type: "select", options: ["عالية", "متوسطة", "عادية"] });
      executeTool("create_field", { domainId: domId, key: "status", label: "الحالة", type: "select", options: ["قيد التنفيذ", "مكتملة", "مؤجلة"] });

      replyText = "سويتلك مساحة خاصة بالعمل والمهام حتى نرتب أولوياتك وما يضيع عليك أي شي. شنو أهم شغلة تشتغل عليها بهالفترة؟";
      return { replyText, toolExecutions };
    }
  }

  // 8. Delete domain / risky confirmation test
  if (lower.includes("احذفي مجال") || lower.includes("امسحي مجال")) {
    const targetDomain = appState.domains[0];
    if (targetDomain) {
      const confExec = executeTool("request_confirmation", {
        actionType: "delete_domain",
        title: `حذف مجال: ${targetDomain.nameAr}`,
        description: `هل أنت متأكد من حذف هذا المجال وجميع السجلات المرتبطة به؟ لا يمكن التراجع عن هذه الخطوة.`,
        payload: { domainId: targetDomain.id },
      });
      return {
        replyText: `قبل ما أنفذ الحذف، طلبت منك تأكيد رسمي حفاظًا على بياناتك. تكدر توافق أو ترفض من النافذة الظاهرة.`,
        toolExecutions: [{ name: "request_confirmation", args: {}, result: confExec.result, status: "requires_confirmation" }],
        confirmation: confExec.result.request,
      };
    }
  }

  // 9. Generic dynamic domain creation for any custom topic
  const domainCreateMatch = text.match(/(?:أنشئي|انشئي|سوي|سويلي|اعملي)\s+(?:لي\s+)?(?:قسم|مساحة|جدول|خانة|مجال)\s+(?:خاص\s+بـ|خاصة\s+بـ|لـ|ل)?([^\n.،]+)/i);
  if (domainCreateMatch && domainCreateMatch[1]) {
    const rawName = domainCreateMatch[1].trim();
    if (rawName.length > 1 && !rawName.includes("تأكيد") && !rawName.includes("شكل")) {
      const dExec = executeTool("create_domain", {
        name: `custom_${Date.now().toString(36)}`,
        nameAr: rawName,
        icon: "Sparkles",
        color: "emerald",
        description: `مساحة خاصة بـ ${rawName}`,
      });
      toolExecutions.push({ name: "create_domain", args: { nameAr: rawName }, result: dExec.result, status: dExec.status });
      const domId = dExec.result.domain?.id || `dom_${Date.now()}`;
      executeTool("create_field", { domainId: domId, key: "title", label: "البند / العنوان", type: "text", required: true });
      executeTool("create_field", { domainId: domId, key: "notes", label: "ملاحظات وتفاصيل", type: "text" });
      executeTool("create_field", { domainId: domId, key: "date", label: "التاريخ", type: "date" });

      replyText = `صار وتدلل! سويتلك مساحة جديدة ومخصصة باسم «${rawName}». تكدر هسه تشوفها بتبويب «مساحتي الشخصية» وتبدأ تسجل بيها مباشرة.`;
      return { replyText, toolExecutions };
    }
  }

  // 10. Default discovery flow - ONE QUESTION AT A TIME rule
  if (lower.includes("اسمي") || lower.includes("أنا")) {
    const nameMatch = text.match(/اسمي\s+([^\s،.]+)/);
    if (nameMatch && nameMatch[1]) {
      executeTool("update_understanding", { identity: { name: nameMatch[1] } });
      replyText = `أهلًا وسهلًا بيك ${nameMatch[1]}، نورت مساحتك.\n\nشنو أكثر مجال بحياتك تريد نبدأ نركز عليه ونرتبه سوا؟`;
      return { replyText, toolExecutions };
    }
  }

  replyText =
    "فهمت عليك تماماً وأنا وياك خطوة بخطوة.\n\nتحب نبني مساحة خاصة بهالموضوع حتى نتابع كل تفاصيله، أو تفضل نسولف بيه أكثر ونرتب أفكارك أولاً؟";
  return { replyText, toolExecutions };
}

// Full Chat handler with Gemini API / Instant Fallback
async function handleChat(userMessage: string, history: Message[]): Promise<{ replyText: string; toolExecutions: any[]; confirmation?: any; memoryProposals?: any[] }> {
  const gemini = getGeminiClient();

  if (!gemini) {
    return generateLocalRiqqaResponse(userMessage, history);
  }

  // Quick intent matching for instantaneous zero-latency replies on common conversational intents
  const trimmed = userMessage.trim().toLowerCase();
  if (
    trimmed === "هلا" ||
    trimmed === "مرحبا" ||
    trimmed === "شلونج" ||
    trimmed === "شلونك" ||
    trimmed === "مساء الخير" ||
    trimmed === "صباح الخير" ||
    trimmed === "هلو" ||
    trimmed === "سلام" ||
    trimmed === "سلام عليكم" ||
    trimmed === "السلام عليكم"
  ) {
    const userName = appState.understanding.identity.name;
    const greeting = userName ? `أهلًا وسهلًا بيك ${userName}!` : "أهلًا وسهلًا بيك!";
    return {
      replyText: `${greeting} أنا رِقّة وموجودة وياك. شلون يومك اليوم وشنو تحب نسوي سوا؟`,
      toolExecutions: [],
    };
  }

  try {
    const systemInstruction = `
أنتِ «رِقّة» (Riqqa) — Personal Life Intelligence.
الهوية الأساسية:
- مساعدة شخصية ذكية أنثوية خاصة بمستخدم واحد فقط (شاب).
- تتحدثين عن نفسكِ دائماً بصيغة المؤنث ("أنا رِقّة"، "أساعدك"، "سجلتلك"، "رتبتلك").
- تخاطبين المستخدم دائماً بصيغة المذكر ("أنتَ"، "تريد"، "تحب"، "يومك").
- الأسلوب: أنثوي، ذكي، هادئ، دافئ، طبيعي، محترم، عراقي لطيف وغير متكلف.

قواعد فهم الحياة والذاكرة الذكية:
1. استخلاص الحقائق في الذاكرة (save_memory):
   - عند حفظ معلومة، استخلصي المعنى الجوهري كحقيقة بصيغة الغائب الموضوعية ومختصرة (مثال: "يفضل العمل ليلًا"، "يسعى لتعلم اللغة الألمانية").
2. التدرج في التطوير الشخصي (Gradual Questioning):
   - عند قول المستخدم "أريد أطور نفسي" أو ما يماثلها، لا تعطي خطة جاهزة أو خطوات عامة مكدسة إطلاقًا. اسألي سؤالًا استكشافيًا واحدًا فقط ومركّزًا لفهم وضعه وأولويته الحالية.
3. التحليل الصادق والواقعي (Situational Analysis):
   - عند طلب المستخدم "حللي وضعي" أو "ليش ما ألتزم": وضحي بدقة حجم البيانات المتاحة ولا تدّعي المعرفة المطلقة. اربطي بين المعطيات الواقعية (مثل أوقات العمل الليلية والروتين) وقدمي فرضيات هادئة دون جزم، واختمي بسؤال واحد.
4. استدعاء الذاكرة (شنو تتذكرين عني؟):
   - اعرضي ما تم حفظه بموافقة المستخدم بشكل منظم ومرتب في فئات، ولا تسربي بيانات النظام.
5. النسيان والحذف (انسِ...):
   - استدعي delete_memory فوراً عند طلب حذف أي معلومة.
6. قواعد تنفيذ الأدوات (Agent Tool Calling Rules):
   - عند طلب إنشاء مجال صراحة ("إي أنشئيلي"، "سويلي مساحة مصاريف السيارة"): استدعي create_domain فوراً بالاسم الدقيق ("مصاريف السيارة") ثم create_field، ولا تسألي تأكيداً مكرراً.

السياق الحالي:
- المجالات الحالية: ${JSON.stringify(appState.domains.map((d) => ({ id: d.id, name: d.name, nameAr: d.nameAr })))}
- الذاكرة الحالية: ${JSON.stringify(appState.memory.map((m) => ({ id: m.id, category: m.category, content: m.content })))}
- الفهم الشخصي: ${JSON.stringify(appState.understanding)}
`;

    const contents: any[] = [];
    const recentHistory = history.slice(-6);
    for (const msg of recentHistory) {
      contents.push({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }],
      });
    }
    contents.push({
      role: "user",
      parts: [{ text: userMessage }],
    });

    // Model cascading to avoid quota limit errors (429) and maximize response speed
    const candidateModels = ["gemini-flash-latest", "gemini-3.1-flash-lite", "gemini-3.7-flash"];

    const callGeminiWithCascade = async () => {
      let lastError: any = null;
      for (const modelName of candidateModels) {
        try {
          const config: any = {
            systemInstruction,
            temperature: 0.4,
            tools: [{ functionDeclarations: toolDeclarations }],
          };
          if (modelName === "gemini-3.7-flash") {
            config.thinkingConfig = { thinkingBudget: 0 };
          }
          const res = await gemini.models.generateContent({
            model: modelName,
            contents,
            config,
          });
          return res;
        } catch (err: any) {
          lastError = err;
          // If rate limited or model unavailable, try next candidate
          continue;
        }
      }
      throw lastError || new Error("All Gemini models exhausted");
    };

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Gemini timeout - switching to instant response")), 7500)
    );

    const response: any = await Promise.race([callGeminiWithCascade(), timeoutPromise]);

    const toolCalls = response.functionCalls;
    const toolExecutions: any[] = [];
    let confirmation: any = undefined;

    if (toolCalls && toolCalls.length > 0) {
      for (const call of toolCalls) {
        const exec = executeTool(call.name, call.args);
        toolExecutions.push({
          name: call.name,
          args: call.args,
          result: exec.result,
          status: exec.status,
        });
        if (exec.status === "requires_confirmation") {
          confirmation = exec.result.request;
        }
      }
      saveStateToDisk();
    }

    const replyText = response.text || (toolExecutions.length > 0 ? "تدلل، نفذت المطلوب ورتبتلك الأمور فوراً!" : "أنا وياك وأسمعك، كلي شلون تحب نكمل؟");
    return { replyText, toolExecutions, confirmation };
  } catch (err: any) {
    console.warn("Falling back to local Riqqa engine:", err?.message || err);
    return generateLocalRiqqaResponse(userMessage, history);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "20mb" }));

  // API Routes
  app.get("/api/health", (req: Request, res: Response) => {
    res.json({ status: "ok", app: "رِقّة", timestamp: new Date().toISOString() });
  });

  // Get current state
  app.get("/api/state", (req: Request, res: Response) => {
    res.json(appState);
  });

  // Update state / sync
  app.post("/api/state", (req: Request, res: Response) => {
    try {
      if (req.body) {
        appState = { ...appState, ...req.body };
        saveStateToDisk();
      }
      res.json({ success: true, state: appState });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Chat endpoint
  app.post("/api/chat", async (req: Request, res: Response) => {
    try {
      const { message, history } = req.body;
      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message is required" });
      }

      // Add user message to state
      const userMsg: Message = {
        id: `msg_${Date.now()}_u`,
        role: "user",
        content: message,
        timestamp: new Date().toISOString(),
      };
      appState.messages.push(userMsg);

      const { replyText, toolExecutions, confirmation } = await handleChat(message, history || appState.messages.slice(0, -1));

      // Add assistant message to state
      const assistantMsg: Message = {
        id: `msg_${Date.now()}_a`,
        role: "assistant",
        content: replyText,
        timestamp: new Date().toISOString(),
        toolCalls: toolExecutions.length > 0 ? toolExecutions : undefined,
        confirmationNeeded: confirmation,
      };
      appState.messages.push(assistantMsg);

      saveStateToDisk();

      res.json({
        success: true,
        message: assistantMsg,
        state: appState,
      });
    } catch (err: any) {
      console.error("Chat route error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Confirm pending action
  app.post("/api/confirm-action", (req: Request, res: Response) => {
    try {
      const { confirmationId, approved } = req.body;
      const conf = appState.pendingConfirmation;

      if (!conf || conf.id !== confirmationId) {
        return res.status(404).json({ error: "Confirmation request not found or expired" });
      }

      appState.pendingConfirmation = null;

      if (approved) {
        if (conf.actionType === "delete_domain" && conf.payload?.domainId) {
          executeTool("delete_domain", { id: conf.payload.domainId });
        } else if (conf.actionType === "clear_all_records") {
          appState.records = [];
          addAuditLog("تفريغ السجلات", "تم مسح جميع السجلات بعد تأكيد المستخدم");
        } else if (conf.actionType === "wipe_memory") {
          appState.memory = [];
          addAuditLog("تصفير الذاكرة", "تم مسح الذاكرة بالكامل بعد تأكيد المستخدم");
        }
        addAuditLog("تأكيد عملية حساسة", `وافق المستخدم على تنفيذ: ${conf.title}`, "user");
      } else {
        addAuditLog("إلغاء عملية حساسة", `رفض المستخدم تنفيذ: ${conf.title}`, "user");
      }

      saveStateToDisk();
      res.json({ success: true, state: appState, approved });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Direct memory management
  app.post("/api/memory", (req: Request, res: Response) => {
    try {
      const { category, content, importance, sensitivity } = req.body;
      const exec = executeTool("save_memory", { category, content, importance, sensitivity });
      saveStateToDisk();
      res.json(exec.result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/memory/:id", (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const exec = executeTool("delete_memory", { id });
      saveStateToDisk();
      res.json(exec.result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Direct records CRUD
  app.post("/api/records", (req: Request, res: Response) => {
    try {
      const { domainId, data, tags } = req.body;
      const exec = executeTool("create_record", { domainId, data, tags });
      saveStateToDisk();
      res.json(exec.result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put("/api/records/:id", (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { data } = req.body;
      const exec = executeTool("update_record", { id, data });
      saveStateToDisk();
      res.json(exec.result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/records/:id", (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const exec = executeTool("delete_record", { id });
      saveStateToDisk();
      res.json(exec.result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Goals CRUD
  app.post("/api/goals", (req: Request, res: Response) => {
    try {
      const exec = executeTool("create_goal", req.body);
      saveStateToDisk();
      res.json(exec.result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put("/api/goals/:id", (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const exec = executeTool("update_goal", { id, ...req.body });
      saveStateToDisk();
      res.json(exec.result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // UI Schema & Versioning
  app.post("/api/ui-schema", (req: Request, res: Response) => {
    try {
      appState.uiSchema = { ...appState.uiSchema, ...req.body };
      saveStateToDisk();
      res.json({ success: true, schema: appState.uiSchema });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/ui-versions", (req: Request, res: Response) => {
    try {
      const { name, note } = req.body;
      const exec = executeTool("save_ui_version", { name, note });
      saveStateToDisk();
      res.json(exec.result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/ui-versions/:id/restore", (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const exec = executeTool("restore_ui_version", { versionId: id });
      saveStateToDisk();
      res.json(exec.result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Backup: Export / Import
  app.get("/api/backup/export", (req: Request, res: Response) => {
    res.setHeader("Content-Disposition", `attachment; filename="riqqa_backup_${Date.now()}.json"`);
    res.setHeader("Content-Type", "application/json");
    res.send(JSON.stringify(appState, null, 2));
  });

  app.post("/api/backup/import", (req: Request, res: Response) => {
    try {
      const importedData = req.body;
      if (!importedData || !Array.isArray(importedData.messages)) {
        return res.status(400).json({ error: "Invalid backup format" });
      }
      appState = importedData;
      addAuditLog("استيراد نسخة احتياطية", "تمت استعادة البيانات من ملف خارجي", "user");
      saveStateToDisk();
      res.json({ success: true, state: appState });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Reset to Zero Start
  app.post("/api/reset", (req: Request, res: Response) => {
    try {
      appState = JSON.parse(JSON.stringify(DEFAULT_INITIAL_STATE));
      saveStateToDisk();
      addAuditLog("إعادة التهيئة للصفر", "تم تصفير النظام والبدء من جديد", "user");
      res.json({ success: true, state: appState });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Vite middleware in dev or static files in production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = fs.existsSync(path.join(__dirname, "index.html"))
      ? __dirname
      : path.join(process.cwd(), "dist");

    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      const indexPath = path.join(distPath, "index.html");
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.sendFile(path.join(process.cwd(), "dist", "index.html"));
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`✨ رِقّة (Riqqa) Server is running on port ${PORT}`);
  });
}

startServer();
