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
  ChevronDown,
  ChevronRight,
  Undo2,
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
  isVisualCheck?: boolean;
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

function getStatusColor(attendance: AttendanceStatus) {
  switch (attendance) {
    case 'checked-in': return { bg: 'hsl(140 30% 95%)', border: 'hsl(140 30% 82%)', text: 'hsl(140 40% 30%)' };
    case 'late': return { bg: 'hsl(35 70% 95%)', border: 'hsl(35 60% 75%)', text: 'hsl(35 60% 35%)' };
    case 'no-show': return { bg: 'hsl(0 60% 96%)', border: 'hsl(0 50% 82%)', text: 'hsl(0 55% 40%)' };
    case 'expected': return { bg: 'hsl(40 30% 98%)', border: 'hsl(140 10% 90%)', text: 'hsl(140 5% 45%)' };
  }
}

export function StatusGlance() {
  const [selectedDay, setSelectedDay] = useState(3);
  const [searchQuery, setSearchQuery] = useState('');
  const [showIssuesOnly, setShowIssuesOnly] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    'needs-action': true,
    'signed-in': true,
    'issues': true,
    'no-show': false,
  });
  const [traders, setTraders] = useState(MOCK_TRADERS);

  const toggleSection = (key: string) => {
    setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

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
  });

  const signedIn = filtered.filter(t => t.attendance === 'checked-in' || t.attendance === 'late');
  const awaiting = filtered.filter(t => t.attendance === 'expected');
  const noShows = filtered.filter(t => t.attendance === 'no-show');
  const withIssues = filtered.filter(t => t.openIssues > 0 || t.escalatedIssues > 0);
  const checksSubmitted = filtered.filter(t => t.checkStatus === 'submitted').length;

  const signedInNoIssues = signedIn.filter(t => !(t.openIssues > 0 || t.escalatedIssues > 0));
  const issuesNotAwaiting = withIssues.filter(t => t.attendance !== 'expected');

  const attendanceStats = {
    signedIn: filtered.filter(t => t.attendance === 'checked-in').length,
    late: filtered.filter(t => t.attendance === 'late').length,
    expected: filtered.filter(t => t.attendance === 'expected').length,
    noShow: filtered.filter(t => t.attendance === 'no-show').length,
  };

  const renderTraderCard = (trader: MockTrader, compact = false) => {
    const isSignedIn = trader.attendance === 'checked-in' || trader.attendance === 'late';
    const colors = getStatusColor(trader.attendance);
    return (
      <div
        key={trader.id}
        className="rounded-xl border bg-white overflow-hidden transition-all hover:shadow-sm cursor-pointer"
        style={{
          borderColor: trader.failedItems > 0 ? 'hsl(0 50% 82%)' : colors.border,
          backgroundColor: trader.failedItems > 0 ? 'hsl(0 60% 98%)' : 'white',
        }}
        data-testid={`card-trader-${trader.id}`}
      >
        <div className="p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex-shrink-0">
              {trader.checkStatus === 'submitted' && !trader.isVisualCheck ? (
                <CheckCircle2 className="h-6 w-6" style={{ color: 'hsl(140 40% 40%)' }} />
              ) : trader.checkStatus === 'submitted' && trader.isVisualCheck ? (
                <Eye className="h-6 w-6" style={{ color: 'hsl(35 50% 45%)' }} />
              ) : trader.checkStatus === 'draft' ? (
                <Circle className="h-6 w-6" style={{ color: 'hsl(35 60% 60%)' }} />
              ) : (
                <Circle className="h-6 w-6" style={{ color: 'hsl(140 10% 80%)' }} />
              )}
            </div>
            <Avatar className="h-9 w-9 flex-shrink-0">
              <AvatarFallback
                className="text-xs font-semibold"
                style={{ backgroundColor: 'hsl(35 30% 96%)', color: 'hsl(140 35% 25%)' }}
              >
                {trader.business.substring(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-sm truncate" style={{ color: 'hsl(140 10% 15%)' }}>
                  {trader.business}
                </span>
                {trader.attendance === 'checked-in' && (
                  <Badge className="text-[10px] px-1.5 py-0 gap-0.5" style={{ backgroundColor: 'hsl(140 30% 92%)', color: 'hsl(140 40% 30%)' }}>
                    <CheckCircle2 className="h-2.5 w-2.5" /> Signed In
                  </Badge>
                )}
                {trader.attendance === 'late' && (
                  <Badge className="text-[10px] px-1.5 py-0 gap-0.5" style={{ backgroundColor: 'hsl(35 70% 92%)', color: 'hsl(35 60% 35%)' }}>
                    <Clock className="h-2.5 w-2.5" /> Late
                  </Badge>
                )}
              </div>
              <p className="text-xs truncate" style={{ color: 'hsl(140 5% 45%)' }}>
                {trader.contact} · Stall {trader.stall}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-7 px-2 text-[10px] flex-shrink-0 border-opacity-40"
              style={{ borderColor: 'hsl(140 35% 25% / 0.3)', color: 'hsl(140 35% 25%)' }}
            >
              <User className="h-3 w-3 mr-0.5" />
              Profile
            </Button>
          </div>

          {!compact && (
            <div className="flex items-center gap-1.5 flex-wrap mt-2.5 ml-[62px]">
              {trader.openIssues > 0 && (
                <Badge className="text-[10px] gap-0.5" style={{ backgroundColor: 'hsl(0 60% 95%)', color: 'hsl(0 55% 40%)' }}>
                  <AlertCircle className="h-2.5 w-2.5" /> {trader.openIssues} issues
                </Badge>
              )}
              {trader.escalatedIssues > 0 && (
                <Badge className="text-[10px] gap-0.5" style={{ backgroundColor: 'hsl(24 70% 94%)', color: 'hsl(24 60% 40%)' }}>
                  <AlertTriangle className="h-2.5 w-2.5" /> {trader.escalatedIssues} escalated
                </Badge>
              )}
              {trader.checkStatus === 'submitted' && (
                <Badge className="text-[10px]" style={{ backgroundColor: 'hsl(140 30% 92%)', color: 'hsl(140 40% 30%)' }}>
                  Submitted
                </Badge>
              )}
              {trader.checkStatus === 'draft' && (
                <Badge className="text-[10px]" style={{ backgroundColor: 'hsl(35 70% 92%)', color: 'hsl(35 60% 35%)' }}>
                  Draft
                </Badge>
              )}
              {trader.failedItems > 0 && (
                <div className="flex items-center gap-0.5">
                  <XCircle className="h-3 w-3" style={{ color: 'hsl(0 65% 50%)' }} />
                  <span className="text-[10px] font-semibold" style={{ color: 'hsl(0 55% 40%)' }}>
                    {trader.failedItems} Failed
                  </span>
                </div>
              )}
              {!isSignedIn && (
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    className="h-7 px-2.5 text-[10px] font-semibold"
                    style={{ backgroundColor: 'hsl(140 35% 25%)', color: 'white' }}
                    onClick={() => handleSignIn(trader.id)}
                  >
                    <UserCheck className="h-3 w-3 mr-0.5" /> Sign In
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-[10px]"
                    style={{ borderColor: 'hsl(35 60% 75%)', color: 'hsl(35 60% 35%)' }}
                    onClick={() => handleLate(trader.id)}
                  >
                    <Clock className="h-3 w-3 mr-0.5" /> Late
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-[10px]"
                    style={{ borderColor: 'hsl(0 50% 82%)', color: 'hsl(0 55% 40%)' }}
                    onClick={() => handleNoShow(trader.id)}
                  >
                    <XCircle className="h-3 w-3 mr-0.5" /> No Show
                  </Button>
                </div>
              )}
              {isSignedIn && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-[10px]"
                  style={{ borderColor: 'hsl(140 10% 80%)', color: 'hsl(140 5% 45%)' }}
                  onClick={() => handleUndo(trader.id)}
                >
                  <Undo2 className="h-3 w-3 mr-0.5" /> Undo
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  const SectionHeader = ({ title, count, sectionKey, icon: Icon, color }: { title: string; count: number; sectionKey: string; icon: React.ElementType; color: string }) => (
    <button
      className="flex items-center justify-between w-full py-2 px-1 group"
      onClick={() => toggleSection(sectionKey)}
    >
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4" style={{ color }} />
        <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'hsl(140 10% 15%)' }}>
          {title}
        </span>
        <span
          className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
          style={{ backgroundColor: 'hsl(40 10% 94%)', color: 'hsl(140 5% 45%)' }}
        >
          {count}
        </span>
      </div>
      {expandedSections[sectionKey] ? (
        <ChevronDown className="h-4 w-4" style={{ color: 'hsl(140 5% 45%)' }} />
      ) : (
        <ChevronRight className="h-4 w-4" style={{ color: 'hsl(140 5% 45%)' }} />
      )}
    </button>
  );

  return (
    <div className="flex justify-center min-h-screen font-sans" style={{ backgroundColor: 'hsl(40 20% 95%)', fontFamily: 'Inter, sans-serif' }}>
      <div className="w-[390px] h-[844px] shadow-xl overflow-hidden flex flex-col relative" style={{ backgroundColor: 'hsl(40 30% 98%)' }}>

        <header className="px-4 pt-12 pb-3 border-b" style={{ backgroundColor: 'white', borderColor: 'hsl(140 10% 90%)' }}>
          <h1 className="text-lg font-bold" style={{ fontFamily: 'Playfair Display, serif', color: 'hsl(140 10% 15%)' }}>
            Trader Checks
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'hsl(140 5% 45%)' }}>
            Complete compliance checklists and track issues
          </p>
        </header>

        <ScrollArea className="flex-1">
          <div className="px-4 py-3 space-y-3">

            <div className="flex gap-1 p-1 rounded-lg" style={{ backgroundColor: 'hsl(40 10% 94%)' }}>
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold shadow-sm" style={{ backgroundColor: 'white', color: 'hsl(140 10% 15%)' }}>
                <ClipboardList className="h-3.5 w-3.5" /> Checklist
              </button>
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium" style={{ color: 'hsl(140 5% 45%)' }}>
                <AlertCircle className="h-3.5 w-3.5" /> Issues
                <span className="text-[10px] font-bold px-1 py-0 rounded" style={{ backgroundColor: 'hsl(0 60% 95%)', color: 'hsl(0 55% 40%)' }}>6</span>
              </button>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {MARKET_DAYS.map((day, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedDay(idx)}
                  className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border"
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

            <div className="rounded-xl border p-3 space-y-3" style={{ backgroundColor: 'white', borderColor: 'hsl(140 10% 90%)' }}>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'hsl(140 10% 15%)' }}>
                  Today's Overview
                </h3>
                <span className="text-xs font-semibold" style={{ color: 'hsl(140 5% 45%)' }}>
                  {checksSubmitted}/{filtered.length} checks done
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div className="flex flex-col items-center p-2 rounded-lg border" style={{ backgroundColor: 'hsl(140 30% 95%)', borderColor: 'hsl(140 30% 82%)' }}>
                  <UserCheck className="h-4 w-4 mb-1" style={{ color: 'hsl(140 40% 30%)' }} />
                  <span className="text-lg font-bold" style={{ color: 'hsl(140 40% 30%)' }}>{attendanceStats.signedIn}</span>
                  <span className="text-[9px] font-medium" style={{ color: 'hsl(140 40% 35%)' }}>Signed In</span>
                </div>
                <div className="flex flex-col items-center p-2 rounded-lg border" style={{ backgroundColor: 'hsl(35 70% 95%)', borderColor: 'hsl(35 60% 75%)' }}>
                  <Clock className="h-4 w-4 mb-1" style={{ color: 'hsl(35 60% 35%)' }} />
                  <span className="text-lg font-bold" style={{ color: 'hsl(35 60% 35%)' }}>{attendanceStats.late}</span>
                  <span className="text-[9px] font-medium" style={{ color: 'hsl(35 60% 40%)' }}>Late</span>
                </div>
                <div className="flex flex-col items-center p-2 rounded-lg border" style={{ backgroundColor: 'hsl(40 30% 98%)', borderColor: 'hsl(140 10% 90%)' }}>
                  <Circle className="h-4 w-4 mb-1" style={{ color: 'hsl(140 5% 60%)' }} />
                  <span className="text-lg font-bold" style={{ color: 'hsl(140 5% 45%)' }}>{attendanceStats.expected}</span>
                  <span className="text-[9px] font-medium" style={{ color: 'hsl(140 5% 55%)' }}>Expected</span>
                </div>
                <div className="flex flex-col items-center p-2 rounded-lg border" style={{ backgroundColor: 'hsl(0 60% 96%)', borderColor: 'hsl(0 50% 82%)' }}>
                  <XCircle className="h-4 w-4 mb-1" style={{ color: 'hsl(0 55% 45%)' }} />
                  <span className="text-lg font-bold" style={{ color: 'hsl(0 55% 40%)' }}>{attendanceStats.noShow}</span>
                  <span className="text-[9px] font-medium" style={{ color: 'hsl(0 55% 50%)' }}>No Show</span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-medium" style={{ color: 'hsl(140 5% 45%)' }}>
                  <span>H&S Check Progress</span>
                  <span>{checksSubmitted}/{filtered.length}</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'hsl(40 10% 94%)' }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${filtered.length > 0 ? (checksSubmitted / filtered.length) * 100 : 0}%`,
                      backgroundColor: 'hsl(140 35% 25%)',
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: 'hsl(140 5% 45%)' }} />
                <Input
                  placeholder="Search traders..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 text-xs rounded-lg border"
                  style={{ borderColor: 'hsl(140 10% 90%)', backgroundColor: 'white' }}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Switch
                id="issues-filter"
                checked={showIssuesOnly}
                onCheckedChange={setShowIssuesOnly}
                className="scale-[0.8]"
              />
              <Label htmlFor="issues-filter" className="text-[11px] cursor-pointer" style={{ color: 'hsl(140 5% 45%)' }}>
                Show traders with open issues
              </Label>
            </div>

            {awaiting.length > 0 && (
              <div>
                <SectionHeader title="Awaiting Sign-In" count={awaiting.length} sectionKey="needs-action" icon={Circle} color="hsl(35 60% 50%)" />
                {expandedSections['needs-action'] && (
                  <div className="space-y-2 mt-1">
                    {awaiting.map(t => renderTraderCard(t))}
                  </div>
                )}
              </div>
            )}

            {issuesNotAwaiting.length > 0 && (
              <div>
                <SectionHeader title="Has Issues" count={issuesNotAwaiting.length} sectionKey="issues" icon={AlertCircle} color="hsl(0 55% 45%)" />
                {expandedSections['issues'] && (
                  <div className="space-y-2 mt-1">
                    {issuesNotAwaiting.map(t => renderTraderCard(t))}
                  </div>
                )}
              </div>
            )}

            {signedInNoIssues.length > 0 && (
              <div>
                <SectionHeader title="Signed In" count={signedInNoIssues.length} sectionKey="signed-in" icon={CheckCircle2} color="hsl(140 40% 35%)" />
                {expandedSections['signed-in'] && (
                  <div className="space-y-2 mt-1">
                    {signedInNoIssues.map(t => renderTraderCard(t))}
                  </div>
                )}
              </div>
            )}

            {noShows.length > 0 && (
              <div>
                <SectionHeader title="No Show" count={noShows.length} sectionKey="no-show" icon={XCircle} color="hsl(0 55% 45%)" />
                {expandedSections['no-show'] && (
                  <div className="space-y-2 mt-1">
                    {noShows.map(t => renderTraderCard(t, true))}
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
