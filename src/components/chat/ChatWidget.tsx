import React, { useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  X,
  Send,
  Bot,
  UserCheck,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
  Loader2,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import {
  askAiAgent,
  buildWhatsAppUrl,
  CHAT_UPDATED_EVENT,
  fetchCustomerSuggestions,
  getActiveVisitorSession,
  getChatSessions,
  recordBotFeedback,
  reportTypingStatus,
  requestHumanHandoff,
  sendResolveBeacon,
  startLiveChatSession,
  syncChatStateFromServer,
  type ChatSession,
} from '../../services/chatService';
import { isChatwootConfigured, openChatwoot } from '../../utils/chatwoot';
import { ChatMessageText } from './ChatMessageText';
import { WhatsAppIcon } from '../common/SocialIcons';
import {
  COUNTRY_DIAL_OPTIONS,
  detectLocalDialCode,
  detectVisitorDialCode,
  formatPhoneWithDialCode,
} from '../../utils/countryDialCode';

const QUICK_PROMPTS_EN = [
  'I need to ask about Products',
  'I need to ask about Services',
  'Custom ERP Estimate',
  'Android & iOS App Cost',
  'WordPress / Shopify Store',
  'Odoo ERP Setup',
  'AI & n8n Automation',
];

const QUICK_PROMPTS_AR = [
  'أرغب بالسؤال عن المنتجات',
  'أرغب بالسؤال عن الخدمات',
  'تقدير تكلفة نظام ERP',
  'تكلفة تطبيق Android و iOS',
  'متجر WordPress أو Shopify',
  'إعداد وتخصيص Odoo',
  'أتمتة الذكاء الاصطناعي و n8n',
];

export const ChatWidget: React.FC = () => {
  const { language } = useLanguage();
  const [isOpen, setIsOpen] = useState<boolean>(() => {
    try {
      const saved = sessionStorage.getItem('codesnstack_chat_open');
      // Default OPEN once the website loads so AI greets visitors immediately
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem('codesnstack_chat_open', isOpen ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }, [isOpen]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [agentTypingName, setAgentTypingName] = useState<string | null>(null);
  const [session, setSession] = useState<ChatSession | null>(null);
  const [dynamicPrompts, setDynamicPrompts] = useState<string[]>([]);
  const lastTypingSentRef = useRef<number>(0);
  const [leadName, setLeadName] = useState('');
  const [leadDialCode, setLeadDialCode] = useState<string>(() => detectLocalDialCode());
  const [leadPhone, setLeadPhone] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadError, setLeadError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    void detectVisitorDialCode().then((code) => {
      if (!cancelled && code) setLeadDialCode(code);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const sync = () => {
      const active = getActiveVisitorSession();
      if (!active) {
        setSession(null);
        return;
      }
      const savedReloadStatus = sessionStorage.getItem('codesnstack_last_reload_status');
      if (savedReloadStatus) {
        sessionStorage.removeItem('codesnstack_last_reload_status');
        const restoredSession = {
          ...active,
          status: savedReloadStatus as ChatSession['status'],
        };
        const all = getChatSessions().map((s) => (s.id === restoredSession.id ? restoredSession : s));
        try {
          localStorage.setItem('codesnstack_chat_sessions_v1', JSON.stringify(all));
        } catch {
          // Ignore storage errors
        }
        void fetch('/api/chat', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session: restoredSession }),
        }).catch(() => {});
        setSession(restoredSession);
        return;
      }
      const latest = getChatSessions().find((s) => s.id === active.id) || active;
      setSession(latest);
    };
    sync();

    const handlePageHide = (e: PageTransitionEvent) => {
      if (e.persisted) return;
      const active = getActiveVisitorSession();
      if (active && active.status !== 'resolved') {
        sessionStorage.setItem('codesnstack_last_reload_status', active.status);
        sendResolveBeacon(active.id);
      }
    };

    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener(CHAT_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);

    // Poll server fast (1s when open, 3s when closed) using single-session lookup
    // so human agent replies & typing status reflect nearly instantly.
    const poll = async () => {
      const active = getActiveVisitorSession();
      if (!active) return;
      const synced = await syncChatStateFromServer(active.id);
      if (synced?.typingMap?.[active.id]?.who === 'agent') {
        setAgentTypingName(synced.typingMap[active.id].name || 'Specialist');
      } else {
        setAgentTypingName(null);
      }
      sync();
    };
    void poll();
    const timer = window.setInterval(poll, isOpen ? 1000 : 3000);

    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener(CHAT_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
      window.clearInterval(timer);
    };
  }, [language, isOpen]);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, session?.messages.length]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const needsRegistration = !session || (!session.visitorEmail && !session.visitorPhone);

  const handleSend = async (textToSend?: string) => {
    const value = (textToSend ?? input).trim();
    if (!value || isThinking) return;
    if (!textToSend) setInput('');

    // If visitor asks a question before registering, save it and show the details form first
    if (needsRegistration || !session) {
      setPendingQuestion(value);
      return;
    }

    setIsThinking(true);
    try {
      const updated = await askAiAgent(session.id, value, language);
      if (updated) {
        setSession(updated);
        void fetchCustomerSuggestions(updated, language).then((next) => {
          if (next.length > 0) setDynamicPrompts(next);
        });
      }
    } finally {
      setIsThinking(false);
    }
  };

  const handleRequestHuman = () => {
    if (isChatwootConfigured() && openChatwoot()) {
      setIsOpen(false);
      return;
    }
    if (!session) return;
    const updated = requestHumanHandoff(session.id, language);
    if (updated) setSession(updated);
  };

  const handleStartLiveChat = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadError(null);
    if (!leadName.trim() || !leadPhone.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(leadEmail.trim())) {
      setLeadError(
        language === 'ar'
          ? 'يرجى إدخال الاسم ورقم الهاتف والبريد الإلكتروني بشكل صحيح.'
          : 'Please enter your name, phone number, and a valid email.'
      );
      return;
    }
    setIsStarting(true);
    try {
      const normalizedPhone = formatPhoneWithDialCode(leadDialCode, leadPhone);
      const created = await startLiveChatSession({
        name: leadName,
        phone: normalizedPhone,
        email: leadEmail,
        language,
      });
      setSession(created);
      const firstQ = pendingQuestion;
      setPendingQuestion(null);
      if (firstQ) {
        setIsThinking(true);
        try {
          const answered = await askAiAgent(created.id, firstQ, language);
          if (answered) {
            setSession(answered);
            void fetchCustomerSuggestions(answered, language).then((next) => {
              if (next.length > 0) setDynamicPrompts(next);
            });
          }
        } finally {
          setIsThinking(false);
        }
      }
    } finally {
      setIsStarting(false);
    }
  };

  const isHumanMode =
    session?.status === 'human_requested' || session?.status === 'human_active';
  const starterPrompts = language === 'ar' ? QUICK_PROMPTS_AR : QUICK_PROMPTS_EN;
  const prompts =
    session && session.messages.length > 1 && dynamicPrompts.length > 0
      ? dynamicPrompts
      : starterPrompts;
  const sidePos = language === 'ar' ? 'left-4 sm:left-6' : 'right-4 sm:right-6';

  return (
    <div className={`fixed bottom-4 sm:bottom-6 ${sidePos} z-50 flex flex-col items-end gap-2.5`}>
      {isOpen && (
        <div
          role="dialog"
          aria-label={language === 'ar' ? 'محادثة CodesNStack' : 'CodesNStack Live Chat'}
          className="w-[calc(100vw-2rem)] sm:w-[380px] max-h-[540px] flex flex-col rounded-2xl overflow-hidden surface-bento shadow-2xl border border-slate-200 dark:border-slate-700/80"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                {isHumanMode ? <UserCheck className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">
                  {isHumanMode
                    ? language === 'ar'
                      ? 'وكيل بشري — CodesNStack'
                      : 'Human Agent Queue'
                    : language === 'ar'
                      ? 'مساعد CodesNStack الذكي'
                      : 'CodesNStack AI Assistant'}
                </div>
                <div className="text-[10px] text-white/85 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                  <span>
                    {session?.status === 'human_active'
                      ? language === 'ar'
                        ? `${session.assignedAgent || 'مختص بشري'} متصل الآن`
                        : `${session.assignedAgent || 'Specialist'} is assisting you`
                      : session?.status === 'human_requested'
                        ? language === 'ar'
                          ? 'بانتظار رد الموظف البشري'
                          : 'Waiting for Human Agent'
                        : session?.status === 'resolved'
                          ? language === 'ar'
                            ? 'مغلق • أرسل رسالة لاستفسار جديد'
                            : 'Resolved • Send a message to reopen'
                          : language === 'ar'
                            ? 'محادثة مباشرة بالذكاء الاصطناعي'
                            : 'Live AI & Human Support'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={language === 'ar' ? 'إغلاق المحادثة' : 'Close chat'}
                className="p-1 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {needsRegistration && pendingQuestion ? (
            <form
              onSubmit={handleStartLiveChat}
              className="p-4 space-y-3 bg-slate-50 dark:bg-dark-950/90"
            >
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                {language === 'ar'
                  ? 'أدخل بياناتك لإكمال المحادثة'
                  : 'Quick Details to Answer Your Question'}
              </div>
              <div className="text-[11px] px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800/60">
                &ldquo;{pendingQuestion}&rdquo;
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                {language === 'ar'
                  ? 'أدخل اسمك ورقم هاتفك وبريدك الإلكتروني لنبدأ المحادثة مباشرة.'
                  : 'Enter your name, email, and phone number so our AI & human specialists can reply and follow up via our helpline or email.'}
              </p>
              {leadError && (
                <div className="text-[11px] text-red-600 dark:text-red-400 font-semibold">
                  {leadError}
                </div>
              )}
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {language === 'ar' ? 'الاسم الكامل' : 'Full Name'}
                </label>
                <input
                  type="text"
                  required
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  placeholder={language === 'ar' ? 'أدخل اسمك' : 'Your name'}
                  aria-label="Chat Visitor Name"
                  className="w-full text-xs px-3 py-2 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {language === 'ar' ? 'رقم الهاتف' : 'Phone Number'}
                </label>
                <div className="flex items-center gap-1.5">
                  <select
                    value={leadDialCode}
                    onChange={(e) => setLeadDialCode(e.target.value)}
                    aria-label="Country Dial Code"
                    className="text-xs px-2 py-2 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 shrink-0"
                  >
                    {COUNTRY_DIAL_OPTIONS.map((c) => (
                      <option key={`${c.iso}-${c.code}`} value={c.code}>
                        {c.iso} {c.code}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    required
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    placeholder="94122731"
                    aria-label="Chat Visitor Phone"
                    className="flex-1 min-w-0 text-xs px-3 py-2 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {language === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <input
                  type="email"
                  required
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  placeholder="you@company.com"
                  aria-label="Chat Visitor Email"
                  className="w-full text-xs px-3 py-2 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
                />
              </div>
              <button
                type="submit"
                disabled={isStarting}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {isStarting
                  ? language === 'ar'
                    ? 'جاري البدء...'
                    : 'Starting Live Chat...'
                  : language === 'ar'
                    ? 'بدء المحادثة المباشرة'
                    : 'Start Live Chat'}
              </button>
            </form>
          ) : needsRegistration ? (
            <>
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50 dark:bg-dark-950/90 min-h-[180px] max-h-[260px]">
                <div className="flex flex-col items-start">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 mb-0.5 px-1">
                    CodesNStack AI
                  </span>
                  <div className="max-w-[90%] rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs leading-relaxed bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700">
                    {language === 'ar'
                      ? 'مرحباً بك في CodesNStack! كيف يمكننا مساعدتك اليوم؟ اسأل عن منتجاتنا أو خدماتنا أو اطلب تقدير تكلفة.'
                      : 'Welcome to CodesNStack! How can we help you today? Ask about our products, services, or request a project estimate.'}
                  </div>
                </div>
              </div>

              <div className="px-3 py-2 bg-white dark:bg-dark-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-1.5">
                {starterPrompts.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleSend(p)}
                    className="text-[10px] font-semibold px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSend();
                }}
                className="p-2.5 bg-white dark:bg-dark-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={language === 'ar' ? 'كيف يمكننا مساعدتك؟' : 'How can we help you?'}
                  aria-label={language === 'ar' ? 'رسالة الدردشة' : 'Chat message'}
                  className="flex-1 text-xs px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  aria-label={language === 'ar' ? 'إرسال' : 'Send message'}
                  className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-colors cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50 dark:bg-dark-950/90 min-h-[250px] max-h-[320px]">
            {session.messages.map((msg) => {
              if (msg.sender === 'system') {
                return (
                  <div
                    key={msg.id}
                    className="text-[11px] text-center px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60"
                  >
                    <ChatMessageText text={msg.text} />
                  </div>
                );
              }
              const isVisitor = msg.sender === 'visitor';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isVisitor ? 'items-end' : 'items-start'}`}
                >
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 mb-0.5 px-1">
                    {msg.senderName}
                  </span>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                      isVisitor
                        ? 'bg-indigo-600 text-white rounded-br-sm'
                        : msg.sender === 'agent'
                          ? 'bg-emerald-600 text-white rounded-bl-sm'
                          : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-sm'
                    }`}
                  >
                    <ChatMessageText text={msg.text} />
                  </div>
                  {msg.sender === 'bot' && (
                    <div className="flex items-center gap-1.5 mt-1 px-1">
                      <button
                        type="button"
                        onClick={() => {
                          const updated = recordBotFeedback(session.id, msg.id, 'up');
                          if (updated) setSession(updated);
                        }}
                        aria-label="Helpful answer"
                        title={language === 'ar' ? 'إجابة مفيدة' : 'Helpful answer'}
                        className={`p-1 rounded transition-colors cursor-pointer ${
                          msg.feedback === 'up'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400 hover:text-emerald-500'
                        }`}
                      >
                        <ThumbsUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = recordBotFeedback(session.id, msg.id, 'down');
                          if (updated) setSession(updated);
                        }}
                        aria-label="Improve answer"
                        title={language === 'ar' ? 'تحسين الإجابة' : 'Improve answer'}
                        className={`p-1 rounded transition-colors cursor-pointer ${
                          msg.feedback === 'down'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-400 hover:text-amber-500'
                        }`}
                      >
                        <ThumbsDown className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            {(isThinking || agentTypingName) && (
              <div className="flex flex-col items-start">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 mb-0.5 px-1">
                  {agentTypingName ? `${agentTypingName} is typing` : 'CodesNStack AI'}
                </span>
                <div className="inline-flex items-center gap-1 rounded-2xl px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick Prompts + Human Handoff Bar */}
          <div className="px-3 py-2 bg-white dark:bg-dark-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-1.5">
            {prompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleSend(p)}
                className="text-[10px] font-semibold px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
              >
                {p}
              </button>
            ))}
            {!isHumanMode && (
              <button
                type="button"
                onClick={handleRequestHuman}
                className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700/60 inline-flex items-center gap-1 cursor-pointer"
              >
                <UserCheck className="w-3 h-3" />
                <span>{language === 'ar' ? 'تحويل لموظف بشري' : 'Real Human Agent'}</span>
              </button>
            )}
          </div>

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-2.5 bg-white dark:bg-dark-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (session && e.target.value.trim() && Date.now() - lastTypingSentRef.current > 2500) {
                  lastTypingSentRef.current = Date.now();
                  reportTypingStatus(session.id, 'visitor', session.visitorName || 'Visitor', true);
                }
              }}
              placeholder={
                language === 'ar'
                  ? 'اكتب استفسارك هنا...'
                  : 'Ask AI or type "human agent"...'
              }
              aria-label={language === 'ar' ? 'رسالة الدردشة' : 'Chat message'}
              className="flex-1 text-xs px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={isThinking}
              aria-label={language === 'ar' ? 'إرسال' : 'Send message'}
              className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-colors cursor-pointer shrink-0 disabled:opacity-60"
            >
              {isThinking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
            </>
          )}
        </div>
      )}

      {/* Floating Launcher Row: WhatsApp + Chat with Us */}
      <div className="flex items-center gap-2">
        <a
          href={buildWhatsAppUrl()}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Connect on WhatsApp"
          className="px-3.5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 inline-flex items-center gap-1.5 transition-transform hover:scale-105"
        >
          <WhatsAppIcon className="w-4 h-4" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>

        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-expanded={isOpen}
          aria-label={language === 'ar' ? 'تحدث معنا' : 'Chat with Us'}
          className="px-4 py-2.5 rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white text-xs font-extrabold shadow-lg shadow-indigo-600/30 inline-flex items-center gap-2 transition-transform hover:scale-105 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <MessageSquare className="w-4 h-4" />
          <span>{language === 'ar' ? 'تحدث معنا' : 'Chat with Us'}</span>
        </button>
      </div>
    </div>
  );
};
