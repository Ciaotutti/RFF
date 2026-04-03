import React, { useState } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  AlertCircle,
  MessageSquare,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Image as ImageIcon
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';

import './_group.css';

// Mock Data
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
    items: [
      { id: 'ff1', label: 'Electrical extinguisher' },
      { id: 'ff2', label: 'Gas extinguisher' },
      { id: 'ff3', label: 'Oil/Fryer extinguisher+blanket' },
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
  const [currentStep, setCurrentStep] = useState(0);
  const [responses, setResponses] = useState<Record<string, ItemResponse>>(INITIAL_RESPONSES);
  const [categoryNa, setCategoryNa] = useState<Record<string, boolean>>({});

  const currentCategory = CATEGORIES[currentStep];
  const isLastStep = currentStep === CATEGORIES.length - 1;
  const isFirstStep = currentStep === 0;

  const handleStatusChange = (itemId: string, status: ResponseStatus) => {
    setResponses(prev => {
      const current = prev[itemId] || { note: '', showNote: false };
      // Auto-show note if "no" is selected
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

  const handleCategoryNaToggle = (checked: boolean) => {
    setCategoryNa(prev => ({
      ...prev,
      [currentCategory.id]: checked
    }));
  };

  const isCurrentCategoryNa = categoryNa[currentCategory.id] || false;

  const totalItems = CATEGORIES.reduce((acc, cat) => acc + cat.items.length, 0);
  const answeredItems = Object.values(responses).filter(r => r.status !== null).length;
  const progressPercent = Math.round((answeredItems / totalItems) * 100);

  return (
    <div className="flex justify-center bg-zinc-100 min-h-screen p-4 font-sans">
      <div className="w-[390px] h-[844px] bg-white rounded-[40px] shadow-2xl overflow-hidden flex flex-col relative ring-8 ring-zinc-800">
        
        {/* iOS Status Bar Mock */}
        <div className="h-12 w-full bg-white flex items-center justify-between px-6 pt-2 shrink-0 z-20">
          <span className="text-[15px] font-semibold tracking-tight text-zinc-900">9:41</span>
          <div className="flex gap-2 items-center">
            <div className="w-4 h-4 rounded-full bg-zinc-900" />
            <div className="w-4 h-4 rounded-full bg-zinc-900" />
            <div className="w-6 h-3 rounded-sm border border-zinc-400 p-[1px]">
              <div className="w-full h-full bg-zinc-900 rounded-[1px]" />
            </div>
          </div>
        </div>

        {/* App Header */}
        <div className="bg-white px-5 pb-4 border-b shrink-0 z-20">
          <div className="flex items-center gap-3 mb-4">
            <Avatar className="h-12 w-12 border-2 border-zinc-100">
              <AvatarFallback className="bg-orange-100 text-orange-700 font-bold">JK</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h1 className="text-lg font-bold text-zinc-900 leading-tight">Jamie's Kitchen</h1>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 font-medium px-2 py-0">Trading</Badge>
                <span className="text-sm text-zinc-500">Pitch 42</span>
              </div>
            </div>
          </div>

          {/* Overall Progress */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-medium text-zinc-500">
              <span>Overall Progress</span>
              <span>{progressPercent}%</span>
            </div>
            <Progress value={progressPercent} className="h-2" />
          </div>
        </div>

        {/* Main Scrollable Content */}
        <ScrollArea className="flex-1 bg-zinc-50">
          <div className="p-5 pb-32">
            
            {/* Step Indicator */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-zinc-400">Step {currentStep + 1} of {CATEGORIES.length}</span>
              </div>
            </div>

            {/* Category Header */}
            <div className="mb-6 flex items-start justify-between gap-4">
              <h2 className="text-2xl font-black text-zinc-900 leading-tight">{currentCategory.title}</h2>
            </div>

            {/* Category N/A Toggle */}
            <div className="mb-8 bg-white p-4 rounded-2xl border border-zinc-200 shadow-sm flex items-center justify-between">
              <div className="space-y-1">
                <Label htmlFor="category-na" className="text-base font-bold text-zinc-900">Mark Category N/A</Label>
                <p className="text-sm text-zinc-500">Skip all items in this section</p>
              </div>
              <Switch 
                id="category-na" 
                checked={isCurrentCategoryNa}
                onCheckedChange={handleCategoryNaToggle}
              />
            </div>

            {/* Checklist Items */}
            <div className={`space-y-6 ${isCurrentCategoryNa ? 'opacity-50 pointer-events-none' : ''}`}>
              {currentCategory.items.map((item, index) => {
                const response = responses[item.id] || { status: null, note: '', showNote: false };
                
                return (
                  <div key={item.id} className="bg-white p-5 rounded-3xl border border-zinc-200 shadow-sm">
                    <div className="mb-4">
                      <span className="text-sm font-bold text-zinc-400 mb-1 block">Item {index + 1}</span>
                      <h3 className="text-lg font-bold text-zinc-900">{item.label}</h3>
                    </div>

                    {/* Big Tap Targets */}
                    <div className="flex gap-2 h-14 mb-4">
                      <button
                        onClick={() => handleStatusChange(item.id, 'yes')}
                        className={`flex-1 rounded-2xl font-bold text-base transition-all duration-200 flex items-center justify-center gap-2
                          ${response.status === 'yes' 
                            ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20' 
                            : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200'}`}
                      >
                        <CheckCircle2 className={`w-5 h-5 ${response.status === 'yes' ? 'text-white' : 'text-zinc-400'}`} />
                        Yes
                      </button>
                      
                      <button
                        onClick={() => handleStatusChange(item.id, 'no')}
                        className={`flex-1 rounded-2xl font-bold text-base transition-all duration-200 flex items-center justify-center gap-2
                          ${response.status === 'no' 
                            ? 'bg-red-500 text-white shadow-md shadow-red-500/20' 
                            : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200'}`}
                      >
                        <XCircle className={`w-5 h-5 ${response.status === 'no' ? 'text-white' : 'text-zinc-400'}`} />
                        No
                      </button>

                      <button
                        onClick={() => handleStatusChange(item.id, 'na')}
                        className={`flex-1 rounded-2xl font-bold text-base transition-all duration-200 flex items-center justify-center gap-2
                          ${response.status === 'na' 
                            ? 'bg-zinc-800 text-white shadow-md shadow-zinc-800/20' 
                            : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200'}`}
                      >
                        <MinusCircle className={`w-5 h-5 ${response.status === 'na' ? 'text-white' : 'text-zinc-400'}`} />
                        N/A
                      </button>
                    </div>

                    {/* Progressive Disclosure Notes */}
                    {response.showNote ? (
                      <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                        <div className="relative">
                          <Textarea 
                            placeholder="Add details about the issue..."
                            className="min-h-[100px] resize-none rounded-xl border-zinc-200 bg-zinc-50 text-base p-4 focus-visible:ring-zinc-900"
                            value={response.note}
                            onChange={(e) => updateNote(item.id, e.target.value)}
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" className="h-10 rounded-xl font-semibold text-zinc-600 border-zinc-200 bg-white hover:bg-zinc-50">
                            <ImageIcon className="w-4 h-4 mr-2" />
                            Add Photo
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <button 
                        onClick={() => toggleNote(item.id)}
                        className="text-zinc-500 font-semibold text-sm flex items-center gap-2 py-2 px-1 hover:text-zinc-800 transition-colors"
                      >
                        <MessageSquare className="w-4 h-4" />
                        Add note or photo
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Step Navigation within content to ensure it's scrollable with content */}
            <div className="mt-8 flex gap-3">
               <Button 
                  variant="outline" 
                  className="h-14 flex-1 rounded-2xl border-2 border-zinc-200 text-zinc-700 font-bold text-base hover:bg-zinc-50 hover:text-zinc-900"
                  onClick={() => setCurrentStep(prev => Math.max(0, prev - 1))}
                  disabled={isFirstStep}
                >
                  <ChevronLeft className="w-5 h-5 mr-1" />
                  Back
                </Button>
                
                <Button 
                  className="h-14 flex-[2] rounded-2xl bg-zinc-900 text-white font-bold text-base hover:bg-zinc-800 shadow-lg shadow-zinc-900/20"
                  onClick={() => setCurrentStep(prev => Math.min(CATEGORIES.length - 1, prev + 1))}
                  disabled={isLastStep}
                >
                  {isLastStep ? 'Review' : 'Next Category'}
                  {!isLastStep && <ChevronRight className="w-5 h-5 ml-1" />}
                </Button>
            </div>

            {/* Previous Issues */}
            <div className="mt-6 rounded-2xl border-2 border-amber-200 bg-amber-50/60 p-4">
              <h3 className="text-base font-bold text-amber-900 flex items-center gap-2 mb-3">
                <AlertCircle className="w-5 h-5 text-amber-600" />
                Previous Issues (Last Visit)
              </h3>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <XCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
                  <div>
                    <span className="text-sm font-semibold text-zinc-900">Fridge Temp Checks</span>
                    <p className="text-xs text-zinc-600 mt-0.5">Fridge at 9C - advised to repair seal. 14 Mar</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <XCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
                  <div>
                    <span className="text-sm font-semibold text-zinc-900">Gas check sprays</span>
                    <p className="text-xs text-zinc-600 mt-0.5">No leak detection spray on site. 14 Mar</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Issue History */}
            <div className="mt-4 mb-6 rounded-2xl border border-zinc-200 bg-zinc-50/60 p-4">
              <h3 className="text-base font-bold text-zinc-700 flex items-center gap-2 mb-3">
                <MessageSquare className="w-5 h-5 text-zinc-500" />
                Issue History
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b border-zinc-100">
                  <div>
                    <span className="text-sm font-semibold text-zinc-900">Euston Market - 22 Feb</span>
                    <p className="text-xs text-zinc-500">1 issue: Floor matting not secured</p>
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Resolved</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-zinc-100">
                  <div>
                    <span className="text-sm font-semibold text-zinc-900">Euston Market - 25 Jan</span>
                    <p className="text-xs text-zinc-500">2 issues: Temp checks, signage</p>
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-800">Clear</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <div>
                    <span className="text-sm font-semibold text-zinc-900">Kings Cross - 18 Jan</span>
                    <p className="text-xs text-zinc-500">No issues found</p>
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-800">Clear</span>
                </div>
              </div>
            </div>

          </div>
        </ScrollArea>

        {/* Sticky Bottom Bar */}
        <div className="absolute bottom-0 left-0 right-0 bg-white border-t p-5 pb-8 z-30 flex gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
          <Button variant="ghost" className="h-14 flex-1 rounded-2xl font-bold text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 text-base">
            Save Draft
          </Button>
          <Button className="h-14 flex-1 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base shadow-lg shadow-emerald-600/20">
            Submit
          </Button>
        </div>

      </div>
    </div>
  );
}
