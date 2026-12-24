export type ChatSender = 'visitor' | 'bot' | 'agent' | 'system';

export type ChatSessionStatus =
  | 'bot_active'
  | 'human_requested'
  | 'human_active'
  | 'resolved';

export interface ChatMessage {
  id: string;
  sender: ChatSender;
  senderName: string;
  text: string;
  timestamp: string;
}

export interface ChatSession {
  id: string;
  visitorName: string;
  visitorEmail?: string;
  visitorRegion?: string;
  status: ChatSessionStatus;
  assignedAgent?: string;
  channel: 'web' | 'whatsapp';
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export const WHATSAPP_NUMBER = '96874198879';
export const WHATSAPP_BASE_URL = `https://wa.me/${WHATSAPP_NUMBER}`;

export function buildWhatsAppUrl(prefillText?: string): string {
  const text =
    prefillText ||
    'Hello CodesNStack! I would like to discuss a project (ERP / Web / Mobile / WordPress / Shopify / Odoo).';
  return `${WHATSAPP_BASE_URL}?text=${encodeURIComponent(text)}`;
}

const STORAGE_KEY = 'codesnstack_chat_sessions_v1';
const ACTIVE_SESSION_KEY = 'codesnstack_active_chat_id_v1';
const BOT_TRAINING_KEY = 'codesnstack_bot_training_v1';
export const CHAT_UPDATED_EVENT = 'codesnstack_chat_updated';

export const DEFAULT_BOT_TRAINING = `You are the official AI Solutions Architect & Client Concierge for CodesNStack.
Services: Custom ERPs, Websites, Web Apps, Android (Kotlin) & iOS (Swift/Flutter) Mobile Apps, plus WordPress, Shopify & Odoo platforms.
Markets: USA, UK, Germany, UAE, Oman, Pakistan.
WhatsApp / Phone: +968 7419 8879.
Always answer the user's specific question directly and concisely. Route to a human agent whenever requested.`;

export function getBotTrainingPrompt(): string {
  try {
    return localStorage.getItem(BOT_TRAINING_KEY) || DEFAULT_BOT_TRAINING;
  } catch {
    return DEFAULT_BOT_TRAINING;
  }
}

export async function saveBotTrainingPrompt(prompt: string): Promise<void> {
  const clean = prompt.trim() || DEFAULT_BOT_TRAINING;
  try {
    localStorage.setItem(BOT_TRAINING_KEY, clean);
    window.dispatchEvent(new CustomEvent(CHAT_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
  try {
    await fetch('/api/chat', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ botTrainingPrompt: clean }),
    });
  } catch {
    // Offline fallback is already saved in localStorage
  }
}

export async function syncChatStateFromServer(): Promise<{
  provider: string;
  sessions: ChatSession[];
  botTrainingPrompt?: string;
} | null> {
  try {
    const res = await fetch('/api/chat');
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || typeof data !== 'object') return null;

    if (typeof data.botTrainingPrompt === 'string' && data.botTrainingPrompt.trim()) {
      localStorage.setItem(BOT_TRAINING_KEY, data.botTrainingPrompt);
    }

    const local = getChatSessions();
    const remote: ChatSession[] = Array.isArray(data.sessions) ? data.sessions : [];
    if (remote.length > 0) {
      const mergedMap = new Map<string, ChatSession>();
      for (const s of local) mergedMap.set(s.id, s);
      for (const r of remote) {
        const existing = mergedMap.get(r.id);
        if (!existing || new Date(r.updatedAt).getTime() > new Date(existing.updatedAt).getTime()) {
          mergedMap.set(r.id, r);
        }
      }
      const merged = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
      saveChatSessions(merged);
      return { provider: data.provider || 'contextual-agent', sessions: merged, botTrainingPrompt: data.botTrainingPrompt };
    }
    return { provider: data.provider || 'contextual-agent', sessions: local, botTrainingPrompt: data.botTrainingPrompt };
  } catch {
    return null;
  }
}

async function pushSessionToServer(session: ChatSession): Promise<void> {
  try {
    await fetch('/api/chat', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session }),
    });
  } catch {
    // Ignore network errors in offline/mocked environments
  }
}

const HUMAN_HANDOFF_KEYWORDS = [
  'human',
  'real agent',
  'live agent',
  'real person',
  'representative',
  'talk to someone',
  'speak to someone',
  'support agent',
  'operator',
  'staff',
  'manager',
  'موظف',
  'بشري',
  'شخص حقيقي',
  'تحدث مع شخص',
  'دعم فني',
];

export function isHumanHandoffRequest(text: string): boolean {
  const lower = text.toLowerCase();
  return HUMAN_HANDOFF_KEYWORDS.some((kw) => lower.includes(kw));
}

function nowIso(): string {
  return new Date().toISOString();
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function seedInitialSessions(): ChatSession[] {
  const t1 = new Date(Date.now() - 45 * 60_000).toISOString();
  const t2 = new Date(Date.now() - 12 * 60_000).toISOString();
  return [
    {
      id: 'chat-demo-1',
      visitorName: 'Daniel Weber (Berlin)',
      visitorEmail: 'd.weber@nordictrade.de',
      visitorRegion: 'Germany',
      status: 'human_requested',
      channel: 'web',
      createdAt: t1,
      updatedAt: t2,
      messages: [
        {
          id: 'm-1',
          sender: 'bot',
          senderName: 'CodesNStack AI',
          text: 'Welcome to CodesNStack! Ask me about Custom ERPs, Web & Mobile Apps (Android/iOS), or WordPress, Shopify & Odoo solutions.',
          timestamp: t1,
        },
        {
          id: 'm-2',
          sender: 'visitor',
          senderName: 'Daniel Weber',
          text: 'We need a multi-warehouse Custom ERP integrated with Shopify. Can I speak with a real human agent for architecture & pricing?',
          timestamp: t2,
        },
        {
          id: 'm-3',
          sender: 'system',
          senderName: 'System',
          text: 'Visitor requested a human agent. Conversation routed to the live agent queue.',
          timestamp: t2,
        },
      ],
    },
    {
      id: 'chat-demo-2',
      visitorName: 'Aisha Al-Rashid (Dubai)',
      visitorEmail: 'aisha@gulfventures.ae',
      visitorRegion: 'UAE',
      status: 'bot_active',
      channel: 'web',
      createdAt: t1,
      updatedAt: t1,
      messages: [
        {
          id: 'm-4',
          sender: 'bot',
          senderName: 'CodesNStack AI',
          text: 'Welcome to CodesNStack! How can I help you today?',
          timestamp: t1,
        },
        {
          id: 'm-5',
          sender: 'visitor',
          senderName: 'Aisha Al-Rashid',
          text: 'Do you build native iOS and Android apps?',
          timestamp: t1,
        },
        {
          id: 'm-6',
          sender: 'bot',
          senderName: 'CodesNStack AI',
          text: 'Yes! We build native iOS (Swift), native Android (Kotlin), and cross-platform Flutter apps connected to scalable APIs. Would you like a human architect or a WhatsApp consultation?',
          timestamp: t1,
        },
      ],
    },
  ];
}

export function getChatSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = seedInitialSessions();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveChatSessions(sessions: ChatSession[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    window.dispatchEvent(new CustomEvent(CHAT_UPDATED_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function getOrCreateVisitorSession(language: 'en' | 'ar'): ChatSession {
  const sessions = getChatSessions();
  const activeId = localStorage.getItem(ACTIVE_SESSION_KEY);
  const existing = sessions.find((s) => s.id === activeId && s.status !== 'resolved');
  if (existing) return existing;

  const createdAt = nowIso();
  const welcomeText =
    language === 'ar'
      ? 'مرحباً بك في CodesNStack! أنا المساعد الذكي. اسألني عن أنظمة ERP المخصصة، تطبيقات الويب والجوال (Android و iOS)، أو منصات WordPress و Shopify و Odoo — أو اطلب التحدث مع موظف بشري في أي وقت.'
      : 'Welcome to CodesNStack! I am your AI Assistant. Ask me about Custom ERPs, Web & Mobile Apps (Android/iOS), or WordPress, Shopify & Odoo—or ask for a real human agent anytime.';

  const newSession: ChatSession = {
    id: uid('chat'),
    visitorName: 'Website Visitor',
    status: 'bot_active',
    channel: 'web',
    createdAt,
    updatedAt: createdAt,
    messages: [
      {
        id: uid('msg'),
        sender: 'bot',
        senderName: 'CodesNStack AI',
        text: welcomeText,
        timestamp: createdAt,
      },
    ],
  };

  saveChatSessions([newSession, ...sessions]);
  localStorage.setItem(ACTIVE_SESSION_KEY, newSession.id);
  return newSession;
}

export function appendVisitorMessage(
  sessionId: string,
  text: string
): ChatSession | null {
  const clean = text.trim();
  if (!clean) return null;

  const sessions = getChatSessions();
  const idx = sessions.findIndex((s) => s.id === sessionId);
  if (idx === -1) return null;

  const session = { ...sessions[idx], messages: [...sessions[idx].messages] };
  session.messages.push({
    id: uid('msg'),
    sender: 'visitor',
    senderName: session.visitorName || 'Visitor',
    text: clean,
    timestamp: nowIso(),
  });
  if (session.status === 'resolved') {
    session.status = 'human_requested';
  }
  session.updatedAt = nowIso();

  const next = [...sessions];
  next[idx] = session;
  saveChatSessions(next);
  return session;
}

export async function askAiAgent(
  sessionId: string,
  text: string,
  language: 'en' | 'ar'
): Promise<ChatSession | null> {
  const afterVisitor = appendVisitorMessage(sessionId, text);
  if (!afterVisitor) return null;

  // If already handed off to a human agent, don't auto-reply with AI bot
  if (afterVisitor.status === 'human_requested' || afterVisitor.status === 'human_active') {
    return afterVisitor;
  }

  let replyText = '';
  let handoffToHuman = isHumanHandoffRequest(text);

  if (!handoffToHuman) {
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          language,
          messages: afterVisitor.messages,
          session: afterVisitor,
          botTrainingPrompt: getBotTrainingPrompt(),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.handoffToHuman) handoffToHuman = true;
        if (typeof data?.reply === 'string' && data.reply.trim()) {
          replyText = data.reply.trim();
        }
      }
    } catch {
      // Fallback handled below
    }
  }

  const sessions = getChatSessions();
  const idx = sessions.findIndex((s) => s.id === sessionId);
  if (idx === -1) return afterVisitor;

  const session = { ...sessions[idx], messages: [...sessions[idx].messages] };

  if (handoffToHuman) {
    session.status = 'human_requested';
    session.messages.push({
      id: uid('sys'),
      sender: 'system',
      senderName: 'System',
      text:
        replyText ||
        (language === 'ar'
          ? 'تم تحويل محادثتك إلى فريق خدمة العملاء البشري. سينضم إليك أحد المختصين قريباً، أو يمكنك المراسلة عبر واتساب (+968 7419 8879).'
          : 'Transferring you to a real human agent. A CodesNStack specialist has been notified in the live dashboard, or you can jump straight to WhatsApp (+968 7419 8879).'),
      timestamp: nowIso(),
    });
  } else {
    session.messages.push({
      id: uid('bot'),
      sender: 'bot',
      senderName: 'CodesNStack AI',
      text:
        replyText ||
        (language === 'ar'
          ? `بخصوص "${text.trim()}": يسعد فريق CodesNStack بمساعدتك. يرجى تزويدنا بتفاصيل أكثر أو التواصل عبر واتساب (+968 7419 8879) أو طلب موظف بشري.`
          : `Regarding "${text.trim()}": CodesNStack can help scope the right Custom Code or WordPress / Shopify / Odoo solution. Share a bit more detail, or click "Real Human Agent" / WhatsApp (+968 7419 8879).`),
      timestamp: nowIso(),
    });
  }

  session.updatedAt = nowIso();
  const next = [...sessions];
  next[idx] = session;
  saveChatSessions(next);
  void pushSessionToServer(session);
  return session;
}

export function requestHumanHandoff(sessionId: string, language: 'en' | 'ar'): ChatSession | null {
  const sessions = getChatSessions();
  const idx = sessions.findIndex((s) => s.id === sessionId);
  if (idx === -1) return null;

  const session = { ...sessions[idx], messages: [...sessions[idx].messages] };
  if (session.status !== 'human_requested' && session.status !== 'human_active') {
    session.status = 'human_requested';
    session.messages.push({
      id: uid('sys'),
      sender: 'system',
      senderName: 'System',
      text:
        language === 'ar'
          ? 'تم توجيه المحادثة إلى وكيل بشري حقيقي. سيتواصل معك فريقنا هنا أو عبر واتساب (+968 7419 8879).'
          : 'Chat redirected to a real human agent. A specialist will reply here shortly, or connect instantly via WhatsApp (+968 7419 8879).',
      timestamp: nowIso(),
    });
    session.updatedAt = nowIso();
    const next = [...sessions];
    next[idx] = session;
    saveChatSessions(next);
    void pushSessionToServer(session);
  }
  return session;
}

export function sendHumanAgentReply(
  sessionId: string,
  text: string,
  agentName = 'CodesNStack Specialist'
): ChatSession | null {
  const clean = text.trim();
  if (!clean) return null;

  const sessions = getChatSessions();
  const idx = sessions.findIndex((s) => s.id === sessionId);
  if (idx === -1) return null;

  const session = { ...sessions[idx], messages: [...sessions[idx].messages] };
  session.status = 'human_active';
  session.assignedAgent = agentName;
  session.messages.push({
    id: uid('agent'),
    sender: 'agent',
    senderName: agentName,
    text: clean,
    timestamp: nowIso(),
  });
  session.updatedAt = nowIso();

  const next = [...sessions];
  next[idx] = session;
  saveChatSessions(next);
  void pushSessionToServer(session);
  return session;
}

export function updateChatSessionStatus(
  sessionId: string,
  status: ChatSessionStatus,
  agentName?: string
): ChatSession | null {
  const sessions = getChatSessions();
  const idx = sessions.findIndex((s) => s.id === sessionId);
  if (idx === -1) return null;

  const session = { ...sessions[idx], status, updatedAt: nowIso() };
  if (agentName) session.assignedAgent = agentName;

  const next = [...sessions];
  next[idx] = session;
  saveChatSessions(next);
  void pushSessionToServer(session);
  return session;
}
