import React, { useState } from 'react';
import './_group.css';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Check, X, Minus, AlertCircle, ChevronDown, CheckCircle2, AlertTriangle, FileText, ArrowLeft, MoreHorizontal } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

type Response = 'yes' | 'no' | 'na' | null;

interface CheckItem {
  id: string;
  label: string;
  response: Response;
  notes?: string;
}

interface Category {
  id: string;
  title: string;
  items: CheckItem[];
  isNa?: boolean;
}

const initialData: Category[] = [
  {
    id: 'general',
    title: 'General',
    items: [
      { id: 'g1', label: 'Food Allergies Signage', response: 'yes' },
      { id: 'g2', label: 'First Aid kit', response: 'yes' },
      { id: 'g3', label: 'Floor matting', response: 'yes' },
      { id: 'g4', label: 'Safe distance/protection', response: 'yes' },
      { id: 'g5', label: 'RFF Policy', response: 'yes' },
      { id: 'g6', label: 'Aprons/Protective Clothing', response: 'yes' },
      { id: 'g7', label: 'Sneeze Guards/Food Covers', response: 'yes' },
    ],
  },
  {
    id: 'food-hygiene',
    title: 'Food Hygiene / Food Safety',
    items: [
      { id: 'fh1', label: 'Fridge Temp Checks', response: 'no', notes: 'Fridge running at 8°C. Advised to lower and re-check in 30 mins.' },
      { id: 'fh2', label: 'Freezer Temp Checks', response: 'yes' },
      { id: 'fh3', label: 'Cooked Food temps', response: null },
      { id: 'fh4', label: 'Hot Holding temps', response: null },
    ],
  },
  {
    id: 'high-risk',
    title: 'High-Risk Food Traders',
    items: [
      { id: 'hr1', label: 'Hand-wash sink', response: 'yes' },
      { id: 'hr2', label: 'Hot water', response: 'yes' },
      { id: 'hr3', label: 'Handwash soap', response: 'yes' },
    ],
  },
  {
    id: 'gas',
    title: 'Gas',
    items: [
      { id: 'gas1', label: 'Fire extinguisher', response: 'yes' },
      { id: 'gas2', label: 'Gas fittings', response: 'yes' },
      { id: 'gas3', label: 'Gas pipes condition', response: 'yes' },
      { id: 'gas4', label: 'Spanners', response: 'yes' },
      { id: 'gas5', label: 'Gas check sprays', response: 'no', notes: 'Missing leak detection spray.' },
      { id: 'gas6', label: 'Gas bottle ground', response: 'yes' },
      { id: 'gas7', label: 'Gas bottle distance', response: 'yes' },
    ],
  },
  {
    id: 'electrical',
    title: 'Electrical Equipment',
    items: [
      { id: 'e1', label: 'Fire extinguisher', response: null },
      { id: 'e2', label: 'PAT tested', response: null },
      { id: 'e3', label: 'No exposed cabling', response: null },
      { id: 'e4', label: 'Setup fit for purpose', response: null },
    ],
  },
  {
    id: 'fire-fighting',
    title: 'Fire Fighting Equipment',
    items: [
      { id: 'ff1', label: 'Electrical extinguisher', response: null },
      { id: 'ff2', label: 'Gas extinguisher', response: null },
      { id: 'ff3', label: 'Oil/Fryer extinguisher+blanket', response: null },
    ],
  },
  {
    id: 'low-risk',
    title: 'Low-Risk Food Traders',
    isNa: true,
    items: [
      { id: 'lr1', label: 'Hand wash', response: null },
      { id: 'lr2', label: 'Tongs/gloves', response: null },
      { id: 'lr3', label: 'No hand wash for wrapped items', response: null },
      { id: 'lr4', label: 'Temperature controls', response: null },
    ],
  },
  {
    id: 'alcohol',
    title: 'Alcohol Traders',
    isNa: true,
    items: [
      { id: 'a1', label: 'Alcohol Signage', response: null },
    ],
  },
];

function getCategoryStatsStatic(cat: Category) {
  if (cat.isNa) return { total: cat.items.length, completed: cat.items.length, failed: 0, status: 'na' as const };
  const total = cat.items.length;
  const completed = cat.items.filter(i => i.response !== null).length;
  const failed = cat.items.filter(i => i.response === 'no').length;
  let status: 'complete' | 'failed' | 'in-progress' | 'pending' = 'pending';
  if (failed > 0) status = 'failed';
  else if (completed === total) status = 'complete';
  else if (completed > 0) status = 'in-progress';
  return { total, completed, failed, status };
}

export function InfoHierarchy() {
  const [categories, setCategories] = useState<Category[]>(initialData);
  const getAutoExpandedCats = () => {
    return initialData
      .filter(cat => {
        const stats = getCategoryStatsStatic(cat);
        return stats.status !== 'complete' && stats.status !== 'na';
      })
      .map(cat => cat.id);
  };
  const [expandedCats, setExpandedCats] = useState<string[]>(getAutoExpandedCats);

  const getCategoryStats = (category: Category) => {
    if (category.isNa) {
      return { total: category.items.length, completed: category.items.length, failed: 0, status: 'na' as const };
    }
    const total = category.items.length;
    const completed = category.items.filter(i => i.response !== null).length;
    const failed = category.items.filter(i => i.response === 'no').length;
    let status: 'complete' | 'in-progress' | 'failed' | 'not-started' = 'not-started';
    if (failed > 0) status = 'failed';
    else if (completed === total) status = 'complete';
    else if (completed > 0) status = 'in-progress';

    return { total, completed, failed, status };
  };

  const handleResponse = (catId: string, itemId: string, response: Response) => {
    setCategories(prev => {
      const next = prev.map(cat => {
        if (cat.id !== catId) return cat;
        return {
          ...cat,
          items: cat.items.map(item => item.id === itemId ? { ...item, response } : item)
        };
      });
      const updatedCat = next.find(c => c.id === catId);
      if (updatedCat) {
        const stats = getCategoryStatsStatic(updatedCat);
        if (stats.status === 'complete') {
          setExpandedCats(prev => prev.filter(id => id !== catId));
        }
      }
      return next;
    });
  };

  const toggleCategoryNa = (catId: string, isNa: boolean) => {
    setCategories(prev => prev.map(cat => {
      if (cat.id !== catId) return cat;
      return {
        ...cat,
        isNa,
        items: cat.items.map(item => ({ ...item, response: isNa ? null : item.response }))
      };
    }));
  };

  const handleNotesChange = (catId: string, itemId: string, notes: string) => {
    setCategories(prev => prev.map(cat => {
      if (cat.id !== catId) return cat;
      return {
        ...cat,
        items: cat.items.map(item => item.id === itemId ? { ...item, notes } : item)
      };
    }));
  };

  const overallTotal = categories.reduce((acc, cat) => cat.isNa ? acc : acc + cat.items.length, 0);
  const overallCompleted = categories.reduce((acc, cat) => cat.isNa ? acc : acc + cat.items.filter(i => i.response !== null).length, 0);
  const overallFailed = categories.reduce((acc, cat) => cat.isNa ? acc : acc + cat.items.filter(i => i.response === 'no').length, 0);
  const progressPercent = overallTotal > 0 ? (overallCompleted / overallTotal) * 100 : 100;

  return (
    <div className="flex justify-center bg-gray-100 min-h-screen font-sans">
      <div className="w-[390px] bg-white h-[844px] shadow-xl overflow-hidden flex flex-col relative ring-1 ring-gray-200">
        
        {/* Header */}
        <header className="bg-white px-4 pt-12 pb-3 flex items-center justify-between border-b border-gray-100 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="h-8 w-8 -ml-2 text-gray-500">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-sm font-semibold text-gray-900 leading-tight">H&S Inspection</h1>
              <p className="text-xs text-gray-500">Euston Square Market</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500">
            <MoreHorizontal className="h-5 w-5" />
          </Button>
        </header>

        <ScrollArea className="flex-1 pb-24 bg-gray-50/50">
          
          {/* Trader Info */}
          <div className="px-4 py-5 bg-white mb-2">
            <div className="flex items-start justify-between">
              <div className="flex gap-3 items-center">
                <Avatar className="h-12 w-12 border border-gray-100 shadow-sm">
                  <AvatarImage src="/__mockup/images/jamies-kitchen-avatar.png" alt="Jamie's Kitchen" className="object-cover" />
                  <AvatarFallback className="bg-orange-100 text-orange-700">JK</AvatarFallback>
                </Avatar>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 leading-tight">Jamie's Kitchen</h2>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="secondary" className="bg-blue-50 text-blue-700 border-blue-100 hover:bg-blue-50 text-[10px] px-1.5 py-0">Hot Food</Badge>
                    <span className="text-xs text-gray-500">Stall 14</span>
                  </div>
                </div>
              </div>
              <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-700">
                In Progress
              </Badge>
            </div>
          </div>

          {/* Mission Control Dashboard */}
          <div className="px-4 py-4 bg-white mb-2 border-y border-gray-100">
            <div className="flex justify-between items-end mb-3">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Inspection Status</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  <span className="font-medium text-gray-900">{overallCompleted}/{overallTotal}</span> checks completed
                </p>
              </div>
              {overallFailed > 0 && (
                <div className="flex items-center gap-1.5 text-red-600 bg-red-50 px-2 py-1 rounded text-xs font-medium">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {overallFailed} Failed
                </div>
              )}
            </div>

            <div className="h-2 mb-5 bg-gray-100 rounded-full overflow-hidden">
              <div 
                className={cn("h-full rounded-full transition-all", overallFailed > 0 ? "bg-amber-500" : "bg-green-500")}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="grid grid-cols-4 gap-2">
              {categories.map((cat, idx) => {
                const stats = getCategoryStats(cat);
                return (
                  <div key={cat.id} className={cn(
                    "flex flex-col items-center justify-center p-2 rounded-lg border text-center relative",
                    stats.status === 'failed' ? "bg-red-50 border-red-200" :
                    stats.status === 'complete' ? "bg-green-50 border-green-200" :
                    stats.status === 'na' ? "bg-gray-50 border-gray-200 opacity-60" :
                    stats.status === 'in-progress' ? "bg-amber-50 border-amber-200" :
                    "bg-white border-gray-200"
                  )}>
                    {stats.status === 'failed' && <div className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full border-2 border-white" />}
                    
                    <span className="text-[10px] font-medium leading-tight line-clamp-2 text-gray-700 h-6 flex items-center justify-center mb-1">
                      {cat.title.split(' ')[0]}
                    </span>
                    
                    {stats.status === 'na' ? (
                      <span className="text-xs font-semibold text-gray-400">N/A</span>
                    ) : stats.status === 'complete' ? (
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    ) : (
                      <span className={cn(
                        "text-xs font-bold",
                        stats.status === 'failed' ? "text-red-600" :
                        stats.status === 'in-progress' ? "text-amber-600" :
                        "text-gray-400"
                      )}>
                        {stats.completed}/{stats.total}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Checklist Sections */}
          <div className="px-4 py-2 space-y-3">
            <Accordion type="multiple" value={expandedCats} onValueChange={setExpandedCats} className="w-full space-y-3">
              {categories.map((cat) => {
                const stats = getCategoryStats(cat);
                const isFailed = stats.status === 'failed';
                const isComplete = stats.status === 'complete';
                const isNa = stats.status === 'na';

                return (
                  <AccordionItem 
                    value={cat.id} 
                    key={cat.id} 
                    className={cn(
                      "border rounded-xl bg-white overflow-hidden shadow-sm transition-all",
                      isFailed ? "border-red-200 ring-1 ring-red-100" : 
                      isComplete ? "border-green-100 opacity-70" : 
                      isNa ? "border-gray-200 bg-gray-50 opacity-60" :
                      "border-gray-200"
                    )}
                  >
                    <AccordionTrigger className={cn(
                      "px-4 py-3 hover:no-underline",
                      isFailed ? "bg-red-50/50" :
                      isComplete ? "bg-green-50/30" : ""
                    )}>
                      <div className="flex items-center justify-between w-full pr-4">
                        <div className="flex items-center gap-3">
                          {isFailed ? <AlertCircle className="h-5 w-5 text-red-500 shrink-0" /> :
                           isComplete ? <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0" /> :
                           isNa ? <Minus className="h-5 w-5 text-gray-400 shrink-0" /> :
                           <div className="h-5 w-5 rounded-full border-2 border-gray-300 flex items-center justify-center shrink-0">
                             <span className="text-[10px] font-bold text-gray-500">{stats.completed}</span>
                           </div>
                          }
                          <span className={cn(
                            "text-sm font-semibold text-left",
                            isFailed ? "text-red-900" :
                            isComplete ? "text-green-900" :
                            isNa ? "text-gray-500" :
                            "text-gray-900"
                          )}>
                            {cat.title}
                          </span>
                        </div>
                        
                        {!isNa && !isComplete && (
                          <span className={cn(
                            "text-xs font-medium px-2 py-0.5 rounded-full",
                            isFailed ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-600"
                          )}>
                            {stats.total - stats.completed} left
                          </span>
                        )}
                      </div>
                    </AccordionTrigger>
                    
                    <AccordionContent className="px-4 pb-4 pt-1 border-t border-gray-100 bg-white">
                      <div className="flex items-center justify-between py-3 mb-2 border-b border-gray-100">
                        <Label htmlFor={`na-${cat.id}`} className="text-sm font-medium text-gray-600 cursor-pointer">
                          Mark entire category N/A
                        </Label>
                        <Switch 
                          id={`na-${cat.id}`} 
                          checked={cat.isNa} 
                          onCheckedChange={(c) => toggleCategoryNa(cat.id, c)} 
                        />
                      </div>

                      {!cat.isNa && (
                        <div className="space-y-5 mt-4">
                          {cat.items.map((item) => (
                            <div key={item.id} className={cn(
                              "flex flex-col gap-2 p-3 rounded-lg border transition-colors",
                              item.response === 'no' ? "bg-red-50/50 border-red-100" :
                              item.response === 'yes' ? "border-gray-100 bg-gray-50/50" :
                              "border-gray-200 bg-white"
                            )}>
                              <div className="flex items-start justify-between gap-4">
                                <span className={cn(
                                  "text-sm font-medium leading-snug",
                                  item.response === 'no' ? "text-red-900" : "text-gray-900"
                                )}>
                                  {item.label}
                                </span>
                                
                                <div className="flex items-center gap-1 shrink-0 bg-gray-100/80 p-1 rounded-md">
                                  <button
                                    onClick={() => handleResponse(cat.id, item.id, 'yes')}
                                    className={cn(
                                      "h-8 w-10 flex items-center justify-center rounded-sm transition-all text-sm font-medium",
                                      item.response === 'yes' ? "bg-white text-green-700 shadow-sm ring-1 ring-gray-200" : "text-gray-500 hover:text-gray-900"
                                    )}
                                  >
                                    <Check className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => handleResponse(cat.id, item.id, 'no')}
                                    className={cn(
                                      "h-8 w-10 flex items-center justify-center rounded-sm transition-all text-sm font-medium",
                                      item.response === 'no' ? "bg-white text-red-600 shadow-sm ring-1 ring-gray-200" : "text-gray-500 hover:text-gray-900"
                                    )}
                                  >
                                    <X className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => handleResponse(cat.id, item.id, 'na')}
                                    className={cn(
                                      "h-8 w-10 flex items-center justify-center rounded-sm transition-all text-xs font-semibold",
                                      item.response === 'na' ? "bg-white text-gray-700 shadow-sm ring-1 ring-gray-200" : "text-gray-500 hover:text-gray-900"
                                    )}
                                  >
                                    N/A
                                  </button>
                                </div>
                              </div>
                              
                              {item.response === 'no' && (
                                <div className="mt-2 relative">
                                  <Textarea 
                                    placeholder="Add failure details..."
                                    value={item.notes || ''}
                                    onChange={(e) => handleNotesChange(cat.id, item.id, e.target.value)}
                                    className="min-h-[60px] text-sm bg-white border-red-200 focus-visible:ring-red-500 resize-none pl-8"
                                  />
                                  <FileText className="absolute left-2.5 top-2.5 h-4 w-4 text-red-400" />
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </div>

          {/* Previous Issues */}
          <div className="px-4 py-3">
            <Card className="border-amber-200 bg-amber-50/40">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm font-semibold text-amber-900 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Previous Issues (Last Visit)
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-3 space-y-2">
                <div className="flex items-start gap-2 text-sm">
                  <X className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-medium text-gray-900">Fridge Temp Checks</span>
                    <p className="text-gray-600 text-xs mt-0.5">Fridge at 9C - advised to repair seal. 14 Mar</p>
                  </div>
                </div>
                <div className="flex items-start gap-2 text-sm">
                  <X className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-medium text-gray-900">Gas check sprays</span>
                    <p className="text-gray-600 text-xs mt-0.5">No leak detection spray on site. 14 Mar</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Issue History */}
          <div className="px-4 pb-28">
            <Card className="border-gray-200">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-gray-500" />
                  Issue History
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-3 space-y-2">
                <div className="flex items-center justify-between text-xs border-b border-gray-100 pb-2">
                  <div>
                    <span className="font-medium text-gray-900">Euston Market - 22 Feb</span>
                    <p className="text-gray-500">1 issue: Floor matting not secured</p>
                  </div>
                  <Badge variant="outline" className="text-amber-700 border-amber-200 bg-amber-50 text-[10px]">Resolved</Badge>
                </div>
                <div className="flex items-center justify-between text-xs border-b border-gray-100 pb-2">
                  <div>
                    <span className="font-medium text-gray-900">Euston Market - 25 Jan</span>
                    <p className="text-gray-500">2 issues: Temp checks, signage</p>
                  </div>
                  <Badge variant="outline" className="text-green-700 border-green-200 bg-green-50 text-[10px]">Clear</Badge>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div>
                    <span className="font-medium text-gray-900">Kings Cross - 18 Jan</span>
                    <p className="text-gray-500">No issues found</p>
                  </div>
                  <Badge variant="outline" className="text-green-700 border-green-200 bg-green-50 text-[10px]">Clear</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </ScrollArea>

        {/* Sticky Bottom Bar */}
        <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 pb-6 shadow-[0_-4px_20px_-10px_rgba(0,0,0,0.1)] z-30 flex gap-3">
          <Button variant="outline" className="flex-1 border-gray-300 text-gray-700 font-semibold h-12 rounded-xl">
            Save Draft
          </Button>
          <Button className="flex-1 bg-gray-900 hover:bg-gray-800 text-white font-semibold h-12 rounded-xl">
            Review & Submit
          </Button>
        </div>

      </div>
    </div>
  );
}
