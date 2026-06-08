/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Plus,
  Trash2,
  Lock,
  LogOut,
  AlertTriangle,
  Send,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
  Menu,
  X,
  ChevronRight,
  BookOpen,
  User as UserIcon,
  PieChart as PieChartIcon
} from 'lucide-react';
import { User, FAQ, ChatSession, ChatMessage } from './types';
import AdminDashboard from './components/AdminDashboard';

export default function App() {
  // Navigation view mode for admin users
  const [viewMode, setViewMode] = useState<'chat' | 'admin'>('chat');

  // Authentication & Profile States
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [showAuthDialog, setShowAuthDialog] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  
  // Auth Form parameters
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authError, setAuthError] = useState('');

  // Primary Panel state management
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Conversational states
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [currentInput, setCurrentInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState<{ [msgId: string]: 'up' | 'down' }>({});

  const [errorMessage, setErrorMessage] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Quick replies / smart suggestions
  const quickRepliesPresets = [
    { label: 'Pay Tuition', text: 'How do I pay tuition fees using Zanaco Billmuster?' },
    { label: 'Exam Eligibility', text: 'What are sessional exam rules (the 80% attendance regulation)?' },
    { label: 'Hostel Booking', text: 'How do I apply for student on-campus housing hostels?' },
    { label: 'ICT Wi-Fi Help', text: 'How do I activate my school email and connect to campus Wi-Fi?' }
  ];

  // Bootstrap state from localStorage
  useEffect(() => {
    const savedToken = localStorage.getItem('mukuba_token');
    const savedUser = localStorage.getItem('mukuba_user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem('mukuba_token');
        localStorage.removeItem('mukuba_user');
      }
    }
  }, []);

  // Sync sessions when auth token changes
  useEffect(() => {
    fetchChatSessions();
  }, [token]);

  // Scroll to bottom whenever messages list or sending state updates
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatSessions, activeSessionId, isSending]);

  // --- API CALL HANDLERS ---

  const fetchChatSessions = async () => {
    try {
      const headers: HeadersInit = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch('/api/chat/sessions', { headers });
      if (res.ok) {
        const data = await res.json();
        setChatSessions(data);
        if (data.length > 0 && !activeSessionId) {
          setActiveSessionId(data[0].id);
        }
      }
    } catch (err) {
      console.error('Error fetching chat sessions:', err);
    }
  };

  const handleCreateNewChat = async (title?: string) => {
    try {
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/chat/sessions', {
        method: 'POST',
        headers,
        body: JSON.stringify({ title: title || `Consultation #${chatSessions.length + 1}` })
      });

      if (res.ok) {
        const newSession = await res.json();
        setChatSessions(prev => [newSession, ...prev]);
        setActiveSessionId(newSession.id);
        setSidebarOpen(false); // Close on mobile drawers
      }
    } catch (err) {
      console.error('Error creating new session:', err);
    }
  };

  const handleDeleteSession = async (sid: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const headers: HeadersInit = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(`/api/chat/sessions/${sid}`, {
        method: 'DELETE',
        headers
      });
      if (res.ok) {
        setChatSessions(prev => prev.filter(s => s.id !== sid));
        if (activeSessionId === sid) {
          const rest = chatSessions.filter(s => s.id !== sid);
          setActiveSessionId(rest.length > 0 ? rest[0].id : null);
        }
      }
    } catch (err) {
      console.error('Error deleting session:', err);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const rawText = textToSend !== undefined ? textToSend : currentInput;
    if (!rawText.trim() || isSending) return;

    let sId = activeSessionId;
    if (!sId) {
      try {
        const headers: HeadersInit = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch('/api/chat/sessions', {
          method: 'POST',
          headers,
          body: JSON.stringify({ title: rawText.substring(0, 24) + (rawText.length > 24 ? '...' : '') })
        });

        if (res.ok) {
          const newSession = await res.json();
          setChatSessions(prev => [newSession, ...prev]);
          sId = newSession.id;
          setActiveSessionId(newSession.id);
        } else {
          setErrorMessage('Could not initialize consultation session.');
          return;
        }
      } catch (err) {
        setErrorMessage('Failed to connect to the academic chatbot server.');
        return;
      }
    }

    const currentMsgText = rawText;
    if (textToSend === undefined) {
      setCurrentInput('');
    }
    setIsSending(true);
    setErrorMessage('');

    // Pre-emptively append User Message in client state for visual snappiness
    setChatSessions(prev => prev.map(session => {
      if (session.id === sId) {
        return {
          ...session,
          messages: [
            ...session.messages,
            {
              id: `temp-msg-${Date.now()}`,
              role: 'user',
              content: currentMsgText,
              timestamp: new Date().toISOString()
            }
          ]
        };
      }
      return session;
    }));

    try {
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch('/api/chat/message', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sessionId: sId,
          messageText: currentMsgText
        })
      });

      if (response.ok) {
        const data = await response.json();
        // Server replied successfully. Refresh active sessions with grounded response APIs
        setChatSessions(prev => prev.map(session => {
          if (session.id === sId) {
            const userMsg: ChatMessage = {
              id: `msg-${Date.now()}-user`,
              role: 'user',
              content: currentMsgText,
              timestamp: new Date().toISOString()
            };
            const modelMsg: ChatMessage = {
              id: `msg-${Date.now()}-model`,
              role: 'model',
              content: data.modelResponse,
              timestamp: new Date().toISOString(),
              sources: data.sources
            };
            return {
              ...session,
              messages: [...session.messages.filter(m => !m.id.startsWith('temp-msg-')), userMsg, modelMsg]
            };
          }
          return session;
        }));
      } else {
        const errData = await response.json();
        setErrorMessage(errData.error || 'The virtual support agent is currently busy. Please retry.');
      }
    } catch (err) {
      setErrorMessage('Network connection lost. Failed to fetch response.');
    } finally {
      setIsSending(false);
    }
  };

  const handleFeedback = async (msgId: string, isPositive: boolean) => {
    if (feedbackSent[msgId]) return; // already rated
    try {
      const res = await fetch('/api/chat/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPositive })
      });
      if (res.ok) {
        setFeedbackSent(prev => ({
          ...prev,
          [msgId]: isPositive ? 'up' : 'down'
        }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authEmail || !authPassword) {
      setAuthError('Please fill out all credentials');
      return;
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail, password: authPassword })
      });

      if (res.ok) {
        const data = await res.json();
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem('mukuba_token', data.token);
        localStorage.setItem('mukuba_user', JSON.stringify(data.user));
        setShowAuthDialog(false);
        setAuthEmail('');
        setAuthPassword('');
      } else {
        const errorData = await res.json();
        setAuthError(errorData.error || 'Authentication failed');
      }
    } catch (err) {
      setAuthError('Connection failure during login.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authEmail || !authPassword || !authName) {
      setAuthError('Name, email, and password are required');
      return;
    }

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: authEmail,
          password: authPassword,
          name: authName,
          role: 'student'
        })
      });

      if (res.ok) {
        const data = await res.json();
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem('mukuba_token', data.token);
        localStorage.setItem('mukuba_user', JSON.stringify(data.user));
        setShowAuthDialog(false);
        setAuthEmail('');
        setAuthPassword('');
        setAuthName('');
      } else {
        const errorData = await res.json();
        setAuthError(errorData.error || 'Registration failed');
      }
    } catch (err) {
      setAuthError('Failed to establish account. Verify network.');
    }
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('mukuba_token');
    localStorage.removeItem('mukuba_user');
    setChatSessions([]);
    setActiveSessionId(null);
    setViewMode('chat');
  };

  const currentSession = chatSessions.find(s => s.id === activeSessionId);

  return (
    <div className="flex h-screen w-full bg-[#0a0f1d] text-slate-200 font-sans overflow-hidden">
      
      {/* MOBILE DRAWERS BACKDROP */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* LEFT SIDEBAR PANEL */}
      <aside className={`
        fixed inset-y-0 left-0 w-72 bg-[#0d1326] border-r border-slate-900 flex flex-col z-50 transition-transform duration-300 lg:static lg:translate-x-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        
        {/* Branding Area */}
        <div className="p-6 border-b border-slate-900/60 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center font-bold text-xl text-white shadow-lg shadow-emerald-950/30">
              M
            </div>
            <div>
              <h1 className="text-xs font-bold leading-tight tracking-wider uppercase text-emerald-400">
                MUKUBA UNIVERSITY
              </h1>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest font-mono">
                Support Assistant
              </p>
            </div>
          </div>
        </div>

        {/* Start consultation button */}
        <div className="p-4 shrink-0">
          <button
            onClick={() => handleCreateNewChat()}
            className="w-full flex items-center justify-center gap-2 p-3 bg-emerald-600/10 border border-emerald-500/20 hover:bg-emerald-600/20 text-emerald-400 text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat Session</span>
          </button>
        </div>

        {/* Navigation Lists */}
        <div className="flex-1 px-4 pb-4 overflow-y-auto space-y-4 font-sans">
          
          {user?.role === 'admin' && (
            <div className="p-1 animate-fade-in">
              <button
                onClick={() => {
                  setViewMode(viewMode === 'admin' ? 'chat' : 'admin');
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between p-3.5 rounded-xl cursor-pointer text-xs transition-all border ${
                  viewMode === 'admin'
                    ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-400 font-bold'
                    : 'bg-slate-900/50 border-slate-800/60 hover:bg-slate-800/40 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <PieChartIcon className="w-4 h-4 text-emerald-400" />
                  <span>Admin Dashboard</span>
                </div>
                <ChevronRight className={`w-3.5 h-3.5 text-slate-500 transition-transform ${viewMode === 'admin' ? 'rotate-90' : ''}`} />
              </button>
            </div>
          )}

          <div>
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 px-2 flex justify-between items-center">
              <span>Chat History</span>
              <span className="text-[9px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-400 font-mono">
                {chatSessions.length}
              </span>
            </div>

            {chatSessions.length === 0 ? (
              <div className="px-2 py-4 text-slate-500 text-xs italic text-center leading-relaxed">
                No saved chats. Ask a question to start fresh!
              </div>
            ) : (
              <div className="space-y-1">
                {chatSessions.map((session) => (
                  <div
                    key={session.id}
                    onClick={() => {
                      setActiveSessionId(session.id);
                      setSidebarOpen(false);
                    }}
                    className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer text-xs transition-all border ${
                      activeSessionId === session.id
                        ? 'bg-emerald-950/20 text-emerald-400 border-emerald-900/40 font-semibold'
                        : 'text-slate-400 border-transparent hover:bg-slate-800/40 hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 overflow-hidden mr-2">
                      <MessageSquare className="w-3.5 h-3.5 opacity-70 shrink-0" />
                      <span className="truncate" title={session.title}>
                        {session.title}
                      </span>
                    </div>
                    <button
                      onClick={(e) => handleDeleteSession(session.id, e)}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-slate-850 rounded text-slate-500 hover:text-rose-400 transition-all shrink-0 cursor-pointer"
                      title="Delete Thread"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* User Account Section */}
        <div className="p-4 border-t border-slate-900 bg-[#0a0f1d] shrink-0">
          {user ? (
            <div className="flex items-center justify-between p-2.5 bg-slate-900/60 border border-slate-850 rounded-xl">
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="w-8.5 h-8.5 rounded-xl bg-emerald-600/10 text-emerald-400 border border-emerald-500/10 flex items-center justify-center text-xs font-bold shrink-0 font-mono">
                  {user.name.split(' ').map(n=>n[0]).join('').substring(0,2).toUpperCase()}
                </div>
                <div className="overflow-hidden">
                  <p className="text-xs font-semibold text-slate-200 truncate leading-tight">{user.name}</p>
                  <span className="text-[9px] text-slate-400 uppercase tracking-wider font-mono">
                    Student Portal
                  </span>
                </div>
              </div>
              <button
                onClick={handleLogout}
                title="Log out"
                className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-slate-200 transition-colors shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                onClick={() => {
                  setAuthMode('login');
                  setShowAuthDialog(true);
                }}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all text-center flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-950/20"
              >
                <span>Portal Sign In</span>
              </button>
            </div>
          )}
        </div>

      </aside>

      {/* CORE CHAT SCREEN UNIT */}
      <main className="flex-1 flex flex-col min-w-0 bg-[#090d16]">
        {viewMode === 'admin' ? (
          <AdminDashboard token={token} onBackToChat={() => setViewMode('chat')} />
        ) : (
          <>
            {/* UPPER CLEAN STATUS HEADER */}
            <header className="h-16 px-6 border-b border-slate-900/60 flex items-center justify-between bg-[#0a0f1d]/40 backdrop-blur-md z-30 shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-1.5 hover:bg-slate-800/60 rounded-lg text-slate-400 lg:hidden cursor-pointer"
              title="Toggle sidebar list"
            >
              <Menu className="w-5 h-5" />
            </button>
            
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-xs font-bold text-slate-350 tracking-wider font-mono uppercase">
                Mukuba Student Support AI
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {!user ? (
              <button
                onClick={() => {
                  setAuthMode('login');
                  setShowAuthDialog(true);
                }}
                className="text-xs text-emerald-400 hover:text-emerald-300 font-bold transition-all border border-emerald-500/20 px-3 py-1.5 rounded-lg hover:bg-emerald-500/5 cursor-pointer"
              >
                Portal Login
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-emerald-600/5 border border-emerald-500/10 px-2.5 py-1 rounded-lg">
                <span className="text-[10px] text-emerald-400 font-bold font-mono">AUTHORIZED SESSION</span>
              </div>
            )}
          </div>
        </header>

        {/* PRIMARY CHAT CANVAS LAYOUT */}
        <div className="flex-1 flex flex-col justify-between overflow-hidden relative">
          
          {/* DIALOG CHAT WINDOW */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            
            {errorMessage && (
              <div className="bg-rose-950/30 border border-rose-900/40 p-4 rounded-xl text-xs text-rose-350 max-w-3xl mx-auto flex items-center gap-3 animate-fade-in">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {(!currentSession || currentSession.messages.length === 0) ? (
              
              /* PRESTINE EMPTY GREETING AREA */
              <div className="p-8 max-w-2xl mx-auto text-center space-y-8 pt-16">
                <div className="w-16 h-16 bg-emerald-600/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto shadow-md">
                  <Sparkles className="w-8 h-8 text-emerald-400" />
                </div>

                <div className="space-y-3">
                  <h3 className="text-xl font-bold font-sans text-white tracking-tight">
                    Mukuba University Student Support Desk
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed max-w-lg mx-auto">
                    Welcome! How can we assist you with your academic operations today? Ask about Zanaco Billmuster bank payments, course units registrations, continuous assessments, hostel bookings, or policy papers.
                  </p>
                </div>

                {/* Grid smart topic presets suggestions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto pt-2">
                  {quickRepliesPresets.map((preset, index) => (
                    <button
                      key={index}
                      onClick={() => handleSendMessage(preset.text)}
                      className="p-4 bg-[#0d1326]/60 hover:bg-[#0d1326] rounded-xl border border-slate-900 text-left transition-all cursor-pointer group hover:border-slate-800"
                    >
                      <p className="text-xs font-bold text-emerald-400 group-hover:text-emerald-300 flex items-center justify-between">
                        <span>{preset.label}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:translate-x-0.5 transition-transform" />
                      </p>
                      <p className="text-[11px] text-slate-450 group-hover:text-slate-300 truncate mt-1">
                        {preset.text}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              
              /* DISCOURSE CHAT LOG LIST */
              <div className="max-w-3xl mx-auto space-y-6 pb-4">
                {currentSession.messages.map((msg) => {
                  const isModel = msg.role === 'model';
                  return (
                    <div
                      key={msg.id}
                      className={`flex gap-4 max-w-[85%] ${isModel ? '' : 'flex-row-reverse ml-auto'}`}
                    >
                      {/* Avatar design */}
                      <div
                        className={`w-8.5 h-8.5 rounded-xl flex-shrink-0 flex items-center justify-center font-bold text-xs shadow-md shrink-0 font-mono ${
                          isModel
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-800 text-slate-200'
                        }`}
                      >
                        {isModel ? 'M' : (user ? user.name[0].toUpperCase() : 'ST')}
                      </div>

                      {/* Bubble box */}
                      <div className="space-y-2">
                        <div
                          className={`p-4 rounded-2xl text-xs leading-relaxed ${
                            isModel
                              ? 'bg-[#0d1326] border border-slate-900 rounded-tl-none text-slate-200 shadow-sm'
                              : 'bg-emerald-600/90 border border-emerald-500/20 rounded-tr-none text-white shadow-md'
                          }`}
                        >
                          {/* Markdown parsing body fallback */}
                          <div 
                            className="prose prose-invert max-w-none text-xs whitespace-pre-wrap"
                            style={{ borderRadius: '-2px' }}
                          >
                            {msg.content}
                          </div>

                          {/* Grounded resource list references */}
                          {isModel && msg.sources && msg.sources.length > 0 && (
                            <div className="mt-4 pt-3 border-t border-slate-900">
                              <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                                <BookOpen className="w-3 h-3 text-emerald-500" />
                                Grounded References
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {msg.sources.map((src, sIdx) => (
                                  <span
                                    key={sIdx}
                                    title={src.title}
                                    className="text-[10px] bg-[#090d16] border border-slate-900 text-slate-400 px-2.5 py-1 rounded truncate max-w-xs"
                                  >
                                    [{sIdx + 1}] {src.type === 'faq' ? 'FAQ' : 'Manual'}: {src.title.replace('FAQ:', '').replace('Mukuba University', '').trim()}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Thumbs accuracy ratings under model responses only */}
                        {isModel && (
                          <div className="flex items-center justify-between text-[10px] text-slate-500 px-1">
                            <span className="font-mono tracking-wider text-[9px] uppercase">Grounded policy</span>
                            <div className="flex items-center gap-3">
                              <span className="text-[9px]">Accurate?</span>
                              <button
                                onClick={() => handleFeedback(msg.id, true)}
                                title="Accurate"
                                className={`transition-colors p-0.5 rounded cursor-pointer ${
                                  feedbackSent[msg.id] === 'up' ? 'text-emerald-400' : 'hover:text-emerald-400 text-slate-600'
                                }`}
                              >
                                <ThumbsUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleFeedback(msg.id, false)}
                                title="Inaccurate"
                                className={`transition-colors p-0.5 rounded cursor-pointer ${
                                  feedbackSent[msg.id] === 'down' ? 'text-rose-450' : 'hover:text-rose-400 text-slate-600'
                                }`}
                              >
                                <ThumbsDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}

                      </div>
                    </div>
                  );
                })}

                {/* Thinking animation loader in conversation */}
                {isSending && (
                  <div className="flex gap-4 max-w-[80%]">
                    <div className="w-8.5 h-8.5 rounded-xl bg-emerald-600 flex-shrink-0 flex items-center justify-center text-white text-xs font-bold animate-pulse font-mono">
                      M
                    </div>
                    <div className="bg-[#0d1326] border border-slate-905 p-4 rounded-2xl rounded-tl-none flex items-center gap-2 text-xs text-slate-400 pr-6 shadow-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                      <span className="ml-1 text-[11px]">Searching official university documents & policies...</span>
                    </div>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>
            )}

          </div>

          {/* LOWER FIXED MESSAGE INPUT PANEL */}
          <div className="p-6 border-t border-slate-900/60 bg-[#0a0f1d]/20 relative">
            <div className="max-w-3xl mx-auto space-y-3">
              
              {/* Quick Suggestions Pills (displayed on top of input when actively chatting) */}
              {currentSession && currentSession.messages.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-1.5 scrollbar-none scroll-smooth">
                  {quickRepliesPresets.map((preset, index) => (
                    <button
                      key={index}
                      onClick={() => handleSendMessage(preset.text)}
                      className="px-3 py-1.5 rounded-full bg-slate-900/50 hover:bg-slate-900 border border-slate-900 hover:border-emerald-500/20 text-[10px] text-slate-400 hover:text-emerald-400 transition-all shrink-0 cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Textured Input Bar container */}
              <div className="bg-[#0b1021] border border-slate-900 focus-within:border-emerald-500/40 rounded-2xl p-2 flex items-center gap-2 shadow-inner focus-within:ring-1 focus-within:ring-emerald-500/10 transition-all duration-200">
                <input
                  type="text"
                  value={currentInput}
                  onChange={(e) => setCurrentInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSendMessage();
                  }}
                  placeholder="Ask about tuition fees, course enrollments, sessional examinations, Wi-Fi keys, hostel blocks..."
                  className="bg-transparent border-none focus:outline-none focus:ring-0 flex-1 text-xs text-slate-200 py-3.5 px-3 min-w-0"
                />
                
                <button
                  onClick={() => handleSendMessage()}
                  disabled={!currentInput.trim() || isSending}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-900 disabled:text-slate-600 text-white px-5 py-3 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer shadow-md shadow-emerald-950/20 hover:scale-[1.01] active:scale-100"
                >
                  <span>Send</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

        </div>
          </>
        )}

      </main>

      {/* SINGLE PORTAL SECURE COMPACT AUTHENTICATOR MODAL */}
      {showAuthDialog && (
        <div className="fixed inset-0 bg-[#02050c]/90 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-[#0d1326] border border-slate-900 rounded-3xl w-full max-w-sm p-6 shadow-2xl relative">
            
            {/* Close */}
            <button
              onClick={() => {
                setShowAuthDialog(false);
                setAuthError('');
              }}
              className="absolute right-5 top-5 p-1 text-slate-500 hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center mb-5">
              <div className="w-12 h-12 bg-emerald-600/10 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <UserIcon className="w-6 h-6 text-emerald-400" />
              </div>
              <h3 className="text-base font-bold text-white mb-1">
                Mukuba University Student Portal
              </h3>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Connect your account for persistent consultation history records.
              </p>
            </div>

            {authError && (
              <div className="bg-rose-950/30 border border-rose-900/30 p-3 rounded-xl text-[10px] text-rose-350 flex items-center gap-2 mb-4 leading-normal">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={authMode === 'login' ? handleLogin : handleRegister} className="space-y-4 text-xs">
              
              {authMode === 'register' && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Your Full Name</label>
                  <input
                    type="text"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="E.g. Chisenga Mwila"
                    className="w-full bg-slate-950 border border-slate-900 text-xs text-slate-200 p-3 rounded-xl focus:outline-none focus:border-emerald-500/50"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Institutional Email</label>
                <input
                  type="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="e.g. student@mukuba.edu.zm"
                  className="w-full bg-slate-950 border border-slate-900 text-xs text-slate-200 p-3 rounded-xl focus:outline-none focus:border-emerald-500/50"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Portal Password</label>
                <input
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-slate-950 border border-slate-900 text-xs text-slate-200 p-3 rounded-xl focus:outline-none focus:border-emerald-500/50"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white rounded-xl transition-all uppercase tracking-wider shadow-md shadow-emerald-950/20 cursor-pointer hover:scale-[1.01]"
              >
                {authMode === 'login' ? 'Confirm Portal Sign In' : 'Create Student Account'}
              </button>

              {/* Demo bypassing quick help card */}
              <div className="bg-[#090d16] border border-slate-900/60 p-3 rounded-xl text-left space-y-1 mt-1 font-mono text-[9px] text-slate-400">
                <p className="font-bold text-slate-300 uppercase tracking-wider text-[8px] mb-1">Demo Access Keys:</p>
                <p>Email: <strong className="text-emerald-400">student@mukuba.edu.zm</strong></p>
                <p>Password: <strong className="text-emerald-400">student123</strong></p>
              </div>

              <div className="text-center text-[10px] text-slate-450 mt-4">
                {authMode === 'login' ? (
                  <p>
                    Don't have an online account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('register');
                        setAuthError('');
                        setAuthName('');
                      }}
                      className="text-emerald-400 hover:underline inline ml-1 cursor-pointer"
                    >
                      Register Profile
                    </button>
                  </p>
                ) : (
                  <p>
                    Already have a student profile?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('login');
                        setAuthError('');
                      }}
                      className="text-emerald-400 hover:underline inline ml-1 cursor-pointer"
                    >
                      Portal Sign In
                    </button>
                  </p>
                )}
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
