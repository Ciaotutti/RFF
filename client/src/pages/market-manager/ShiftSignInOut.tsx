import { useState, useMemo, useEffect } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { submitOfflineFirst } from "@/lib/offline/submit";
import { newTempId } from "@/lib/offline/outbox";
import {
  LogIn,
  LogOut,
  UserPlus,
  Clock,
  Shield,
  User,
  Loader2,
  CheckCircle2,
  XCircle,
  Timer,
  Pencil,
  Check,
  X,
  Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format, parseISO, eachDayOfInterval, isSameDay } from "date-fns";
import type { ShiftSignIn, Market } from "@shared/schema";

const ROLE_OPTIONS = [
  "Market Manager",
  "Security Guard",
  "Site Supervisor",
  "Event Coordinator",
  "First Aider",
  "Cleaner",
  "Other",
];

function getCurrentTime() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function calculateHoursWorked(signInTime: string, signOutTime: string | null): string | null {
  if (!signOutTime) return null;
  const [inH, inM] = signInTime.split(":").map(Number);
  const [outH, outM] = signOutTime.split(":").map(Number);
  let inMinutes = inH * 60 + inM;
  let outMinutes = outH * 60 + outM;
  if (outMinutes < inMinutes) {
    outMinutes += 24 * 60;
  }
  const diffMinutes = outMinutes - inMinutes;
  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

function formatTimestamp(dateStr: string | Date | null): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ShiftSignInOutPage() {
  const { marketId } = useParams<{ marketId: string }>();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const [showAddForm, setShowAddForm] = useState(false);
  const [newPersonName, setNewPersonName] = useState("");
  const [newPersonRole, setNewPersonRole] = useState("");
  const [customRole, setCustomRole] = useState("");
  const [newPersonSignInTime, setNewPersonSignInTime] = useState(getCurrentTime());

  const [selfSignInTime, setSelfSignInTime] = useState(getCurrentTime());
  const [selfLateNotes, setSelfLateNotes] = useState("");
  const [signOutTimes, setSignOutTimes] = useState<Record<string, string>>({});
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const [editingNameValue, setEditingNameValue] = useState("");

  const [selectedDay, setSelectedDay] = useState<string>("");
  const [selectedDayInitialized, setSelectedDayInitialized] = useState(false);

  const { data: market } = useQuery<Market>({
    queryKey: [`/api/markets/${marketId}`],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}`);
      if (!res.ok) throw new Error("Failed to fetch market");
      return res.json();
    },
  });

  useEffect(() => {
    if (market?.date && !selectedDayInitialized) {
      const today = new Date().toISOString().split("T")[0];
      const startDate = market.date;
      const endDate = market.endDate || market.date;
      if (today >= startDate && today <= endDate) {
        setSelectedDay(today);
      } else {
        setSelectedDay(startDate);
      }
      setSelectedDayInitialized(true);
    }
  }, [market, selectedDayInitialized]);

  const marketDays = useMemo(() => {
    if (!market?.date) return [];
    const startDate = parseISO(market.date);
    const endDate = market.endDate ? parseISO(market.endDate) : startDate;
    if (isSameDay(startDate, endDate)) return [];
    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [market]);

  const isMultiDay = marketDays.length > 1;

  const isCurrentDay = useMemo(() => {
    if (!selectedDay) return false;
    const today = new Date().toISOString().split("T")[0];
    return selectedDay === today;
  }, [selectedDay]);

  const queryUrl = isMultiDay && selectedDay
    ? `/api/markets/${marketId}/shift-sign-ins?date=${selectedDay}`
    : `/api/markets/${marketId}/shift-sign-ins`;

  const { data: signIns = [], isLoading } = useQuery<ShiftSignIn[]>({
    queryKey: [`/api/markets/${marketId}/shift-sign-ins`, selectedDay],
    queryFn: async () => {
      const res = await fetch(queryUrl);
      if (!res.ok) throw new Error("Failed to fetch shift sign-ins");
      return res.json();
    },
    enabled: !!marketId && selectedDayInitialized && (!!selectedDay || !isMultiDay),
  });

  const currentlySignedIn = signIns.filter((s) => !s.signOutTime);
  const signedOut = signIns.filter((s) => s.signOutTime);

  const isCurrentUserSignedIn = currentlySignedIn.some(
    (s) => s.personName === user?.name && s.role === "Market Manager"
  );

  const totalHoursAll = signedOut.reduce((acc, entry) => {
    if (!entry.signOutTime) return acc;
    const [inH, inM] = entry.signInTime.split(":").map(Number);
    const [outH, outM] = entry.signOutTime.split(":").map(Number);
    let inMinutes = inH * 60 + inM;
    let outMinutes = outH * 60 + outM;
    if (outMinutes < inMinutes) outMinutes += 24 * 60;
    return acc + (outMinutes - inMinutes);
  }, 0);

  const totalHoursStr = totalHoursAll > 0
    ? `${Math.floor(totalHoursAll / 60)}h ${totalHoursAll % 60}m`
    : "0h";

  const isReadOnly = isMultiDay && !isCurrentDay && !!selectedDay;

  useEffect(() => {
    if (isReadOnly && showAddForm) {
      setShowAddForm(false);
    }
  }, [isReadOnly]);

  const signInMutation = useMutation({
    mutationFn: async (data: { personName: string; role: string; signInTime: string; lateNotes?: string }) => {
      const tempId = newTempId("shift");
      const optimistic: ShiftSignIn = {
        id: tempId,
        marketId: marketId!,
        personName: data.personName,
        role: data.role,
        signInTime: data.signInTime,
        signOutTime: null,
        signedInBy: user?.name || "Unknown",
        signedOutBy: null,
        signInDate: (isMultiDay && selectedDay) ? selectedDay : (new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" })),
        lateNotes: data.lateNotes ?? null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as ShiftSignIn;
      queryClient.setQueryData<ShiftSignIn[]>(
        [`/api/markets/${marketId}/shift-sign-ins`, selectedDay],
        (prev = []) => [...prev, optimistic],
      );
      const result = await submitOfflineFirst({
        kind: "shift:sign-in",
        url: `/api/markets/${marketId}/shift-sign-ins`,
        method: "POST",
        marketId,
        jsonBody: {
          personName: data.personName,
          role: data.role,
          signInTime: data.signInTime,
          signedInBy: user?.name || "Unknown",
          ...(isMultiDay && selectedDay ? { signInDate: selectedDay } : {}),
          ...(data.lateNotes ? { lateNotes: data.lateNotes } : {}),
        },
        description: `Sign in ${data.personName} (${data.role})`,
        tempId,
      });
      if (!result.ok) throw new Error(result.error || "Failed to sign in");
      // If we got a real response, swap the temp entity for the saved one.
      if (result.data && typeof result.data === "object" && "id" in (result.data as Record<string, unknown>)) {
        const saved = result.data as ShiftSignIn;
        queryClient.setQueryData<ShiftSignIn[]>(
          [`/api/markets/${marketId}/shift-sign-ins`, selectedDay],
          (prev = []) => prev.map((s) => s.id === tempId ? saved : s),
        );
      }
      return result.data ?? optimistic;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/markets/${marketId}/shift-sign-ins`] });
      setSelfLateNotes("");
      toast({ title: "Signed in successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to sign in", description: error.message, variant: "destructive" });
    },
  });

  const signOutMutation = useMutation({
    mutationFn: async (data: { signInId: string; signOutTime: string }) => {
      const result = await submitOfflineFirst({
        kind: "shift:sign-out",
        url: `/api/markets/${marketId}/shift-sign-ins/${data.signInId}/sign-out`,
        method: "PATCH",
        marketId,
        jsonBody: { signOutTime: data.signOutTime },
        description: `Sign out shift`,
      });
      if (!result.ok) throw new Error(result.error || "Failed to sign out");
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/markets/${marketId}/shift-sign-ins`] });
      toast({ title: "Signed out successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to sign out", description: error.message, variant: "destructive" });
    },
  });

  const updateNameMutation = useMutation({
    mutationFn: async (data: { signInId: string; personName: string }) => {
      const res = await apiRequest("PATCH", `/api/markets/${marketId}/shift-sign-ins/${data.signInId}/name`, {
        personName: data.personName,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/markets/${marketId}/shift-sign-ins`] });
      setEditingNameId(null);
      setEditingNameValue("");
      toast({ title: "Name updated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update name", description: error.message, variant: "destructive" });
    },
  });

  const isTimeInPast = (time: string): boolean => {
    const [h, m] = time.split(":").map(Number);
    if (isNaN(h) || isNaN(m)) return false;
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    return h * 60 + m < nowMinutes;
  };

  const isAfterMarketStart = useMemo(() => {
    if (!market?.startTime) return false;
    const now = new Date();
    const [startH, startM] = market.startTime.split(":").map(Number);
    if (isNaN(startH) || isNaN(startM)) return false;
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    return nowMinutes > startH * 60 + startM;
  }, [market?.startTime]);

  const handleSelfSignIn = () => {
    if (!user?.name) return;
    if (!selfSignInTime) {
      toast({ title: "Please enter a sign-in time", variant: "destructive" });
      return;
    }
    if (isTimeInPast(selfSignInTime)) {
      toast({ title: "Sign-in time cannot be in the past", variant: "destructive" });
      return;
    }
    signInMutation.mutate({
      personName: user.name,
      role: "Market Manager",
      signInTime: selfSignInTime,
      ...(selfLateNotes.trim() ? { lateNotes: selfLateNotes.trim() } : {}),
    });
  };

  const handleSelfSignOut = () => {
    const myEntry = currentlySignedIn.find(
      (s) => s.personName === user?.name && s.role === "Market Manager"
    );
    if (myEntry) {
      const outTime = signOutTimes[myEntry.id] || getCurrentTime();
      if (!outTime) {
        toast({ title: "Please enter a sign-out time", variant: "destructive" });
        return;
      }
      signOutMutation.mutate({ signInId: myEntry.id, signOutTime: outTime });
    }
  };

  const handleAddPerson = () => {
    const role = newPersonRole === "Other" ? customRole : newPersonRole;
    if (!newPersonName.trim() || !role.trim()) {
      toast({ title: "Please enter both a name and role", variant: "destructive" });
      return;
    }
    if (!newPersonSignInTime) {
      toast({ title: "Please enter a sign-in time", variant: "destructive" });
      return;
    }
    signInMutation.mutate(
      { personName: newPersonName.trim(), role: role.trim(), signInTime: newPersonSignInTime },
      {
        onSuccess: () => {
          setNewPersonName("");
          setNewPersonRole("");
          setCustomRole("");
          setNewPersonSignInTime(getCurrentTime());
          setShowAddForm(false);
        },
      }
    );
  };

  const handleSignOut = (entryId: string) => {
    const outTime = signOutTimes[entryId] || getCurrentTime();
    if (!outTime) {
      toast({ title: "Please enter a sign-out time", variant: "destructive" });
      return;
    }
    signOutMutation.mutate({ signInId: entryId, signOutTime: outTime });
  };

  const getSignOutTime = (entryId: string) => {
    if (signOutTimes[entryId] !== undefined) return signOutTimes[entryId];
    return getCurrentTime();
  };

  const handleStartEditName = (entry: ShiftSignIn) => {
    setEditingNameId(entry.id);
    setEditingNameValue(entry.personName);
  };

  const handleSaveEditName = () => {
    if (!editingNameId || !editingNameValue.trim()) return;
    updateNameMutation.mutate({ signInId: editingNameId, personName: editingNameValue.trim() });
  };

  const handleCancelEditName = () => {
    setEditingNameId(null);
    setEditingNameValue("");
  };

  const getRoleIcon = (role: string) => {
    if (role.toLowerCase().includes("security")) return Shield;
    return User;
  };

  if (isLoading) {
    return (
      <MarketManagerLayout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </MarketManagerLayout>
    );
  }

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4 mb-6">
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Shift Sign In/Out</h1>
          <p className="text-muted-foreground mt-1">
            Manage who is on shift for this market day
          </p>
        </div>

        {isMultiDay && (
          <div className="flex gap-2 overflow-x-auto pb-1" data-testid="day-selector">
            {marketDays.map((day, idx) => {
              const dayStr = format(day, "yyyy-MM-dd");
              const isSelected = selectedDay === dayStr;
              return (
                <button
                  key={dayStr}
                  onClick={() => setSelectedDay(dayStr)}
                  className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-colors border ${
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-muted-foreground border-border hover:bg-accent"
                  }`}
                  data-testid={`button-day-${idx + 1}`}
                >
                  <div>Day {idx + 1}</div>
                  <div className="text-xs opacity-80">{format(day, "EEE d MMM")}</div>
                </button>
              );
            })}
          </div>
        )}

        {isReadOnly && (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 border border-amber-200" data-testid="banner-readonly">
            <Eye className="h-5 w-5 text-amber-600 shrink-0" />
            <p className="text-sm text-amber-700 font-medium">
              You are viewing {selectedDay < new Date().toISOString().split("T")[0] ? "a past" : "an upcoming"} day — sign-in and sign-out actions are disabled
            </p>
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Your Shift
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isCurrentUserSignedIn ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium" data-testid="text-current-user">{user?.name || "Unknown"}</p>
                    <p className="text-sm text-muted-foreground">Market Manager — Signed in at {currentlySignedIn.find(s => s.personName === user?.name && s.role === "Market Manager")?.signInTime}</p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  <div className="flex items-center gap-2">
                    <label className="text-sm font-medium text-muted-foreground whitespace-nowrap">Sign-out time:</label>
                    <Input
                      type="time"
                      className="w-32"
                      value={getSignOutTime(currentlySignedIn.find(s => s.personName === user?.name && s.role === "Market Manager")?.id || "")}
                      onChange={(e) => {
                        const id = currentlySignedIn.find(s => s.personName === user?.name && s.role === "Market Manager")?.id;
                        if (id) setSignOutTimes({ ...signOutTimes, [id]: e.target.value });
                      }}
                      data-testid="input-self-sign-out-time"
                    />
                  </div>
                  <Button
                    variant="destructive"
                    onClick={handleSelfSignOut}
                    disabled={signOutMutation.isPending || isReadOnly}
                    data-testid="button-self-sign-out"
                  >
                    {signOutMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <LogOut className="h-4 w-4 mr-2" />
                    )}
                    Sign Out
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <p className="font-medium" data-testid="text-current-user">{user?.name || "Unknown"}</p>
                  <p className="text-sm text-muted-foreground">Market Manager</p>
                </div>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  <div className="flex items-center gap-2">
                    <label className="text-sm font-medium text-muted-foreground whitespace-nowrap">Sign-in time:</label>
                    <Input
                      type="time"
                      className="w-32"
                      min={getCurrentTime()}
                      value={selfSignInTime}
                      onChange={(e) => setSelfSignInTime(e.target.value)}
                      data-testid="input-self-sign-in-time"
                    />
                  </div>
                  <Button
                    onClick={handleSelfSignIn}
                    disabled={signInMutation.isPending || isReadOnly || isTimeInPast(selfSignInTime)}
                    data-testid="button-self-sign-in"
                  >
                    {signInMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <LogIn className="h-4 w-4 mr-2" />
                    )}
                    Sign In
                  </Button>
                </div>
                {isTimeInPast(selfSignInTime) && (
                  <p className="text-sm text-red-600 font-medium" data-testid="text-past-time-error">
                    Sign-in time cannot be in the past. Please select the current time or later.
                  </p>
                )}
                {isAfterMarketStart && (
                  <div className="space-y-1.5" data-testid="form-late-notes">
                    <label className="text-sm font-medium text-amber-700 dark:text-amber-400">
                      Late arrival notes
                    </label>
                    <Textarea
                      placeholder="Please explain why you're arriving after the market's scheduled start time..."
                      value={selfLateNotes}
                      onChange={(e) => setSelfLateNotes(e.target.value)}
                      className="resize-none"
                      rows={3}
                      data-testid="input-late-notes"
                    />
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Currently On Shift ({currentlySignedIn.length})
            </CardTitle>
            <Button
              size="sm"
              onClick={() => {
                setShowAddForm(!showAddForm);
                setNewPersonSignInTime(getCurrentTime());
              }}
              disabled={isReadOnly}
              data-testid="button-add-person"
            >
              <UserPlus className="h-4 w-4 mr-2" />
              Add Person
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {showAddForm && (
              <div className="border rounded-lg p-4 bg-muted/30 space-y-3" data-testid="form-add-person">
                <h4 className="font-medium text-sm">Add Person to Shift</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    placeholder="Person's name"
                    value={newPersonName}
                    onChange={(e) => setNewPersonName(e.target.value)}
                    data-testid="input-person-name"
                  />
                  <Select value={newPersonRole} onValueChange={setNewPersonRole}>
                    <SelectTrigger data-testid="select-person-role">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLE_OPTIONS.map((role) => (
                        <SelectItem key={role} value={role}>
                          {role}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="flex items-center gap-2">
                    <label className="text-sm font-medium text-muted-foreground whitespace-nowrap">Time:</label>
                    <Input
                      type="time"
                      value={newPersonSignInTime}
                      onChange={(e) => setNewPersonSignInTime(e.target.value)}
                      data-testid="input-person-sign-in-time"
                    />
                  </div>
                </div>
                {newPersonRole === "Other" && (
                  <Input
                    placeholder="Enter custom role"
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    data-testid="input-custom-role"
                  />
                )}
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={handleAddPerson}
                    disabled={signInMutation.isPending || isReadOnly}
                    data-testid="button-confirm-add"
                  >
                    {signInMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <LogIn className="h-4 w-4 mr-2" />
                    )}
                    Sign In
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setShowAddForm(false);
                      setNewPersonName("");
                      setNewPersonRole("");
                      setCustomRole("");
                    }}
                    data-testid="button-cancel-add"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {currentlySignedIn.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No one is currently signed in
              </p>
            ) : (
              <div className="space-y-2">
                {currentlySignedIn.map((entry) => {
                  const RoleIcon = getRoleIcon(entry.role);
                  return (
                    <div
                      key={entry.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg border bg-green-50 dark:bg-green-950/20"
                      data-testid={`shift-entry-${entry.id}`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="h-9 w-9 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center shrink-0">
                          <RoleIcon className="h-4 w-4 text-green-700 dark:text-green-300" />
                        </div>
                        <div className="min-w-0">
                          {editingNameId === entry.id ? (
                            <div className="flex items-center gap-1.5 mb-1">
                              <Input
                                value={editingNameValue}
                                onChange={(e) => setEditingNameValue(e.target.value)}
                                className="h-7 text-sm w-40"
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") handleSaveEditName();
                                  if (e.key === "Escape") handleCancelEditName();
                                }}
                                data-testid={`input-edit-name-${entry.id}`}
                              />
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7 text-green-600 hover:text-green-700"
                                onClick={handleSaveEditName}
                                disabled={updateNameMutation.isPending}
                                data-testid={`button-save-name-${entry.id}`}
                              >
                                {updateNameMutation.isPending ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Check className="h-3.5 w-3.5" />
                                )}
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                                onClick={handleCancelEditName}
                                data-testid={`button-cancel-name-${entry.id}`}
                              >
                                <X className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <p className="font-medium text-sm" data-testid={`text-name-${entry.id}`}>{entry.personName}</p>
                              <button
                                onClick={() => handleStartEditName(entry)}
                                className="text-muted-foreground hover:text-foreground transition-colors p-0.5 rounded"
                                data-testid={`button-edit-name-${entry.id}`}
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="secondary" className="text-xs">
                              {entry.role}
                            </Badge>
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              In: {entry.signInTime}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              Recorded: {formatTimestamp(entry.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2">
                        <Input
                          type="time"
                          className="w-28 h-8 text-sm"
                          value={getSignOutTime(entry.id)}
                          onChange={(e) => setSignOutTimes({ ...signOutTimes, [entry.id]: e.target.value })}
                          data-testid={`input-sign-out-time-${entry.id}`}
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => handleSignOut(entry.id)}
                          disabled={signOutMutation.isPending || isReadOnly}
                          data-testid={`button-sign-out-${entry.id}`}
                        >
                          <LogOut className="h-4 w-4 mr-1" />
                          Sign Out
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {signedOut.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between w-full">
                <CardTitle className="flex items-center gap-2">
                  <XCircle className="h-5 w-5 text-muted-foreground" />
                  Completed Shifts ({signedOut.length})
                </CardTitle>
                <div className="flex items-center gap-2 bg-primary/10 px-3 py-1.5 rounded-lg">
                  <Timer className="h-4 w-4 text-primary" />
                  <span className="text-sm font-semibold text-primary" data-testid="text-total-hours">Total: {totalHoursStr}</span>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {signedOut.map((entry) => {
                  const RoleIcon = getRoleIcon(entry.role);
                  const hoursWorked = calculateHoursWorked(entry.signInTime, entry.signOutTime);
                  return (
                    <div
                      key={entry.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg border bg-muted/30"
                      data-testid={`shift-history-${entry.id}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center shrink-0">
                          <RoleIcon className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">{entry.personName}</p>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline" className="text-xs">
                              {entry.role}
                            </Badge>
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {entry.signInTime} — {entry.signOutTime}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              Recorded: {formatTimestamp(entry.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-12 sm:ml-0 shrink-0">
                        {hoursWorked && (
                          <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-0">
                            <Timer className="h-3 w-3 mr-1" />
                            {hoursWorked}
                          </Badge>
                        )}
                        <Badge variant="outline" className="text-muted-foreground">
                          Completed
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </MarketManagerLayout>
  );
}
