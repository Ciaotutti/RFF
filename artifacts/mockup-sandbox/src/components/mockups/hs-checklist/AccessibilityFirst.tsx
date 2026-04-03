import React, { useState } from 'react';
import './_group.css';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Check, X, Minus, ChevronLeft, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';

const CATEGORIES = [
  {
    id: 'general',
    title: 'General',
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
    items: [
      { id: 'hr1', label: 'Hand-wash sink' },
      { id: 'hr2', label: 'Hot water' },
      { id: 'hr3', label: 'Handwash soap' },
    ]
  },
  {
    id: 'gas',
    title: 'Gas',
    items: [
      { id: 'gas1', label: 'Fire extinguisher' },
      { id: 'gas2', label: 'Gas fittings' },
      { id: 'gas3', label: 'Gas pipes condition' },
      { id: 'gas4', label: 'Spanners' },
      { id: 'gas5', label: 'Gas check sprays' },
      { id: 'gas6', label: 'Gas bottle ground' },
      { id: 'gas7', label: 'Gas bottle distance' },
    ]
  },
  {
    id: 'electrical',
    title: 'Electrical Equipment',
    items: [
      { id: 'e1', label: 'Fire extinguisher' },
      { id: 'e2', label: 'PAT tested' },
      { id: 'e3', label: 'No exposed cabling' },
      { id: 'e4', label: 'Setup fit for purpose' },
    ]
  },
  {
    id: 'fire',
    title: 'Fire Fighting Equipment',
    items: [
      { id: 'f1', label: 'Electrical extinguisher' },
      { id: 'f2', label: 'Gas extinguisher' },
      { id: 'f3', label: 'Oil/Fryer extinguisher+blanket' },
    ]
  },
  {
    id: 'low_risk',
    title: 'Low-Risk Food Traders',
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
    items: [
      { id: 'a1', label: 'Alcohol Signage' },
    ]
  }
];

type ResponseType = 'yes' | 'no' | 'na' | null;

interface CheckState {
  response: ResponseType;
  notes: string;
}

export function AccessibilityFirst() {
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    general: true,
    food_hygiene: true,
    high_risk: true,
  });

  const [categoryNa, setCategoryNa] = useState<Record<string, boolean>>({
    gas: true,
  });

  const [responses, setResponses] = useState<Record<string, CheckState>>({
    g1: { response: 'yes', notes: '' },
    g2: { response: 'yes', notes: '' },
    g3: { response: 'yes', notes: '' },
    g4: { response: 'yes', notes: '' },
    g5: { response: 'yes', notes: '' },
    g6: { response: 'yes', notes: '' },
    g7: { response: 'no', notes: 'Sneeze guard cracked on the left side, needs replacing by next week.' },
    fh1: { response: 'yes', notes: '' },
    fh2: { response: 'yes', notes: '' },
    fh3: { response: 'yes', notes: '' },
    fh4: { response: 'no', notes: 'Hot holding temp slightly low at 60C, told them to turn it up and will recheck in 20 mins.' },
    hr1: { response: 'yes', notes: '' },
  });

  const handleResponse = (itemId: string, response: ResponseType) => {
    setResponses(prev => ({
      ...prev,
      [itemId]: { ...prev[itemId], response, notes: prev[itemId]?.notes || '' }
    }));
  };

  const handleNotes = (itemId: string, notes: string) => {
    setResponses(prev => ({
      ...prev,
      [itemId]: { ...prev[itemId], response: prev[itemId]?.response || null, notes }
    }));
  };

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [categoryId]: !prev[categoryId]
    }));
  };

  const toggleCategoryNa = (categoryId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCategoryNa(prev => ({
      ...prev,
      [categoryId]: !prev[categoryId]
    }));
  };

  const calculateProgress = () => {
    let total = 0;
    let completed = 0;
    
    CATEGORIES.forEach(cat => {
      if (!categoryNa[cat.id]) {
        cat.items.forEach(item => {
          total++;
          if (responses[item.id]?.response) completed++;
        });
      }
    });
    
    return { total, completed, percentage: total === 0 ? 0 : Math.round((completed / total) * 100) };
  };

  const progress = calculateProgress();

  return (
    <div className="w-[390px] min-h-[844px] bg-slate-100 flex flex-col font-sans text-[18px] pb-32 overflow-x-hidden border border-slate-300">
      {/* Header */}
      <header className="bg-white border-b-4 border-slate-900 sticky top-0 z-10 px-4 py-4 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" className="h-12 w-12 rounded-xl -ml-2 text-slate-900">
            <ChevronLeft className="h-8 w-8" />
          </Button>
          <h1 className="text-2xl font-bold text-slate-900">H&S Check</h1>
        </div>

        <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-xl border-2 border-slate-200">
          <Avatar className="h-16 w-16 border-2 border-slate-300">
            <AvatarImage src="/__mockup/images/jamies-kitchen.jpg" alt="Jamie's Kitchen" className="object-cover" />
            <AvatarFallback className="text-xl bg-slate-200 text-slate-700 font-bold">JK</AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-[22px] font-black leading-tight text-slate-900">Jamie's Kitchen</h2>
            <div className="flex items-center gap-2 mt-1">
              <Badge className="bg-green-700 hover:bg-green-800 text-white text-base px-3 py-1 font-bold">Active</Badge>
              <span className="text-slate-600 font-medium text-lg">Pitch 14</span>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <div className="flex justify-between items-end mb-2">
            <span className="font-bold text-slate-800 text-lg">Progress</span>
            <span className="font-black text-2xl text-slate-900">{progress.completed} / {progress.total}</span>
          </div>
          <div className="h-4 bg-slate-200 rounded-full overflow-hidden border border-slate-300">
            <div 
              className="h-full bg-blue-700 transition-all duration-300"
              style={{ width: `${progress.percentage}%` }}
            />
          </div>
        </div>
      </header>

      {/* Checklist Content */}
      <main className="p-4 space-y-6">
        {CATEGORIES.map(category => {
          const isExpanded = expandedCategories[category.id];
          const isNa = categoryNa[category.id];
          
          let catCompleted = 0;
          category.items.forEach(item => {
            if (responses[item.id]?.response) catCompleted++;
          });
          const allCatCompleted = catCompleted === category.items.length;

          return (
            <div key={category.id} className="bg-white rounded-2xl border-2 border-slate-300 shadow-sm overflow-hidden">
              {/* Category Header */}
              <button 
                onClick={() => toggleCategory(category.id)}
                className="w-full flex items-center justify-between p-5 bg-slate-50 border-b-2 border-slate-200 hover:bg-slate-100 active:bg-slate-200 transition-colors text-left"
              >
                <div className="flex items-center gap-3 pr-4">
                  <div className={`flex items-center justify-center w-8 h-8 rounded-full ${allCatCompleted || isNa ? 'bg-green-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                    {allCatCompleted || isNa ? <Check className="h-5 w-5 stroke-[3]" /> : <span className="font-bold">{catCompleted}</span>}
                  </div>
                  <h3 className="text-[22px] font-black text-slate-900 leading-tight">
                    {category.title}
                  </h3>
                </div>
                {isExpanded ? <ChevronUp className="h-8 w-8 text-slate-600 flex-shrink-0" /> : <ChevronDown className="h-8 w-8 text-slate-600 flex-shrink-0" />}
              </button>

              {/* Category N/A Toggle */}
              {isExpanded && (
                <div className="p-4 border-b-2 border-slate-100 bg-slate-50 flex items-center justify-between">
                  <span className="font-bold text-slate-700 text-lg">Mark whole category N/A</span>
                  <button 
                    onClick={(e) => toggleCategoryNa(category.id, e)}
                    className={`relative w-20 h-10 rounded-full transition-colors border-2 ${isNa ? 'bg-slate-600 border-slate-700' : 'bg-slate-200 border-slate-300'}`}
                  >
                    <div className={`absolute top-1 bottom-1 w-7 rounded-full bg-white shadow-md transition-transform ${isNa ? 'translate-x-11' : 'translate-x-1'}`} />
                  </button>
                </div>
              )}

              {/* Category Items */}
              {isExpanded && !isNa && (
                <div className="divide-y-4 divide-slate-100">
                  {category.items.map(item => {
                    const state = responses[item.id] || { response: null, notes: '' };
                    const isYes = state.response === 'yes';
                    const isNo = state.response === 'no';
                    const isItemNa = state.response === 'na';
                    
                    return (
                      <div key={item.id} className="p-5 space-y-5">
                        <div className="flex gap-3">
                          {state.response && (
                            <div className="mt-1 flex-shrink-0">
                              <Check className="h-6 w-6 text-green-600 stroke-[4]" />
                            </div>
                          )}
                          <label className="text-[20px] font-bold text-slate-900 leading-snug">
                            {item.label}
                          </label>
                        </div>
                        
                        <div className="flex gap-2 h-[72px]">
                          <button
                            onClick={() => handleResponse(item.id, 'yes')}
                            className={`flex-1 rounded-xl font-black text-xl border-4 transition-all flex items-center justify-center gap-2 ${
                              isYes 
                                ? 'bg-[#15803d] border-[#166534] text-white shadow-inner' 
                                : 'bg-slate-100 border-slate-300 text-slate-600 active:bg-slate-200'
                            }`}
                          >
                            <Check className={`h-7 w-7 ${isYes ? 'stroke-[4]' : 'stroke-[3]'}`} />
                            YES
                          </button>
                          
                          <button
                            onClick={() => handleResponse(item.id, 'no')}
                            className={`flex-1 rounded-xl font-black text-xl border-4 transition-all flex items-center justify-center gap-2 ${
                              isNo 
                                ? 'bg-[#b91c1c] border-[#991b1b] text-white shadow-inner' 
                                : 'bg-slate-100 border-slate-300 text-slate-600 active:bg-slate-200'
                            }`}
                          >
                            <X className={`h-7 w-7 ${isNo ? 'stroke-[4]' : 'stroke-[3]'}`} />
                            NO
                          </button>
                          
                          <button
                            onClick={() => handleResponse(item.id, 'na')}
                            className={`w-[80px] rounded-xl font-black text-xl border-4 transition-all flex flex-col items-center justify-center leading-none ${
                              isItemNa 
                                ? 'bg-slate-600 border-slate-800 text-white shadow-inner' 
                                : 'bg-slate-100 border-slate-300 text-slate-600 active:bg-slate-200'
                            }`}
                          >
                            N/A
                          </button>
                        </div>

                        {/* Notes section - auto open if NO, otherwise optional */}
                        {(isNo || state.notes) && (
                          <div className="mt-4 animate-in slide-in-from-top-2">
                            <label className="block text-lg font-bold text-slate-700 mb-2 flex items-center gap-2">
                              {isNo && <AlertCircle className="h-5 w-5 text-red-600 stroke-[3]" />}
                              Notes {isNo && <span className="text-red-600">(Required)</span>}
                            </label>
                            <Textarea 
                              value={state.notes}
                              onChange={(e) => handleNotes(item.id, e.target.value)}
                              placeholder="Tap here to type notes..."
                              className="text-lg p-4 min-h-[120px] rounded-xl border-2 border-slate-300 bg-slate-50 focus-visible:ring-4 focus-visible:ring-blue-500 focus-visible:border-blue-500 placeholder:text-slate-400"
                            />
                          </div>
                        )}
                        {!isNo && !state.notes && state.response && (
                          <button 
                            onClick={() => handleNotes(item.id, ' ')}
                            className="w-full py-4 mt-2 text-lg font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl border-2 border-blue-200 border-dashed transition-colors"
                          >
                            + Add Notes
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </main>

      {/* Previous Issues */}
      <div className="px-4 py-4">
        <div className="rounded-xl border-4 border-amber-300 bg-amber-50 p-4">
          <h3 className="text-xl font-black text-amber-900 flex items-center gap-3 mb-4">
            <AlertCircle className="h-6 w-6 text-amber-700 stroke-[3]" />
            Previous Issues (Last Visit)
          </h3>
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-3 bg-white rounded-lg border-2 border-amber-200">
              <X className="h-6 w-6 text-red-600 stroke-[3] mt-0.5 shrink-0" />
              <div>
                <span className="text-lg font-bold text-slate-900">Fridge Temp Checks</span>
                <p className="text-base text-slate-600 mt-1">Fridge at 9C - advised to repair seal. 14 Mar</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-white rounded-lg border-2 border-amber-200">
              <X className="h-6 w-6 text-red-600 stroke-[3] mt-0.5 shrink-0" />
              <div>
                <span className="text-lg font-bold text-slate-900">Gas check sprays</span>
                <p className="text-base text-slate-600 mt-1">No leak detection spray on site. 14 Mar</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Issue History */}
      <div className="px-4 pb-32">
        <div className="rounded-xl border-2 border-slate-300 bg-slate-50 p-4">
          <h3 className="text-xl font-black text-slate-800 flex items-center gap-3 mb-4">
            Issue History
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-white rounded-lg border-2 border-slate-200">
              <div>
                <span className="text-base font-bold text-slate-900">Euston Market - 22 Feb</span>
                <p className="text-sm text-slate-500 mt-0.5">1 issue: Floor matting not secured</p>
              </div>
              <span className="text-sm font-black px-3 py-1 rounded-full bg-amber-100 text-amber-800 border-2 border-amber-200">Resolved</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-white rounded-lg border-2 border-slate-200">
              <div>
                <span className="text-base font-bold text-slate-900">Euston Market - 25 Jan</span>
                <p className="text-sm text-slate-500 mt-0.5">2 issues: Temp checks, signage</p>
              </div>
              <span className="text-sm font-black px-3 py-1 rounded-full bg-green-100 text-green-800 border-2 border-green-200">Clear</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-white rounded-lg border-2 border-slate-200">
              <div>
                <span className="text-base font-bold text-slate-900">Kings Cross - 18 Jan</span>
                <p className="text-sm text-slate-500 mt-0.5">No issues found</p>
              </div>
              <span className="text-sm font-black px-3 py-1 rounded-full bg-green-100 text-green-800 border-2 border-green-200">Clear</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Bar */}
      <div className="fixed bottom-0 w-[390px] bg-white border-t-4 border-slate-200 p-4 pb-6 shadow-[0_-10px_20px_-10px_rgba(0,0,0,0.1)] flex gap-3">
        <Button 
          variant="outline" 
          className="flex-1 h-16 rounded-xl border-4 border-slate-300 text-slate-700 font-bold text-xl hover:bg-slate-100 active:bg-slate-200"
        >
          Save Draft
        </Button>
        <Button 
          className="flex-1 h-16 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-black text-xl shadow-lg active:transform active:scale-95 transition-all"
        >
          Submit
        </Button>
      </div>
    </div>
  );
}
