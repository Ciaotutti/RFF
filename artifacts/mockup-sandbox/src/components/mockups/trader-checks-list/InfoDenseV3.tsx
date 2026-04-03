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
  Undo2,
  ChevronRight,
  CheckCircle2,
  MinusCircle,
  Users,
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

function getStripColor(attendance: AttendanceStatus) {
  switch (attendance) {
    case 'checked-in': return 'hsl(var(--primary))';
    case 'late': return 'hsl(var(--secondary))';
    case 'no-show': return 'hsl(var(--destructive))';
    case 'expected': return 'hsl(var(--border))';
  }
}

function getStatusBadge(attendance: AttendanceStatus) {
  switch (attendance) {
    case 'checked-in': return { text: 'IN', bg: 'hsl(var(--accent))', color: 'hsl(var(--primary))' };
    case 'late': return { text: 'LATE', bg: 'hsl(var(--secondary) / 0.12)', color: 'hsl(var(--secondary))' };
    case 'no-show': return { text: 'N/S', bg: 'hsl(var(--destructive) / 0.08)', color: 'hsl(var(--destructive))' };
    case 'expected': return { text: '—', bg: 'hsl(var(--muted))', color: 'hsl(var(--muted-foreground))' };
  }
}

function getProgressColor(trader: MockTrader) {
  if (trader.failedItems > 0) return 'hsl(var(--destructive))';
  const pct = trader.checkProgress.total > 0 ? trader.checkProgress.done / trader.checkProgress.total : 0;
  if (pct === 1) return 'hsl(var(--primary))';
  if (pct > 0) return 'hsl(var(--secondary))';
  return 'transparent';
}

export function InfoDenseV3() {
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
    if (showIssuesOnly) return matchSearch && (t.openIssues > 0 || t.escalatedIssues > 0);
    return matchSearch;
  }).sort((a, b) => {
    const order: Record<AttendanceStatus, number> = { expected: 0, late: 1, 'checked-in': 2, 'no-show': 3 };
    if (order[a.attendance] !== order[b.attendance]) return order[a.attendance] - order[b.attendance];
    const aIssues = a.openIssues + a.escalatedIssues;
    const bIssues = b.openIssues + b.escalatedIssues;
    if (aIssues !== bIssues) return bIssues - aIssues;
    return a.business.localeCompare(b.business);
  });

  const totalTraders = filtered.length;
  const signedInCount = filtered.filter(t => t.attendance === 'checked-in' || t.attendance === 'late').length;
  const expectedCount = filtered.filter(t => t.attendance === 'expected').length;
  const noShowCount = filtered.filter(t => t.attendance === 'no-show').length;
  const checksSubmitted = filtered.filter(t => t.checkStatus === 'submitted').length;
  const totalIssues = filtered.reduce((acc, t) => acc + t.openIssues + t.escalatedIssues, 0);

  return (
    <div className="flex justify-center min-h-screen font-sans" style={{ backgroundColor: 'hsl(var(--background))', fontFamily: 'Inter, sans-serif' }}>
      <div className="w-[390px] h-[844px] rounded-[40px] shadow-2xl overflow-hidden flex flex-col relative ring-8 ring-zinc-800" style={{ backgroundColor: 'hsl(var(--background))' }}>

        <div className="h-12 w-full flex items-center justify-between px-6 pt-2 shrink-0 z-20" style={{ backgroundColor: 'hsl(var(--card))' }}>
          <span className="text-[15px] font-semibold tracking-tight" style={{ color: 'hsl(var(--foreground))' }}>9:41</span>
          <div className="flex gap-2 items-center">
            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: 'hsl(var(--foreground))' }} />
            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: 'hsl(var(--foreground))' }} />
            <div className="w-6 h-3 rounded-sm p-[1px]" style={{ border: '1px solid hsl(var(--border))' }}>
              <div className="w-full h-full rounded-[1px]" style={{ backgroundColor: 'hsl(var(--foreground))' }} />
            </div>
          </div>
        </div>

        <header className="px-4 pb-3 shrink-0" style={{ backgroundColor: 'hsl(var(--card))', borderBottom: '1px solid hsl(var(--border))' }}>
          <div className="flex items-center justify-between mb-2.5">
            <div>
              <h1 className="text-lg font-bold" style={{ fontFamily: 'Playfair Display, serif', color: 'hsl(var(--foreground))' }}>
                Trader Checks
              </h1>
              <p className="text-[11px]" style={{ color: 'hsl(var(--muted-foreground))' }}>
                Compliance checklists & issues
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5 mb-2.5">
            <div className="flex flex-col items-center p-1.5 rounded-lg" style={{ backgroundColor: 'hsl(var(--accent))', border: '1px solid hsl(var(--primary) / 0.15)' }}>
              <span className="text-sm font-bold" style={{ color: 'hsl(var(--primary))' }}>{signedInCount}</span>
              <span className="text-[8px] font-medium" style={{ color: 'hsl(var(--muted-foreground))' }}>Signed In</span>
            </div>
            <div className="flex flex-col items-center p-1.5 rounded-lg" style={{ backgroundColor: expectedCount > 0 ? 'hsl(var(--secondary) / 0.08)' : 'hsl(var(--muted))', border: `1px solid ${expectedCount > 0 ? 'hsl(var(--secondary) / 0.2)' : 'hsl(var(--border))'}` }}>
              <span className="text-sm font-bold" style={{ color: expectedCount > 0 ? 'hsl(var(--secondary))' : 'hsl(var(--muted-foreground))' }}>{expectedCount}</span>
              <span className="text-[8px] font-medium" style={{ color: 'hsl(var(--muted-foreground))' }}>Expected</span>
            </div>
            <div className="flex flex-col items-center p-1.5 rounded-lg" style={{ backgroundColor: totalIssues > 0 ? 'hsl(var(--destructive) / 0.06)' : 'hsl(var(--muted))', border: `1px solid ${totalIssues > 0 ? 'hsl(var(--destructive) / 0.15)' : 'hsl(var(--border))'}` }}>
              <span className="text-sm font-bold" style={{ color: totalIssues > 0 ? 'hsl(var(--destructive))' : 'hsl(var(--muted-foreground))' }}>{totalIssues}</span>
              <span className="text-[8px] font-medium" style={{ color: 'hsl(var(--muted-foreground))' }}>Issues</span>
            </div>
            <div className="flex flex-col items-center p-1.5 rounded-lg" style={{ backgroundColor: 'hsl(var(--muted))', border: '1px solid hsl(var(--border))' }}>
              <span className="text-sm font-bold" style={{ color: 'hsl(var(--primary))' }}>{checksSubmitted}/{totalTraders}</span>
              <span className="text-[8px] font-medium" style={{ color: 'hsl(var(--muted-foreground))' }}>Checks</span>
            </div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto">
            {MARKET_DAYS.map((day, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedDay(idx)}
                className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors"
                style={selectedDay === idx ? {
                  backgroundColor: 'hsl(var(--primary))',
                  color: 'hsl(var(--primary-foreground))',
                  borderColor: 'hsl(var(--primary))',
                } : {
                  backgroundColor: 'hsl(var(--card))',
                  color: 'hsl(var(--muted-foreground))',
                  borderColor: 'hsl(var(--border))',
                }}
              >
                <div>{day.label}</div>
                <div className="text-[10px] opacity-80">{day.date}</div>
              </button>
            ))}
          </div>
        </header>

        <ScrollArea className="flex-1" style={{ backgroundColor: 'hsl(var(--background))' }}>
          <div className="px-4 py-3 space-y-2.5">

            <div className="flex gap-1 p-1 rounded-lg" style={{ backgroundColor: 'hsl(var(--muted))' }}>
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold shadow-sm flex-1 justify-center" style={{ backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))' }}>
                <ClipboardList className="h-3.5 w-3.5" /> Checklist
              </button>
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium flex-1 justify-center" style={{ color: 'hsl(var(--muted-foreground))' }}>
                <AlertCircle className="h-3.5 w-3.5" /> Issues
                <span className="text-[10px] font-bold px-1 rounded" style={{ backgroundColor: 'hsl(var(--destructive) / 0.08)', color: 'hsl(var(--destructive))' }}>{totalIssues}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: 'hsl(var(--muted-foreground))' }} />
                <Input
                  placeholder="Search traders..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 text-xs rounded-lg"
                  style={{ borderColor: 'hsl(var(--border))', backgroundColor: 'hsl(var(--card))' }}
                />
              </div>
              <div className="flex items-center gap-1.5">
                <Switch
                  id="issues-only-v3"
                  checked={showIssuesOnly}
                  onCheckedChange={setShowIssuesOnly}
                  className="scale-[0.7]"
                />
                <Label htmlFor="issues-only-v3" className="text-[10px] cursor-pointer whitespace-nowrap" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  Issues only
                </Label>
              </div>
            </div>

            <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'hsl(var(--border))', backgroundColor: 'hsl(var(--card))' }}>
              {filtered.map((trader, idx) => {
                const statusBadge = getStatusBadge(trader.attendance);
                const stripColor = getStripColor(trader.attendance);
                const isSignedIn = trader.attendance === 'checked-in' || trader.attendance === 'late';
                const isExpanded = expandedRow === trader.id;
                const progressPct = trader.checkProgress.total > 0 ? (trader.checkProgress.done / trader.checkProgress.total) * 100 : 0;

                return (
                  <div key={trader.id} data-testid={`card-trader-${trader.id}`}>
                    <div
                      className="flex items-center cursor-pointer transition-colors"
                      style={{
                        borderBottom: idx < filtered.length - 1 || isExpanded ? `1px solid hsl(var(--border))` : 'none',
                        backgroundColor: trader.failedItems > 0
                          ? 'hsl(var(--destructive) / 0.03)'
                          : isExpanded
                          ? 'hsl(var(--accent))'
                          : 'transparent',
                      }}
                      onClick={() => setExpandedRow(isExpanded ? null : trader.id)}
                    >
                      <div className="w-1 self-stretch rounded-r-sm flex-shrink-0" style={{ backgroundColor: stripColor }} />

                      <div className="flex items-center gap-2 py-2 pl-2 min-w-0 flex-1">
                        <Avatar className="h-7 w-7 flex-shrink-0">
                          <AvatarFallback
                            className="text-[9px] font-bold"
                            style={{ backgroundColor: 'hsl(var(--accent))', color: 'hsl(var(--primary))' }}
                          >
                            {trader.business.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-semibold truncate" style={{ color: 'hsl(var(--foreground))' }}>
                              {trader.business}
                            </span>
                            {trader.openIssues > 0 && (
                              <span className="flex-shrink-0 h-4 min-w-[16px] px-0.5 rounded-full flex items-center justify-center text-[8px] font-bold" style={{ backgroundColor: 'hsl(var(--destructive) / 0.08)', color: 'hsl(var(--destructive))' }}>
                                {trader.openIssues}
                              </span>
                            )}
                            {trader.escalatedIssues > 0 && (
                              <AlertTriangle className="h-3 w-3 flex-shrink-0" style={{ color: 'hsl(var(--secondary))' }} />
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px]" style={{ color: 'hsl(var(--muted-foreground))' }}>
                              Stall {trader.stall}
                            </span>
                            <span className="text-[9px] font-bold px-1.5 py-px rounded" style={{ backgroundColor: statusBadge.bg, color: statusBadge.color }}>
                              {statusBadge.text}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pr-2.5 flex-shrink-0">
                        <div className="flex flex-col items-end gap-0.5 w-14">
                          <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'hsl(var(--muted))' }}>
                            <div
                              className="h-full rounded-full transition-all"
                              style={{ width: `${progressPct}%`, backgroundColor: getProgressColor(trader) }}
                            />
                          </div>
                          <span className="text-[8px] font-medium">
                            {trader.checkStatus === 'submitted' ? (
                              trader.failedItems > 0 ? (
                                <span className="flex items-center gap-0.5" style={{ color: 'hsl(var(--destructive))' }}>
                                  <XCircle className="h-2.5 w-2.5" /> {trader.failedItems} fail
                                </span>
                              ) : (
                                <span className="flex items-center gap-0.5" style={{ color: 'hsl(var(--primary))' }}>
                                  <CheckCircle2 className="h-2.5 w-2.5" /> Done
                                </span>
                              )
                            ) : trader.checkStatus === 'draft' ? (
                              <span style={{ color: 'hsl(var(--secondary))' }}>{trader.checkProgress.done}/{trader.checkProgress.total}</span>
                            ) : (
                              <span style={{ color: 'hsl(var(--muted-foreground))' }}>—</span>
                            )}
                          </span>
                        </div>

                        <ChevronRight
                          className="h-3.5 w-3.5 transition-transform duration-200 flex-shrink-0"
                          style={{
                            color: 'hsl(var(--muted-foreground))',
                            transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                          }}
                        />
                      </div>
                    </div>

                    {isExpanded && (
                      <div
                        className="px-3 py-3"
                        style={{ backgroundColor: 'hsl(var(--accent))', borderBottom: '1px solid hsl(var(--border))' }}
                      >
                        <div className="flex items-center gap-2 mb-2.5">
                          <span className="text-[10px]" style={{ color: 'hsl(var(--muted-foreground))' }}>
                            {trader.contact} · {trader.category}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {!isSignedIn && trader.attendance !== 'no-show' && (
                            <>
                              <Button
                                size="sm"
                                className="h-7 px-3 text-[10px] font-semibold rounded-lg"
                                style={{ backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}
                                onClick={() => handleSignIn(trader.id)}
                                data-testid={`button-signin-${trader.id}`}
                              >
                                <UserCheck className="h-3 w-3 mr-1" /> Sign In
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2.5 text-[10px] rounded-lg"
                                style={{ borderColor: 'hsl(var(--secondary) / 0.4)', color: 'hsl(var(--secondary))' }}
                                onClick={() => handleLate(trader.id)}
                                data-testid={`button-late-${trader.id}`}
                              >
                                <Clock className="h-3 w-3 mr-0.5" /> Late
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2.5 text-[10px] rounded-lg"
                                style={{ borderColor: 'hsl(var(--destructive) / 0.3)', color: 'hsl(var(--destructive))' }}
                                onClick={() => handleNoShow(trader.id)}
                                data-testid={`button-noshow-${trader.id}`}
                              >
                                <XCircle className="h-3 w-3 mr-0.5" /> No Show
                              </Button>
                            </>
                          )}
                          {(isSignedIn || trader.attendance === 'no-show') && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2.5 text-[10px] rounded-lg"
                              style={{ borderColor: 'hsl(var(--border))', color: 'hsl(var(--muted-foreground))' }}
                              onClick={() => handleUndo(trader.id)}
                              data-testid={`button-undo-${trader.id}`}
                            >
                              <Undo2 className="h-3 w-3 mr-0.5" /> Undo
                            </Button>
                          )}
                          <div className="flex-1" />
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2.5 text-[10px] rounded-lg"
                            style={{ borderColor: 'hsl(var(--primary) / 0.3)', color: 'hsl(var(--primary))' }}
                            data-testid={`button-profile-${trader.id}`}
                          >
                            <User className="h-3 w-3 mr-0.5" /> Profile
                          </Button>
                        </div>

                        {(trader.failedItems > 0 || trader.openIssues > 0) && (
                          <div className="flex gap-2 mt-2.5">
                            {trader.failedItems > 0 && (
                              <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg flex-1" style={{ backgroundColor: 'hsl(var(--destructive) / 0.06)', border: '1px solid hsl(var(--destructive) / 0.15)' }}>
                                <XCircle className="h-3 w-3" style={{ color: 'hsl(var(--destructive))' }} />
                                <span className="text-[10px] font-semibold" style={{ color: 'hsl(var(--destructive))' }}>
                                  {trader.failedItems} failed
                                </span>
                              </div>
                            )}
                            {trader.openIssues > 0 && (
                              <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg flex-1" style={{ backgroundColor: 'hsl(var(--secondary) / 0.08)', border: '1px solid hsl(var(--secondary) / 0.2)' }}>
                                <AlertCircle className="h-3 w-3" style={{ color: 'hsl(var(--secondary))' }} />
                                <span className="text-[10px] font-semibold" style={{ color: 'hsl(var(--secondary))' }}>
                                  {trader.openIssues} open
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="h-8" />
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
