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
  feedback?: 'up' | 'down';
}

export interface LearnedQaEntry {
  id: string;
  question: string;
  answer: string;
  source: 'agent' | 'feedback' | 'manual';
  score: number;
  hits: number;
  createdAt: string;
}

export interface ChatSession {
  id: string;
  visitorName: string;
  visitorPhone?: string;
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

export function buildVisitorWhatsAppUrl(phone?: string, visitorName?: string): string {
  const digits = String(phone || '').replace(/[^\d]/g, '');
  const target = digits.length >= 7 ? digits : WHATSAPP_NUMBER;
  const text = visitorName
    ? `Hello ${visitorName}, this is CodesNStack following up on your live chat inquiry.`
    : 'Hello, this is CodesNStack following up on your live chat inquiry.';
  return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
}

const STORAGE_KEY = 'codesnstack_chat_sessions_v1';
const ACTIVE_SESSION_KEY = 'codesnstack_active_chat_id_v1';
const BOT_TRAINING_KEY = 'codesnstack_bot_training_v1';
const LEARNED_QA_KEY = 'codesnstack_learned_qa_v1';
export const CHAT_UPDATED_EVENT = 'codesnstack_chat_updated';

export function getLearnedQa(): LearnedQaEntry[] {
  try {
    const raw = localStorage.getItem(LEARNED_QA_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLearnedQaEntry(entry: Omit<LearnedQaEntry, 'id' | 'hits' | 'createdAt'>): LearnedQaEntry[] {
  const current = getLearnedQa();
  const cleanQ = entry.question.trim();
  const cleanA = entry.answer.trim();
  if (!cleanQ || !cleanA) return current;

  const idx = current.findIndex((e) => e.question.toLowerCase() === cleanQ.toLowerCase());
  const nextEntry: LearnedQaEntry =
    idx >= 0
      ? { ...current[idx], answer: cleanA, score: Math.max(current[idx].score, entry.score), source: entry.source }
      : {
          id: uid('qa'),
          question: cleanQ,
          answer: cleanA,
          source: entry.source,
          score: entry.score,
          hits: 0,
          createdAt: nowIso(),
        };

  const next = idx >= 0 ? current.map((e, i) => (i === idx ? nextEntry : e)) : [nextEntry, ...current].slice(0, 100);
  try {
    localStorage.setItem(LEARNED_QA_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(CHAT_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
  void fetch('/api/chat', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ learnedEntry: nextEntry }),
  }).catch(() => {});
  return next;
}

export function recordBotFeedback(sessionId: string, messageId: string, rating: 'up' | 'down'): ChatSession | null {
  const sessions = getChatSessions();
  const sIdx = sessions.findIndex((s) => s.id === sessionId);
  if (sIdx === -1) return null;

  const session = { ...sessions[sIdx], messages: [...sessions[sIdx].messages] };
  const mIdx = session.messages.findIndex((m) => m.id === messageId);
  if (mIdx === -1) return null;

  const botMsg = session.messages[mIdx];
  session.messages[mIdx] = { ...botMsg, feedback: rating };

  const prevVisitor = [...session.messages.slice(0, mIdx)].reverse().find((m) => m.sender === 'visitor');
  if (prevVisitor) {
    saveLearnedQaEntry({
      question: prevVisitor.text,
      answer: botMsg.text,
      source: 'feedback',
      score: rating === 'up' ? 2 : -1,
    });
  }

  const next = [...sessions];
  next[sIdx] = session;
  saveChatSessions(next);
  return session;
}

export const DEFAULT_BOT_TRAINING = `You are the official AI Solutions Architect & Client Concierge for CodesNStack.
Services: Custom ERPs, Websites, Web Apps, Android (Kotlin) & iOS (Swift/Flutter) Mobile Apps, plus WordPress, Shopify & Odoo platforms.
Markets: USA, UK, Germany, UAE, Oman, Pakistan.
Contact: Invite visitors to connect using our helpline (do NOT share raw phone numbers or WhatsApp links inside chat).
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

export async function syncChatStateFromServer(sessionId?: string): Promise<{
  provider: string;
  sessions: ChatSession[];
  botTrainingPrompt?: string;
  typingMap?: Record<string, { who: 'visitor' | 'agent'; name: string }>;
} | null> {
  try {
    const query = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : '';
    const res = await fetch(`/api/chat${query}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || typeof data !== 'object') return null;

    if (typeof data.botTrainingPrompt === 'string' && data.botTrainingPrompt.trim()) {
      localStorage.setItem(BOT_TRAINING_KEY, data.botTrainingPrompt);
    }

    if (Array.isArray(data.learnedQa) && data.learnedQa.length > 0) {
      const localQa = getLearnedQa();
      const qaMap = new Map<string, LearnedQaEntry>();
      for (const q of localQa) qaMap.set(q.question.toLowerCase(), q);
      for (const rq of data.learnedQa as LearnedQaEntry[]) {
        if (!rq?.question || !rq?.answer) continue;
        const key = rq.question.toLowerCase();
        const ex = qaMap.get(key);
        if (!ex || rq.score >= ex.score) qaMap.set(key, rq);
      }
      localStorage.setItem(LEARNED_QA_KEY, JSON.stringify(Array.from(qaMap.values()).slice(0, 100)));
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
      return {
        provider: data.provider || 'contextual-agent',
        sessions: merged,
        botTrainingPrompt: data.botTrainingPrompt,
        typingMap: data.typingMap || {},
      };
    }
    return {
      provider: data.provider || 'contextual-agent',
      sessions: local,
      botTrainingPrompt: data.botTrainingPrompt,
      typingMap: data.typingMap || {},
    };
  } catch {
    return null;
  }
}

export function reportTypingStatus(
  sessionId: string,
  who: 'visitor' | 'agent',
  name: string,
  isTyping = true
): void {
  if (!sessionId) return;
  void fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'typing', sessionId, who, name, isTyping }),
  }).catch(() => {});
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

const LEGACY_DEMO_IDS = new Set(['chat-demo-1', 'chat-demo-2']);

export function getChatSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed.filter((s) => s && !LEGACY_DEMO_IDS.has(String(s.id)));
    if (cleaned.length !== parsed.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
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

export function getActiveVisitorSession(): ChatSession | null {
  const sessions = getChatSessions();
  // Use sessionStorage so active chat survives refreshes/navigation in the same tab,
  // and clears automatically when the tab/window/browser is closed.
  const activeId = sessionStorage.getItem(ACTIVE_SESSION_KEY);
  if (!activeId) return null;
  return sessions.find((s) => s.id === activeId) || null;
}

export function setActiveVisitorSessionId(id: string): void {
  try {
    sessionStorage.setItem(ACTIVE_SESSION_KEY, id);
  } catch {
    // Ignore storage errors
  }
}

export function sendResolveBeacon(sessionId: string): void {
  if (!sessionId || typeof navigator === 'undefined') return;
  try {
    const payload = JSON.stringify({
      action: 'mark_resolved',
      sessionId,
      reason: 'tab_closed',
    });
    const blob = new Blob([payload], { type: 'application/json' });
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/chat', blob);
    } else {
      void fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      });
    }
  } catch {
    // Ignore unload errors
  }
}

export async function startLiveChatSession(params: {
  name: string;
  phone: string;
  email: string;
  language: 'en' | 'ar';
}): Promise<ChatSession> {
  const cleanName = params.name.trim();
  const cleanPhone = params.phone.trim();
  const cleanEmail = params.email.trim();
  const createdAt = nowIso();

  const welcomeText =
    params.language === 'ar'
      ? `مرحباً ${cleanName}! أنا مساعد CodesNStack الذكي. اسألني عن أنظمة ERP، المواقع، تطبيقات الجوال (Android و iOS)، أو WordPress و Shopify و Odoo — أو اطلب التحدث مع موظف بشري في أي وقت.`
      : `Welcome ${cleanName}! I am your CodesNStack AI Assistant. Ask me about Custom ERPs, Websites, Web & Mobile Apps (Android/iOS), or WordPress, Shopify & Odoo—or request a real human agent anytime.`;

  const newSession: ChatSession = {
    id: uid('chat'),
    visitorName: cleanName,
    visitorPhone: cleanPhone,
    visitorEmail: cleanEmail,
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

  const sessions = getChatSessions();
  saveChatSessions([newSession, ...sessions]);
  setActiveVisitorSessionId(newSession.id);

  // Persist visitor basic info (Name, Phone, Email) to Neon DB Inquiry table
  try {
    await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'register_lead',
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        session: newSession,
      }),
    });
  } catch {
    // Keep live session active even if network call fails
  }

  return newSession;
}

export function getOrCreateVisitorSession(language: 'en' | 'ar'): ChatSession {
  const existing = getActiveVisitorSession();
  if (existing) return existing;

  const createdAt = nowIso();
  const welcomeText =
    language === 'ar'
      ? 'مرحباً بك في CodesNStack! أنا المساعد الذكي.'
      : 'Welcome to CodesNStack! I am your AI Assistant.';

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

  saveChatSessions([newSession, ...getChatSessions()]);
  setActiveVisitorSessionId(newSession.id);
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
  if (session.status === 'resolved') {
    session.status = 'bot_active';
    session.assignedAgent = undefined;
    session.messages.push({
      id: uid('sys'),
      sender: 'system',
      senderName: 'System',
      text: 'Previous query resolved • New query started',
      timestamp: nowIso(),
    });
  }
  session.messages.push({
    id: uid('msg'),
    sender: 'visitor',
    senderName: session.visitorName || 'Visitor',
    text: clean,
    timestamp: nowIso(),
  });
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

  // If handed off to a human agent, check if an agent recently replied (within 15s).
  // If not, let AI step in politely to keep helping while keeping the human queue active.
  const isHumanQueue =
    afterVisitor.status === 'human_requested' || afterVisitor.status === 'human_active';
  if (isHumanQueue) {
    const lastAgentMsg = [...afterVisitor.messages].reverse().find((m) => m.sender === 'agent');
    const agentRepliedRecently =
      lastAgentMsg && Date.now() - new Date(lastAgentMsg.timestamp).getTime() < 15_000;
    if (agentRepliedRecently) {
      return afterVisitor;
    }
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
          learnedQa: getLearnedQa(),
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
          ? 'فريق خدمة العملاء مشغول قليلاً حالياً — يرجى الانتظار وسيرد عليك أحد مختصينا قريباً، أو يمكنك التواصل عبر خط المساعدة الخاص بنا.'
          : 'Our customer care team is a little busy right now—please hold on, one of our human agents will answer you shortly. You can also connect using our helpline.'),
      timestamp: nowIso(),
    });
  } else {
    const rawReply =
      replyText ||
      (language === 'ar'
        ? `بخصوص "${text.trim()}": يسعد فريق CodesNStack بمساعدتك. يرجى تزويدنا بتفاصيل أكثر أو التواصل عبر خط المساعدة الخاص بنا أو طلب موظف بشري.`
        : `Regarding "${text.trim()}": CodesNStack can help scope the right Custom Code or WordPress / Shopify / Odoo solution. Share a bit more detail, ask for a real human agent, or connect using our helpline.`);

    const prefixedReply = isHumanQueue
      ? language === 'ar'
        ? `بينما تنتظر رد ${session.assignedAgent || 'أحد مختصينا'}، إليك مساعدة سريعة:\n\n${rawReply}`
        : `While you wait for ${session.assignedAgent || 'one of our human agents'}, here's a quick answer:\n\n${rawReply}`
      : rawReply;

    session.messages.push({
      id: uid('bot'),
      sender: 'bot',
      senderName: 'CodesNStack AI',
      text: prefixedReply,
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
          ? 'فريق خدمة العملاء مشغول قليلاً حالياً — يرجى الانتظار وسيرد عليك أحد مختصينا قريباً، أو يمكنك التواصل عبر خط المساعدة الخاص بنا.'
          : 'Our customer care team is a little busy right now—please hold on, one of our human agents will answer you shortly. You can also connect using our helpline.',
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
  const lastVisitorQuestion = [...session.messages].reverse().find((m) => m.sender === 'visitor');
  if (lastVisitorQuestion) {
    saveLearnedQaEntry({
      question: lastVisitorQuestion.text,
      answer: clean,
      source: 'agent',
      score: 3,
    });
  }

  const wasHumanActive = session.status === 'human_active';
  const previousAgent = session.assignedAgent;
  if (!wasHumanActive || previousAgent !== agentName) {
    session.messages.push({
      id: uid('sys'),
      sender: 'system',
      senderName: 'System',
      text: `Hello ${session.visitorName || 'there'}, ${agentName} has joined and is assigned for further assistance.`,
      timestamp: nowIso(),
    });
  }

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

  const existing = sessions[idx];
  const session = {
    ...existing,
    messages: [...existing.messages],
    status,
    updatedAt: nowIso(),
  };

  if (status === 'human_active' && agentName) {
    if (existing.status !== 'human_active' || existing.assignedAgent !== agentName) {
      session.messages.push({
        id: uid('sys'),
        sender: 'system',
        senderName: 'System',
        text: `Hello ${session.visitorName || 'there'}, ${agentName} is assigned for further assistance.`,
        timestamp: nowIso(),
      });
    }
    session.assignedAgent = agentName;
  } else if (status === 'resolved' && existing.status !== 'resolved') {
    session.messages.push({
      id: uid('sys'),
      sender: 'system',
      senderName: 'System',
      text: `This query has been marked as resolved${agentName ? ` by ${agentName}` : ''}. Send a new message anytime to reopen.`,
      timestamp: nowIso(),
    });
  } else if (status === 'bot_active') {
    session.assignedAgent = undefined;
  } else if (agentName) {
    session.assignedAgent = agentName;
  }

  const next = [...sessions];
  next[idx] = session;
  saveChatSessions(next);
  void pushSessionToServer(session);
  return session;
}

export async function fetchCustomerSuggestions(
  session: ChatSession,
  language: 'en' | 'ar'
): Promise<string[]> {
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'suggest_replies',
        audience: 'customer',
        language,
        visitorName: session.visitorName,
        messages: session.messages,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.suggestions) && data.suggestions.length > 0) {
        return data.suggestions.filter((s: unknown) => typeof s === 'string' && s.trim());
      }
    }
  } catch {
    // Fallback below
  }
  return language === 'ar'
    ? [
        'كم التكلفة والمدة التقديرية؟',
        'هل يوجد عرض حي للنظام؟',
        'ما التقنيات المناسبة لمشروعي؟',
      ]
    : [
        'What is the estimated cost & timeline?',
        'Can I see a live demo?',
        'Which tech stack do you recommend?',
      ];
}

export async function fetchAiSuggestedReplies(
  session: ChatSession,
  agentName: string
): Promise<string[]> {
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'suggest_replies',
        visitorName: session.visitorName,
        agentName,
        messages: session.messages,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.suggestions) && data.suggestions.length > 0) {
        return data.suggestions.filter((s: unknown) => typeof s === 'string' && s.trim());
      }
    }
  } catch {
    // Fallback below
  }
  return [
    `Hello ${session.visitorName || 'there'}, ${agentName} here. Could you share your target timeline?`,
    'We can scope this as Custom Code or WordPress / Shopify / Odoo based on your budget.',
    'For immediate assistance, feel free to connect using our helpline.',
  ];
}
