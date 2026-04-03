import React, { useState } from 'react';
import './_group.css';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Search,
  AlertTriangle,
  Clock,
  UserCheck,
  XCircle,
  ClipboardList,
  ClipboardCheck,
  Clipboard,
  Undo2,
  ChevronRight,
  Menu,
  Bell,
  Home,
  BookOpen,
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
  { label: 'Day 1', date: 'Tue 31' },
  { label: 'Day 2', date: 'Wed 1' },
  { label: 'Day 3', date: 'Thu 2' },
  { label: 'Day 4', date: 'Fri 3' },
];

function getStatusBadge(attendance: AttendanceStatus) {
  switch (attendance) {
    case 'checked-in': return { text: 'IN', bg: 'hsl(140 40% 92%)', color: 'hsl(140 45% 25%)', border: 'hsl(140 30% 80%)' };
    case 'late': return { text: 'LATE', bg: 'hsl(var(--chart-2) / 0.15)', color: 'hsl(35 70% 35%)', border: 'hsl(35 60% 80%)' };
    case 'no-show': return { text: 'N/S', bg: 'hsl(var(--destructive) / 0.1)', color: 'hsl(var(--destructive))', border: 'hsl(0 50% 85%)' };
    case 'expected': return { text: 'EXP', bg: 'hsl(var(--muted))', color: 'hsl(var(--muted-foreground))', border: 'hsl(var(--border))' };
  }
}

export function RefinedInlineCta() {
  const [selectedDay, setSelectedDay] = useState(3);
  const [searchQuery, setSearchQuery] = useState('');
  const [showIssuesOnly, setShowIssuesOnly] = useState(false);
  const [traders, setTraders] = useState(MOCK_TRADERS);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('traders');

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

  const footerItems = [
    { icon: Home, label: 'Home', id: 'home' },
    { icon: ClipboardList, label: 'Traders', id: 'traders' },
    { icon: UserCheck, label: 'Shifts', id: 'shifts' },
    { icon: BookOpen, label: 'Diary', id: 'diary' },
  ];

  return (
    <div className="flex justify-center min-h-screen font-sans" style={{ backgroundColor: 'hsl(var(--background))', color: 'hsl(var(--foreground))', fontFamily: 'Inter, sans-serif' }}>
      <div className="w-[390px] h-[844px] shadow-2xl overflow-hidden flex flex-col relative" style={{ backgroundColor: 'hsl(var(--background))' }}>

        <header
          className="flex items-center justify-between px-4 h-14 flex-shrink-0 shadow-md"
          style={{ background: 'linear-gradient(to right, hsl(var(--primary)), hsl(var(--primary) / 0.85))' }}
        >
          <div className="flex items-center gap-3">
            <button className="text-white/90 hover:text-white p-1" data-testid="button-mobile-menu">
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <img
                src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
                alt="Logo"
                className="h-6 w-6 brightness-0 invert"
              />
              <span className="font-bold text-white text-sm" style={{ fontFamily: 'Playfair Display, serif' }}>Manager</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="relative text-white/90 hover:text-white p-1.5" data-testid="button-notifications">
              <Bell className="h-5 w-5" />
              <span className="absolute top-0.5 right-0.5 h-2 w-2 rounded-full" style={{ backgroundColor: 'hsl(var(--chart-2))' }} />
            </button>
          </div>
        </header>

        <div className="px-3 pt-3 pb-2 flex-shrink-0" style={{ backgroundColor: 'hsl(var(--card))', borderBottom: '1px solid hsl(var(--border))' }}>
          <div className="flex items-center justify-between mb-2.5">
            <div>
              <h1 className="text-lg font-bold tracking-tight" style={{ fontFamily: 'Playfair Display, serif', color: 'hsl(var(--foreground))' }}>
                Trader Checks
              </h1>
              <p className="text-[11px]" style={{ color: 'hsl(var(--muted-foreground))' }}>
                Attendance & H&S Compliance
              </p>
            </div>
            <div className="flex items-center gap-2.5 text-right">
              <div className="flex flex-col items-center">
                <div className="text-sm font-bold leading-none" style={{ color: 'hsl(var(--foreground))' }}>
                  {signedInCount}<span className="text-[10px] font-medium" style={{ color: 'hsl(var(--muted-foreground))' }}>/{filtered.length}</span>
                </div>
                <div className="text-[8px] font-semibold mt-0.5 uppercase tracking-wider" style={{ color: 'hsl(var(--muted-foreground))' }}>In</div>
              </div>
              <div className="h-6 w-px" style={{ backgroundColor: 'hsl(var(--border))' }} />
              <div className="flex flex-col items-center">
                <div className="text-sm font-bold leading-none" style={{ color: 'hsl(var(--foreground))' }}>
                  {checksSubmitted}<span className="text-[10px] font-medium" style={{ color: 'hsl(var(--muted-foreground))' }}>/{filtered.length}</span>
                </div>
                <div className="text-[8px] font-semibold mt-0.5 uppercase tracking-wider" style={{ color: 'hsl(var(--muted-foreground))' }}>Checks</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 mb-2.5">
            {MARKET_DAYS.map((day, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedDay(idx)}
                data-testid={`button-day-${idx}`}
                className="py-1.5 rounded-lg text-center transition-all"
                style={selectedDay === idx ? {
                  backgroundColor: 'hsl(var(--primary))',
                  color: 'hsl(var(--primary-foreground))',
                } : {
                  backgroundColor: 'hsl(var(--muted))',
                  color: 'hsl(var(--muted-foreground))',
                }}
              >
                <div className="text-[11px] font-semibold">{day.label}</div>
                <div className="text-[9px] opacity-80">{day.date}</div>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: 'hsl(var(--muted-foreground))' }} />
              <Input
                placeholder="Search traders..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="input-search"
                className="pl-8 h-8 text-xs rounded-lg"
                style={{ borderColor: 'hsl(var(--border))', backgroundColor: 'hsl(var(--background))' }}
              />
            </div>
            <div className="flex items-center gap-1.5 px-2 h-8 rounded-lg" style={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}>
              <Switch
                id="issues-only"
                checked={showIssuesOnly}
                onCheckedChange={setShowIssuesOnly}
                className="scale-[0.65]"
                data-testid="switch-issues-only"
              />
              <Label htmlFor="issues-only" className="text-[10px] font-semibold cursor-pointer" style={{ color: 'hsl(var(--muted-foreground))' }}>
                Issues
              </Label>
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1" style={{ backgroundColor: 'hsl(var(--background))' }}>
          <div className="px-3 py-2.5 space-y-1.5">

            <div className="grid grid-cols-[4px_1fr_44px_56px_24px] items-center px-2 py-1 text-[9px] font-bold uppercase tracking-wider" style={{ color: 'hsl(var(--muted-foreground))' }}>
              <div />
              <div className="pl-2">Trader</div>
              <div className="text-center">Status</div>
              <div className="text-center">H&S</div>
              <div />
            </div>

            <div className="space-y-1.5">
              {filtered.map((trader) => {
                const badge = getStatusBadge(trader.attendance);
                const isSignedIn = trader.attendance === 'checked-in' || trader.attendance === 'late';
                const isExpanded = expandedRow === trader.id;
                const isCheckedIn = trader.attendance === 'checked-in';
                const hasFails = trader.failedItems > 0;

                const cardBg = isCheckedIn
                  ? 'hsl(140 35% 96%)'
                  : 'hsl(var(--card))';
                const cardBorder = isCheckedIn
                  ? 'hsl(140 30% 82%)'
                  : isExpanded
                    ? 'hsl(var(--primary) / 0.25)'
                    : 'hsl(var(--border))';
                const stripColor = isCheckedIn
                  ? 'hsl(var(--primary))'
                  : trader.attendance === 'late'
                    ? 'hsl(var(--chart-2))'
                    : trader.attendance === 'no-show'
                      ? 'hsl(var(--destructive))'
                      : 'hsl(var(--border))';

                return (
                  <div
                    key={trader.id}
                    data-testid={`card-trader-${trader.id}`}
                    className="rounded-xl overflow-hidden transition-all"
                    style={{
                      backgroundColor: cardBg,
                      border: `1px solid ${cardBorder}`,
                      boxShadow: isCheckedIn ? '0 1px 3px hsl(140 30% 80% / 0.4)' : '0 1px 2px hsl(0 0% 0% / 0.04)',
                    }}
                  >
                    <div
                      className="grid grid-cols-[4px_1fr_44px_56px_24px] items-stretch cursor-pointer min-h-[58px]"
                      onClick={() => setExpandedRow(isExpanded ? null : trader.id)}
                    >
                      <div className="w-full rounded-r-sm" style={{ backgroundColor: stripColor }} />

                      <div className="flex flex-col justify-center py-2 pl-2 pr-1 min-w-0">
                        <div className="flex items-center gap-1 mb-0.5">
                          <span className="text-xs font-bold truncate" style={{ color: 'hsl(var(--foreground))' }}>
                            {trader.business}
                          </span>
                          {hasFails && (
                            <span className="flex-shrink-0 px-1 py-px text-[8px] font-bold rounded" style={{ backgroundColor: 'hsl(var(--destructive) / 0.1)', color: 'hsl(var(--destructive))', border: '1px solid hsl(var(--destructive) / 0.2)' }}>
                              {trader.failedItems}F
                            </span>
                          )}
                          {!hasFails && trader.openIssues > 0 && (
                            <span className="flex-shrink-0 flex items-center justify-center h-3.5 w-3.5 rounded-full text-[8px] font-bold" style={{ backgroundColor: 'hsl(var(--chart-4) / 0.15)', color: 'hsl(var(--chart-4))' }}>
                              {trader.openIssues}
                            </span>
                          )}
                          {trader.escalatedIssues > 0 && (
                            <AlertTriangle className="h-3 w-3 flex-shrink-0" style={{ color: 'hsl(var(--chart-4))' }} />
                          )}
                        </div>
                        <div className="flex items-center text-[10px] gap-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
                          <span className="font-medium" style={{ color: 'hsl(var(--foreground) / 0.7)' }}>Stall {trader.stall}</span>
                          <span style={{ color: 'hsl(var(--border))' }}>|</span>
                          <span className="truncate">{trader.contact}</span>
                        </div>
                      </div>

                      <div className="flex justify-center items-center">
                        <span
                          className="text-[9px] font-bold px-1.5 py-0.5 rounded"
                          style={{ backgroundColor: badge.bg, color: badge.color, border: `1px solid ${badge.border}` }}
                        >
                          {badge.text}
                        </span>
                      </div>

                      <div className="flex justify-center items-center">
                        <button
                          className="relative flex flex-col items-center justify-center w-11 h-11 rounded-lg transition-all active:scale-95"
                          data-testid={`button-hs-checklist-${trader.id}`}
                          style={
                            trader.checkStatus === 'submitted'
                              ? { backgroundColor: 'hsl(140 35% 93%)', border: '1px solid hsl(140 30% 80%)', color: 'hsl(var(--primary))' }
                              : trader.checkStatus === 'draft'
                                ? { backgroundColor: 'hsl(var(--chart-2) / 0.12)', border: '1px solid hsl(var(--chart-2) / 0.35)', color: 'hsl(35 70% 35%)' }
                                : { backgroundColor: 'hsl(var(--muted))', border: '1px solid hsl(var(--border))', color: 'hsl(var(--muted-foreground))' }
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                          }}
                        >
                          {trader.checkStatus === 'submitted' ? (
                            <>
                              <ClipboardCheck className="h-4 w-4 mb-px" />
                              <span className="text-[7px] font-bold uppercase">Done</span>
                            </>
                          ) : trader.checkStatus === 'draft' ? (
                            <>
                              <ClipboardList className="h-4 w-4 mb-px" />
                              <span className="text-[8px] font-bold leading-none">{trader.checkProgress.done}/{trader.checkProgress.total}</span>
                            </>
                          ) : (
                            <>
                              <Clipboard className="h-4 w-4 mb-px" />
                              <span className="text-[7px] font-bold uppercase">Start</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex items-center justify-center">
                        <ChevronRight
                          className="h-3.5 w-3.5 transition-transform duration-200"
                          style={{
                            color: 'hsl(var(--muted-foreground))',
                            transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                          }}
                        />
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-3 py-2.5" style={{ backgroundColor: isCheckedIn ? 'hsl(140 30% 94%)' : 'hsl(var(--background))', borderTop: '1px solid hsl(var(--border))' }}>
                        <div className="text-[9px] font-bold uppercase tracking-wider mb-2" style={{ color: 'hsl(var(--muted-foreground))' }}>Attendance</div>
                        <div className="flex items-center gap-1.5">
                          {!isSignedIn && trader.attendance !== 'no-show' && (
                            <>
                              <Button
                                size="sm"
                                className="h-8 flex-1 rounded-lg text-xs font-semibold"
                                style={{ backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}
                                onClick={(e) => handleSignIn(trader.id, e)}
                                data-testid={`button-signin-${trader.id}`}
                              >
                                <UserCheck className="h-3.5 w-3.5 mr-1" /> Sign In
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 px-3 rounded-lg text-xs font-semibold"
                                style={{ borderColor: 'hsl(var(--chart-2))', color: 'hsl(35 70% 35%)' }}
                                onClick={(e) => handleLate(trader.id, e)}
                                data-testid={`button-late-${trader.id}`}
                              >
                                <Clock className="h-3 w-3 mr-0.5" /> Late
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 px-3 rounded-lg text-xs font-semibold"
                                style={{ borderColor: 'hsl(var(--destructive) / 0.5)', color: 'hsl(var(--destructive))' }}
                                onClick={(e) => handleNoShow(trader.id, e)}
                                data-testid={`button-noshow-${trader.id}`}
                              >
                                <XCircle className="h-3 w-3 mr-0.5" /> N/S
                              </Button>
                            </>
                          )}
                          {(isSignedIn || trader.attendance === 'no-show') && (
                            <>
                              <div className="flex-1 flex items-center justify-center h-8 rounded-lg text-xs font-medium" style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', color: 'hsl(var(--muted-foreground))' }}>
                                Marked as {badge.text}
                              </div>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 px-3 rounded-lg text-xs font-semibold"
                                style={{ borderColor: 'hsl(var(--border))', color: 'hsl(var(--muted-foreground))' }}
                                onClick={(e) => handleUndo(trader.id, e)}
                                data-testid={`button-undo-${trader.id}`}
                              >
                                <Undo2 className="h-3 w-3 mr-0.5" /> Undo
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

            <div className="h-20" />
          </div>
        </ScrollArea>

        <nav
          className="flex-shrink-0 shadow-[0_-2px_10px_rgba(0,0,0,0.15)]"
          style={{ background: 'linear-gradient(to right, hsl(var(--primary)), hsl(var(--primary) / 0.85))' }}
        >
          <div className="flex items-center justify-around h-16">
            {footerItems.map((item) => {
              const isActive = item.id === activeTab;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className="flex flex-col items-center justify-center gap-1 flex-1 h-full"
                  data-testid={`nav-${item.id}`}
                >
                  <item.icon className="h-5 w-5" style={{ color: isActive ? 'white' : 'rgba(255,255,255,0.55)' }} />
                  <span className="text-[10px] font-medium" style={{ color: isActive ? 'white' : 'rgba(255,255,255,0.55)' }}>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
