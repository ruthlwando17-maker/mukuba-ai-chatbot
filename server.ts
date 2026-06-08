/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { initialFAQs, initialDocuments, initialUsers, initialAnalytics } from './src/data/seedData';
import { FAQ, UniversityDocument, User, ChatSession, ChatMessage, AnalyticsData } from './src/types';

// Load environment variables (dotenv is loaded when starting tsx or can be called here)
import dotenv from 'dotenv';
dotenv.config();

const app = express();
const PORT = 3000;
const DB_FILE = path.join(process.cwd(), 'db.json');
const JWT_SECRET = process.env.JWT_SECRET || 'mukuba_university_secret_key_2026';

// Set up server-side Gemini AI client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Configure JSON and URL body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Helper structure for file-based JSON DB
interface DatabaseSchema {
  users: User[];
  faqs: FAQ[];
  documents: UniversityDocument[];
  chatSessions: ChatSession[];
  analytics: AnalyticsData;
}

// Thread-safe read/write operations for db.json
function getDb(): DatabaseSchema {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const defaultDb: DatabaseSchema = {
        users: initialUsers,
        faqs: initialFAQs,
        documents: initialDocuments,
        chatSessions: [],
        analytics: initialAnalytics,
      };
      fs.writeFileSync(DB_FILE, JSON.stringify(defaultDb, null, 2), 'utf-8');
      return defaultDb;
    }
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading/initializing database file:', err);
    return {
      users: initialUsers,
      faqs: initialFAQs,
      documents: initialDocuments,
      chatSessions: [],
      analytics: initialAnalytics,
    };
  }
}

function saveDb(db: DatabaseSchema) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving database file:', err);
  }
}

// JWT verification middleware
function authenticateToken(req: any, res: any, next: any) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // "Bearer TOKEN"

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}

// Option to optionally authenticate or bypass
function optionalAuthenticateToken(req: any, res: any, next: any) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    req.user = null;
    return next();
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      req.user = null;
    } else {
      req.user = user;
    }
    next();
  });
}

// --- RAG SEARCH ALGORITHM (TF-IDF & Keywords overlap approach) ---
interface RAGSource {
  id: string;
  title: string;
  type: 'faq' | 'document';
  excerpt: string;
  score: number;
}

function stopWordsFreeTokens(text: string): string[] {
  const stopwords = new Set([
    'the', 'a', 'an', 'and', 'or', 'to', 'for', 'in', 'on', 'at', 'by', 'from',
    'with', 'about', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'how',
    'what', 'why', 'where', 'when', 'who', 'does', 'do', 'i', 'my', 'me', 'you',
    'he', 'she', 'it', 'they', 'we', 'our', 'student', 'university', 'mukuba'
  ]);
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 2 && !stopwords.has(word));
}

function performRAGSearch(query: string, faqs: FAQ[], documents: UniversityDocument[]): RAGSource[] {
  const queryTokens = stopWordsFreeTokens(query);
  if (queryTokens.length === 0) return [];

  const results: RAGSource[] = [];

  // 1. Search FAQs
  for (const faq of faqs) {
    let score = 0;
    const qText = faq.question.toLowerCase();
    const aText = faq.answer.toLowerCase();

    for (const token of queryTokens) {
      // Direct word match in question (High weight)
      if (qText.includes(token)) score += 8;
      // Direct word match in answer (Medium weight)
      if (aText.includes(token)) score += 2;
      // Keyword match (Very high weight)
      if (faq.keywords.some(kw => kw.toLowerCase() === token)) score += 12;
    }

    if (score > 1) {
      results.push({
        id: faq.id,
        title: `FAQ: ${faq.question}`,
        type: 'faq',
        excerpt: faq.answer.substring(0, 160) + (faq.answer.length > 160 ? '...' : ''),
        score,
      });
    }
  }

  // 2. Search Documents
  for (const doc of documents) {
    // Split long documents into small paragraphs/headings for precise chunking
    const chunks = doc.content.split('\n\n').filter(c => c.trim().length > 20);

    for (let cIdx = 0; cIdx < chunks.length; cIdx++) {
      const chunk = chunks[cIdx];
      const chunkText = chunk.toLowerCase();
      let score = 0;

      for (const token of queryTokens) {
        if (chunkText.includes(token)) score += 3.5;
        // Document title matching boost
        if (doc.title.toLowerCase().includes(token)) score += 4;
      }

      if (score > 2) {
        results.push({
          id: `${doc.id}-chunk-${cIdx}`,
          title: `${doc.title} (Section ${cIdx + 1})`,
          type: 'document',
          excerpt: chunk,
          score,
        });
      }
    }
  }

  // Sort by score descending and return top 4 matches
  return results.sort((a, b) => b.score - a.score).slice(0, 4);
}

// --- API ENDPOINTS ---

// 1. Auth routes
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const db = getDb();
  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!user) {
    return res.status(401).json({ error: 'User account not found' });
  }

  // Pure demo authentication. Students: student123, Admin: admin123, custom: welcome123
  const normalizedEmail = email.toLowerCase();
  let isValid = false;
  if (normalizedEmail.includes('admin') && password === 'admin123') isValid = true;
  else if (normalizedEmail.includes('student') && password === 'student123') isValid = true;
  else if (password === 'welcome123') isValid = true;
  else if (password === 'student123') isValid = true; // Fallback login password

  if (!isValid) {
    return res.status(401).json({ error: 'Incorrect authorization credentials' });
  }

  // Sign standard JWT
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      studentId: user.studentId
    }
  });
});

app.post('/api/auth/register', (req, res) => {
  const { email, password, name, role, studentId } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({ error: 'Email, password, and name are required' });
  }

  const db = getDb();
  if (db.users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(400).json({ error: 'User is already registered with this email' });
  }

  const newUser: User = {
    id: `user-${Date.now()}`,
    email,
    role: role || 'student',
    name,
    studentId: studentId || (role === 'student' ? `MU/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}` : undefined),
  };

  db.users.push(newUser);
  saveDb(db);

  // Auto log in after register
  const token = jwt.sign(
    { id: newUser.id, email: newUser.email, role: newUser.role, name: newUser.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.json({
    token,
    user: newUser
  });
});

// Refresh / Get Current Profile
app.get('/api/auth/me', authenticateToken, (req: any, res) => {
  const db = getDb();
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'Profile not found' });
  }
  res.json({ user });
});

// 2. FAQs routes
app.get('/api/faqs', (req, res) => {
  const db = getDb();
  res.json(db.faqs);
});

app.post('/api/faqs', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Admin clearance required' });
  }

  const { category, question, answer, keywords } = req.body;
  if (!category || !question || !answer) {
    return res.status(400).json({ error: 'Category, question, and answer are required' });
  }

  const db = getDb();
  const newFAQ: FAQ = {
    id: `faq-${Date.now()}`,
    category,
    question,
    answer,
    keywords: keywords || [],
    views: 0,
    lastUpdatedBy: req.user.name,
    lastUpdatedAt: new Date().toISOString()
  };

  db.faqs.push(newFAQ);

  // Update analytics stats
  const catIdx = db.analytics.categoryStats.findIndex(c => c.category === category);
  if (catIdx >= 0) db.analytics.categoryStats[catIdx].count += 1;
  else db.analytics.categoryStats.push({ category, count: 1 });

  saveDb(db);
  res.status(201).json(newFAQ);
});

app.put('/api/faqs/:id', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Admin clearance required' });
  }

  const { id } = req.params;
  const { category, question, answer, keywords, isPinned } = req.body;

  const db = getDb();
  const faqIdx = db.faqs.findIndex(f => f.id === id);

  if (faqIdx === -1) {
    return res.status(404).json({ error: 'FAQ not found' });
  }

  const oldFAQ = db.faqs[faqIdx];
  const updatedFAQ: FAQ = {
    ...oldFAQ,
    category: category || oldFAQ.category,
    question: question || oldFAQ.question,
    answer: answer || oldFAQ.answer,
    keywords: keywords || oldFAQ.keywords,
    isPinned: isPinned !== undefined ? isPinned : oldFAQ.isPinned,
    lastUpdatedBy: req.user.name,
    lastUpdatedAt: new Date().toISOString()
  };

  db.faqs[faqIdx] = updatedFAQ;
  saveDb(db);
  res.json(updatedFAQ);
});

app.delete('/api/faqs/:id', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Admin clearance required' });
  }

  const { id } = req.params;
  const db = getDb();
  const originalLength = db.faqs.length;
  const faqToDelete = db.faqs.find(f => f.id === id);

  db.faqs = db.faqs.filter(f => f.id !== id);

  if (db.faqs.length === originalLength) {
    return res.status(404).json({ error: 'FAQ not found' });
  }

  // Update analytics stats
  if (faqToDelete) {
    const catIdx = db.analytics.categoryStats.findIndex(c => c.category === faqToDelete.category);
    if (catIdx >= 0 && db.analytics.categoryStats[catIdx].count > 0) {
      db.analytics.categoryStats[catIdx].count -= 1;
    }
  }

  saveDb(db);
  res.json({ message: 'FAQ deleted successfully' });
});

// Increment views counter
app.post('/api/faqs/:id/view', (req, res) => {
  const { id } = req.params;
  const db = getDb();
  const faq = db.faqs.find(f => f.id === id);
  if (faq) {
    faq.views = (faq.views || 0) + 1;
    saveDb(db);
  }
  res.json({ success: true });
});


// 3. Document Management routes
app.get('/api/documents', authenticateToken, (req: any, res) => {
  const db = getDb();
  res.json(db.documents);
});

app.post('/api/documents', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Admin clearance required' });
  }

  const { title, content, fileType } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: 'Document title and full content are required' });
  }

  const db = getDb();
  const byteCount = Buffer.byteLength(content, 'utf8');
  const kbs = (byteCount / 1024).toFixed(1);

  const newDoc: UniversityDocument = {
    id: `doc-${Date.now()}`,
    title,
    content,
    fileType: fileType || 'TXT',
    uploadDate: new Date().toISOString(),
    uploadedBy: req.user.name,
    size: `${kbs} KB`,
  };

  db.documents.push(newDoc);
  saveDb(db);
  res.status(201).json(newDoc);
});

app.delete('/api/documents/:id', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Admin clearance required' });
  }

  const { id } = req.params;
  const db = getDb();
  const originalLength = db.documents.length;
  db.documents = db.documents.filter(d => d.id !== id);

  if (db.documents.length === originalLength) {
    return res.status(404).json({ error: 'Document not found' });
  }

  saveDb(db);
  res.json({ message: 'Document deleted successfully' });
});


// 4. Chat histories routes
app.get('/api/chat/sessions', optionalAuthenticateToken, (req: any, res) => {
  const db = getDb();
  const userId = req.user ? req.user.id : 'guest-session';
  const sessions = db.chatSessions.filter(s => s.userId === userId);
  res.json(sessions);
});

app.post('/api/chat/sessions', optionalAuthenticateToken, (req: any, res) => {
  const db = getDb();
  const userId = req.user ? req.user.id : 'guest-session';
  const { title } = req.body;

  const newSession: ChatSession = {
    id: `session-${Date.now()}`,
    userId,
    title: title || 'New Academic Consultation',
    messages: [],
    createdAt: new Date().toISOString()
  };

  db.chatSessions.push(newSession);
  saveDb(db);
  res.status(201).json(newSession);
});

app.delete('/api/chat/sessions/:id', optionalAuthenticateToken, (req: any, res) => {
  const db = getDb();
  const userId = req.user ? req.user.id : 'guest-session';
  const { id } = req.params;

  const originalLength = db.chatSessions.length;
  db.chatSessions = db.chatSessions.filter(s => s.id !== id || s.userId !== userId);

  if (db.chatSessions.length === originalLength) {
    return res.status(404).json({ error: 'Chat session not found or unauthorized' });
  }

  saveDb(db);
  res.json({ message: 'Session deleted successfully' });
});

// --- CORE RAG-BASED GEMINI API ROUTE ---
app.post('/api/chat/message', optionalAuthenticateToken, async (req: any, res) => {
  const { sessionId, messageText } = req.body;

  if (!sessionId || !messageText) {
    return res.status(400).json({ error: 'Session ID and messageText are required.' });
  }

  const db = getDb();
  const session = db.chatSessions.find(s => s.id === sessionId);

  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  // 1. Perform offline RAG Search over documents and FAQs
  const matchedSources = performRAGSearch(messageText, db.faqs, db.documents);

  // 2. Format grounding context for Gemini
  let groundingContext = '';
  if (matchedSources.length > 0) {
    groundingContext = matchedSources.map((src, index) => {
      const typeLabel = src.type === 'faq' ? 'FAQ ANSWER' : 'UNIVERSITY REGULATION / POLICY DOCUMENT';
      return `[SOURCE ${index + 1} (${typeLabel}): ${src.title}]\n${src.excerpt}\n`;
    }).join('\n');
  }

  // Define full system instructions for Mukuba University Student Support system
  const systemInstruction = `You are "Mukuba University Student Support AI", the official conversational virtual assistant for Mukuba University in Zambia.
Your role: Provide polite, accurate guidance, academic support information, and assistance on Admissions, Course Registrations, Tuition Payments, Accommodation Hostels bookings, Exams Continuous Assessments (CA) Results, Library services, and Student Portals.

CRITICAL INSTRUCTIONS FOR REPLICATING DEEP ACCURATE UNIVERSITY FACTS:
1. Ground your answers FIRST on the provided "UNIVERSITY KNOWLEDGE CONTEXT" below. If the context has details, quote them directly (such as names, amounts, bank references, Zanaco Billmuster details, sessional timelines, the 80% lecture attendance rules, or hostel details like Muchinga, Copperbelt, or Luapula blocks).
2. If the user asks general university academic support questions not listed in the context, synthesize a helpful, professional educational assistant response. Include Zambian educational context if applicable.
3. If the user explicitly asks an extremely specific query and the provided context is completely empty or insufficient to answer, do NOT invent fabricated regulations. Instead, reply politely saying: "I don't have that specific record on hand. I have registered this query under our 'ICT and Academic Helpdesk' list and flagged it for our Registrar, Dr. Mwansa Chanda, to follow up. You can also visit our library ICT counter for real-time clearance." And make sure to clearly and politely admit the limit.
4. Keep the output formatted in clean, elegant Markdown. Use bold terms and scannable bullet points for instructions!

UNIVERSITY KNOWLEDGE CONTEXT APPLIED FOR RAG ARCHITECTURE:
${groundingContext || 'No specific document matches were found for this query in the library. Rely on general university administrative policies.'}
`;

  // 3. Assemble full chat dialog for conversation continuity
  const chatHistory = session.messages.map(msg => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.content }]
  }));

  // Append new user message to chat history format
  chatHistory.push({
    role: 'user',
    parts: [{ text: messageText }]
  });

  try {
    // Check if Gemini API Key is configured
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY') {
      // Return a simulated high-quality AI reply if no key is configured, to ensure preview runs flawlessly!
      const isFeeQuery = /fee|pay|financial|tuition|cost/i.test(messageText);
      const isRegQuery = /register|registration|course|enroll/i.test(messageText);
      const isAccomQuery = /hostel|accommodation|room|sleep|lodg/i.test(messageText);
      const isExamQuery = /exam|result|grade|ca|marks/i.test(messageText);

      let mockText = '';
      if (isFeeQuery) {
        mockText = `Based on the official **Mukuba University Financial Policy**, undergraduate tuition is generally between **ZMW 4,500 and ZMW 7,500 per semester**, depending on your program. All payments must be processed using the electronic **Zanaco Billmuster** system. 

Here are the step-by-step payment instructions:
1. Go to any teller at a **Zambia National Commercial Bank (Zanaco)** branch.
2. Ask for a **Zanaco Billmuster deposit** specifically for "Mukuba University".
3. Provide your official **Student ID Number** as the verification reference. 
4. The system will auto-sync and credit your student portal account within 10-15 minutes.

You can register for your courses after clearing at least **50% of the tuition fees** and 100% of sessional administrative fees. Please contact our Cashier or Finance section at the Administration block for complex invoice clarifications.`;
      } else if (isRegQuery) {
        mockText = `According to the **Academic Enrolment Regulations**, course registration is completed directly via the online **Student Portal ERP**:

**Step-by-Step Course Registration:**
1. Log into your Mukuba Student Portal account.
2. Ensure you have paid the minimum required registration threshold (50% of tuition + 100% of admin charges).
3. Open the **Course Selection / Registration** tab.
4. Choose the course units matched with your current Semester.
5. Click **Submit Selection** to lock your classes.

*Note: You must finalize registrations by the end of Week 2. Dropping or adding courses is permitted within the first 2 weeks with the approval of your Department Head (HOD).*`;
      } else if (isAccomQuery) {
        mockText = `Applying for on-campus accommodation at Mukuba University is booked dynamically on a **first-paid, first-served** basis:

- **Hostel Rate:** **ZMW 1,200 per semester**.
- **Available Blocks:** Copperbelt Block, Muchinga Block, and Luapula Block.
- **Rules:** Hostel cooking using stoves or heavy coils is strictly banned. Room-sharing is limited to 4 students. Squatting (harboring unregistered students) carries a penalty fine of **ZMW 1,500** and boarding eviction.

To print your lodging pass, ensure your accommodation invoice has a cleared double-green check on your student portal.`;
      } else if (isExamQuery) {
        mockText = `For examinations and continuous assessments (CA) at Mukuba University:

1. **Continuous Assessment (CA):** Your marks will be visible in the Portal 2 weeks prior to final examinations.
2. **The 80% Rule:** You are not eligible to sit for exams unless you have attended at least **80% of all classes, seminars, and laboratory sessions** for that course. If you fall below this, a "DNE" (Did Not Enter) letter code is logged.
3. **Supplementary/Deferred Exams:** Approved by the Senate and coordinated by the Exam Office, typically active 3-4 weeks after results publication for students who scored "D" grades.

Please consult your Dean of School or course coordinators if you find missing grades in your continuous assessment log.`;
      } else {
        mockText = `Greetings! I am the **Mukuba University Student Support AI Assistant**. 

I can assist you with:
- **Undergraduate Admissions:** Registering and requirements (minimum 5-credits GCE).
- **Online Registrations:** Course enrollment portals and schedules.
- **Finances:** Zanaco Billmuster deposit updates and installment allocations.
- **Examinations:** Sessional regulations, CA portals, and the "80% Lecture Attendance" check.
- **Accommodation:** On-campus housing blocks (Copperbelt, Luapula, Muchinga) and hostel code rules.

What academic inquiry or administrative clearance requirement can I support you with today?`;
      }

      // Record in DB
      const userMsg: ChatMessage = {
        id: `msg-${Date.now()}-user`,
        role: 'user',
        content: messageText,
        timestamp: new Date().toISOString()
      };
      
      const citationSources = matchedSources.map(s => ({ id: s.id, title: s.title, type: s.type }));
      const modelMsg: ChatMessage = {
        id: `msg-${Date.now()}-model`,
        role: 'model',
        content: mockText,
        timestamp: new Date().toISOString(),
        sources: citationSources
      };

      session.messages.push(userMsg, modelMsg);
      db.analytics.totalConversations += 1;
      
      // Update volume chart
      const todayStr = new Date().toISOString().substring(5, 10);
      const volIdx = db.analytics.dailyVolume.findIndex(d => d.date === todayStr);
      if (volIdx >= 0) db.analytics.dailyVolume[volIdx].volume += 1;
      
      saveDb(db);

      return res.json({
        modelResponse: mockText,
        sources: citationSources,
        simulated: true
      });
    }

    // Real API Call using the @google/genai SDK on the server-side!
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: chatHistory,
      config: {
        systemInstruction,
        temperature: 0.7,
      }
    });

    const aiText = response.text || "I apologize, but I encountered an issue parsing that query. Please try again or visit our student registry office.";

    // Track unhandled queries automatically
    let isUnhandled = false;
    if (aiText.toLowerCase().includes("don't have that specific record") || 
        aiText.toLowerCase().includes("unable to find specific information") || 
        aiText.toLowerCase().includes("not in my files")) {
      db.analytics.unhandledQueries += 1;
      isUnhandled = true;
    }

    // Save messages
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-user`,
      role: 'user',
      content: messageText,
      timestamp: new Date().toISOString()
    };

    const citationSources = matchedSources.map(s => ({ id: s.id, title: s.title, type: s.type }));
    const modelMsg: ChatMessage = {
      id: `msg-${Date.now()}-model`,
      role: 'model',
      content: aiText,
      timestamp: new Date().toISOString(),
      sources: citationSources
    };

    session.messages.push(userMsg, modelMsg);
    db.analytics.totalConversations += 1;
    
    // Increment daily volume
    const todayStr = new Date().toISOString().substring(5, 10);
    const volIdx = db.analytics.dailyVolume.findIndex(d => d.date === todayStr);
    if (volIdx >= 0) db.analytics.dailyVolume[volIdx].volume += 1;
    else db.analytics.dailyVolume.push({ date: todayStr, volume: 1 });

    saveDb(db);

    res.json({
      modelResponse: aiText,
      sources: citationSources,
      unhandledFlagged: isUnhandled
    });

  } catch (error: any) {
    console.error('Error executing server-side Gemini generation:', error);
    res.status(500).json({ error: 'AI Student Support engine failed. Please try again shortly.', details: error.message });
  }
});

// Feedback / ratings for chat conversations
app.post('/api/chat/feedback', (req, res) => {
  const { isPositive } = req.body;
  if (isPositive === undefined) {
    return res.status(400).json({ error: 'isPositive value is required' });
  }

  const db = getDb();
  let rate = db.analytics.satisfactionRate;
  
  if (isPositive) {
    rate = Math.min(100, Number((rate + 0.1).toFixed(1)));
  } else {
    rate = Math.max(50, Number((rate - 0.4).toFixed(1)));
    db.analytics.unhandledQueries += 1;
  }

  db.analytics.satisfactionRate = rate;
  saveDb(db);
  res.json({ success: true, newSatisfactionRate: rate });
});


// 5. Admin Analytics dashboard routes
app.get('/api/analytics', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Admin clearance required' });
  }

  const db = getDb();
  const totalFaqsCount = db.faqs.length;
  const totalDocsCount = db.documents.length;
  const totalStudentsCount = db.users.filter(u => u.role === 'student').length;

  res.json({
    ...db.analytics,
    totalFaqsCount,
    totalDocsCount,
    totalStudentsCount,
  });
});

app.post('/api/analytics/reset', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Admin clearance required' });
  }

  const db = getDb();
  db.analytics = {
    totalConversations: 0,
    satisfactionRate: 100.0,
    unhandledQueries: 0,
    activeUsersCount: 1,
    categoryStats: db.faqs.reduce((acc, curr) => {
      const idx = acc.findIndex(item => item.category === curr.category);
      if (idx >= 0) acc[idx].count += 1;
      else acc.push({ category: curr.category, count: 1 });
      return acc;
    }, [] as { category: string; count: number }[]),
    dailyVolume: [
      { date: new Date().toISOString().substring(5, 10), volume: 0 }
    ],
  };

  db.chatSessions = [];
  saveDb(db);
  res.json({ success: true, analytics: db.analytics });
});


// --- INTEGRATE VITE DEVSERVER / STATIC FILES ---

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('Vite middleware mounted successfully on Express');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Express custom server launched on: http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal dev server crash during startup:', err);
});
