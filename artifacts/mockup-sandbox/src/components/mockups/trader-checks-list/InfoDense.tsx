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
  CheckCircle2,
  Circle,
  AlertCircle,
  AlertTriangle,
  Clock,
  UserCheck,
  XCircle,
  User,
  Eye,
  ClipboardList,
  Undo2,
  ChevronRight,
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
    case 'checked-in': return 'hsl(140 35% 25%)';
    case 'late': return 'hsl(35 60% 50%)';
    case 'no-show': return 'hsl(0 65% 50%)';
    case 'expected': return 'hsl(140 10% 80%)';
  }
}

function getStatusLabel(attendance: AttendanceStatus) {
  switch (attendance) {
    case 'checked-in': return { text: 'IN', bg: 'hsl(140 30% 92%)', color: 'hsl(140 40% 30%)' };
    case 'late': return { text: 'LATE', bg: 'hsl(35 70% 92%)', color: 'hsl(35 60% 35%)' };
    case 'no-show': return { text: 'N/S', bg: 'hsl(0 60% 95%)', color: 'hsl(0 55% 40%)' };
    case 'expected': return { text: '—', bg: 'hsl(40 10% 94%)', color: 'hsl(140 5% 55%)' };
  }
}

export function InfoDense() {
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
    const order: Record<AttendanceStatus, number> = { 'expected': 0, 'late': 1, 'checked-in': 2, 'no-show': 3 };
    if (order[a.attendance] !== order[b.attendance]) return order[a.attendance] - order[b.attendance];
    const aIssues = a.openIssues + a.escalatedIssues;
    const bIssues = b.openIssues + b.escalatedIssues;
    if (aIssues !== bIssues) return bIssues - aIssues;
    return a.business.localeCompare(b.business);
  });

  const checksSubmitted = filtered.filter(t => t.checkStatus === 'submitted').length;
  const signedInCount = filtered.filter(t => t.attendance === 'checked-in' || t.attendance === 'late').length;

  return (
    <div className="flex justify-center min-h-screen font-sans" style={{ backgroundColor: 'hsl(40 20% 95%)', fontFamily: 'Inter, sans-serif' }}>
      <div className="w-[390px] h-[844px] shadow-xl overflow-hidden flex flex-col relative" style={{ backgroundColor: 'hsl(40 30% 98%)' }}>

        <header className="px-4 pt-12 pb-2 border-b" style={{ backgroundColor: 'white', borderColor: 'hsl(140 10% 90%)' }}>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-bold" style={{ fontFamily: 'Playfair Display, serif', color: 'hsl(140 10% 15%)' }}>
                Trader Checks
              </h1>
              <p className="text-[11px]" style={{ color: 'hsl(140 5% 45%)' }}>
                Compliance checklists & issues
              </p>
            </div>
            <div className="flex items-center gap-3 text-right">
              <div>
                <div className="text-xs font-semibold" style={{ color: 'hsl(140 35% 25%)' }}>{signedInCount}/{filtered.length}</div>
                <div className="text-[9px]" style={{ color: 'hsl(140 5% 55%)' }}>attendance</div>
              </div>
              <div className="h-6 w-px" style={{ backgroundColor: 'hsl(140 10% 90%)' }} />
              <div>
                <div className="text-xs font-semibold" style={{ color: 'hsl(140 35% 25%)' }}>{checksSubmitted}/{filtered.length}</div>
                <div className="text-[9px]" style={{ color: 'hsl(140 5% 55%)' }}>checks</div>
              </div>
            </div>
          </div>
        </header>

        <ScrollArea className="flex-1">
          <div className="px-4 py-3 space-y-2.5">

            <div className="flex gap-1 p-1 rounded-lg" style={{ backgroundColor: 'hsl(40 10% 94%)' }}>
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold shadow-sm flex-1 justify-center" style={{ backgroundColor: 'white', color: 'hsl(140 10% 15%)' }}>
                <ClipboardList className="h-3.5 w-3.5" /> Checklist
              </button>
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium flex-1 justify-center" style={{ color: 'hsl(140 5% 45%)' }}>
                <AlertCircle className="h-3.5 w-3.5" /> Issues
                <span className="text-[10px] font-bold px-1 rounded" style={{ backgroundColor: 'hsl(0 60% 95%)', color: 'hsl(0 55% 40%)' }}>6</span>
              </button>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {MARKET_DAYS.map((day, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedDay(idx)}
                  className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold border"
                  style={selectedDay === idx ? {
                    backgroundColor: 'hsl(140 35% 25%)',
                    color: 'white',
                    borderColor: 'hsl(140 35% 25%)',
                  } : {
                    backgroundColor: 'white',
                    color: 'hsl(140 5% 45%)',
                    borderColor: 'hsl(140 10% 90%)',
                  }}
                >
                  <div>{day.label}</div>
                  <div className="text-[10px] opacity-80">{day.date}</div>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: 'hsl(140 5% 55%)' }} />
                <Input
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 text-xs rounded-lg border"
                  style={{ borderColor: 'hsl(140 10% 90%)', backgroundColor: 'white' }}
                />
              </div>
              <div className="flex items-center gap-1.5">
                <Switch
                  id="issues-only"
                  checked={showIssuesOnly}
                  onCheckedChange={setShowIssuesOnly}
                  className="scale-[0.7]"
                />
                <Label htmlFor="issues-only" className="text-[10px] cursor-pointer whitespace-nowrap" style={{ color: 'hsl(140 5% 45%)' }}>
                  Issues only
                </Label>
              </div>
            </div>

            <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'hsl(140 10% 90%)', backgroundColor: 'white' }}>
              <div className="grid grid-cols-[4px_1fr_44px_60px_28px] items-center px-2 py-1.5 text-[9px] font-bold uppercase tracking-wider border-b" style={{ color: 'hsl(140 5% 55%)', borderColor: 'hsl(140 10% 93%)', backgroundColor: 'hsl(40 10% 97%)' }}>
                <div />
                <div className="pl-1">Trader</div>
                <div className="text-center">Status</div>
                <div className="text-center">H&S</div>
                <div />
              </div>

              {filtered.map((trader, idx) => {
                const statusLabel = getStatusLabel(trader.attendance);
                const stripColor = getStatusStrip(trader.attendance);
                const isSignedIn = trader.attendance === 'checked-in' || trader.attendance === 'late';
                const isExpanded = expandedRow === trader.id;
                const progressPct = trader.checkProgress.total > 0 ? (trader.checkProgress.done / trader.checkProgress.total) * 100 : 0;

                return (
                  <div key={trader.id} data-testid={`card-trader-${trader.id}`}>
                    <div
                      className="grid grid-cols-[4px_1fr_44px_60px_28px] items-center cursor-pointer transition-colors"
                      style={{
                        borderBottom: idx < filtered.length - 1 || isExpanded ? '1px solid hsl(140 10% 93%)' : 'none',
                        backgroundColor: trader.failedItems > 0 ? 'hsl(0 60% 99%)' : isExpanded ? 'hsl(40 20% 97%)' : 'transparent',
                      }}
                      onClick={() => setExpandedRow(isExpanded ? null : trader.id)}
                    >
                      <div className="h-full rounded-r-sm" style={{ backgroundColor: stripColor }} />

                      <div className="flex items-center gap-2 py-2 pl-2 pr-1 min-w-0">
                        <Avatar className="h-7 w-7 flex-shrink-0">
                          <AvatarFallback
                            className="text-[9px] font-bold"
                            style={{ backgroundColor: 'hsl(35 30% 96%)', color: 'hsl(140 35% 25%)' }}
                          >
                            {trader.business.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-semibold truncate" style={{ color: 'hsl(140 10% 15%)' }}>
                              {trader.business}
                            </span>
                            {trader.openIssues > 0 && (
                              <span className="flex-shrink-0 h-4 w-4 rounded-full flex items-center justify-center text-[8px] font-bold" style={{ backgroundColor: 'hsl(0 60% 95%)', color: 'hsl(0 55% 40%)' }}>
                                {trader.openIssues}
                              </span>
                            )}
                            {trader.escalatedIssues > 0 && (
                              <AlertTriangle className="h-3 w-3 flex-shrink-0" style={{ color: 'hsl(24 60% 45%)' }} />
                            )}
                          </div>
                          <span className="text-[10px]" style={{ color: 'hsl(140 5% 55%)' }}>
                            Stall {trader.stall}
                          </span>
                        </div>
                      </div>

                      <div className="flex justify-center">
                        <span
                          className="text-[9px] font-bold px-1.5 py-0.5 rounded"
                          style={{ backgroundColor: statusLabel.bg, color: statusLabel.color }}
                        >
                          {statusLabel.text}
                        </span>
                      </div>

                      <div className="flex flex-col items-center gap-0.5 px-1">
                        <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'hsl(40 10% 94%)' }}>
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${progressPct}%`,
                              backgroundColor: trader.failedItems > 0 ? 'hsl(0 55% 50%)' :
                                progressPct === 100 ? 'hsl(140 35% 25%)' :
                                progressPct > 0 ? 'hsl(35 60% 50%)' : 'transparent',
                            }}
                          />
                        </div>
                        <span className="text-[8px] font-medium" style={{ color: 'hsl(140 5% 55%)' }}>
                          {trader.checkStatus === 'submitted' ? (
                            <span style={{ color: trader.failedItems > 0 ? 'hsl(0 55% 45%)' : 'hsl(140 40% 35%)' }}>
                              {trader.failedItems > 0 ? `${trader.failedItems}✗` : '✓ Done'}
                            </span>
                          ) : trader.checkStatus === 'draft' ? (
                            <span style={{ color: 'hsl(35 60% 40%)' }}>{trader.checkProgress.done}/{trader.checkProgress.total}</span>
                          ) : (
                            '—'
                          )}
                        </span>
                      </div>

                      <div className="flex justify-center">
                        <ChevronRight
                          className="h-3.5 w-3.5 transition-transform"
                          style={{
                            color: 'hsl(140 5% 65%)',
                            transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                          }}
                        />
                      </div>
                    </div>

                    {isExpanded && (
                      <div
                        className="px-3 py-2.5 border-b"
                        style={{ backgroundColor: 'hsl(40 20% 97%)', borderColor: 'hsl(140 10% 90%)' }}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-[10px]" style={{ color: 'hsl(140 5% 45%)' }}>
                            {trader.contact} · {trader.category}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {!isSignedIn && trader.attendance !== 'no-show' && (
                            <>
                              <Button
                                size="sm"
                                className="h-7 px-3 text-[10px] font-semibold rounded-lg"
                                style={{ backgroundColor: 'hsl(140 35% 25%)', color: 'white' }}
                                onClick={() => handleSignIn(trader.id)}
                              >
                                <UserCheck className="h-3 w-3 mr-0.5" /> Sign In
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-[10px] rounded-lg"
                                style={{ borderColor: 'hsl(35 60% 75%)', color: 'hsl(35 60% 35%)' }}
                                onClick={() => handleLate(trader.id)}
                              >
                                <Clock className="h-3 w-3 mr-0.5" /> Late
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-[10px] rounded-lg"
                                style={{ borderColor: 'hsl(0 50% 82%)', color: 'hsl(0 55% 40%)' }}
                                onClick={() => handleNoShow(trader.id)}
                              >
                                <XCircle className="h-3 w-3 mr-0.5" /> No Show
                              </Button>
                            </>
                          )}
                          {(isSignedIn || trader.attendance === 'no-show') && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-[10px] rounded-lg"
                              style={{ borderColor: 'hsl(140 10% 80%)', color: 'hsl(140 5% 45%)' }}
                              onClick={() => handleUndo(trader.id)}
                            >
                              <Undo2 className="h-3 w-3 mr-0.5" /> Undo
                            </Button>
                          )}
                          <div className="flex-1" />
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-[10px] rounded-lg"
                            style={{ borderColor: 'hsl(140 35% 25% / 0.3)', color: 'hsl(140 35% 25%)' }}
                          >
                            <User className="h-3 w-3 mr-0.5" /> Profile
                          </Button>
                        </div>

                        {trader.failedItems > 0 && (
                          <div className="mt-2 p-2 rounded-lg" style={{ backgroundColor: 'hsl(0 60% 97%)', border: '1px solid hsl(0 50% 90%)' }}>
                            <div className="flex items-center gap-1">
                              <XCircle className="h-3 w-3" style={{ color: 'hsl(0 55% 45%)' }} />
                              <span className="text-[10px] font-semibold" style={{ color: 'hsl(0 55% 40%)' }}>
                                {trader.failedItems} failed items
                              </span>
                            </div>
                          </div>
                        )}

                        {trader.openIssues > 0 && (
                          <div className="mt-1.5 p-2 rounded-lg" style={{ backgroundColor: 'hsl(0 50% 98%)', border: '1px solid hsl(0 40% 92%)' }}>
                            <div className="flex items-center gap-1">
                              <AlertCircle className="h-3 w-3" style={{ color: 'hsl(0 55% 45%)' }} />
                              <span className="text-[10px] font-semibold" style={{ color: 'hsl(0 55% 40%)' }}>
                                {trader.openIssues} open issues
                              </span>
                            </div>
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
