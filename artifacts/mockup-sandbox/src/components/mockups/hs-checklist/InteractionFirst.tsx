import React, { useState, useRef, useCallback } from 'react';
import { 
  AlertCircle,
  MessageSquare,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Image as ImageIcon,
  Camera,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';

import './_group.css';

const CATEGORIES = [
  {
    id: 'general',
    title: 'General',
    shortName: 'General',
    items: [
      { id: 'g1', label: 'Food Allergies Signage' },
      { id: 'g2', label: 'First Aid kit' },
      { id: 'g3', label: 'Floor matting' },
      { id: 'g4', label: 'Safe distance/protection' },
      { id: 'g5', label: 'RFF Policy' },
      { id: 'g6', label: 'Aprons/Protective Clothing' },
      { id: 'g7', label: 'Sneeze Guards/Food Covers' },
    ]
  },
  {
    id: 'food_hygiene',
    title: 'Food Hygiene / Food Safety',
    shortName: 'Hygiene',
    items: [
      { id: 'fh1', label: 'Fridge Temp Checks' },
      { id: 'fh2', label: 'Freezer Temp Checks' },
      { id: 'fh3', label: 'Cooked Food temps' },
      { id: 'fh4', label: 'Hot Holding temps' },
    ]
  },
  {
    id: 'high_risk',
    title: 'High-Risk Food Traders',
    shortName: 'High Risk',
    items: [
      { id: 'hr1', label: 'Hand-wash sink' },
      { id: 'hr2', label: 'Hot water' },
      { id: 'hr3', label: 'Handwash soap' },
    ]
  },
  {
    id: 'gas',
    title: 'Gas',
    shortName: 'Gas',
    items: [
      { id: 'gs1', label: 'Fire extinguisher' },
      { id: 'gs2', label: 'Gas fittings' },
      { id: 'gs3', label: 'Gas pipes condition' },
      { id: 'gs4', label: 'Spanners' },
      { id: 'gs5', label: 'Gas check sprays' },
      { id: 'gs6', label: 'Gas bottle ground' },
      { id: 'gs7', label: 'Gas bottle distance' },
    ]
  },
  {
    id: 'electric',
    title: 'Electrical Equipment',
    shortName: 'Electric',
    items: [
      { id: 'el1', label: 'Fire extinguisher' },
      { id: 'el2', label: 'PAT tested' },
      { id: 'el3', label: 'No exposed cabling' },
      { id: 'el4', label: 'Setup fit for purpose' },
    ]
  },
  {
    id: 'fire',
    title: 'Fire Fighting Equipment',
    shortName: 'Fire',
    items: [
      { id: 'ff1', label: 'Electrical extinguisher' },
      { id: 'ff2', label: 'Gas extinguisher' },
      { id: 'ff3', label: 'Oil/Fryer extinguisher+blanket' },
    ]
  },
  {
    id: 'low_risk',
    title: 'Low-Risk Food Traders',
    shortName: 'Low Risk',
    items: [
      { id: 'lr1', label: 'Hand wash' },
      { id: 'lr2', label: 'Tongs/gloves' },
      { id: 'lr3', label: 'No hand wash for wrapped items' },
      { id: 'lr4', label: 'Temperature controls' },
    ]
  },
  {
    id: 'alcohol',
    title: 'Alcohol Traders',
    shortName: 'Alcohol',
    items: [
      { id: 'al1', label: 'Alcohol Signage' },
    ]
  }
];

type ResponseStatus = 'yes' | 'no' | 'na' | null;

interface ItemResponse {
  status: ResponseStatus;
  note: string;
  showNote: boolean;
}

const INITIAL_RESPONSES: Record<string, ItemResponse> = {
  g1: { status: 'yes', note: '', showNote: false },
  g2: { status: 'yes', note: '', showNote: false },
  g3: { status: 'no', note: 'Trip hazard near the front counter. Asked them to tape it down.', showNote: true },
  g4: { status: 'yes', note: '', showNote: false },
  g5: { status: null, note: '', showNote: false },
  g6: { status: null, note: '', showNote: false },
  g7: { status: 'na', note: '', showNote: false },
  fh1: { status: 'yes', note: '', showNote: false },
};

export function InteractionFirst() {
  const [responses, setResponses] = useState<Record<string, ItemResponse>>(INITIAL_RESPONSES);
  const [categoryNa, setCategoryNa] = useState<Record<string, boolean>>({});
  const [openPhotoMenu, setOpenPhotoMenu] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>(
    Object.fromEntries(CATEGORIES.map(c => [c.id, true]))
  );
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const scrollToSection = useCallback((catId: string) => {
    setExpandedSections(prev => ({ ...prev, [catId]: true }));
    requestAnimationFrame(() => {
      sectionRefs.current[catId]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  const handleStatusChange = (itemId: string, status: ResponseStatus) => {
    setResponses(prev => {
      const current = prev[itemId] || { note: '', showNote: false };
      const showNote = status === 'no' || current.showNote;
      return {
        ...prev,
        [itemId]: { ...current, status, showNote }
      };
    });
  };

  const toggleNote = (itemId: string) => {
    setResponses(prev => {
      const current = prev[itemId] || { status: null, note: '' };
      return {
        ...prev,
        [itemId]: { ...current, showNote: !current.showNote }
      };
    });
  };

  const updateNote = (itemId: string, note: string) => {
    setResponses(prev => {
      const current = prev[itemId] || { status: null, showNote: true };
      return {
        ...prev,
        [itemId]: { ...current, note }
      };
    });
  };

  const handleCategoryNaToggle = (catId: string, checked: boolean) => {
    setCategoryNa(prev => ({
      ...prev,
      [catId]: checked
    }));
    if (checked) {
      setExpandedSections(prev => ({ ...prev, [catId]: false }));
    }
  };

  const toggleSection = (catId: string) => {
    setExpandedSections(prev => ({ ...prev, [catId]: !prev[catId] }));
  };

  const togglePhotoMenu = (itemId: string) => {
    setOpenPhotoMenu(prev => prev === itemId ? null : itemId);
  };

  const totalItems = CATEGORIES.reduce((acc, cat) => acc + cat.items.length, 0);
  const answeredItems = Object.values(responses).filter(r => r.status !== null).length;
  const naCategoryItems = CATEGORIES.reduce((acc, cat) => categoryNa[cat.id] ? acc + cat.items.length : acc, 0);
  const effectiveTotal = totalItems - naCategoryItems;
  const progressPercent = effectiveTotal > 0 ? Math.round((answeredItems / effectiveTotal) * 100) : 100;

  const getCategoryProgress = (cat: typeof CATEGORIES[0]) => {
    if (categoryNa[cat.id]) return { answered: cat.items.length, total: cat.items.length, failed: 0, status: 'na' as const };
    const answered = cat.items.filter(i => responses[i.id]?.status != null).length;
    const failed = cat.items.filter(i => responses[i.id]?.status === 'no').length;
    const status = answered === cat.items.length && failed === 0 ? 'complete' as const
      : failed > 0 ? 'failed' as const
      : answered > 0 ? 'in-progress' as const
      : 'pending' as const;
    return { answered, total: cat.items.length, failed, status };
  };

  return (
    <div className="flex justify-center min-h-screen p-4 font-sans" style={{ backgroundColor: 'hsl(var(--background))' }}>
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

        <div className="px-5 pb-4 shrink-0 z-20" style={{ backgroundColor: 'hsl(var(--card))', borderBottom: '1px solid hsl(var(--border))' }}>
          <div className="flex items-center gap-3 mb-4">
            <Avatar className="h-12 w-12" style={{ border: '2px solid hsl(var(--border))' }}>
              <AvatarFallback style={{ backgroundColor: 'hsl(var(--accent))', color: 'hsl(var(--secondary))', fontWeight: 700 }}>JK</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h1 className="text-lg font-bold leading-tight" style={{ color: 'hsl(var(--foreground))' }}>Jamie's Kitchen</h1>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline" className="font-medium px-2 py-0" style={{ backgroundColor: 'hsl(var(--accent))', color: 'hsl(var(--primary))', borderColor: 'hsl(var(--border))' }}>Trading</Badge>
                <span className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>Pitch 42</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-medium" style={{ color: 'hsl(var(--muted-foreground))' }}>
              <span>Overall Progress</span>
              <span>{progressPercent}%</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'hsl(var(--border))' }}>
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${progressPercent}%`, backgroundColor: 'hsl(var(--primary))' }}
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5 mt-3">
            {CATEGORIES.map((cat) => {
              const progress = getCategoryProgress(cat);
              return (
                <button
                  key={cat.id}
                  data-testid={`category-tile-${cat.id}`}
                  onClick={() => scrollToSection(cat.id)}
                  className="flex flex-col items-center justify-center p-1.5 rounded-lg border text-center relative cursor-pointer transition-transform active:scale-95"
                  style={{
                    backgroundColor: progress.status === 'complete' ? 'hsl(var(--accent))' :
                      progress.status === 'failed' ? 'hsl(var(--destructive) / 0.08)' :
                      progress.status === 'in-progress' ? 'hsl(var(--accent))' :
                      progress.status === 'na' ? 'hsl(var(--muted))' :
                      'hsl(var(--card))',
                    borderColor: progress.status === 'complete' ? 'hsl(var(--primary) / 0.25)' :
                      progress.status === 'failed' ? 'hsl(var(--destructive) / 0.25)' :
                      progress.status === 'in-progress' ? 'hsl(var(--secondary) / 0.4)' :
                      'hsl(var(--border))'
                  }}
                >
                  {progress.status === 'failed' && (
                    <div className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border-2 border-white" style={{ backgroundColor: 'hsl(var(--destructive))' }} />
                  )}
                  <span className="text-[9px] font-medium leading-tight line-clamp-1 mb-0.5" style={{ color: 'hsl(var(--muted-foreground))' }}>
                    {cat.shortName}
                  </span>
                  {progress.status === 'na' ? (
                    <span className="text-[10px] font-semibold" style={{ color: 'hsl(var(--muted-foreground))' }}>N/A</span>
                  ) : progress.status === 'complete' ? (
                    <CheckCircle2 className="h-3.5 w-3.5" style={{ color: 'hsl(var(--primary))' }} />
                  ) : (
                    <span className="text-[10px] font-bold" style={{
                      color: progress.status === 'failed' ? 'hsl(var(--destructive))' :
                        progress.status === 'in-progress' ? 'hsl(var(--secondary))' :
                        'hsl(var(--muted-foreground))'
                    }}>
                      {progress.answered}/{progress.total}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <ScrollArea className="flex-1" style={{ backgroundColor: 'hsl(var(--background))' }}>
          <div className="p-5 pb-32">
            
            {CATEGORIES.map((category, catIdx) => {
              const isCatNa = categoryNa[category.id] || false;
              const progress = getCategoryProgress(category);
              const isComplete = progress.answered === progress.total;
              const isExpanded = expandedSections[category.id] ?? true;

              return (
                <div key={category.id} ref={el => { sectionRefs.current[category.id] = el; }} className={catIdx > 0 ? 'mt-5' : ''}>
                  <button
                    className="flex items-center gap-2 w-full py-1.5"
                    onClick={() => toggleSection(category.id)}
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      {isCatNa ? (
                        <MinusCircle className="w-4 h-4 shrink-0" style={{ color: 'hsl(var(--muted-foreground))' }} />
                      ) : isComplete && progress.failed === 0 ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'hsl(var(--primary))' }} />
                      ) : progress.failed > 0 ? (
                        <AlertCircle className="w-4 h-4 shrink-0" style={{ color: 'hsl(var(--destructive))' }} />
                      ) : (
                        <span className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0" style={{ border: '2px solid hsl(var(--border))', color: 'hsl(var(--muted-foreground))' }}>
                          {progress.answered}
                        </span>
                      )}
                      <h2 className="text-sm font-bold leading-tight truncate text-left" style={{ color: isCatNa ? 'hsl(var(--muted-foreground))' : 'hsl(var(--foreground))' }}>{category.title}</h2>
                    </div>
                    <span className="text-[11px] font-semibold shrink-0" style={{ color: 'hsl(var(--muted-foreground))' }}>{progress.answered}/{progress.total}</span>
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 shrink-0" style={{ color: 'hsl(var(--muted-foreground))' }} />
                    ) : (
                      <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'hsl(var(--muted-foreground))' }} />
                    )}
                  </button>

                  {isExpanded && (
                    <>
                      <div className="mb-3 flex items-center gap-3 pl-6">
                        <Label htmlFor={`na-${category.id}`} className="text-xs font-semibold cursor-pointer" style={{ color: 'hsl(var(--muted-foreground))' }}>N/A</Label>
                        <Switch
                          id={`na-${category.id}`}
                          checked={isCatNa}
                          onCheckedChange={(c) => handleCategoryNaToggle(category.id, c)}
                          className="scale-90"
                        />
                      </div>

                      <div className={`space-y-2 ${isCatNa ? 'opacity-40 pointer-events-none' : ''}`}>
                        {category.items.map((item) => {
                          const response = responses[item.id] || { status: null, note: '', showNote: false };
                          const isPhotoMenuOpen = openPhotoMenu === item.id;

                          return (
                            <div key={item.id} className="px-3 py-2.5 rounded-xl shadow-sm" style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}>
                              <div className="mb-2">
                                <h3 className="text-[13px] font-bold leading-snug" style={{ color: 'hsl(var(--foreground))' }}>{item.label}</h3>
                              </div>

                              <div className="flex gap-1.5 h-9 mb-2">
                                <button
                                  data-testid={`button-yes-${item.id}`}
                                  onClick={() => handleStatusChange(item.id, 'yes')}
                                  className="flex-1 rounded-xl font-bold text-xs transition-all duration-200 flex items-center justify-center gap-1"
                                  style={response.status === 'yes'
                                    ? { backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))', boxShadow: '0 2px 4px -1px hsl(var(--primary) / 0.2)' }
                                    : { backgroundColor: 'hsl(var(--muted))', color: 'hsl(var(--muted-foreground))' }}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" style={{ color: response.status === 'yes' ? 'hsl(var(--primary-foreground))' : 'hsl(var(--muted-foreground))' }} />
                                  Yes
                                </button>

                                <button
                                  data-testid={`button-no-${item.id}`}
                                  onClick={() => handleStatusChange(item.id, 'no')}
                                  className="flex-1 rounded-xl font-bold text-xs transition-all duration-200 flex items-center justify-center gap-1"
                                  style={response.status === 'no'
                                    ? { backgroundColor: 'hsl(var(--destructive))', color: 'hsl(var(--destructive-foreground))', boxShadow: '0 2px 4px -1px hsl(var(--destructive) / 0.2)' }
                                    : { backgroundColor: 'hsl(var(--muted))', color: 'hsl(var(--muted-foreground))' }}
                                >
                                  <XCircle className="w-3.5 h-3.5" style={{ color: response.status === 'no' ? 'hsl(var(--destructive-foreground))' : 'hsl(var(--muted-foreground))' }} />
                                  No
                                </button>

                                <button
                                  data-testid={`button-na-${item.id}`}
                                  onClick={() => handleStatusChange(item.id, 'na')}
                                  className="flex-1 rounded-xl font-bold text-xs transition-all duration-200 flex items-center justify-center gap-1"
                                  style={response.status === 'na'
                                    ? { backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))', boxShadow: '0 2px 4px -1px hsl(var(--primary) / 0.2)' }
                                    : { backgroundColor: 'hsl(var(--muted))', color: 'hsl(var(--muted-foreground))' }}
                                >
                                  <MinusCircle className="w-3.5 h-3.5" style={{ color: response.status === 'na' ? 'hsl(var(--primary-foreground))' : 'hsl(var(--muted-foreground))' }} />
                                  N/A
                                </button>
                              </div>

                              {response.showNote ? (
                                <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
                                  <Textarea
                                    data-testid={`textarea-note-${item.id}`}
                                    placeholder="Add details about the issue..."
                                    className="min-h-[60px] resize-none rounded-lg text-sm p-3"
                                    style={{ borderColor: 'hsl(var(--border))', backgroundColor: 'hsl(var(--background))', color: 'hsl(var(--foreground))' }}
                                    value={response.note}
                                    onChange={(e) => updateNote(item.id, e.target.value)}
                                  />
                                  <div className="flex gap-2 relative">
                                    <Button
                                      data-testid={`button-add-photo-${item.id}`}
                                      variant="outline"
                                      size="sm"
                                      className="h-7 rounded-lg font-semibold text-xs"
                                      style={{ color: 'hsl(var(--accent-foreground))', borderColor: 'hsl(var(--border))', backgroundColor: 'hsl(var(--card))' }}
                                      onClick={() => togglePhotoMenu(item.id)}
                                    >
                                      <ImageIcon className="w-3.5 h-3.5 mr-1.5" />
                                      Add Photo
                                    </Button>
                                    {isPhotoMenuOpen && (
                                      <div
                                        className="absolute left-0 top-9 z-50 rounded-lg shadow-lg border p-1 animate-in fade-in slide-in-from-top-2 duration-150"
                                        style={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', minWidth: '180px' }}
                                      >
                                        <button
                                          data-testid={`button-take-photo-${item.id}`}
                                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors text-left"
                                          style={{ color: 'hsl(var(--popover-foreground))' }}
                                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--accent))'}
                                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                          onClick={() => setOpenPhotoMenu(null)}
                                        >
                                          <Camera className="w-3.5 h-3.5" style={{ color: 'hsl(var(--primary))' }} />
                                          Take Photo
                                        </button>
                                        <button
                                          data-testid={`button-upload-photo-${item.id}`}
                                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors text-left"
                                          style={{ color: 'hsl(var(--popover-foreground))' }}
                                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--accent))'}
                                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                          onClick={() => setOpenPhotoMenu(null)}
                                        >
                                          <ImageIcon className="w-3.5 h-3.5" style={{ color: 'hsl(var(--secondary))' }} />
                                          Upload from Gallery
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <button
                                  data-testid={`button-toggle-note-${item.id}`}
                                  onClick={() => toggleNote(item.id)}
                                  className="font-semibold text-xs flex items-center gap-1.5 py-0.5 px-0.5 transition-colors"
                                  style={{ color: 'hsl(var(--muted-foreground))' }}
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  Add note or photo
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              );
            })}

            <div className="mt-8 rounded-2xl p-4" style={{ border: '2px solid hsl(var(--secondary) / 0.35)', backgroundColor: 'hsl(var(--accent))' }}>
              <h3 className="text-base font-bold flex items-center gap-2 mb-3" style={{ color: 'hsl(var(--foreground))' }}>
                <AlertCircle className="w-5 h-5" style={{ color: 'hsl(var(--secondary))' }} />
                Previous Issues (Last Visit)
              </h3>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <XCircle className="w-5 h-5 mt-0.5 shrink-0" style={{ color: 'hsl(var(--destructive))' }} />
                  <div>
                    <span className="text-sm font-semibold" style={{ color: 'hsl(var(--foreground))' }}>Fridge Temp Checks</span>
                    <p className="text-xs mt-0.5" style={{ color: 'hsl(var(--muted-foreground))' }}>Fridge at 9C - advised to repair seal. 14 Mar</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <XCircle className="w-5 h-5 mt-0.5 shrink-0" style={{ color: 'hsl(var(--destructive))' }} />
                  <div>
                    <span className="text-sm font-semibold" style={{ color: 'hsl(var(--foreground))' }}>Gas check sprays</span>
                    <p className="text-xs mt-0.5" style={{ color: 'hsl(var(--muted-foreground))' }}>No leak detection spray on site. 14 Mar</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 mb-6 rounded-2xl p-4" style={{ border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--background))' }}>
              <h3 className="text-base font-bold flex items-center gap-2 mb-3" style={{ color: 'hsl(var(--accent-foreground))' }}>
                <MessageSquare className="w-5 h-5" style={{ color: 'hsl(var(--muted-foreground))' }} />
                Issue History
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between py-2" style={{ borderBottom: '1px solid hsl(var(--border))' }}>
                  <div>
                    <span className="text-sm font-semibold" style={{ color: 'hsl(var(--foreground))' }}>Euston Market - 22 Feb</span>
                    <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>1 issue: Floor matting not secured</p>
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: 'hsl(var(--accent))', color: 'hsl(var(--secondary))' }}>Resolved</span>
                </div>
                <div className="flex items-center justify-between py-2" style={{ borderBottom: '1px solid hsl(var(--border))' }}>
                  <div>
                    <span className="text-sm font-semibold" style={{ color: 'hsl(var(--foreground))' }}>Euston Market - 25 Jan</span>
                    <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>2 issues: Temp checks, signage</p>
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: 'hsl(var(--accent))', color: 'hsl(var(--primary))' }}>Clear</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <div>
                    <span className="text-sm font-semibold" style={{ color: 'hsl(var(--foreground))' }}>Kings Cross - 18 Jan</span>
                    <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>No issues found</p>
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: 'hsl(var(--accent))', color: 'hsl(var(--primary))' }}>Clear</span>
                </div>
              </div>
            </div>

          </div>
        </ScrollArea>

        <div className="absolute bottom-0 left-0 right-0 p-5 pb-8 z-30 flex gap-3" style={{ backgroundColor: 'hsl(var(--card))', borderTop: '1px solid hsl(var(--border))', boxShadow: '0 -4px 20px rgba(0,0,0,0.05)' }}>
          <Button
            data-testid="button-save-draft"
            variant="ghost"
            className="h-14 flex-1 rounded-2xl font-bold text-base"
            style={{ color: 'hsl(var(--muted-foreground))' }}
          >
            Save Draft
          </Button>
          <Button
            data-testid="button-submit"
            className="h-14 flex-1 rounded-2xl font-bold text-base shadow-lg"
            style={{ backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))', boxShadow: '0 4px 14px -3px hsl(var(--primary) / 0.3)' }}
          >
            Submit
          </Button>
        </div>

      </div>
    </div>
  );
}
