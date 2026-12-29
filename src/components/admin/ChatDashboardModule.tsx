import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  UserCheck,
  MessageSquare,
  Send,
  PhoneCall,
  CheckCircle2,
  Clock,
  RefreshCw,
  Sparkles,
  Save,
  ExternalLink,
  Mail,
  Loader2,
} from 'lucide-react';
import {
  getChatwootConfig,
  initChatwoot,
  saveChatwootConfig,
} from '../../utils/chatwoot';
import {
  buildVisitorWhatsAppUrl,
  buildWhatsAppUrl,
  CHAT_UPDATED_EVENT,
  fetchAiSuggestedReplies,
  getBotTrainingPrompt,
  getChatSessions,
  getLearnedQa,
  reportTypingStatus,
  saveBotTrainingPrompt,
  saveLearnedQaEntry,
  sendHumanAgentReply,
  syncChatStateFromServer,
  updateChatSessionStatus,
  type ChatSession,
  type ChatSessionStatus,
  type LearnedQaEntry,
} from '../../services/chatService';
import { ChatMessageText } from '../chat/ChatMessageText';
import { FacebookIcon, InstagramIcon, LinkedInIcon, WhatsAppIcon } from '../common/SocialIcons';

interface ChatDashboardModuleProps {
  agentName?: string;
}

const DEFAULT_ESTIMATED_REPLIES = [
  'Hi! I am a CodesNStack senior architect. Could you share your target launch timeline?',
  'We can deliver this using Custom Code or WordPress / Shopify / Odoo depending on your budget.',
  'For a rough estimate: WordPress/Shopify builds take 2–4 weeks; Custom ERPs & Mobile Apps are scoped by modules.',
  'Let us hop on a quick WhatsApp call (+968 7419 8879) to finalize scope and pricing.',
];

function buildChatTranscriptBody(session: ChatSession): string {
  const header = [
    `Hello ${session.visitorName || 'there'},`,
    '',
    'Thank you for chatting with CodesNStack. Below is a copy of our conversation for your reference:',
    '',
    '--- Chat History ---',
  ];
  const lines = session.messages.map((m) => {
    const time = m.timestamp ? new Date(m.timestamp).toLocaleString() : '';
    return `[${m.senderName}${time ? ` - ${time}` : ''}]: ${m.text}`;
  });
  const footer = [
    '--- End of Chat History ---',
    '',
    'Best regards,',
    'CodesNStack Team',
    'Email: contact@codesnstack.com',
    'WhatsApp: +968 7419 8879',
    'https://codesnstack.com',
  ];
  return [...header, ...lines, ...footer].join('\n');
}

export const ChatDashboardModule: React.FC<ChatDashboardModuleProps> = ({
  agentName = 'CodesNStack Human Agent',
}) => {
  const [sessions, setSessions] = useState<ChatSession[]>(() => getChatSessions());
  const [filter, setFilter] = useState<'all' | ChatSessionStatus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const all = getChatSessions();
    return all[0]?.id || null;
  });
  const [replyText, setReplyText] = useState('');
  const [llmProvider, setLlmProvider] = useState<string>('self-learning-agent');
  const [showTraining, setShowTraining] = useState(false);
  const [trainingPrompt, setTrainingPrompt] = useState<string>(() => getBotTrainingPrompt());
  const [trainingSaved, setTrainingSaved] = useState(false);
  const [learnedQa, setLearnedQa] = useState<LearnedQaEntry[]>(() => getLearnedQa());
  const [newQaQ, setNewQaQ] = useState('');
  const [newQaA, setNewQaA] = useState('');
  const [showChatwoot, setShowChatwoot] = useState(false);
  const [showChatwootEmbed, setShowChatwootEmbed] = useState(false);
  const [chatwootUrl, setChatwootUrl] = useState<string>(() => getChatwootConfig().baseUrl);
  const [chatwootToken, setChatwootToken] = useState<string>(() => getChatwootConfig().websiteToken);
  const [chatwootSaved, setChatwootSaved] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sendingLead, setSendingLead] = useState(false);
  const [emailStatus, setEmailStatus] = useState<string | null>(null);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailSubject, setEmailSubject] = useState('CodesNStack — Following up on your Live Chat');
  const [emailMessage, setEmailMessage] = useState('');
  const [emailIncludeHistory, setEmailIncludeHistory] = useState(true);
  const [emailAddToLeads, setEmailAddToLeads] = useState(true);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>(DEFAULT_ESTIMATED_REPLIES);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [typingMap, setTypingMap] = useState<Record<string, { who: 'visitor' | 'agent'; name: string }>>({});
  const [sendingReply, setSendingReply] = useState(false);
  const lastAgentTypingRef = useRef<number>(0);

  const openHostingerEmailModal = (session: ChatSession) => {
    if (!session.visitorEmail) return;
    setEmailSubject('CodesNStack — Following up on your Live Chat');
    setEmailMessage(
      `Thank you for reaching out regarding your project. Before we prepare your official proposal and timeline, could you please confirm your preferred budget range and target launch date?`
    );
    setEmailIncludeHistory(true);
    setEmailAddToLeads(true);
    setEmailModalOpen(true);
  };

  const handleSendHostingerEmail = async (session: ChatSession) => {
    if (!session.visitorEmail) return;
    if (!emailMessage.trim()) {
      setEmailStatus('Please enter the email message / final question before sending.');
      return;
    }
    setSendingEmail(true);
    setEmailStatus(null);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send_email',
          to: session.visitorEmail,
          visitorName: session.visitorName,
          visitorPhone: session.visitorPhone || '',
          messages: session.messages,
          subject: emailSubject.trim() || 'CodesNStack — Following up on your Live Chat',
          emailMessage: emailMessage.trim(),
          includeHistory: emailIncludeHistory,
          addToLeads: emailAddToLeads,
          text: buildChatTranscriptBody(session),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const sentNote = data.savedToSent ? ` (saved in ${data.sentFolder || 'Sent'})` : '';
        const leadNote = data.inquiryId ? ' • Added to Enquiries' : '';
        setEmailStatus(`Sent from contact@codesnstack.com to ${session.visitorEmail}${sentNote}${leadNote}`);
        setEmailModalOpen(false);
      } else {
        setEmailStatus(data.error || 'Failed to send email via Hostinger SMTP.');
      }
    } catch {
      setEmailStatus('Network error while sending email.');
    } finally {
      setSendingEmail(false);
      setTimeout(() => setEmailStatus(null), 6000);
    }
  };

  const handleSendToLeads = async (session: ChatSession) => {
    if (!session.visitorEmail) return;
    setSendingLead(true);
    setEmailStatus(null);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send_to_leads',
          name: session.visitorName,
          email: session.visitorEmail,
          phone: session.visitorPhone || '',
          note: buildChatTranscriptBody(session).slice(0, 3500),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setEmailStatus(`Added ${session.visitorName} to Enquiries / Leads.`);
      } else {
        setEmailStatus(data.error || 'Failed to add lead to Enquiries.');
      }
    } catch {
      setEmailStatus('Network error while adding lead.');
    } finally {
      setSendingLead(false);
      setTimeout(() => setEmailStatus(null), 5000);
    }
  };

  const refresh = useCallback(() => {
    const next = getChatSessions();
    setSessions(next);
    setLearnedQa(getLearnedQa());
    if (!selectedId && next[0]) setSelectedId(next[0].id);
  }, [selectedId]);

  useEffect(() => {
    window.addEventListener(CHAT_UPDATED_EVENT, refresh);
    window.addEventListener('storage', refresh);

    const pollServer = async () => {
      const synced = await syncChatStateFromServer();
      if (synced?.provider) setLlmProvider(synced.provider);
      if (synced?.typingMap) setTypingMap(synced.typingMap);
    };
    void pollServer();
    const timer = window.setInterval(pollServer, 3000);

    return () => {
      window.removeEventListener(CHAT_UPDATED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
      window.clearInterval(timer);
    };
  }, [refresh]);

  const handleSaveTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveBotTrainingPrompt(trainingPrompt);
    setTrainingSaved(true);
    setTimeout(() => setTrainingSaved(false), 2000);
  };

  const handleAddQa = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQaQ.trim() || !newQaA.trim()) return;
    const updated = saveLearnedQaEntry({
      question: newQaQ,
      answer: newQaA,
      source: 'manual',
      score: 5,
    });
    setLearnedQa(updated);
    setNewQaQ('');
    setNewQaA('');
  };

  const handleSaveChatwoot = (e: React.FormEvent) => {
    e.preventDefault();
    saveChatwootConfig({
      baseUrl: chatwootUrl,
      websiteToken: chatwootToken,
      enabled: Boolean(chatwootToken.trim()),
    });
    initChatwoot('en');
    setChatwootSaved(true);
    setTimeout(() => setChatwootSaved(false), 2000);
  };

  // Hide welcome-only sessions (no visitor message yet) from the Admin Live Chat panel
  const visibleSessions = useMemo(
    () =>
      sessions.filter((s) =>
        s.messages.some((m) => m.sender === 'visitor' || m.sender === 'agent')
      ),
    [sessions]
  );

  const stats = useMemo(() => {
    const total = visibleSessions.length;
    const waitingHuman = visibleSessions.filter((s) => s.status === 'human_requested').length;
    const activeHuman = visibleSessions.filter((s) => s.status === 'human_active').length;
    const botHandled = visibleSessions.filter((s) => s.status === 'bot_active').length;
    return { total, waitingHuman, activeHuman, botHandled };
  }, [visibleSessions]);

  const filteredSessions = useMemo(
    () => (filter === 'all' ? visibleSessions : visibleSessions.filter((s) => s.status === filter)),
    [visibleSessions, filter]
  );

  const activeSession = useMemo(
    () => visibleSessions.find((s) => s.id === selectedId) || filteredSessions[0] || null,
    [visibleSessions, selectedId, filteredSessions]
  );

  const loadAiSuggestions = useCallback(async () => {
    if (!activeSession) return;
    setLoadingSuggestions(true);
    try {
      const next = await fetchAiSuggestedReplies(activeSession, agentName);
      setAiSuggestions(next);
    } finally {
      setLoadingSuggestions(false);
    }
  }, [activeSession, agentName]);

  useEffect(() => {
    const current = sessions.find((s) => s.id === (selectedId || filteredSessions[0]?.id));
    if (!current || current.status === 'resolved') return;
    let cancelled = false;
    fetchAiSuggestedReplies(current, agentName).then((next) => {
      if (!cancelled) setAiSuggestions(next);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedId, sessions, filteredSessions, agentName]);

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || activeSession.status === 'resolved' || !replyText.trim() || sendingReply) return;
    setSendingReply(true);
    reportTypingStatus(activeSession.id, 'agent', agentName, false);
    sendHumanAgentReply(activeSession.id, replyText, agentName);
    setReplyText('');
    refresh();
    window.setTimeout(() => setSendingReply(false), 300);
  };

  const handleStatusChange = (status: ChatSessionStatus) => {
    if (!activeSession) return;
    updateChatSessionStatus(activeSession.id, status, agentName);
    refresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-cyan-500" />
            <span>Live Chat Console — AI Bots & Human Agents</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Logged in as <span className="font-bold text-emerald-700 dark:text-emerald-400">{agentName}</span> • Monitor AI chats, accept human handoffs, or follow up on WhatsApp (+968 7419 8879).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold ${llmProvider === 'self-learning-agent' ? 'status-pill-paused' : 'status-pill-active'
              }`}
            title="Active LLM provider from /api/chat"
          >
            LLM: {llmProvider}
          </span>
          <button
            type="button"
            onClick={() => setShowTraining((v) => !v)}
            className="btn-secondary-outline px-3 py-2 rounded-xl text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>Train AI Bot ({learnedQa.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setShowChatwoot((v) => !v)}
            className="btn-secondary-outline px-3 py-2 rounded-xl text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 text-sky-500" />
            <span>Chatwoot Dashboard</span>
          </button>
          <a
            href={buildWhatsAppUrl('Hello! Reaching out from the CodesNStack Agent Chat Dashboard.')}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>Open WhatsApp (+968 7419 8879)</span>
          </a>
          <button
            type="button"
            onClick={refresh}
            className="btn-secondary-outline px-3 py-2 rounded-xl text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Train AI Bot Panel */}
      {showTraining && (
        <form onSubmit={handleSaveTraining} className="surface-bento rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-indigo-500" />
                <span>AI Agent Training & Knowledge Base</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Customize the system instructions used by <code className="font-mono">/api/chat</code> when answering visitor questions.
              </p>
            </div>
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{trainingSaved ? 'Saved!' : 'Save Training'}</span>
            </button>
          </div>
          <textarea
            rows={5}
            value={trainingPrompt}
            onChange={(e) => setTrainingPrompt(e.target.value)}
            aria-label="AI Bot Training Prompt"
            className="w-full text-xs font-mono p-3 rounded-xl bg-slate-50 dark:bg-dark-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
          />

          {/* Self-Learning Q&A Memory */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Self-Learned Q&amp;A Memory ({learnedQa.length} entries)
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Every human agent reply and thumbs-up visitor feedback automatically trains the AI assistant here. You can also add Q&amp;A pairs manually.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
              <input
                type="text"
                value={newQaQ}
                onChange={(e) => setNewQaQ(e.target.value)}
                placeholder="Customer question..."
                aria-label="Training Question"
                className="md:col-span-5 text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-dark-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              />
              <input
                type="text"
                value={newQaA}
                onChange={(e) => setNewQaA(e.target.value)}
                placeholder="Ideal trained answer..."
                aria-label="Training Answer"
                className="md:col-span-5 text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-dark-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              />
              <button
                type="button"
                onClick={handleAddQa}
                className="md:col-span-2 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
              >
                + Teach Bot
              </button>
            </div>
            {learnedQa.length > 0 && (
              <div className="max-h-40 overflow-y-auto divide-y divide-slate-200/70 dark:divide-slate-800/70 rounded-xl border border-slate-200 dark:border-slate-800">
                {learnedQa.slice(0, 10).map((qa) => (
                  <div key={qa.id} className="p-2.5 text-[11px] space-y-0.5 bg-white/60 dark:bg-dark-950/60">
                    <div className="font-semibold text-slate-900 dark:text-white flex items-center justify-between gap-2">
                      <span className="truncate">Q: {qa.question}</span>
                      <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] shrink-0">
                        {qa.source} • score {qa.score}
                      </span>
                    </div>
                    <div className="text-slate-600 dark:text-slate-400">A: {qa.answer}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>
      )}

      {/* Chatwoot Free Integration Panel */}
      {showChatwoot && (
        <form onSubmit={handleSaveChatwoot} className="surface-bento rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Chatwoot Free Live Inbox Integration</span>
                <span className={chatwootToken.trim() ? 'status-pill-active px-2 py-0.5 rounded-full text-[10px]' : 'status-pill-paused px-2 py-0.5 rounded-full text-[10px]'}>
                  {chatwootToken.trim() ? 'Token Configured' : 'Setup Needed'}
                </span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Connect your free Chatwoot cloud or self-hosted inbox. When configured, &quot;Real Human Agent&quot; hands off directly to Chatwoot.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowChatwootEmbed((v) => !v)}
                className="btn-secondary-outline px-3 py-1.5 rounded-xl text-xs cursor-pointer"
              >
                {showChatwootEmbed ? 'Hide Live Embed' : 'Embed Live Dashboard'}
              </button>
              <a
                href={chatwootUrl || 'https://app.chatwoot.com'}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary-outline px-3 py-1.5 rounded-xl text-xs inline-flex items-center gap-1"
              >
                <span>Open Chatwoot</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{chatwootSaved ? 'Chatwoot Saved!' : 'Save Chatwoot'}</span>
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Chatwoot Base URL
              </label>
              <input
                type="url"
                value={chatwootUrl}
                onChange={(e) => setChatwootUrl(e.target.value)}
                placeholder="https://app.chatwoot.com"
                aria-label="Chatwoot Base URL"
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-dark-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Website Inbox Token
              </label>
              <input
                type="text"
                value={chatwootToken}
                onChange={(e) => setChatwootToken(e.target.value)}
                placeholder="Paste free Chatwoot website_token"
                aria-label="Chatwoot Website Token"
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-dark-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>

          {showChatwootEmbed && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl px-3 py-2">
                <span>
                  Note: <code className="font-mono">app.chatwoot.com</code> sends <code className="font-mono">X-Frame-Options</code> that blocks iframes in some browsers. If the frame below appears blank, open the dashboard directly.
                </span>
                <a
                  href={`${(chatwootUrl || 'https://app.chatwoot.com').replace(/\/$/, '')}/app/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold inline-flex items-center gap-1 shrink-0"
                >
                  <span>Open Chatwoot Dashboard</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <iframe
                title="Live Chatwoot Dashboard"
                src={`${(chatwootUrl || 'https://app.chatwoot.com').replace(/\/$/, '')}/app/`}
                className="w-full h-[520px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                allow="microphone; camera"
              />
            </div>
          )}

          {/* Connected Social Pages */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="font-semibold text-slate-600 dark:text-slate-300">Connected Channels:</span>
            <a
              href="https://www.facebook.com/CodesNStack"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/30 font-semibold"
            >
              <FacebookIcon className="w-3.5 h-3.5" />
              <span>Facebook /CodesNStack</span>
            </a>
            <a
              href="https://www.instagram.com/codesnstack.ai/?utm_source=ig_web_button_share_sheet"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-pink-500/10 text-pink-700 dark:text-pink-300 border border-pink-500/30 font-semibold"
            >
              <InstagramIcon className="w-3.5 h-3.5" />
              <span>Instagram @codesnstack.ai</span>
            </a>
            <a
              href="https://www.linkedin.com/company/codesnstack"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/30 font-semibold"
            >
              <LinkedInIcon className="w-3.5 h-3.5" />
              <span>LinkedIn /company/codesnstack</span>
            </a>
            <a
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-semibold"
            >
              <WhatsAppIcon className="w-3.5 h-3.5" />
              <span>WhatsApp +968 7419 8879</span>
            </a>
          </div>
        </form>
      )}

      {/* KPI Bento */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-bento rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Conversations</div>
          <div className="text-2xl font-bold mt-1 admin-metric-value-blue">{stats.total}</div>
        </div>
        <div className="surface-bento rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-amber-500" /> Waiting for Human
          </div>
          <div className="text-2xl font-bold mt-1 admin-metric-value-amber">{stats.waitingHuman}</div>
        </div>
        <div className="surface-bento rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <UserCheck className="w-3.5 h-3.5 text-emerald-500" /> Active Human Chats
          </div>
          <div className="text-2xl font-bold mt-1 admin-metric-value-green">{stats.activeHuman}</div>
        </div>
        <div className="surface-bento rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Bot className="w-3.5 h-3.5 text-indigo-500" /> AI Bot Handled
          </div>
          <div className="text-2xl font-bold mt-1 admin-metric-value-blue">{stats.botHandled}</div>
        </div>
      </div>

      {/* Two-Pane Chat Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Queue */}
        <div className="lg:col-span-4 surface-bento rounded-2xl overflow-hidden flex flex-col max-h-[540px]">
          <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'All'],
                ['human_requested', 'Human Queue'],
                ['human_active', 'Active'],
                ['bot_active', 'Bot'],
                ['resolved', 'Resolved'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${filter === key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-200/70 dark:divide-slate-800/70">
            {filteredSessions.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">No conversations in this queue.</div>
            ) : (
              filteredSessions.map((s) => {
                const lastMsg = s.messages[s.messages.length - 1];
                const isSelected = activeSession?.id === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedId(s.id)}
                    className={`w-full text-left p-3.5 transition-colors cursor-pointer ${isSelected
                      ? 'bg-indigo-50/90 dark:bg-indigo-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {s.visitorName}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${s.status === 'human_requested'
                          ? 'status-pill-paused'
                          : s.status === 'human_active' || s.status === 'resolved'
                            ? 'status-pill-active'
                            : 'status-pill-ready'
                          }`}
                      >
                        {s.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate mt-1">
                      {lastMsg?.text || 'No messages yet'}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Thread */}
        <div className="lg:col-span-8 surface-bento rounded-2xl overflow-hidden flex flex-col min-h-[460px] max-h-[540px]">
          {activeSession ? (
            <>
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {activeSession.visitorName}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                    <span>{activeSession.visitorPhone || 'No phone'}</span>
                    <span>•</span>
                    <span>{activeSession.visitorEmail || 'No email'}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeSession.visitorPhone && (
                    <a
                      href={buildVisitorWhatsAppUrl(activeSession.visitorPhone, activeSession.visitorName)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>WhatsApp Lead</span>
                    </a>
                  )}
                  {activeSession.visitorEmail && (
                    <>
                      <button
                        type="button"
                        disabled={sendingEmail}
                        onClick={() => openHostingerEmailModal(activeSession)}
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                        title="Compose closing question & send chat reference from contact@codesnstack.com (saved in Hostinger Sent Items)"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>{sendingEmail ? 'Sending...' : 'Send via Hostinger'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={sendingLead}
                        onClick={() => void handleSendToLeads(activeSession)}
                        className="px-2.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                        title="Explicitly add this live chat contact into Enquiries / Leads"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>{sendingLead ? 'Adding...' : 'Add to Leads'}</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => handleStatusChange('human_active')}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Take Over (Human)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange('bot_active')}
                    className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    <span>Return to AI Bot</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange('resolved')}
                    className="btn-secondary-outline px-2.5 py-1.5 rounded-lg text-[11px] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Resolve</span>
                  </button>
                </div>
              </div>

              {emailStatus && (
                <div className="px-4 py-2 text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 border-b border-indigo-200 dark:border-indigo-800">
                  {emailStatus}
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 dark:bg-dark-950/70">
                {activeSession.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.sender === 'agent' || msg.sender === 'bot' ? 'items-end' : 'items-start'
                      }`}
                  >
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 mb-0.5 px-1">
                      {msg.senderName}
                    </span>
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${msg.sender === 'agent'
                        ? 'bg-emerald-600 text-white'
                        : msg.sender === 'bot'
                          ? 'bg-indigo-600 text-white'
                          : msg.sender === 'system'
                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800'
                            : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                        }`}
                    >
                      <ChatMessageText text={msg.text} />
                    </div>
                  </div>
                ))}
                {typingMap[activeSession.id]?.who === 'visitor' && (
                  <div className="flex flex-col items-start">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 mb-0.5 px-1">
                      {typingMap[activeSession.id].name} is typing
                    </span>
                    <div className="inline-flex items-center gap-1 rounded-2xl px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                )}
              </div>

              {activeSession.status === 'resolved' ? (
                <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border-t border-emerald-200 dark:border-emerald-800/70 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-800 dark:text-emerald-200">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    This query is marked as resolved. Agent replies are closed until the customer sends a new message (which reopens automatically).
                  </span>
                </div>
              ) : (
                <>
                  <div className="px-3 pt-2 bg-white dark:bg-dark-900 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-indigo-500" />
                        <span>AI Reply Suggestions for {agentName}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => void loadAiSuggestions()}
                        disabled={loadingSuggestions}
                        className="text-indigo-600 dark:text-sky-400 hover:underline cursor-pointer disabled:opacity-60"
                      >
                        {loadingSuggestions ? 'Refreshing...' : 'Refresh AI'}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {aiSuggestions.map((snippet) => (
                        <button
                          key={snippet}
                          type="button"
                          onClick={() => setReplyText(snippet)}
                          className="text-[10px] px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 truncate max-w-[300px] cursor-pointer"
                          title={snippet}
                        >
                          {snippet}
                        </button>
                      ))}
                    </div>
                  </div>

                  <form
                    onSubmit={handleSendReply}
                    className="p-3 bg-white dark:bg-dark-900 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => {
                        setReplyText(e.target.value);
                        if (activeSession && e.target.value.trim() && Date.now() - lastAgentTypingRef.current > 2500) {
                          lastAgentTypingRef.current = Date.now();
                          reportTypingStatus(activeSession.id, 'agent', agentName, true);
                        }
                      }}
                      placeholder={`Reply as ${agentName}...`}
                      aria-label="Human agent reply"
                      className="flex-1 text-xs px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      disabled={sendingReply}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {sendingReply ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      <span>{sendingReply ? 'Sending...' : 'Send Reply'}</span>
                    </button>
                  </form>
                </>
              )}
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
              Select a chat session to view or reply.
            </div>
          )}
        </div>
      </div>

      {/* Pre-Send Hostinger Email Composer Modal */}
      {emailModalOpen && activeSession && activeSession.visitorEmail && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Send Email via Hostinger (contact@codesnstack.com)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  To: <strong>{activeSession.visitorName}</strong> &lt;{activeSession.visitorEmail}&gt; • Saved in Sent Items (not Inbox)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEmailModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white text-sm font-bold px-2 py-1 cursor-pointer"
                aria-label="Close email modal"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Email Subject
                </label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Why are we emailing / Last question for the customer?
                </label>
                <textarea
                  rows={4}
                  value={emailMessage}
                  onChange={(e) => setEmailMessage(e.target.value)}
                  placeholder="Write your main follow-up message or final question for the customer..."
                  className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex flex-col gap-2 text-xs text-slate-700 dark:text-slate-300">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={emailIncludeHistory}
                    onChange={(e) => setEmailIncludeHistory(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>Include live chat transcript below as reference</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={emailAddToLeads}
                    onChange={(e) => setEmailAddToLeads(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>Also add this contact to Enquiries / Leads</span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEmailModalOpen(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sendingEmail || !emailMessage.trim()}
                onClick={() => void handleSendHostingerEmail(activeSession)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{sendingEmail ? 'Sending...' : 'Send Email Now'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
