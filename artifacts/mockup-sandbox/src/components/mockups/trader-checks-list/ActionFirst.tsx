import React, { useState, useRef } from 'react';
import './_group.css';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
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
  ChevronDown,
  ChevronUp,
  Undo2,
  ArrowRight,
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
}

const MOCK_TRADERS: MockTrader[] = [
  { id: '1', business: "Jamie's Kitchen", contact: 'Jamie Oliver', stall: '14', category: 'Hot Food', attendance: 'checked-in', checkStatus: 'submitted', openIssues: 0, escalatedIssues: 0, failedItems: 2 },
  { id: '2', business: 'Casa Jorba', contact: 'Sandra Jorba Aguilar', stall: '1', category: 'Mediterranean', attendance: 'checked-in', checkStatus: 'submitted', openIssues: 4, escalatedIssues: 0, failedItems: 4 },
  { id: '3', business: 'The Flour Station', contact: 'Tara Griffin', stall: '4', category: 'Bakery', attendance: 'checked-in', checkStatus: 'draft', openIssues: 0, escalatedIssues: 0, failedItems: 0 },
  { id: '4', business: 'Outsider Tart', contact: 'David Muniz', stall: '3', category: 'Bakery', attendance: 'expected', checkStatus: 'not-started', openIssues: 2, escalatedIssues: 0, failedItems: 0 },
  { id: '5', business: 'The Indians Next Door', contact: 'Hasmita Karadia', stall: '6', category: 'Indian', attendance: 'expected', checkStatus: 'not-started', openIssues: 2, escalatedIssues: 0, failedItems: 0 },
  { id: '6', business: 'Green & Wild', contact: 'Eliza Thornton', stall: '8', category: 'Organic Veg', attendance: 'late', checkStatus: 'not-started', openIssues: 0, escalatedIssues: 1, failedItems: 0 },
  { id: '7', business: 'Brick Lane Bites', contact: 'Amir Patel', stall: '11', category: 'Street Food', attendance: 'no-show', checkStatus: 'not-started', openIssues: 0, escalatedIssues: 0, failedItems: 0 },
];

const MARKET_DAYS = [
  { label: 'Day 1', date: 'Tue 31 Mar' },
  { label: 'Day 2', date: 'Wed 1 Apr' },
  { label: 'Day 3', date: 'Thu 2 Apr' },
  { label: 'Day 4', date: 'Fri 3 Apr' },
];

export function ActionFirst() {
  const [selectedDay, setSelectedDay] = useState(3);
  const [searchQuery, setSearchQuery] = useState('');
  const [traders, setTraders] = useState(MOCK_TRADERS);
  const [showDone, setShowDone] = useState(false);
  const [swipeState, setSwipeState] = useState<Record<string, { startX: number; offsetX: number }>>({});
  const touchRef = useRef<Record<string, number>>({});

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

  const handleTouchStart = (id: string, x: number) => {
    touchRef.current[id] = x;
    setSwipeState(prev => ({ ...prev, [id]: { startX: x, offsetX: 0 } }));
  };

  const handleTouchMove = (id: string, x: number) => {
    const start = touchRef.current[id];
    if (start === undefined) return;
    const diff = x - start;
    setSwipeState(prev => ({ ...prev, [id]: { startX: start, offsetX: Math.max(-100, Math.min(100, diff)) } }));
  };

  const handleTouchEnd = (id: string) => {
    const state = swipeState[id];
    if (!state) return;
    if (state.offsetX > 60) {
      handleSignIn(id);
    } else if (state.offsetX < -60) {
      handleNoShow(id);
    }
    setSwipeState(prev => ({ ...prev, [id]: { startX: 0, offsetX: 0 } }));
    delete touchRef.current[id];
  };

  const filtered = traders.filter(t =>
    t.business.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.contact.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const needsAction = filtered.filter(t => t.attendance === 'expected');
  const done = filtered.filter(t => t.attendance === 'checked-in' || t.attendance === 'late');
  const noShows = filtered.filter(t => t.attendance === 'no-show');
  const totalTraders = filtered.length;
  const signedInCount = done.length;

  return (
    <div className="flex justify-center min-h-screen font-sans" style={{ backgroundColor: 'hsl(40 20% 95%)', fontFamily: 'Inter, sans-serif' }}>
      <div className="w-[390px] h-[844px] shadow-xl overflow-hidden flex flex-col relative" style={{ backgroundColor: 'hsl(40 30% 98%)' }}>

        <header className="px-4 pt-12 pb-3 border-b" style={{ backgroundColor: 'hsl(140 35% 25%)', borderColor: 'hsl(140 35% 20%)' }}>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-bold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>
                Trader Checks
              </h1>
              <p className="text-xs text-white/70">Day 4 — Fri 3 Apr</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-right">
                <div className="text-xl font-bold text-white">{signedInCount}/{totalTraders}</div>
                <div className="text-[10px] text-white/70">signed in</div>
              </div>
            </div>
          </div>

          <div className="flex gap-1.5 mt-3 overflow-x-auto pb-1">
            {MARKET_DAYS.map((day, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedDay(idx)}
                className="flex-shrink-0 px-3 py-1 rounded-md text-[11px] font-semibold transition-colors"
                style={selectedDay === idx ? {
                  backgroundColor: 'white',
                  color: 'hsl(140 35% 25%)',
                } : {
                  backgroundColor: 'hsl(140 35% 20%)',
                  color: 'white',
                }}
              >
                {day.label}
              </button>
            ))}
          </div>
        </header>

        <div className="flex gap-1 p-1 mx-4 mt-3 rounded-lg" style={{ backgroundColor: 'hsl(40 10% 94%)' }}>
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold shadow-sm flex-1 justify-center" style={{ backgroundColor: 'white', color: 'hsl(140 10% 15%)' }}>
            <ClipboardList className="h-3.5 w-3.5" /> Checklist
          </button>
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium flex-1 justify-center" style={{ color: 'hsl(140 5% 45%)' }}>
            <AlertCircle className="h-3.5 w-3.5" /> Issues
            <span className="text-[10px] font-bold px-1 rounded" style={{ backgroundColor: 'hsl(0 60% 95%)', color: 'hsl(0 55% 40%)' }}>6</span>
          </button>
        </div>

        <ScrollArea className="flex-1">
          <div className="px-4 py-3 space-y-3">

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: 'hsl(140 5% 55%)' }} />
              <Input
                placeholder="Search traders..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-10 text-sm rounded-xl border"
                style={{ borderColor: 'hsl(140 10% 90%)', backgroundColor: 'white' }}
              />
            </div>

            {needsAction.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-2 w-2 rounded-full animate-pulse" style={{ backgroundColor: 'hsl(35 60% 60%)' }} />
                  <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'hsl(140 10% 15%)' }}>
                    Needs Sign-In ({needsAction.length})
                  </span>
                </div>

                <p className="text-[10px] mb-2 flex items-center gap-1" style={{ color: 'hsl(140 5% 55%)' }}>
                  <ArrowRight className="h-3 w-3" /> Swipe right to sign in · Swipe left for no-show
                </p>

                <div className="space-y-2">
                  {needsAction.map((trader) => {
                    const offset = swipeState[trader.id]?.offsetX || 0;
                    const showSignInReveal = offset > 30;
                    const showNoShowReveal = offset < -30;

                    return (
                      <div key={trader.id} className="relative rounded-xl overflow-hidden" data-testid={`card-trader-${trader.id}`}>
                        <div
                          className="absolute inset-0 flex items-center justify-start px-4 rounded-xl"
                          style={{ backgroundColor: 'hsl(140 35% 25%)' }}
                        >
                          <div className="flex items-center gap-2 text-white">
                            <UserCheck className="h-5 w-5" />
                            <span className="text-sm font-semibold">Sign In</span>
                          </div>
                        </div>
                        <div
                          className="absolute inset-0 flex items-center justify-end px-4 rounded-xl"
                          style={{ backgroundColor: 'hsl(0 65% 50%)' }}
                        >
                          <div className="flex items-center gap-2 text-white">
                            <span className="text-sm font-semibold">No Show</span>
                            <XCircle className="h-5 w-5" />
                          </div>
                        </div>

                        <div
                          className="relative rounded-xl border p-3 transition-transform"
                          style={{
                            backgroundColor: 'white',
                            borderColor: trader.openIssues > 0 ? 'hsl(0 50% 82%)' : 'hsl(140 10% 90%)',
                            transform: `translateX(${offset}px)`,
                          }}
                          onTouchStart={(e) => handleTouchStart(trader.id, e.touches[0].clientX)}
                          onTouchMove={(e) => handleTouchMove(trader.id, e.touches[0].clientX)}
                          onTouchEnd={() => handleTouchEnd(trader.id)}
                          onMouseDown={(e) => handleTouchStart(trader.id, e.clientX)}
                          onMouseMove={(e) => { if (touchRef.current[trader.id] !== undefined) handleTouchMove(trader.id, e.clientX); }}
                          onMouseUp={() => handleTouchEnd(trader.id)}
                          onMouseLeave={() => handleTouchEnd(trader.id)}
                        >
                          <div className="flex items-center gap-3">
                            <Avatar className="h-11 w-11 flex-shrink-0">
                              <AvatarFallback
                                className="text-sm font-bold"
                                style={{ backgroundColor: 'hsl(35 30% 96%)', color: 'hsl(140 35% 25%)' }}
                              >
                                {trader.business.substring(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <span className="font-bold text-sm block truncate" style={{ color: 'hsl(140 10% 15%)' }}>
                                {trader.business}
                              </span>
                              <span className="text-xs block" style={{ color: 'hsl(140 5% 45%)' }}>
                                {trader.contact} · Stall {trader.stall}
                              </span>
                              {trader.openIssues > 0 && (
                                <Badge className="text-[10px] gap-0.5 mt-1" style={{ backgroundColor: 'hsl(0 60% 95%)', color: 'hsl(0 55% 40%)' }}>
                                  <AlertCircle className="h-2.5 w-2.5" /> {trader.openIssues} issues
                                </Badge>
                              )}
                            </div>
                            <Button
                              className="h-11 px-4 text-sm font-bold rounded-xl flex-shrink-0 shadow-md"
                              style={{ backgroundColor: 'hsl(140 35% 25%)', color: 'white' }}
                              onClick={() => handleSignIn(trader.id)}
                            >
                              <UserCheck className="h-4 w-4 mr-1" />
                              Sign In
                            </Button>
                          </div>

                          <div className="flex items-center gap-1.5 mt-2 ml-14">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2.5 text-[10px] rounded-lg"
                              style={{ borderColor: 'hsl(35 60% 75%)', color: 'hsl(35 60% 35%)' }}
                              onClick={() => handleLate(trader.id)}
                            >
                              <Clock className="h-3 w-3 mr-0.5" /> Late
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2.5 text-[10px] rounded-lg"
                              style={{ borderColor: 'hsl(0 50% 82%)', color: 'hsl(0 55% 40%)' }}
                              onClick={() => handleNoShow(trader.id)}
                            >
                              <XCircle className="h-3 w-3 mr-0.5" /> No Show
                            </Button>
                            <div className="flex-1" />
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-[10px]"
                              style={{ color: 'hsl(140 35% 25%)' }}
                            >
                              <User className="h-3 w-3 mr-0.5" /> Profile
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {noShows.length > 0 && (
              <div className="rounded-xl border p-3" style={{ backgroundColor: 'hsl(0 60% 98%)', borderColor: 'hsl(0 50% 88%)' }}>
                <div className="flex items-center gap-2 mb-2">
                  <XCircle className="h-4 w-4" style={{ color: 'hsl(0 55% 45%)' }} />
                  <span className="text-xs font-bold" style={{ color: 'hsl(0 55% 40%)' }}>No Show ({noShows.length})</span>
                </div>
                {noShows.map(trader => (
                  <div key={trader.id} className="flex items-center justify-between py-1.5">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-7 w-7">
                        <AvatarFallback className="text-[10px] font-semibold" style={{ backgroundColor: 'hsl(0 40% 95%)', color: 'hsl(0 50% 40%)' }}>
                          {trader.business.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-xs font-medium line-through" style={{ color: 'hsl(0 55% 50%)' }}>{trader.business}</span>
                    </div>
                    <Button size="sm" variant="ghost" className="h-6 px-2 text-[10px]" style={{ color: 'hsl(140 5% 55%)' }} onClick={() => handleUndo(trader.id)}>
                      <Undo2 className="h-3 w-3 mr-0.5" /> Undo
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {done.length > 0 && (
              <div>
                <button
                  className="flex items-center justify-between w-full py-2"
                  onClick={() => setShowDone(!showDone)}
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" style={{ color: 'hsl(140 40% 35%)' }} />
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'hsl(140 10% 15%)' }}>
                      Signed In ({done.length})
                    </span>
                  </div>
                  {showDone ? (
                    <ChevronUp className="h-4 w-4" style={{ color: 'hsl(140 5% 55%)' }} />
                  ) : (
                    <ChevronDown className="h-4 w-4" style={{ color: 'hsl(140 5% 55%)' }} />
                  )}
                </button>

                {!showDone && (
                  <div className="flex -space-x-2 ml-1">
                    {done.slice(0, 5).map(t => (
                      <Avatar key={t.id} className="h-8 w-8 border-2" style={{ borderColor: 'hsl(40 30% 98%)' }}>
                        <AvatarFallback className="text-[10px] font-semibold" style={{ backgroundColor: 'hsl(140 30% 92%)', color: 'hsl(140 40% 30%)' }}>
                          {t.business.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    ))}
                    {done.length > 5 && (
                      <div className="h-8 w-8 rounded-full flex items-center justify-center text-[10px] font-bold border-2" style={{ borderColor: 'hsl(40 30% 98%)', backgroundColor: 'hsl(40 10% 94%)', color: 'hsl(140 5% 45%)' }}>
                        +{done.length - 5}
                      </div>
                    )}
                  </div>
                )}

                {showDone && (
                  <div className="space-y-1.5 mt-1">
                    {done.map(trader => (
                      <div
                        key={trader.id}
                        className="flex items-center gap-2.5 p-2.5 rounded-lg border"
                        style={{
                          backgroundColor: trader.failedItems > 0 ? 'hsl(0 60% 98%)' : 'hsl(140 30% 97%)',
                          borderColor: trader.failedItems > 0 ? 'hsl(0 50% 88%)' : 'hsl(140 30% 88%)',
                        }}
                        data-testid={`card-trader-${trader.id}`}
                      >
                        {trader.checkStatus === 'submitted' ? (
                          <CheckCircle2 className="h-5 w-5 flex-shrink-0" style={{ color: 'hsl(140 40% 40%)' }} />
                        ) : (
                          <Circle className="h-5 w-5 flex-shrink-0" style={{ color: 'hsl(35 60% 60%)' }} />
                        )}
                        <Avatar className="h-8 w-8 flex-shrink-0">
                          <AvatarFallback className="text-[10px] font-semibold" style={{ backgroundColor: 'hsl(35 30% 96%)', color: 'hsl(140 35% 25%)' }}>
                            {trader.business.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <span className="text-xs font-semibold block truncate" style={{ color: 'hsl(140 10% 15%)' }}>
                            {trader.business}
                          </span>
                          <div className="flex items-center gap-1 mt-0.5">
                            <span className="text-[10px]" style={{ color: 'hsl(140 5% 45%)' }}>Stall {trader.stall}</span>
                            {trader.attendance === 'late' && (
                              <Badge className="text-[9px] px-1 py-0" style={{ backgroundColor: 'hsl(35 70% 92%)', color: 'hsl(35 60% 35%)' }}>Late</Badge>
                            )}
                            {trader.checkStatus === 'submitted' && (
                              <Badge className="text-[9px] px-1 py-0" style={{ backgroundColor: 'hsl(140 30% 92%)', color: 'hsl(140 40% 30%)' }}>Checked</Badge>
                            )}
                            {trader.checkStatus === 'draft' && (
                              <Badge className="text-[9px] px-1 py-0" style={{ backgroundColor: 'hsl(35 70% 92%)', color: 'hsl(35 60% 35%)' }}>Draft</Badge>
                            )}
                            {trader.failedItems > 0 && (
                              <span className="text-[9px] font-bold flex items-center gap-0.5" style={{ color: 'hsl(0 55% 45%)' }}>
                                <XCircle className="h-2.5 w-2.5" /> {trader.failedItems} Failed
                              </span>
                            )}
                            {trader.openIssues > 0 && (
                              <span className="text-[9px] font-bold flex items-center gap-0.5" style={{ color: 'hsl(0 55% 45%)' }}>
                                <AlertCircle className="h-2.5 w-2.5" /> {trader.openIssues}
                              </span>
                            )}
                          </div>
                        </div>
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-[10px]" style={{ color: 'hsl(140 5% 55%)' }} onClick={() => handleUndo(trader.id)}>
                          <Undo2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="h-8" />
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
