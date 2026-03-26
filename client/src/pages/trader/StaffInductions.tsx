import Layout from "@/components/Layout";
import { throwIfFetchFailed } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Info, ArrowLeft, Plus, Trash2, CheckCircle2, Clock, AlertCircle, User } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { TraderStaff, StaffInduction, MarketCategory } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";

export default function StaffInductions() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const traderId = user?.entityId;
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffEmail, setNewStaffEmail] = useState("");
  const [newStaffPhone, setNewStaffPhone] = useState("");
  const [newStaffRole, setNewStaffRole] = useState("");

  // Fetch market categories
  const { data: categories = [] } = useQuery<MarketCategory[]>({
    queryKey: ["/api/market-categories"],
  });

  // Fetch staff for this trader
  const { data: staff = [], isLoading: staffLoading } = useQuery<TraderStaff[]>({
    queryKey: [`/api/traders/${traderId}/staff`],
    enabled: !!traderId,
  });

  // Fetch inductions for this trader
  const { data: inductions = [] } = useQuery<StaffInduction[]>({
    queryKey: [`/api/traders/${traderId}/inductions`],
    enabled: !!traderId,
  });

  // Create staff mutation
  const createStaffMutation = useMutation({
    mutationFn: async (data: { name: string; email?: string; phone?: string; role?: string }) => {
      const response = await fetch(`/api/traders/${traderId}/staff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      await throwIfFetchFailed(response, "Failed to create staff");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/traders/${traderId}/staff`] });
      setIsAddDialogOpen(false);
      setNewStaffName("");
      setNewStaffEmail("");
      setNewStaffPhone("");
      setNewStaffRole("");
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteStaffMutation = useMutation({
    mutationFn: async (staffId: string) => {
      const response = await fetch(`/api/staff/${staffId}`, {
        method: "DELETE",
      });
      await throwIfFetchFailed(response, "Failed to delete staff");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/traders/${traderId}/staff`] });
      queryClient.invalidateQueries({ queryKey: [`/api/traders/${traderId}/inductions`] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateInductionMutation = useMutation({
    mutationFn: async (params: { inductionId?: string; staffId: string; categoryId: string; status: string }) => {
      const { inductionId, staffId, categoryId, status } = params;
      if (inductionId) {
        const response = await fetch(`/api/inductions/${inductionId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        });
        await throwIfFetchFailed(response, "Failed to update induction");
        return response.json();
      } else {
        const response = await fetch(`/api/inductions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ staffId, categoryId, status }),
        });
        await throwIfFetchFailed(response, "Failed to create induction");
        return response.json();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/traders/${traderId}/inductions`] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleAddStaff = () => {
    if (!traderId) {
      toast({ title: "Error", description: "Unable to identify trader account. Please try again.", variant: "destructive" });
      return;
    }
    if (!newStaffName.trim()) return;
    createStaffMutation.mutate({
      name: newStaffName,
      email: newStaffEmail || undefined,
      phone: newStaffPhone || undefined,
      role: newStaffRole || undefined,
    });
  };

  const getInductionStatus = (staffId: string, categoryId: string): StaffInduction | undefined => {
    return inductions.find(i => i.staffId === staffId && i.categoryId === categoryId);
  };

  const cycleInductionStatus = (staffId: string, categoryId: string) => {
    const current = getInductionStatus(staffId, categoryId);
    const currentStatus = current?.status || "not_started";
    
    let nextStatus: string;
    if (currentStatus === "not_started") {
      nextStatus = "in_progress";
    } else if (currentStatus === "in_progress") {
      nextStatus = "completed";
    } else {
      nextStatus = "not_started";
    }

    updateInductionMutation.mutate({
      inductionId: current?.id,
      staffId,
      categoryId,
      status: nextStatus,
    });
  };

  const getStatusIcon = (status: string | undefined) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="h-5 w-5 text-emerald-600" />;
      case "in_progress":
        return <Clock className="h-5 w-5 text-amber-500" />;
      default:
        return <AlertCircle className="h-5 w-5 text-gray-300" />;
    }
  };

  const getStatusLabel = (status: string | undefined) => {
    switch (status) {
      case "completed":
        return "Completed";
      case "in_progress":
        return "In Progress";
      default:
        return "Not Started";
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon" aria-label="Go back" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-3xl font-serif font-bold text-foreground">Staff Inductions</h1>
            <p className="text-muted-foreground mt-1">Manage site inductions for your team.</p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button disabled={!traderId} data-testid="button-add-staff">
                <Plus className="h-4 w-4 mr-2" />
                Add Staff
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Staff Member</DialogTitle>
                <DialogDescription>
                  Add a new team member to track their site inductions.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name *</Label>
                  <Input
                    id="name"
                    placeholder="Enter staff member's name"
                    value={newStaffName}
                    onChange={(e) => setNewStaffName(e.target.value)}
                    data-testid="input-staff-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter email address"
                    value={newStaffEmail}
                    onChange={(e) => setNewStaffEmail(e.target.value)}
                    data-testid="input-staff-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    placeholder="Enter phone number"
                    value={newStaffPhone}
                    onChange={(e) => setNewStaffPhone(e.target.value)}
                    data-testid="input-staff-phone"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Role</Label>
                  <Input
                    id="role"
                    placeholder="e.g., Server, Cook, Manager"
                    value={newStaffRole}
                    onChange={(e) => setNewStaffRole(e.target.value)}
                    data-testid="input-staff-role"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)} data-testid="button-cancel-add-staff">
                  Cancel
                </Button>
                <Button 
                  onClick={handleAddStaff} 
                  disabled={!traderId || !newStaffName.trim() || createStaffMutation.isPending}
                  data-testid="button-confirm-add-staff"
                >
                  {createStaffMutation.isPending ? "Adding..." : "Add Staff"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Induction Matrix</CardTitle>
                <CardDescription>Site induction status for your team members per market venue.</CardDescription>
              </div>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="max-w-xs">Click on status icons to cycle through: Not Started → In Progress → Completed</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </CardHeader>
          <CardContent>
            {staffLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading staff members...
              </div>
            ) : staff.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <User className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                <p>No staff members added yet.</p>
                <p className="text-sm mt-2">Click "Add Staff" to start tracking inductions.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Staff Member</th>
                      {categories.map((category) => (
                        <th key={category.id} className="text-center py-3 px-3 font-medium text-muted-foreground min-w-[100px]">
                          <div className="text-xs">{category.name}</div>
                        </th>
                      ))}
                      <th className="w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {staff.map((member) => (
                      <tr key={member.id} className="border-b hover:bg-muted/30" data-testid={`row-staff-${member.id}`}>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                              <User className="h-4 w-4 text-primary" />
                            </div>
                            <div>
                              <div className="font-medium" data-testid={`text-staff-name-${member.id}`}>{member.name}</div>
                              {member.role && (
                                <Badge variant="secondary" className="text-xs mt-1">{member.role}</Badge>
                              )}
                            </div>
                          </div>
                        </td>
                        {categories.map((category) => {
                          const induction = getInductionStatus(member.id, category.id);
                          return (
                            <td key={category.id} className="text-center py-3 px-3">
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      onClick={() => cycleInductionStatus(member.id, category.id)}
                                      disabled={!traderId}
                                      className="p-2 rounded-full hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                      data-testid={`button-induction-${member.id}-${category.id}`}
                                    >
                                      {getStatusIcon(induction?.status)}
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>{getStatusLabel(induction?.status)}</p>
                                    <p className="text-xs text-muted-foreground">Click to change</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </td>
                          );
                        })}
                        <td className="py-3 px-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            disabled={!traderId}
                            onClick={() => deleteStaffMutation.mutate(member.id)}
                            data-testid={`button-delete-staff-${member.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {staff.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-4 sm:gap-6 text-sm text-muted-foreground border-t pt-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Completed</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-500" />
                  <span>In Progress</span>
                </div>
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-gray-300" />
                  <span>Not Started</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
