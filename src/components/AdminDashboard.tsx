/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { 
  Users, 
  MessageSquare, 
  Heart, 
  AlertCircle, 
  RefreshCw, 
  FileText, 
  ChevronRight,
  Sparkles,
  BookOpen,
  ArrowLeft,
  GraduationCap,
  Wallet,
  Home,
  TrendingUp,
  Activity
} from 'lucide-react';
import { AnalyticsData } from '../types';

interface AdminDashboardProps {
  token: string | null;
  onBackToChat: () => void;
}

interface ExtendedAnalytics extends AnalyticsData {
  totalFaqsCount?: number;
  totalDocsCount?: number;
  totalStudentsCount?: number;
}

const COLORS = [
  '#059669', // Emerald
  '#3b82f6', // Blue
  '#2563eb', // Indigo
  '#4f46e5', // Royal Indigo
  '#8b5cf6', // Violet
  '#a855f7', // Purple
  '#ec4899', // Pink
  '#06b6d4', // Cyan
];

export default function AdminDashboard({ token, onBackToChat }: AdminDashboardProps) {
  const [data, setData] = useState<ExtendedAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const fetchAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const res = await fetch('/api/analytics', { headers });
      if (!res.ok) {
        if (res.status === 403) {
          throw new Error('Access denied. Admin role required.');
        } else {
          throw new Error('Failed to retrieve analytics data from server.');
        }
      }
      const jsonData = await res.json();
      setData(jsonData);
    } catch (err: any) {
      setError(err.message || 'Connection failure while fetching analytics.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetAnalytics = async () => {
    if (!window.confirm('Are you sure you want to completely clear student analytics, historic session volumes, and active conversation records? This action is irreversible.')) {
      return;
    }
    setResetting(true);
    try {
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const res = await fetch('/api/analytics/reset', {
        method: 'POST',
        headers
      });
      if (res.ok) {
        const result = await res.json();
        // Re-fetch or update
        fetchAnalytics();
      } else {
        alert('Server rejected the reset operation.');
      }
    } catch (err) {
      alert('Error during server reset operation.');
    } finally {
      setResetting(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [token]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#090d16] p-8">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-xs text-slate-400 font-mono">LOADING SECURE ADMIN METRICS BLOCK...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#090d16] p-8 max-w-lg mx-auto text-center space-y-4">
        <div className="p-4 bg-rose-950/20 border border-rose-900/40 rounded-full text-rose-450">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h3 className="text-base font-bold text-white">Analytics Loading Failure</h3>
        <p className="text-xs text-slate-400 leading-relaxed">{error}</p>
        <div className="flex gap-3">
          <button
            onClick={onBackToChat}
            className="px-4 py-2 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs rounded-xl transition-all cursor-pointer"
          >
            Go Back
          </button>
          <button
            onClick={fetchAnalytics}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs rounded-xl font-bold transition-all cursor-pointer"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  // Pre-process category stats into 3 distinct university offices
  const rawStats = data?.categoryStats || [];
  
  const registrarCount = rawStats
    .filter(item => ['Admissions', 'Registration', 'Exams & Results', 'Graduation'].includes(item.category))
    .reduce((sum, item) => sum + (item.count || 0), 0);

  const financeCount = rawStats
    .filter(item => ['Tuition Fees', 'Scholarships'].includes(item.category))
    .reduce((sum, item) => sum + (item.count || 0), 0);

  const deanCount = rawStats
    .filter(item => ['Accommodation', 'ICT Help Desk'].includes(item.category))
    .reduce((sum, item) => sum + (item.count || 0), 0);

  const totalOfficeQueries = registrarCount + financeCount + deanCount || 1;

  const officeData = [
    {
      id: 'registrar',
      name: "Academic Registrar",
      value: registrarCount,
      percentage: Math.round((registrarCount / totalOfficeQueries) * 100),
      color: "#10b981", // Emerald
      cover: "Admissions, Course Registration, Exams & CA Results, Graduation Clearances",
      staff: "Dr. Mwansa Chanda (Registrar)",
      load: registrarCount > 500 ? "CRITICAL" : registrarCount > 250 ? "HIGH WORKLOAD" : "STABLE",
      loadColor: "text-emerald-400 bg-emerald-950/20 border-emerald-500/20",
      icon: GraduationCap
    },
    {
      id: 'finance',
      name: "Finance & Bursar",
      value: financeCount,
      percentage: Math.round((financeCount / totalOfficeQueries) * 100),
      color: "#3b82f6", // Blue
      cover: "Tuition Invoices, Zanaco Billmuster Payments, HELSB GRZ Student Loans",
      staff: "Mrs. Namoonga Choolwe (Bursar)",
      load: financeCount > 400 ? "CRITICAL" : financeCount > 200 ? "HIGH WORKLOAD" : "STABLE",
      loadColor: "text-blue-400 bg-blue-950/20 border-blue-500/20",
      icon: Wallet
    },
    {
      id: 'dean',
      name: "Dean of Students",
      value: deanCount,
      percentage: Math.round((deanCount / totalOfficeQueries) * 100),
      color: "#a855f7", // Purple/Violet
      cover: "Campus Accommodation Booking, Hostel Code Conduct, ICT Wi-Fi Connectivity",
      staff: "Mr. Brenda Mubita (Dean of Students)",
      load: deanCount > 300 ? "CRITICAL" : deanCount > 150 ? "HIGH WORKLOAD" : "STABLE",
      loadColor: "text-purple-400 bg-purple-950/20 border-purple-500/20",
      icon: Home
    }
  ];

  // Pie chart data representation of those 3 busiest offices
  const pieData = officeData.map(off => ({
    name: off.name,
    value: off.value,
    color: off.color
  }));

  // Fallback for daily volume formatting
  const volumeData = data?.dailyVolume?.map((v) => ({
    date: v.date,
    Conversations: v.volume
  })) || [];

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-[#090d16] p-6 lg:p-8 space-y-6">
      
      {/* HEADER CONTROLS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-900 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <button
              onClick={onBackToChat}
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-all mr-1 cursor-pointer"
              title="Return to Student Chat"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h2 className="text-lg font-bold text-white tracking-tight">
              Administrative Command Center
            </h2>
            <span className="bg-emerald-600/10 border border-emerald-500/20 text-[9px] font-bold text-emerald-400 px-2.5 py-0.5 rounded-full font-mono uppercase tracking-wider">
              System Admin
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Real-time analytics, user engagement volume stats, and conversational grounding insights.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchAnalytics}
            className="p-2 sm:px-3 sm:py-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
            title="Refresh Data"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={handleResetAnalytics}
            disabled={resetting}
            className="p-2 sm:px-3 sm:py-2 bg-rose-950/25 border border-rose-900/30 hover:bg-rose-950/50 text-rose-300 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            title="Reset Database Analytics"
          >
            <span className="hidden sm:inline">Reset System Stats</span>
            <span className="sm:hidden">Reset</span>
          </button>

          <button
            onClick={onBackToChat}
            className="p-2 sm:px-4 sm:py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-950/20 transition-all cursor-pointer"
          >
            <span>Platform Support Chat</span>
          </button>
        </div>
      </div>

      {/* METRIC SCORECARDS GRID */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Metric 1 */}
        <div className="bg-[#0d1326] border border-slate-900 p-4.5 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
              Total Support Queries
            </p>
            <h4 className="text-xl font-bold text-white font-sans">
              {data?.totalConversations || 0}
            </h4>
            <p className="text-[9px] text-emerald-400 tracking-wide font-mono">
              +14% from last week
            </p>
          </div>
          <div className="w-10 h-10 bg-emerald-600/10 border border-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-400">
            <MessageSquare className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-[#0d1326] border border-slate-900 p-4.5 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
              User Satisfaction
            </p>
            <h4 className="text-xl font-bold text-white font-sans">
              {data?.satisfactionRate ? `${data.satisfactionRate}%` : '0%'}
            </h4>
            <p className="text-[9px] text-emerald-400 tracking-wide font-mono">
              Direct thumbs accuracy
            </p>
          </div>
          <div className="w-10 h-10 bg-blue-600/10 border border-blue-500/10 rounded-xl flex items-center justify-center text-blue-400">
            <Heart className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-[#0d1326] border border-slate-900 p-4.5 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
              Unfound Queries (RAG)
            </p>
            <h4 className="text-xl font-bold text-white font-sans">
              {data?.unhandledQueries || 0}
            </h4>
            <p className="text-[9px] text-amber-500 tracking-wide font-mono font-bold uppercase">
              Flagged for Review
            </p>
          </div>
          <div className="w-10 h-10 bg-amber-600/10 border border-amber-500/10 rounded-xl flex items-center justify-center text-amber-400">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-[#0d1326] border border-slate-900 p-4.5 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
              Grounded Records
            </p>
            <h4 className="text-xl font-bold text-white font-sans">
              {((data?.totalFaqsCount || 0) + (data?.totalDocsCount || 0))}
            </h4>
            <p className="text-[9px] text-slate-500 tracking-wide font-mono">
              {data?.totalFaqsCount || 0} FAQs • {data?.totalDocsCount || 0} Policies
            </p>
          </div>
          <div className="w-10 h-10 bg-indigo-600/10 border border-indigo-500/10 rounded-xl flex items-center justify-center text-indigo-400">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* CHARTS GRAPH SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* AREA CHART - Volume of Student Queries */}
        <div className="lg:col-span-7 bg-[#0d1326] border border-slate-900 rounded-2xl p-5 flex flex-col space-y-4">
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              Query Load Timeline
            </h3>
            <p className="text-[11px] text-slate-405 leading-relaxed">
              Volume of resolved support interactions per day.
            </p>
          </div>

          <div className="h-72 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={volumeData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
                <XAxis 
                  dataKey="date" 
                  stroke="#64748b" 
                  tickLine={false}
                  axisLine={false}
                  dy={10} 
                />
                <YAxis 
                  stroke="#64748b" 
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0d1326',
                    borderColor: '#1e293b',
                    borderRadius: '12px',
                    fontSize: '11px',
                    color: '#cbd5e1'
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="Conversations" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorVolume)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* PIE CHART - Query Topics categorization mapped to 3 main offices */}
        <div className="lg:col-span-5 bg-[#0d1326] border border-slate-900 rounded-2xl p-5 flex flex-col space-y-4">
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              Inquiry Distribution By Office
            </h3>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Proportional breakdown of academic and support queries routed to the 3 busiest offices.
            </p>
          </div>

          <div className="h-72 w-full flex items-center justify-center relative text-xs">
            {pieData.length === 0 || totalOfficeQueries === 1 ? (
              <div className="text-slate-500 text-xs italic">
                No office ticket records logged.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="45%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0d1326',
                      borderColor: '#1e293b',
                      borderRadius: '12px',
                      fontSize: '11.5px',
                      color: '#cbd5e1'
                    }}
                  />
                  <Legend 
                    layout="horizontal" 
                    verticalAlign="bottom" 
                    align="center"
                    iconSize={8}
                    iconType="circle"
                    wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

      </div>

      {/* 3 DISTINCT UNIVERSITY OFFICES DETAILED SCORECARDS & LOAD LEVEL */}
      <div className="bg-[#0b1021] border border-slate-900 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-400 animate-pulse animate-duration-1000" />
              Administrative Office Workload Allocation
            </h3>
            <p className="text-[11px] text-slate-400">
              Live routing workload share across the three main university administrative centers.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-[#0d1326] border border-slate-900 px-3 py-1.5 rounded-xl text-[10px] font-mono font-bold text-slate-300">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
            <span>BUSIEST UNIT:</span>
            <span className="text-emerald-400 uppercase font-sans tracking-wide">
              {officeData.reduce((prev, current) => (prev.value > current.value) ? prev : current).name}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {officeData.map((off) => {
            const IconComp = off.icon;
            return (
              <div 
                key={off.id}
                className="bg-[#0c1224] border border-slate-900/60 rounded-xl p-5 hover:border-slate-850 hover:bg-[#0e162a] transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div 
                      className="p-2.5 rounded-xl border flex items-center justify-center"
                      style={{ 
                        color: off.color, 
                        borderColor: `${off.color}25`, 
                        backgroundColor: `${off.color}10` 
                      }}
                    >
                      <IconComp className="w-5 h-5" />
                    </div>
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border font-mono tracking-wide ${off.loadColor}`}>
                      {off.load}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-white tracking-tight">
                      {off.name}'s Office
                    </h4>
                    <span className="text-[10px] text-slate-500 font-mono italic block mt-0.5">
                      Dean/Lead Officer: {off.staff}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    {off.cover}
                  </p>
                </div>

                <div className="pt-3.5 border-t border-slate-900/40 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest font-mono block">
                      Consultation Inquiries
                    </span>
                    <span className="text-lg font-bold text-white font-mono leading-none">
                      {off.value} <span className="text-[10px] text-slate-500 font-normal">tickets</span>
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest font-mono block">
                      Inquiry Share
                    </span>
                    <span className="text-base font-bold font-mono leading-none" style={{ color: off.color }}>
                      {off.percentage}%
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SYSTEM SUMMARY OR GROUNDED DOCUMENTS METRICS TAB */}
      <div className="bg-[#0b1021] border border-slate-900 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider font-mono">
              Registrar Unhandled Support Queries
            </h3>
            <p className="text-[11px] text-slate-400">
              Questions submitted by students where Gemini admitted insufficiency.
            </p>
          </div>
          <span className="text-xs bg-amber-600/15 border border-amber-500/20 px-3 py-1 rounded text-amber-400 font-mono uppercase">
            FLAGGED ACTION REQUIRED ({data?.unhandledQueries || 0})
          </span>
        </div>

        <div className="border border-slate-900/60 rounded-xl overflow-hidden text-xs bg-[#0d1326]/50">
          <div className="bg-slate-950/40 p-3 flex font-bold border-b border-slate-900 text-slate-350">
            <div className="w-1/12 font-mono">Ref No.</div>
            <div className="w-4/12">Student Flagged Inquiry Topic</div>
            <div className="w-5/12">Standard Grounded Regulation Path</div>
            <div className="w-2/12 text-right">Status</div>
          </div>
          
          <div className="divide-y divide-slate-900/40 font-mono text-[11px] text-slate-400">
            <div className="p-3.5 flex items-center">
              <div className="w-1/12 text-slate-500">M-014</div>
              <div className="w-4/12 font-sans font-semibold text-slate-300">How do I access supplementary deferred sessional grade curves?</div>
              <div className="w-5/12 text-xs">Exams & Results / Sessional regulation [DNE]</div>
              <div className="w-2/12 text-right">
                <span className="bg-amber-950/30 text-amber-400 border border-amber-900/40 px-2 py-0.5 rounded text-[10px]">Review Pending</span>
              </div>
            </div>
            <div className="p-3.5 flex items-center">
              <div className="w-1/12 text-slate-500">M-013</div>
              <div className="w-4/12 font-sans font-semibold text-slate-300">ZMW 1,500 squatting hostel penalty appeal rules on Luapula housing.</div>
              <div className="w-5/12 text-xs">Accommodation / Hostel Booking / Conduct policy</div>
              <div className="w-2/12 text-right">
                <span className="bg-slate-850 text-slate-400 border border-slate-800 px-2 py-0.5 rounded text-[10px]">In Progress</span>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
