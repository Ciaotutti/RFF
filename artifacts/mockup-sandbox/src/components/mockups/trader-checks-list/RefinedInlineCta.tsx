import React, { useState } from 'react';
import './_group.css';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Search,
  AlertCircle,
  AlertTriangle,
  Clock,
  UserCheck,
  XCircle,
  User,
  ClipboardList,
  ClipboardCheck,
  Clipboard,
  Undo2,
  ChevronRight,
  ChevronDown
} from 'lucide-react';

type AttendanceStatus = 'checked-in' | 'late' | 'no-show' | 'expected';
type CheckStatus = 'submitted' | 'draft' | 'not-started';

interface MockTrader {
  id: string;
  business: string;
  contact: string;
  stall: string;
  category: string;
  attendance: AttendanceStatus;
  checkStatus: CheckStatus;
  openIssues: number;
  escalatedIssues: number;
  failedItems: number;
  checkProgress: { done: number; total: number };
}

const MOCK_TRADERS: MockTrader[] = [
  { id: '1', business: "Jamie's Kitchen", contact: 'Jamie Oliver', stall: '14', category: 'Hot Food', attendance: 'checked-in', checkStatus: 'submitted', openIssues: 0, escalatedIssues: 0, failedItems: 2, checkProgress: { done: 28, total: 28 } },
  { id: '2', business: 'Casa Jorba', contact: 'Sandra Jorba Aguilar', stall: '1', category: 'Mediterranean', attendance: 'checked-in', checkStatus: 'submitted', openIssues: 4, escalatedIssues: 0, failedItems: 4, checkProgress: { done: 28, total: 28 } },
  { id: '3', business: 'The Flour Station', contact: 'Tara Griffin', stall: '4', category: 'Bakery', attendance: 'checked-in', checkStatus: 'draft', openIssues: 0, escalatedIssues: 0, failedItems: 0, checkProgress: { done: 12, total: 28 } },
  { id: '4', business: 'Outsider Tart', contact: 'David Muniz', stall: '3', category: 'Bakery', attendance: 'expected', checkStatus: 'not-started', openIssues: 2, escalatedIssues: 0, failedItems: 0, checkProgress: { done: 0, total: 28 } },
  { id: '5', business: 'The Indians Next Door', contact: 'Hasmita Karadia', stall: '6', category: 'Indian', attendance: 'expected', checkStatus: 'not-started', openIssues: 2, escalatedIssues: 0, failedItems: 0, checkProgress: { done: 0, total: 28 } },
  { id: '6', business: 'Green & Wild', contact: 'Eliza Thornton', stall: '8', category: 'Organic Veg', attendance: 'late', checkStatus: 'not-started', openIssues: 0, escalatedIssues: 1, failedItems: 0, checkProgress: { done: 0, total: 28 } },
  { id: '7', business: 'Brick Lane Bites', contact: 'Amir Patel', stall: '11', category: 'Street Food', attendance: 'no-show', checkStatus: 'not-started', openIssues: 0, escalatedIssues: 0, failedItems: 0, checkProgress: { done: 0, total: 28 } },
];

const MARKET_DAYS = [
  { label: 'Day 1', date: 'Tue 31 Mar' },
  { label: 'Day 2', date: 'Wed 1 Apr' },
  { label: 'Day 3', date: 'Thu 2 Apr' },
  { label: 'Day 4', date: 'Fri 3 Apr' },
];

function getStatusStrip(attendance: AttendanceStatus) {
  switch (attendance) {
    case 'checked-in': return 'hsl(140 35% 35%)';
    case 'late': return 'hsl(35 80% 50%)';
    case 'no-show': return 'hsl(0 65% 55%)';
    case 'expected': return 'hsl(140 10% 85%)';
  }
}

function getStatusBadge(attendance: AttendanceStatus) {
  switch (attendance) {
    case 'checked-in': return { text: 'IN', bg: 'hsl(140 40% 92%)', color: 'hsl(140 45% 25%)', border: 'hsl(140 30% 80%)' };
    case 'late': return { text: 'LATE', bg: 'hsl(35 80% 94%)', color: 'hsl(35 70% 35%)', border: 'hsl(35 60% 80%)' };
    case 'no-show': return { text: 'N/S', bg: 'hsl(0 70% 96%)', color: 'hsl(0 60% 40%)', border: 'hsl(0 50% 85%)' };
    case 'expected': return { text: 'EXP', bg: 'hsl(40 15% 95%)', color: 'hsl(140 10% 45%)', border: 'hsl(40 20% 85%)' };
  }
}

export function RefinedInlineCta() {
  const [selectedDay, setSelectedDay] = useState(3);
  const [searchQuery, setSearchQuery] = useState('');
  const [showIssuesOnly, setShowIssuesOnly] = useState(false);
  const [traders, setTraders] = useState(MOCK_TRADERS);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  const handleSignIn = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTraders(prev => prev.map(t => t.id === id ? { ...t, attendance: 'checked-in' as AttendanceStatus } : t));
  };

  const handleLate = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTraders(prev => prev.map(t => t.id === id ? { ...t, attendance: 'late' as AttendanceStatus } : t));
  };

  const handleNoShow = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTraders(prev => prev.map(t => t.id === id ? { ...t, attendance: 'no-show' as AttendanceStatus } : t));
  };

  const handleUndo = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTraders(prev => prev.map(t => t.id === id ? { ...t, attendance: 'expected' as AttendanceStatus } : t));
  };

  const filtered = traders.filter(t => {
    const matchSearch = t.business.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.contact.toLowerCase().includes(searchQuery.toLowerCase());
    if (showIssuesOnly) return matchSearch && (t.openIssues > 0 || t.escalatedIssues > 0 || t.failedItems > 0);
    return matchSearch;
  }).sort((a, b) => {
    const order: Record<AttendanceStatus, number> = { 'expected': 0, 'late': 1, 'checked-in': 2, 'no-show': 3 };
    if (order[a.attendance] !== order[b.attendance]) return order[a.attendance] - order[b.attendance];
    const aIssues = a.openIssues + a.escalatedIssues + a.failedItems;
    const bIssues = b.openIssues + b.escalatedIssues + b.failedItems;
    if (aIssues !== bIssues) return bIssues - aIssues;
    return a.business.localeCompare(b.business);
  });

  const checksSubmitted = filtered.filter(t => t.checkStatus === 'submitted').length;
  const signedInCount = filtered.filter(t => t.attendance === 'checked-in' || t.attendance === 'late').length;

  return (
    <div className="flex justify-center min-h-screen font-sans bg-[#F9F8F6] text-[#1D2A22]" style={{ fontFamily: 'Inter, sans-serif' }}>
      <div className="w-[390px] h-[844px] shadow-2xl overflow-hidden flex flex-col relative bg-white">

        {/* Header */}
        <header className="px-5 pt-12 pb-4 bg-white border-b border-[#E6EBE8] sticky top-0 z-10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight" style={{ fontFamily: 'Playfair Display, serif', color: '#1A2E20' }}>
                Trader Checks
              </h1>
              <p className="text-xs text-[#5C6B61] mt-0.5">
                Attendance & H&S Compliance
              </p>
            </div>
            <div className="flex items-center gap-4 text-right">
              <div className="flex flex-col items-center">
                <div className="text-lg font-bold text-[#1A2E20] leading-none">{signedInCount}<span className="text-sm font-medium text-[#8F9E93]">/{filtered.length}</span></div>
                <div className="text-[10px] font-medium text-[#5C6B61] mt-1 uppercase tracking-wider">In</div>
              </div>
              <div className="h-8 w-px bg-[#E6EBE8]" />
              <div className="flex flex-col items-center">
                <div className="text-lg font-bold text-[#1A2E20] leading-none">{checksSubmitted}<span className="text-sm font-medium text-[#8F9E93]">/{filtered.length}</span></div>
                <div className="text-[10px] font-medium text-[#5C6B61] mt-1 uppercase tracking-wider">Checks</div>
              </div>
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide -mx-1 px-1">
            {MARKET_DAYS.map((day, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedDay(idx)}
                className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                  selectedDay === idx 
                    ? 'bg-[#1A2E20] text-white shadow-md' 
                    : 'bg-[#F2F5F3] text-[#5C6B61] hover:bg-[#E6EBE8]'
                }`}
              >
                <div>{day.label}</div>
                <div className={`text-[10px] ${selectedDay === idx ? 'text-white/80' : 'text-[#8F9E93]'}`}>{day.date}</div>
              </button>
            ))}
          </div>
        </header>

        <ScrollArea className="flex-1 bg-[#F9F8F6]">
          <div className="px-3 py-4 space-y-3">
            
            {/* Filters */}
            <div className="flex items-center gap-3 px-1 mb-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8F9E93]" />
                <Input
                  placeholder="Search traders..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-10 text-sm rounded-xl border-[#E6EBE8] bg-white shadow-sm focus-visible:ring-[#1A2E20]"
                />
              </div>
              <div className="flex items-center gap-2 bg-white px-3 h-10 rounded-xl border border-[#E6EBE8] shadow-sm">
                <Switch
                  id="issues-only"
                  checked={showIssuesOnly}
                  onCheckedChange={setShowIssuesOnly}
                  className="scale-75 data-[state=checked]:bg-[#D94A38]"
                />
                <Label htmlFor="issues-only" className="text-xs font-semibold cursor-pointer text-[#5C6B61]">
                  Issues
                </Label>
              </div>
            </div>

            {/* List Header */}
            <div className="grid grid-cols-[4px_1fr_54px_64px_32px] items-center px-2 py-2 text-[10px] font-bold uppercase tracking-wider text-[#8F9E93]">
              <div />
              <div className="pl-3">Trader</div>
              <div className="text-center">Status</div>
              <div className="text-center">H&S</div>
              <div />
            </div>

            {/* Traders List */}
            <div className="space-y-2">
              {filtered.map((trader) => {
                const badge = getStatusBadge(trader.attendance);
                const stripColor = getStatusStrip(trader.attendance);
                const isSignedIn = trader.attendance === 'checked-in' || trader.attendance === 'late';
                const isExpanded = expandedRow === trader.id;
                
                const hasIssues = trader.openIssues > 0 || trader.escalatedIssues > 0;
                const hasFails = trader.failedItems > 0;

                return (
                  <div 
                    key={trader.id} 
                    className={`bg-white rounded-2xl shadow-sm border transition-all overflow-hidden ${
                      isExpanded ? 'border-[#1A2E20]/20 shadow-md' : 'border-[#E6EBE8] hover:border-[#1A2E20]/30'
                    }`}
                  >
                    <div
                      className="grid grid-cols-[6px_1fr_54px_64px_32px] items-stretch cursor-pointer min-h-[68px]"
                      onClick={() => setExpandedRow(isExpanded ? null : trader.id)}
                    >
                      {/* Color Strip */}
                      <div className="w-full" style={{ backgroundColor: stripColor }} />

                      {/* Trader Info */}
                      <div className="flex flex-col justify-center py-3 pl-3 pr-2 min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="text-sm font-bold truncate text-[#1A2E20]">
                            {trader.business}
                          </span>
                          {hasFails && (
                            <span className="flex-shrink-0 px-1.5 py-0.5 bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA] rounded text-[9px] font-bold tracking-wide">
                              {trader.failedItems} FAIL
                            </span>
                          )}
                          {!hasFails && trader.openIssues > 0 && (
                            <span className="flex-shrink-0 flex items-center justify-center h-4 w-4 bg-[#FFF7ED] text-[#EA580C] border border-[#FFEDD5] rounded-full text-[9px] font-bold">
                              {trader.openIssues}
                            </span>
                          )}
                          {trader.escalatedIssues > 0 && (
                            <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0 text-[#EA580C]" />
                          )}
                        </div>
                        <div className="flex items-center text-[11px] text-[#5C6B61] gap-1.5">
                          <span className="font-medium text-[#1A2E20]">Stall {trader.stall}</span>
                          <span className="text-[#8F9E93]">•</span>
                          <span className="truncate">{trader.contact}</span>
                        </div>
                      </div>

                      {/* Attendance Badge */}
                      <div className="flex justify-center items-center">
                        <span
                          className="text-[10px] font-bold px-2 py-1 rounded-md border"
                          style={{ backgroundColor: badge.bg, color: badge.color, borderColor: badge.border }}
                        >
                          {badge.text}
                        </span>
                      </div>

                      {/* Inline H&S CTA */}
                      <div className="flex justify-center items-center">
                        <button 
                          className="group relative flex flex-col items-center justify-center w-12 h-12 rounded-xl transition-all border shadow-sm hover:shadow active:scale-95"
                          style={
                            trader.checkStatus === 'submitted' 
                              ? { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0', color: '#166534' }
                              : trader.checkStatus === 'draft'
                                ? { backgroundColor: '#FFFBEB', borderColor: '#FED7AA', color: '#C2410C' }
                                : { backgroundColor: '#F9F8F6', borderColor: '#E6EBE8', color: '#8F9E93' }
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            // Handle H&S click
                          }}
                        >
                          {trader.checkStatus === 'submitted' ? (
                            <>
                              <ClipboardCheck className="h-5 w-5 mb-0.5" />
                              <span className="text-[8px] font-bold tracking-wide uppercase">Done</span>
                            </>
                          ) : trader.checkStatus === 'draft' ? (
                            <>
                              <ClipboardList className="h-5 w-5 mb-0.5" />
                              <div className="flex items-center gap-0.5">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#F97316] animate-pulse" />
                                <span className="text-[9px] font-bold leading-none">{trader.checkProgress.done}/{trader.checkProgress.total}</span>
                              </div>
                            </>
                          ) : (
                            <>
                              <Clipboard className="h-5 w-5 mb-0.5" />
                              <span className="text-[8px] font-bold tracking-wide uppercase">Start</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Expand Chevron */}
                      <div className="flex items-center justify-center pr-2">
                        <div className={`flex items-center justify-center h-6 w-6 rounded-full transition-colors ${isExpanded ? 'bg-[#F2F5F3]' : ''}`}>
                          <ChevronRight
                            className="h-4 w-4 text-[#8F9E93] transition-transform duration-200"
                            style={{ transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Expanded Content (Cleaned up for purely attendance actions) */}
                    {isExpanded && (
                      <div className="bg-[#F9F8F6] border-t border-[#E6EBE8] px-4 py-3">
                        <div className="text-xs font-semibold text-[#5C6B61] mb-2 uppercase tracking-wider">Attendance Action</div>
                        <div className="flex items-center gap-2">
                          {!isSignedIn && trader.attendance !== 'no-show' && (
                            <>
                              <Button
                                className="h-9 flex-1 bg-[#1A2E20] hover:bg-[#1A2E20]/90 text-white rounded-xl shadow-sm text-sm font-semibold"
                                onClick={(e) => handleSignIn(trader.id, e)}
                              >
                                <UserCheck className="h-4 w-4 mr-1.5" /> Sign In
                              </Button>
                              <Button
                                variant="outline"
                                className="h-9 px-4 border-[#F59E0B] text-[#D97706] hover:bg-[#FFFBEB] rounded-xl text-sm font-semibold"
                                onClick={(e) => handleLate(trader.id, e)}
                              >
                                Late
                              </Button>
                              <Button
                                variant="outline"
                                className="h-9 px-4 border-[#EF4444] text-[#DC2626] hover:bg-[#FEF2F2] rounded-xl text-sm font-semibold"
                                onClick={(e) => handleNoShow(trader.id, e)}
                              >
                                No Show
                              </Button>
                            </>
                          )}
                          {(isSignedIn || trader.attendance === 'no-show') && (
                            <>
                              <div className="flex-1 flex items-center justify-center bg-white border border-[#E6EBE8] rounded-xl h-9">
                                <span className="text-sm font-medium text-[#5C6B61]">Marked as {badge.text}</span>
                              </div>
                              <Button
                                variant="outline"
                                className="h-9 px-4 border-[#E6EBE8] text-[#5C6B61] hover:bg-white hover:text-[#1A2E20] rounded-xl text-sm font-semibold"
                                onClick={(e) => handleUndo(trader.id, e)}
                              >
                                <Undo2 className="h-4 w-4 mr-1.5" /> Undo
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="h-12" />
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
