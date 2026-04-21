import React, { useState, useEffect, useCallback, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import OrganiserLayout from "@/components/OrganiserLayout";
import { throwIfFetchFailed } from "@/lib/queryClient";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Loader2, Plus, Trash2, Grid3X3, CalendarDays, GripVertical, Pencil } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import type { MarketCategory, MarketPlannerDay, MarketPlannerSettings, PlannerCustomColumn, MarketPlannerNote } from "@shared/schema";

function pad2(n: number): string { return n < 10 ? `0${n}` : `${n}`; }

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function computeEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function substituteIfWeekend(d: Date): Date {
  const day = d.getDay();
  if (day === 0) return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  if (day === 6) return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 2);
  return d;
}

function getUkBankHolidays(year: number): Record<string, string> {
  const holidays: Record<string, string> = {};

  const newYear = new Date(year, 0, 1);
  const subNewYear = substituteIfWeekend(newYear);
  holidays[toDateStr(subNewYear)] = subNewYear.getTime() === newYear.getTime() ? "New Year's Day" : "New Year's Day (substitute)";

  const easter = computeEasterSunday(year);
  const goodFriday = new Date(year, easter.getMonth(), easter.getDate() - 2);
  const easterMonday = new Date(year, easter.getMonth(), easter.getDate() + 1);
  holidays[toDateStr(goodFriday)] = "Good Friday";
  holidays[toDateStr(easterMonday)] = "Easter Monday";

  const mayFirst = new Date(year, 4, 1);
  const earlyMay = new Date(year, 4, 1 + ((8 - mayFirst.getDay()) % 7));
  holidays[toDateStr(earlyMay)] = "Early May Bank Holiday";

  const mayLast = new Date(year, 5, 0);
  const springBank = new Date(year, 4, mayLast.getDate() - ((mayLast.getDay() + 6) % 7));
  holidays[toDateStr(springBank)] = "Spring Bank Holiday";

  const augLast = new Date(year, 8, 0);
  const summerBank = new Date(year, 7, augLast.getDate() - ((augLast.getDay() + 6) % 7));
  holidays[toDateStr(summerBank)] = "Summer Bank Holiday";

  const christmas = new Date(year, 11, 25);
  const boxing = new Date(year, 11, 26);
  const christmasDay = christmas.getDay();
  if (christmasDay === 0) {
    holidays[toDateStr(new Date(year, 11, 27))] = "Christmas Day (substitute)";
    holidays[toDateStr(new Date(year, 11, 28))] = "Boxing Day (substitute)";
  } else if (christmasDay === 6) {
    holidays[toDateStr(new Date(year, 11, 27))] = "Christmas Day (substitute)";
    holidays[toDateStr(boxing)] = "Boxing Day";
  } else if (christmasDay === 5) {
    holidays[toDateStr(christmas)] = "Christmas Day";
    holidays[toDateStr(new Date(year, 11, 28))] = "Boxing Day (substitute)";
  } else {
    holidays[toDateStr(christmas)] = "Christmas Day";
    holidays[toDateStr(boxing)] = "Boxing Day";
  }

  return holidays;
}

const bankHolidayCache: Record<number, Record<string, string>> = {};
function getBankHolidays(year: number): Record<string, string> {
  if (!bankHolidayCache[year]) {
    bankHolidayCache[year] = getUkBankHolidays(year);
  }
  return bankHolidayCache[year];
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function getMonthFromDate(dateStr: string): number {
  return parseLocalDate(dateStr).getMonth();
}

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatDayLabel(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  return `${d.getDate()} ${WEEKDAY_NAMES[d.getDay()]}`;
}

function getBankHolidayForDate(dateStr: string): string | null {
  const d = parseLocalDate(dateStr);
  const holidays = getBankHolidays(d.getFullYear());
  return holidays[dateStr] || null;
}

interface EditableCellProps {
  value: string;
  onChange: (value: string) => void;
  testId: string;
  className?: string;
}

function EditableCell({ value, onChange, testId, className = "" }: EditableCellProps) {
  const [localValue, setLocalValue] = useState(value);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newVal = e.target.value;
    setLocalValue(newVal);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onChange(newVal);
    }, 800);
  }, [onChange]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <Input
      value={localValue}
      onChange={handleChange}
      className={`h-8 text-xs border-0 bg-transparent focus-visible:ring-1 focus-visible:ring-primary rounded-none ${className}`}
      data-testid={testId}
    />
  );
}

interface DayRowProps {
  day: MarketPlannerDay;
  customColumns: PlannerCustomColumn[];
  onUpdate: (updates: Partial<MarketPlannerDay>) => void;
}

function DayRow({ day, customColumns, onUpdate }: DayRowProps) {
  const bankHoliday = getBankHolidayForDate(day.date);
  const colData = (day.customColumnData || {}) as Record<string, string>;

  const handleCustomColumnChange = useCallback((columnId: string, value: string) => {
    const newData = { ...colData, [columnId]: value };
    onUpdate({ customColumnData: newData });
  }, [colData, onUpdate]);

  const hasNotTrading = !!(day.notTrading && day.notTrading.trim());

  return (
    <tr className={`border-b ${bankHoliday ? "bg-amber-50 dark:bg-amber-950/30" : "hover:bg-muted/30"} ${hasNotTrading ? "bg-red-50/50 dark:bg-red-950/20" : ""}`} data-testid={`planner-row-${day.date}`}>
      <td className="px-2 py-1 text-xs whitespace-nowrap border-r min-w-[100px]">
        <div className="flex items-center gap-1">
          <span className="font-medium">{formatDayLabel(day.date)}</span>
          {bankHoliday && (
            <Badge variant="outline" className="text-[10px] px-1 py-0 bg-amber-100 dark:bg-amber-900 border-amber-300 dark:border-amber-700 whitespace-nowrap" data-testid={`badge-bank-holiday-${day.date}`}>
              {bankHoliday}
            </Badge>
          )}
        </div>
      </td>
      <td className="border-r p-0">
        <EditableCell value={day.externalEvents || ""} onChange={(v) => onUpdate({ externalEvents: v })} testId={`input-external-events-${day.date}`} />
      </td>
      <td className="border-r p-0">
        <EditableCell value={day.marketEvents || ""} onChange={(v) => onUpdate({ marketEvents: v })} testId={`input-market-events-${day.date}`} />
      </td>
      <td className="border-r p-0">
        <EditableCell value={day.notes1 || ""} onChange={(v) => onUpdate({ notes1: v })} testId={`input-notes1-${day.date}`} />
      </td>
      <td className="border-r p-0">
        <EditableCell value={day.notes2 || ""} onChange={(v) => onUpdate({ notes2: v })} testId={`input-notes2-${day.date}`} />
      </td>
      <td className="border-r p-0">
        <EditableCell value={day.notTrading || ""} onChange={(v) => onUpdate({ notTrading: v })} testId={`input-not-trading-${day.date}`} />
      </td>
      <td className="border-r p-0">
        <EditableCell value={day.ll1 || ""} onChange={(v) => onUpdate({ ll1: v })} testId={`input-ll1-${day.date}`} />
      </td>
      <td className="border-r p-0">
        <EditableCell value={day.ll2 || ""} onChange={(v) => onUpdate({ ll2: v })} testId={`input-ll2-${day.date}`} />
      </td>
      {customColumns.map((col) => (
        <td key={col.id} className="border-r p-0">
          <EditableCell
            value={colData[col.id] || ""}
            onChange={(v) => handleCustomColumnChange(col.id, v)}
            testId={`input-custom-${col.id}-${day.date}`}
          />
        </td>
      ))}
    </tr>
  );
}

function CalendarView({ days, customColumns }: { days: MarketPlannerDay[]; customColumns: PlannerCustomColumn[] }) {
  const daysByMonth: Record<number, MarketPlannerDay[]> = {};
  days.forEach(day => {
    const month = getMonthFromDate(day.date);
    if (!daysByMonth[month]) daysByMonth[month] = [];
    daysByMonth[month].push(day);
  });

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="calendar-view">
      {Object.entries(daysByMonth).sort(([a], [b]) => Number(a) - Number(b)).map(([month, monthDays]) => {
        const populated = monthDays.filter(day => {
          const colData = (day.customColumnData || {}) as Record<string, string>;
          const hasCustom = customColumns.some(c => colData[c.id]?.trim());
          return day.externalEvents || day.marketEvents || day.notes1 || day.notes2 || day.notTrading || day.ll1 || day.ll2 || hasCustom;
        });
        return (
          <Card key={month} data-testid={`calendar-month-${month}`}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">{MONTH_NAMES[Number(month)]}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {populated.length === 0 && (
                <div className="text-muted-foreground italic text-xs">No details</div>
              )}
              {populated.map(day => {
                const bankHoliday = getBankHolidayForDate(day.date);
                const colData = (day.customColumnData || {}) as Record<string, string>;
                const customEntries = customColumns
                  .filter(c => colData[c.id]?.trim())
                  .map(c => ({ name: c.name, value: colData[c.id] }));
                const hasNotTrading = !!(day.notTrading && day.notTrading.trim());

                return (
                  <div
                    key={day.date}
                    className={`p-2 rounded border text-xs ${bankHoliday ? "border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-700" : "border-border"} ${hasNotTrading ? "border-red-200 bg-red-50/50 dark:bg-red-950/20 dark:border-red-800" : ""}`}
                    data-testid={`calendar-day-${day.date}`}
                  >
                    <div className="font-medium flex items-center gap-1 mb-1">
                      {formatDayLabel(day.date)}
                      {bankHoliday && <Badge variant="outline" className="text-[9px] px-1 py-0 bg-amber-100 dark:bg-amber-900">{bankHoliday}</Badge>}
                    </div>
                    <div className="space-y-0.5 text-muted-foreground">
                      {day.externalEvents && <div><span className="font-medium text-foreground">External:</span> {day.externalEvents}</div>}
                      {day.marketEvents && <div><span className="font-medium text-foreground">Market:</span> {day.marketEvents}</div>}
                      {day.notes1 && <div><span className="font-medium text-foreground">Note 1:</span> {day.notes1}</div>}
                      {day.notes2 && <div><span className="font-medium text-foreground">Note 2:</span> {day.notes2}</div>}
                      {hasNotTrading && <div><span className="font-medium text-red-600">Not Trading:</span> {day.notTrading}</div>}
                      {day.ll1 && <div><span className="font-medium text-foreground">L&amp;L:</span> {day.ll1}</div>}
                      {day.ll2 && <div><span className="font-medium text-foreground">L&amp;L:</span> {day.ll2}</div>}
                      {customEntries.map(e => (
                        <div key={e.name}><span className="font-medium text-foreground">{e.name}:</span> {e.value}</div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

interface DraggableColumnHeaderProps {
  column: PlannerCustomColumn;
  index: number;
  onDragStart: (index: number) => void;
  onDragOver: (e: React.DragEvent, index: number) => void;
  onDrop: (index: number) => void;
  onRename: (col: PlannerCustomColumn) => void;
  onRemove: (col: PlannerCustomColumn) => void;
  canRemove: boolean;
}

function DraggableColumnHeader({ column, index, onDragStart, onDragOver, onDrop, onRename, onRemove, canRemove }: DraggableColumnHeaderProps) {
  return (
    <th
      className="px-1 py-2 text-left text-xs font-medium border-r min-w-[120px] cursor-grab active:cursor-grabbing select-none"
      draggable
      onDragStart={() => onDragStart(index)}
      onDragOver={(e) => onDragOver(e, index)}
      onDrop={() => onDrop(index)}
      data-testid={`column-header-${column.id}`}
    >
      <div className="flex items-center gap-0.5">
        <GripVertical className="h-3 w-3 text-muted-foreground flex-shrink-0" />
        <span className="truncate flex-1" title={column.name}>{column.name}</span>
        <Button
          variant="ghost"
          size="icon"
          className="h-5 w-5 flex-shrink-0 opacity-50 hover:opacity-100"
          onClick={(e) => { e.stopPropagation(); onRename(column); }}
          data-testid={`button-rename-column-${column.id}`}
          title="Rename column"
        >
          <Pencil className="h-2.5 w-2.5" />
        </Button>
        {canRemove && (
          <Button
            variant="ghost"
            size="icon"
            className="h-5 w-5 flex-shrink-0 opacity-50 hover:opacity-100 text-destructive"
            onClick={(e) => { e.stopPropagation(); onRemove(column); }}
            data-testid={`button-remove-column-${column.id}`}
            title="Remove column"
          >
            <Trash2 className="h-2.5 w-2.5" />
          </Button>
        )}
      </div>
    </th>
  );
}

type PlannerSettingsResponse = MarketPlannerSettings | { categoryId: string; guestColumnCount: number; customColumns: PlannerCustomColumn[] };

export default function Planner() {
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());
  const [viewMode, setViewMode] = useState<"grid" | "calendar">("grid");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [addColumnDialogOpen, setAddColumnDialogOpen] = useState(false);
  const [newColumnName, setNewColumnName] = useState("");
  const [renameDialog, setRenameDialog] = useState<PlannerCustomColumn | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [removeDialog, setRemoveDialog] = useState<PlannerCustomColumn | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: categories = [], isLoading: categoriesLoading } = useQuery<MarketCategory[]>({
    queryKey: ["/api/market-categories"],
    queryFn: async () => {
      const res = await fetch("/api/market-categories");
      await throwIfFetchFailed(res);
      return res.json();
    },
  });

  useEffect(() => {
    if (categories.length > 0 && !selectedCategory) {
      setSelectedCategory(categories[0].id);
    }
  }, [categories, selectedCategory]);

  const { data: days = [], isLoading: daysLoading } = useQuery<MarketPlannerDay[]>({
    queryKey: ["/api/planner/days", selectedCategory, selectedYear],
    queryFn: async () => {
      const res = await fetch(`/api/planner/days?categoryId=${selectedCategory}&year=${selectedYear}`);
      await throwIfFetchFailed(res);
      return res.json();
    },
    enabled: !!selectedCategory,
  });

  const { data: settings } = useQuery<PlannerSettingsResponse>({
    queryKey: ["/api/planner/settings", selectedCategory],
    queryFn: async () => {
      const res = await fetch(`/api/planner/settings/${selectedCategory}`);
      await throwIfFetchFailed(res);
      return res.json();
    },
    enabled: !!selectedCategory,
  });

  const customColumns: PlannerCustomColumn[] = (settings?.customColumns || [])
    .sort((a, b) => a.position - b.position);

  const upsertMutation = useMutation({
    mutationFn: async (data: MarketPlannerDay) => {
      const res = await fetch("/api/planner/days", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: data.categoryId,
          year: data.year,
          date: data.date,
          externalEvents: data.externalEvents,
          marketEvents: data.marketEvents,
          notes1: data.notes1,
          notes2: data.notes2,
          notTrading: data.notTrading,
          ll1: data.ll1,
          ll2: data.ll2,
          customColumnData: data.customColumnData,
        }),
      });
      await throwIfFetchFailed(res);
      return res.json();
    },
    onSuccess: (updatedDay) => {
      queryClient.setQueryData<MarketPlannerDay[]>(
        ["/api/planner/days", selectedCategory, selectedYear],
        (old) => old?.map(d => d.date === updatedDay.date ? updatedDay : d) || []
      );
    },
    onError: () => {
      toast({ title: "Save failed", description: "Could not save changes. Please try again.", variant: "destructive" });
    },
  });

  const settingsMutation = useMutation({
    mutationFn: async (cols: PlannerCustomColumn[]) => {
      const res = await fetch(`/api/planner/settings/${selectedCategory}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customColumns: cols }),
      });
      await throwIfFetchFailed(res);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/planner/settings", selectedCategory] });
    },
  });

  const { data: notes = [] } = useQuery<MarketPlannerNote[]>({
    queryKey: ["/api/planner/notes", selectedCategory, selectedYear],
    queryFn: async () => {
      const res = await fetch(`/api/planner/notes?categoryId=${selectedCategory}&year=${selectedYear}`);
      await throwIfFetchFailed(res);
      return res.json();
    },
    enabled: !!selectedCategory,
  });

  const [addNoteOpen, setAddNoteOpen] = useState(false);
  const [newNoteSubject, setNewNoteSubject] = useState("");
  const [newNoteBody, setNewNoteBody] = useState("");
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [editNoteSubject, setEditNoteSubject] = useState("");
  const [editNoteBody, setEditNoteBody] = useState("");

  const createNoteMutation = useMutation({
    mutationFn: async (data: { categoryId: string; year: number; subject: string; body: string }) => {
      const res = await fetch("/api/planner/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      await throwIfFetchFailed(res);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/planner/notes", selectedCategory, selectedYear] });
      setAddNoteOpen(false);
      setNewNoteSubject("");
      setNewNoteBody("");
    },
    onError: () => {
      toast({ title: "Failed to create note", variant: "destructive" });
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: async ({ id, subject, body }: { id: string; subject: string; body: string }) => {
      const res = await fetch(`/api/planner/notes/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, body }),
      });
      await throwIfFetchFailed(res);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/planner/notes", selectedCategory, selectedYear] });
      setEditingNote(null);
    },
    onError: () => {
      toast({ title: "Failed to update note", variant: "destructive" });
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/planner/notes/${id}`, { method: "DELETE" });
      await throwIfFetchFailed(res);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/planner/notes", selectedCategory, selectedYear] });
    },
    onError: () => {
      toast({ title: "Failed to delete note", variant: "destructive" });
    },
  });

  const handleCreateNote = useCallback(() => {
    if (!newNoteSubject.trim() || !selectedCategory) return;
    createNoteMutation.mutate({
      categoryId: selectedCategory,
      year: Number(selectedYear),
      subject: newNoteSubject.trim(),
      body: newNoteBody.trim(),
    });
  }, [newNoteSubject, newNoteBody, selectedCategory, selectedYear, createNoteMutation]);

  const handleStartEdit = useCallback((note: MarketPlannerNote) => {
    setEditingNote(note.id);
    setEditNoteSubject(note.subject);
    setEditNoteBody(note.body || "");
  }, []);

  const handleSaveEdit = useCallback(() => {
    if (!editingNote || !editNoteSubject.trim()) return;
    updateNoteMutation.mutate({
      id: editingNote,
      subject: editNoteSubject.trim(),
      body: editNoteBody.trim(),
    });
  }, [editingNote, editNoteSubject, editNoteBody, updateNoteMutation]);

  const handleDayUpdate = useCallback((day: MarketPlannerDay, updates: Partial<MarketPlannerDay>) => {
    const updatedDay = { ...day, ...updates };
    queryClient.setQueryData<MarketPlannerDay[]>(
      ["/api/planner/days", selectedCategory, selectedYear],
      (old) => old?.map(d => d.date === day.date ? updatedDay : d) || []
    );
    upsertMutation.mutate(updatedDay);
  }, [selectedCategory, selectedYear, queryClient, upsertMutation]);

  const handleAddColumn = useCallback(() => {
    if (!newColumnName.trim()) return;
    const id = `col_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const newCol: PlannerCustomColumn = {
      id,
      name: newColumnName.trim(),
      position: customColumns.length,
    };
    settingsMutation.mutate([...customColumns, newCol]);
    setNewColumnName("");
    setAddColumnDialogOpen(false);
  }, [newColumnName, customColumns, settingsMutation]);

  const handleRenameColumn = useCallback(() => {
    if (!renameDialog || !renameValue.trim()) return;
    const updated = customColumns.map(c =>
      c.id === renameDialog.id ? { ...c, name: renameValue.trim() } : c
    );
    settingsMutation.mutate(updated);
    setRenameDialog(null);
    setRenameValue("");
  }, [renameDialog, renameValue, customColumns, settingsMutation]);

  const handleRemoveColumn = useCallback(() => {
    if (!removeDialog) return;
    const hasData = days.some((d: MarketPlannerDay) => {
      const data = (d.customColumnData || {}) as Record<string, string>;
      return data[removeDialog.id]?.trim();
    });
    if (hasData) {
      toast({
        title: "Cannot remove column",
        description: `"${removeDialog.name}" still has data on some days. Clear all entries first.`,
        variant: "destructive",
      });
      setRemoveDialog(null);
      return;
    }
    const remaining = customColumns
      .filter(c => c.id !== removeDialog.id)
      .map((c, i) => ({ ...c, position: i }));
    settingsMutation.mutate(remaining);
    setRemoveDialog(null);
  }, [removeDialog, customColumns, days, settingsMutation, toast]);

  const handleDragStart = useCallback((index: number) => {
    setDragIndex(index);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, _index: number) => {
    e.preventDefault();
  }, []);

  const handleDrop = useCallback((dropIndex: number) => {
    if (dragIndex === null || dragIndex === dropIndex) return;
    const reordered = [...customColumns];
    const [moved] = reordered.splice(dragIndex, 1);
    reordered.splice(dropIndex, 0, moved);
    const updated = reordered.map((c, i) => ({ ...c, position: i }));
    settingsMutation.mutate(updated);
    setDragIndex(null);
  }, [dragIndex, customColumns, settingsMutation]);

  const daysByMonth: Record<number, MarketPlannerDay[]> = {};
  days.forEach((day: MarketPlannerDay) => {
    const month = getMonthFromDate(day.date);
    if (!daysByMonth[month]) daysByMonth[month] = [];
    daysByMonth[month].push(day);
  });

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 7 }, (_, i) => currentYear - 2 + i);
  // Date + 5 existing standard cols + 2 L&L cols + custom cols
  const totalColumns = 8 + customColumns.length;

  return (
    <OrganiserLayout>
      <div className="p-4 md:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <h1 className="text-xl font-bold" data-testid="text-planner-title">Yearly Planner</h1>
          <div className="flex items-center gap-2 flex-wrap">
            <Select value={selectedCategory} onValueChange={setSelectedCategory} data-testid="select-category">
              <SelectTrigger className="w-[200px]" data-testid="select-category-trigger">
                <SelectValue placeholder="Select market..." />
              </SelectTrigger>
              <SelectContent>
                {categories.map(cat => (
                  <SelectItem key={cat.id} value={cat.id} data-testid={`select-category-${cat.id}`}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={selectedYear} onValueChange={setSelectedYear} data-testid="select-year">
              <SelectTrigger className="w-[100px]" data-testid="select-year-trigger">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {yearOptions.map(year => (
                  <SelectItem key={year} value={year.toString()} data-testid={`select-year-${year}`}>{year}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex border rounded-md overflow-hidden">
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="rounded-none"
                data-testid="button-view-grid"
              >
                <Grid3X3 className="h-4 w-4 mr-1" /> Grid
              </Button>
              <Button
                variant={viewMode === "calendar" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("calendar")}
                className="rounded-none"
                data-testid="button-view-calendar"
              >
                <CalendarDays className="h-4 w-4 mr-1" /> Calendar
              </Button>
            </div>
          </div>
        </div>

        {(categoriesLoading || daysLoading) && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" data-testid="loader-planner" />
          </div>
        )}

        {!categoriesLoading && !daysLoading && selectedCategory && viewMode === "grid" && (
          <div className="border rounded-lg overflow-auto" data-testid="grid-view">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 border-b">
                  <th className="px-2 py-2 text-left text-xs font-medium border-r min-w-[100px]">Date</th>
                  <th className="px-2 py-2 text-left text-xs font-medium border-r min-w-[140px]">External Events</th>
                  <th className="px-2 py-2 text-left text-xs font-medium border-r min-w-[140px]">Market Events</th>
                  <th className="px-2 py-2 text-left text-xs font-medium border-r min-w-[120px]">Notes 1</th>
                  <th className="px-2 py-2 text-left text-xs font-medium border-r min-w-[120px]">Notes 2</th>
                  <th className="px-2 py-2 text-left text-xs font-medium border-r min-w-[140px]">Not Trading</th>
                  <th className="px-2 py-2 text-left text-xs font-medium border-r min-w-[100px]">L&amp;L</th>
                  <th className="px-2 py-2 text-left text-xs font-medium border-r min-w-[100px]">L&amp;L</th>
                  {customColumns.map((col, i) => (
                    <DraggableColumnHeader
                      key={col.id}
                      column={col}
                      index={i}
                      onDragStart={handleDragStart}
                      onDragOver={handleDragOver}
                      onDrop={handleDrop}
                      onRename={(c) => { setRenameDialog(c); setRenameValue(c.name); }}
                      onRemove={(c) => setRemoveDialog(c)}
                      canRemove={true}
                    />
                  ))}
                  <th className="px-1 py-2 w-[40px]">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => setAddColumnDialogOpen(true)}
                      data-testid="button-add-column"
                      title="Add custom column"
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(daysByMonth)
                  .sort(([a], [b]) => Number(a) - Number(b))
                  .map(([month, monthDays]) => (
                    <React.Fragment key={month}>
                      <tr className="bg-primary/10" data-testid={`month-header-${month}`}>
                        <td colSpan={totalColumns + 1} className="px-3 py-1.5 text-xs font-bold text-primary uppercase tracking-wide">
                          {MONTH_NAMES[Number(month)]}
                        </td>
                      </tr>
                      {monthDays.map(day => (
                        <DayRow
                          key={day.date}
                          day={day}
                          customColumns={customColumns}
                          onUpdate={(updates) => handleDayUpdate(day, updates)}
                        />
                      ))}
                    </React.Fragment>
                  ))}
              </tbody>
            </table>
          </div>
        )}

        {!categoriesLoading && !daysLoading && selectedCategory && viewMode === "calendar" && (
          <CalendarView days={days} customColumns={customColumns} />
        )}

        {!categoriesLoading && !daysLoading && selectedCategory && (
          <div className="mt-8" data-testid="notes-section">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold">General Notes</h2>
              <Button
                size="sm"
                onClick={() => setAddNoteOpen(true)}
                data-testid="button-add-note"
              >
                <Plus className="h-4 w-4 mr-1" /> Add Note
              </Button>
            </div>

            {notes.length === 0 && (
              <p className="text-sm text-muted-foreground italic" data-testid="text-no-notes">
                No notes yet. Add a note to share information with other organisers.
              </p>
            )}

            <div className="space-y-3">
              {notes.map(note => (
                <Card key={note.id} data-testid={`note-card-${note.id}`}>
                  {editingNote === note.id ? (
                    <CardContent className="pt-4 space-y-3">
                      <Input
                        value={editNoteSubject}
                        onChange={(e) => setEditNoteSubject(e.target.value)}
                        placeholder="Subject"
                        data-testid={`input-edit-note-subject-${note.id}`}
                      />
                      <Textarea
                        value={editNoteBody}
                        onChange={(e) => setEditNoteBody(e.target.value)}
                        placeholder="Note details..."
                        rows={4}
                        data-testid={`input-edit-note-body-${note.id}`}
                      />
                      <div className="flex gap-2 justify-end">
                        <Button variant="outline" size="sm" onClick={() => setEditingNote(null)} data-testid={`button-cancel-edit-note-${note.id}`}>
                          Cancel
                        </Button>
                        <Button size="sm" onClick={handleSaveEdit} disabled={!editNoteSubject.trim()} data-testid={`button-save-note-${note.id}`}>
                          Save
                        </Button>
                      </div>
                    </CardContent>
                  ) : (
                    <>
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <CardTitle className="text-sm font-semibold">{note.subject}</CardTitle>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => handleStartEdit(note)}
                              data-testid={`button-edit-note-${note.id}`}
                              title="Edit note"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive hover:text-destructive"
                              onClick={() => deleteNoteMutation.mutate(note.id)}
                              data-testid={`button-delete-note-${note.id}`}
                              title="Delete note"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        {note.body && (
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap" data-testid={`text-note-body-${note.id}`}>{note.body}</p>
                        )}
                        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                          {note.createdBy && <span data-testid={`text-note-created-by-${note.id}`}>Created by {note.createdBy}</span>}
                          {note.updatedBy && note.updatedBy !== note.createdBy && (
                            <span data-testid={`text-note-updated-by-${note.id}`}>Last edited by {note.updatedBy}</span>
                          )}
                          <span data-testid={`text-note-date-${note.id}`}>
                            {new Date(note.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                          </span>
                        </div>
                      </CardContent>
                    </>
                  )}
                </Card>
              ))}
            </div>
          </div>
        )}

        {!categoriesLoading && categories.length === 0 && (
          <div className="text-center py-20 text-muted-foreground" data-testid="text-no-categories">
            No market categories found. Create a market category first to use the planner.
          </div>
        )}
      </div>

      <Dialog open={addColumnDialogOpen} onOpenChange={setAddColumnDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Column</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Label htmlFor="new-col-name">Column Name</Label>
            <Input
              id="new-col-name"
              value={newColumnName}
              onChange={(e) => setNewColumnName(e.target.value)}
              placeholder="e.g. Guest Spots, Special Notes..."
              onKeyDown={(e) => e.key === "Enter" && handleAddColumn()}
              data-testid="input-new-column-name"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddColumnDialogOpen(false)} data-testid="button-cancel-add-column">Cancel</Button>
            <Button onClick={handleAddColumn} disabled={!newColumnName.trim()} data-testid="button-confirm-add-column">Add Column</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!renameDialog} onOpenChange={(open) => !open && setRenameDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Column</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Label htmlFor="rename-col">Column Name</Label>
            <Input
              id="rename-col"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleRenameColumn()}
              data-testid="input-rename-column"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameDialog(null)} data-testid="button-cancel-rename">Cancel</Button>
            <Button onClick={handleRenameColumn} disabled={!renameValue.trim()} data-testid="button-confirm-rename">Rename</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!removeDialog} onOpenChange={(open) => !open && setRemoveDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Column</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground py-2">
            Are you sure you want to remove the column "{removeDialog?.name}"? This can only be done if the column has no data.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRemoveDialog(null)} data-testid="button-cancel-remove">Cancel</Button>
            <Button variant="destructive" onClick={handleRemoveColumn} data-testid="button-confirm-remove">Remove</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addNoteOpen} onOpenChange={setAddNoteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Note</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label htmlFor="note-subject">Subject</Label>
              <Input
                id="note-subject"
                value={newNoteSubject}
                onChange={(e) => setNewNoteSubject(e.target.value)}
                placeholder="Note subject..."
                data-testid="input-new-note-subject"
              />
            </div>
            <div>
              <Label htmlFor="note-body">Details</Label>
              <Textarea
                id="note-body"
                value={newNoteBody}
                onChange={(e) => setNewNoteBody(e.target.value)}
                placeholder="Note details (optional)..."
                rows={4}
                data-testid="input-new-note-body"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddNoteOpen(false)} data-testid="button-cancel-add-note">Cancel</Button>
            <Button onClick={handleCreateNote} disabled={!newNoteSubject.trim()} data-testid="button-confirm-add-note">Add Note</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </OrganiserLayout>
  );
}
