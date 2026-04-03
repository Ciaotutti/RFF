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
  Circle,
  AlertCircle,
  AlertTriangle,
  Clock,
  UserCheck,
  XCircle,
  User,
  ClipboardList,
  Undo2,
  ChevronDown,
  ChevronUp,
  FileCheck,
  FileEdit,
  FilePlus,
  Info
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
    case 'checked-in': return 'hsl(var(--primary))';
    case 'late': return 'hsl(var(--secondary))';
    case 'no-show': return 'hsl(var(--destructive))';
    case 'expected': return 'hsl(var(--muted-foreground) / 0.3)';
  }
}

function getStatusLabel(attendance: AttendanceStatus) {
  switch (attendance) {
    case 'checked-in': return { text: 'IN', bg: 'hsl(var(--primary) / 0.1)', color: 'hsl(var(--primary))' };
    case 'late': return { text: 'LATE', bg: 'hsl(var(--secondary) / 0.15)', color: 'hsl(var(--secondary))' };
    case 'no-show': return { text: 'NO SHOW', bg: 'hsl(var(--destructive) / 0.1)', color: 'hsl(var(--destructive))' };
    case 'expected': return { text: 'EXPECTED', bg: 'hsl(var(--muted-foreground) / 0.1)', color: 'hsl(var(--muted-foreground))' };
  }
}

export function RefinedChecklistForward() {
  const [selectedDay, setSelectedDay] = useState(3);
  const [searchQuery, setSearchQuery] = useState('');
  const [showIssuesOnly, setShowIssuesOnly] = useState(false);
  const [traders, setTraders] = useState(MOCK_TRADERS);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  const handleSignIn = (id: string) => {
    setTraders(prev => prev.map(t => t.id === id ? { ...t, attendance: 'checked-in' as AttendanceStatus } : t));
  };

  const handleLate = (id: string) => {
    setTraders(prev => prev.map(t => t.id === id ? { ...t, attendance: 'late' as AttendanceStatus } : t));
  };

  const handleNoShow = (id: string) => {
    setTraders(prev => prev.map(t => t.id === id ? { ...t, attendance: 'no-show' as AttendanceStatus } : t));
  };

  const handleUndo = (id: string) => {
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
    <div className="flex justify-center min-h-screen font-sans" style={{ backgroundColor: 'hsl(var(--background))', fontFamily: 'Inter, sans-serif' }}>
      <div className="w-[390px] h-[844px] shadow-xl overflow-hidden flex flex-col relative" style={{ backgroundColor: 'hsl(var(--background))' }}>

        <header className="px-5 pt-12 pb-3 border-b sticky top-0 z-10" style={{ backgroundColor: 'white', borderColor: 'hsl(var(--border))' }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight" style={{ fontFamily: 'Playfair Display, serif', color: 'hsl(var(--foreground))' }}>
                Trader Checks
              </h1>
              <p className="text-xs mt-0.5" style={{ color: 'hsl(var(--muted-foreground))' }}>
                Euston Square Market
              </p>
            </div>
            <Avatar className="h-9 w-9 border-2 border-white shadow-sm">
              <AvatarFallback style={{ backgroundColor: 'hsl(var(--primary))', color: 'white' }}>MM</AvatarFallback>
            </Avatar>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {MARKET_DAYS.map((day, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedDay(idx)}
                className="flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold border transition-all"
                style={selectedDay === idx ? {
                  backgroundColor: 'hsl(var(--primary))',
                  color: 'white',
                  borderColor: 'hsl(var(--primary))',
                } : {
                  backgroundColor: 'white',
                  color: 'hsl(var(--muted-foreground))',
                  borderColor: 'hsl(var(--border))',
                }}
              >
                {day.label} <span className="opacity-75 font-normal ml-1">{day.date}</span>
              </button>
            ))}
          </div>
        </header>

        <ScrollArea className="flex-1">
          <div className="px-4 py-4 space-y-4">

            {/* Stats Row */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl p-3 border" style={{ backgroundColor: 'white', borderColor: 'hsl(var(--border))' }}>
                <div className="text-[10px] font-medium uppercase tracking-wider mb-1" style={{ color: 'hsl(var(--muted-foreground))' }}>Attendance</div>
                <div className="flex items-end gap-1.5">
                  <span className="text-2xl font-bold leading-none" style={{ color: 'hsl(var(--foreground))' }}>{signedInCount}</span>
                  <span className="text-xs font-medium pb-0.5" style={{ color: 'hsl(var(--muted-foreground))' }}>/ {filtered.length}</span>
                </div>
              </div>
              <div className="rounded-xl p-3 border" style={{ backgroundColor: 'white', borderColor: 'hsl(var(--border))' }}>
                <div className="text-[10px] font-medium uppercase tracking-wider mb-1" style={{ color: 'hsl(var(--muted-foreground))' }}>Checks Done</div>
                <div className="flex items-end gap-1.5">
                  <span className="text-2xl font-bold leading-none" style={{ color: 'hsl(var(--foreground))' }}>{checksSubmitted}</span>
                  <span className="text-xs font-medium pb-0.5" style={{ color: 'hsl(var(--muted-foreground))' }}>/ {filtered.length}</span>
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: 'hsl(var(--muted-foreground))' }} />
                <Input
                  placeholder="Search traders..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-10 text-sm rounded-xl border shadow-sm"
                  style={{ borderColor: 'hsl(var(--border))', backgroundColor: 'white' }}
                />
              </div>
              <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border shadow-sm" style={{ borderColor: 'hsl(var(--border))' }}>
                <Switch
                  id="issues-only"
                  checked={showIssuesOnly}
                  onCheckedChange={setShowIssuesOnly}
                  className="scale-90 data-[state=checked]:bg-[hsl(var(--destructive))]"
                />
                <Label htmlFor="issues-only" className="text-[11px] font-semibold cursor-pointer whitespace-nowrap" style={{ color: 'hsl(var(--foreground))' }}>
                  Issues
                </Label>
              </div>
            </div>

            {/* List */}
            <div className="space-y-3">
              {filtered.map((trader) => {
                const statusLabel = getStatusLabel(trader.attendance);
                const stripColor = getStatusStrip(trader.attendance);
                const isSignedIn = trader.attendance === 'checked-in' || trader.attendance === 'late';
                const isExpanded = expandedRow === trader.id;
                const progressPct = trader.checkProgress.total > 0 ? (trader.checkProgress.done / trader.checkProgress.total) * 100 : 0;
                
                const hasIssues = trader.failedItems > 0 || trader.openIssues > 0 || trader.escalatedIssues > 0;

                return (
                  <div 
                    key={trader.id} 
                    className="rounded-xl overflow-hidden bg-white shadow-sm border transition-all duration-200"
                    style={{ 
                      borderColor: hasIssues ? 'hsl(var(--destructive) / 0.3)' : isExpanded ? 'hsl(var(--primary) / 0.3)' : 'hsl(var(--border))',
                    }}
                  >
                    {/* Main Row Content */}
                    <div className="relative p-3.5 pl-4">
                      <div className="absolute left-0 top-0 bottom-0 w-1.5" style={{ backgroundColor: stripColor }} />
                      
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <Avatar className="h-10 w-10 border rounded-lg">
                            <AvatarFallback className="text-xs font-bold rounded-lg" style={{ backgroundColor: 'hsl(var(--accent))', color: 'hsl(var(--accent-foreground))' }}>
                              {trader.business.substring(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 pt-0.5">
                            <h3 className="text-sm font-bold truncate leading-tight mb-1" style={{ color: 'hsl(var(--foreground))' }}>
                              {trader.business}
                            </h3>
                            <div className="flex items-center gap-2 text-[11px] font-medium" style={{ color: 'hsl(var(--muted-foreground))' }}>
                              <span className="bg-[hsl(var(--muted))] px-1.5 py-0.5 rounded text-[10px] text-[hsl(var(--foreground))]">Stall {trader.stall}</span>
                              <span className="truncate">{trader.category}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <button 
                            onClick={() => setExpandedRow(isExpanded ? null : trader.id)}
                            className="flex items-center gap-1.5 px-2 py-1 rounded-md transition-colors hover:bg-[hsl(var(--muted))]"
                          >
                            <span
                              className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                              style={{ backgroundColor: statusLabel.bg, color: statusLabel.color }}
                            >
                              {statusLabel.text}
                            </span>
                            {isExpanded ? <ChevronUp className="h-4 w-4 text-[hsl(var(--muted-foreground))]" /> : <ChevronDown className="h-4 w-4 text-[hsl(var(--muted-foreground))]" />}
                          </button>
                        </div>
                      </div>

                      {/* Secondary Line: Checklist Status + Action */}
                      <div className="flex items-center justify-between gap-3 bg-[hsl(var(--muted))] rounded-lg p-2 mt-1">
                        <div className="flex-1 min-w-0 flex items-center gap-2">
                          <div className="shrink-0 flex items-center justify-center w-6 h-6 rounded-md bg-white border border-[hsl(var(--border))]">
                            {trader.checkStatus === 'submitted' ? (
                              <FileCheck className="h-3.5 w-3.5" style={{ color: trader.failedItems > 0 ? 'hsl(var(--destructive))' : 'hsl(var(--primary))' }} />
                            ) : trader.checkStatus === 'draft' ? (
                              <FileEdit className="h-3.5 w-3.5" style={{ color: 'hsl(var(--secondary))' }} />
                            ) : (
                              <FilePlus className="h-3.5 w-3.5" style={{ color: 'hsl(var(--muted-foreground))' }} />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'hsl(var(--muted-foreground))' }}>H&S Checklist</div>
                            <div className="text-[11px] font-bold truncate">
                              {trader.checkStatus === 'submitted' ? (
                                <span style={{ color: trader.failedItems > 0 ? 'hsl(var(--destructive))' : 'hsl(var(--primary))' }}>
                                  {trader.failedItems > 0 ? `${trader.failedItems} Failed Items` : 'Passed & Submitted'}
                                </span>
                              ) : trader.checkStatus === 'draft' ? (
                                <span style={{ color: 'hsl(var(--secondary))' }}>In Progress ({trader.checkProgress.done}/{trader.checkProgress.total})</span>
                              ) : (
                                <span style={{ color: 'hsl(var(--foreground))' }}>Not Started</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <Button 
                          size="sm" 
                          className="h-8 rounded-lg shrink-0 px-4 font-bold text-[11px] shadow-sm"
                          variant={trader.checkStatus === 'submitted' && trader.failedItems === 0 ? "outline" : "default"}
                          style={
                            trader.checkStatus === 'submitted' && trader.failedItems === 0 
                            ? { borderColor: 'hsl(var(--primary))', color: 'hsl(var(--primary))' }
                            : trader.checkStatus === 'submitted' && trader.failedItems > 0
                            ? { backgroundColor: 'hsl(var(--destructive))', color: 'white' }
                            : trader.checkStatus === 'draft'
                            ? { backgroundColor: 'hsl(var(--foreground))', color: 'white' }
                            : { backgroundColor: 'hsl(var(--primary))', color: 'white' }
                          }
                        >
                          {trader.checkStatus === 'submitted' ? 'Review' : trader.checkStatus === 'draft' ? 'Continue' : 'Start'}
                        </Button>
                      </div>

                      {/* Issues indicators (outside expanded area if there are issues) */}
                      {hasIssues && !isExpanded && (
                         <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[hsl(var(--border))]">
                           {trader.failedItems > 0 && (
                              <div className="flex items-center gap-1.5 text-[10px] font-bold text-[hsl(var(--destructive))]">
                                <XCircle className="h-3.5 w-3.5" />
                                <span>{trader.failedItems} Failed Items</span>
                              </div>
                           )}
                           {trader.openIssues > 0 && (
                              <div className="flex items-center gap-1.5 text-[10px] font-bold text-[hsl(var(--secondary))]">
                                <AlertCircle className="h-3.5 w-3.5" />
                                <span>{trader.openIssues} Open Issues</span>
                              </div>
                           )}
                           {trader.escalatedIssues > 0 && (
                              <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#c2410c]">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                <span>{trader.escalatedIssues} Escalated</span>
                              </div>
                           )}
                         </div>
                      )}
                    </div>

                    {/* Expanded Action Bar & Details */}
                    {isExpanded && (
                      <div className="bg-[hsl(var(--muted))] border-t border-[hsl(var(--border))] p-3.5">
                        
                        <div className="mb-4">
                           <div className="text-[10px] font-medium uppercase tracking-wider mb-2" style={{ color: 'hsl(var(--muted-foreground))' }}>Attendance Actions</div>
                           <div className="flex items-center gap-2">
                            {!isSignedIn && trader.attendance !== 'no-show' && (
                              <>
                                <Button
                                  className="h-9 flex-1 text-xs font-semibold rounded-xl"
                                  style={{ backgroundColor: 'hsl(var(--primary))', color: 'white' }}
                                  onClick={() => handleSignIn(trader.id)}
                                >
                                  <UserCheck className="h-4 w-4 mr-1.5" /> Sign In
                                </Button>
                                <Button
                                  variant="outline"
                                  className="h-9 flex-1 text-xs font-semibold rounded-xl bg-white"
                                  style={{ borderColor: 'hsl(var(--secondary) / 0.5)', color: 'hsl(var(--secondary))' }}
                                  onClick={() => handleLate(trader.id)}
                                >
                                  <Clock className="h-4 w-4 mr-1.5" /> Late
                                </Button>
                                <Button
                                  variant="outline"
                                  className="h-9 flex-1 text-xs font-semibold rounded-xl bg-white"
                                  style={{ borderColor: 'hsl(var(--destructive) / 0.5)', color: 'hsl(var(--destructive))' }}
                                  onClick={() => handleNoShow(trader.id)}
                                >
                                  <XCircle className="h-4 w-4 mr-1.5" /> No Show
                                </Button>
                              </>
                            )}
                            {(isSignedIn || trader.attendance === 'no-show') && (
                              <Button
                                variant="outline"
                                className="h-9 flex-1 text-xs font-semibold rounded-xl bg-white"
                                style={{ borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))' }}
                                onClick={() => handleUndo(trader.id)}
                              >
                                <Undo2 className="h-4 w-4 mr-1.5" /> Undo Status
                              </Button>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-[hsl(var(--border))] pt-3 mt-2">
                           <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'hsl(var(--muted-foreground))' }}>
                              <User className="h-4 w-4" />
                              {trader.contact}
                           </div>
                           <Button variant="ghost" size="sm" className="h-8 text-[11px] font-bold px-2 text-[hsl(var(--primary))] hover:text-[hsl(var(--primary))] hover:bg-[hsl(var(--primary)/0.1)]">
                              View Full Profile
                           </Button>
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
