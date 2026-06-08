/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  email: string;
  role: 'student' | 'admin' | 'staff' | 'prospective';
  name: string;
  studentId?: string;
}

export interface FAQ {
  id: string;
  category: string;
  question: string;
  answer: string;
  keywords: string[];
  views: number;
  isPinned?: boolean;
  lastUpdatedBy: string;
  lastUpdatedAt: string;
}

export interface UniversityDocument {
  id: string;
  title: string;
  content: string;
  fileType: string;
  uploadDate: string;
  uploadedBy: string;
  size: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  sources?: { id: string; title: string; type: 'faq' | 'document' }[];
}

export interface ChatSession {
  id: string;
  userId: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
}

export interface AnalyticsData {
  totalConversations: number;
  satisfactionRate: number; // percentage, e.g. 95.8
  unhandledQueries: number;
  activeUsersCount: number;
  categoryStats: { category: string; count: number }[];
  dailyVolume: { date: string; volume: number }[];
}
