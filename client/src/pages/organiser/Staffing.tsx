import OrganiserLayout from "@/components/OrganiserLayout";
import { throwIfFetchFailed } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  UserPlus, Copy, Search, Trash2, Eye, Users, Shield, 
  CheckCircle2, Clock, Mail, Phone, MapPin, UserCheck, Store, Send
} from "lucide-react";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import type { StaffMember } from "@shared/schema";

export default function Staffing() {
  const [searchQuery, setSearchQuery] = useState("");
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [newStaff, setNewStaff] = useState({ 
    name: "", email: "", phone: "", 
    role: "market_manager" as string,
    canApproveDocuments: false,
    canManageWaitlist: false,
    canManageMarkets: false,
  });
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: staffMembers = [], isLoading } = useQuery<StaffMember[]>({
    queryKey: ["/api/staff-members"],
    queryFn: async () => {
      const res = await fetch("/api/staff-members");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: { name: string; email: string; phone: string; role: string; canApproveDocuments: boolean; canManageWaitlist: boolean; canManageMarkets: boolean }) => {
      const res = await fetch("/api/staff-members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      await throwIfFetchFailed(res, "Failed to create staff member");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff-members"] });
      setInviteDialogOpen(false);
      setNewStaff({ name: "", email: "", phone: "", role: "market_manager", canApproveDocuments: false, canManageWaitlist: false, canManageMarkets: false });
      toast({ title: "Staff member invited", description: "An invite link has been generated." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<StaffMember> }) => {
      const res = await fetch(`/api/staff-members/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      await throwIfFetchFailed(res, "Failed to update staff member");
      return res.json();
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff-members"] });
      setSelectedStaff(updated);
      toast({ title: "Updated", description: "Staff member details updated." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/staff-members/${id}`, { method: "DELETE" });
      await throwIfFetchFailed(res, "Failed to delete staff member");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff-members"] });
      setViewDialogOpen(false);
      setSelectedStaff(null);
      toast({ title: "Removed", description: "Staff member has been removed." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const resendInviteMutation = useMutation({
    mutationFn: async (staffId: string) => {
      const res = await fetch(`/api/staff-members/${staffId}/resend-invite`, {
        method: "POST",
      });
      await throwIfFetchFailed(res, "Failed to resend invite");
      return res.json();
    },
    onSuccess: async (data) => {
      if (data.emailSent === false) {
        toast({
          title: "Invite regenerated",
          description: "The invite token was regenerated but the email could not be sent.",
          variant: "destructive",
        });
      } else {
        toast({ title: "Invite resent", description: "A fresh invite email has been sent." });
      }
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const copyLinkMutation = useMutation({
    mutationFn: async (staffId: string) => {
      const res = await fetch(`/api/staff-members/${staffId}/invite-link`, {
        method: "POST",
      });
      await throwIfFetchFailed(res, "Failed to get invite link");
      return res.json();
    },
    onSuccess: async (data) => {
      if (data.inviteToken) {
        const link = `${window.location.origin}/staff-invite/${data.inviteToken}`;
        try {
          await navigator.clipboard.writeText(link);
          toast({ title: "Link copied", description: "The invite link has been copied to your clipboard." });
        } catch {
          toast({
            title: "Invite link ready",
            description: "Copy the invite link below and share it with the staff member directly.",
            action: (
              <ToastAction altText="Copy Link" onClick={() => navigator.clipboard.writeText(link)}>Copy Link</ToastAction>
            ),
          });
        }
      }
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const filteredStaff = staffMembers.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const organisers = staffMembers.filter(s => s.role === "organiser");
  const marketManagers = staffMembers.filter(s => s.role === "market_manager");
  const pendingInvites = staffMembers.filter(s => s.inviteStatus === "pending");

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4">
            <h1 className="text-2xl font-bold tracking-tight" data-testid="text-staffing-title">Staffing</h1>
            <p className="text-muted-foreground">Manage your team members, assign roles and permissions</p>
          </div>
          <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-invite-staff">
                <UserPlus className="h-4 w-4 mr-2" />
                Invite Staff Member
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Invite New Staff Member</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="staff-name">Full Name</Label>
                  <Input
                    id="staff-name"
                    placeholder="Enter full name"
                    value={newStaff.name}
                    onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
                    data-testid="input-staff-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="staff-email">Email</Label>
                  <Input
                    id="staff-email"
                    type="email"
                    placeholder="Enter email address"
                    value={newStaff.email}
                    onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                    data-testid="input-staff-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="staff-phone">Phone</Label>
                  <Input
                    id="staff-phone"
                    type="tel"
                    placeholder="Enter phone number"
                    value={newStaff.phone}
                    onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value })}
                    data-testid="input-staff-phone"
                  />
                </div>

                <div className="border-t pt-4 mt-2 space-y-4">
                  <div className="space-y-2">
                    <Label>Role</Label>
                    <Select
                      value={newStaff.role}
                      onValueChange={(value) => setNewStaff({ ...newStaff, role: value })}
                    >
                      <SelectTrigger data-testid="select-new-staff-role">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="organiser">Organiser</SelectItem>
                        <SelectItem value="market_manager">Market Manager</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {newStaff.role === "organiser" && (
                    <div className="space-y-3">
                      <p className="text-sm text-muted-foreground">Organiser Responsibilities</p>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="new-perm-docs" className="text-sm font-normal cursor-pointer">
                          Approve / Reject Documents
                        </Label>
                        <Switch
                          id="new-perm-docs"
                          checked={newStaff.canApproveDocuments}
                          onCheckedChange={(checked) => setNewStaff({ ...newStaff, canApproveDocuments: checked })}
                          data-testid="switch-new-approve-documents"
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="new-perm-waitlist" className="text-sm font-normal cursor-pointer">
                          Approve / Reject Waitlist
                        </Label>
                        <Switch
                          id="new-perm-waitlist"
                          checked={newStaff.canManageWaitlist}
                          onCheckedChange={(checked) => setNewStaff({ ...newStaff, canManageWaitlist: checked })}
                          data-testid="switch-new-manage-waitlist"
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="new-perm-markets" className="text-sm font-normal cursor-pointer">
                          Create & Cancel Markets
                        </Label>
                        <Switch
                          id="new-perm-markets"
                          checked={newStaff.canManageMarkets}
                          onCheckedChange={(checked) => setNewStaff({ ...newStaff, canManageMarkets: checked })}
                          data-testid="switch-new-manage-markets"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setInviteDialogOpen(false)}
                  data-testid="button-cancel-invite"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => createMutation.mutate(newStaff)}
                  disabled={!newStaff.name || !newStaff.email || createMutation.isPending}
                  data-testid="button-send-invite"
                >
                  {createMutation.isPending ? "Sending..." : "Send Invite"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-4 gap-2">
          <div className="flex items-center gap-2 bg-muted/50 rounded-lg px-3 py-2 border">
            <div className="h-8 w-8 rounded-md bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <p className="text-lg font-bold leading-tight" data-testid="text-total-staff">{staffMembers.length}</p>
              <p className="text-xs text-muted-foreground">Total Staff</p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-muted/50 rounded-lg px-3 py-2 border">
            <div className="h-8 w-8 rounded-md bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <p className="text-lg font-bold leading-tight" data-testid="text-organiser-count">{organisers.length}</p>
              <p className="text-xs text-muted-foreground">Organisers</p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-muted/50 rounded-lg px-3 py-2 border">
            <div className="h-8 w-8 rounded-md bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
              <Store className="h-4 w-4" />
            </div>
            <div>
              <p className="text-lg font-bold leading-tight" data-testid="text-market-manager-count">{marketManagers.length}</p>
              <p className="text-xs text-muted-foreground">Market Managers</p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-muted/50 rounded-lg px-3 py-2 border">
            <div className="h-8 w-8 rounded-md bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-lg font-bold leading-tight" data-testid="text-pending-count">{pendingInvites.length}</p>
              <p className="text-xs text-muted-foreground">Pending</p>
            </div>
          </div>
        </div>

        <Card className="border-l-4 border-primary/20">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <CardTitle>Team Members</CardTitle>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search staff..."
                  className="pl-9"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  data-testid="input-search-staff"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : filteredStaff.length === 0 ? (
              <div className="text-center py-12">
                <Users className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
                <h3 className="font-medium text-lg mb-1">No staff members yet</h3>
                <p className="text-muted-foreground text-sm">
                  Invite your first team member to get started.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredStaff.map((staff) => (
                  <div
                    key={staff.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg border hover:bg-muted/30 transition-colors"
                    data-testid={`card-staff-${staff.id}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                        {staff.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{staff.name}</p>
                          <Badge variant={staff.inviteStatus === "accepted" ? "default" : "secondary"}>
                            {staff.inviteStatus === "accepted" ? (
                              <><CheckCircle2 className="h-3 w-3 mr-1" /> Active</>
                            ) : (
                              <><Clock className="h-3 w-3 mr-1" /> Pending</>
                            )}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground mt-0.5">
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" /> {staff.email}
                          </span>
                          {staff.phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3" /> {staff.phone}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="capitalize">
                        {staff.role === "market_manager" ? "Market Manager" : "Organiser"}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => copyLinkMutation.mutate(staff.id)}
                        title="Copy invite link"
                        data-testid={`button-copy-link-${staff.id}`}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => resendInviteMutation.mutate(staff.id)}
                        title="Resend invite email"
                        data-testid={`button-resend-invite-${staff.id}`}
                      >
                        <Send className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => { setSelectedStaff(staff); setViewDialogOpen(true); }}
                        data-testid={`button-view-staff-${staff.id}`}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Staff Member Profile</DialogTitle>
          </DialogHeader>
          {selectedStaff && (
            <div className="space-y-6 py-2">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
                  {selectedStaff.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
                </div>
                <div>
                  <h3 className="font-semibold text-lg">{selectedStaff.name}</h3>
                  <div className="flex items-center gap-2">
                    <Badge variant={selectedStaff.inviteStatus === "accepted" ? "default" : "secondary"}>
                      {selectedStaff.inviteStatus === "accepted" ? "Active" : "Pending Invite"}
                    </Badge>
                    {selectedStaff.profileCompleted && (
                      <Badge variant="outline"><UserCheck className="h-3 w-3 mr-1" /> Profile Complete</Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid gap-3">
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span>{selectedStaff.email}</span>
                </div>
                {selectedStaff.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span>{selectedStaff.phone}</span>
                  </div>
                )}
                {selectedStaff.address && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span>{selectedStaff.address}</span>
                  </div>
                )}
              </div>

              {(selectedStaff.nextOfKinName || selectedStaff.nextOfKinPhone) && (
                <div className="border-t pt-4">
                  <h4 className="font-medium text-sm mb-2">Next of Kin</h4>
                  <div className="grid gap-1 text-sm text-muted-foreground">
                    {selectedStaff.nextOfKinName && <p>{selectedStaff.nextOfKinName} ({selectedStaff.nextOfKinRelation || "Not specified"})</p>}
                    {selectedStaff.nextOfKinPhone && <p>{selectedStaff.nextOfKinPhone}</p>}
                  </div>
                </div>
              )}

              <div className="border-t pt-4 space-y-4">
                <h4 className="font-medium text-sm">Role & Permissions</h4>
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select
                    value={selectedStaff.role}
                    onValueChange={(value) => {
                      updateMutation.mutate({
                        id: selectedStaff.id,
                        data: { role: value },
                      });
                    }}
                  >
                    <SelectTrigger data-testid="select-staff-role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="organiser">Organiser</SelectItem>
                      <SelectItem value="market_manager">Market Manager</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {selectedStaff.role === "organiser" && (
                  <div className="space-y-3 pt-2">
                    <p className="text-sm text-muted-foreground">Organiser Responsibilities</p>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="perm-docs" className="text-sm font-normal cursor-pointer">
                        Approve / Reject Documents
                      </Label>
                      <Switch
                        id="perm-docs"
                        checked={selectedStaff.canApproveDocuments}
                        onCheckedChange={(checked) => {
                          updateMutation.mutate({
                            id: selectedStaff.id,
                            data: { canApproveDocuments: checked },
                          });
                        }}
                        data-testid="switch-approve-documents"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="perm-waitlist" className="text-sm font-normal cursor-pointer">
                        Approve / Reject Waitlist
                      </Label>
                      <Switch
                        id="perm-waitlist"
                        checked={selectedStaff.canManageWaitlist}
                        onCheckedChange={(checked) => {
                          updateMutation.mutate({
                            id: selectedStaff.id,
                            data: { canManageWaitlist: checked },
                          });
                        }}
                        data-testid="switch-manage-waitlist"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="perm-markets" className="text-sm font-normal cursor-pointer">
                        Create & Cancel Markets
                      </Label>
                      <Switch
                        id="perm-markets"
                        checked={selectedStaff.canManageMarkets}
                        onCheckedChange={(checked) => {
                          updateMutation.mutate({
                            id: selectedStaff.id,
                            data: { canManageMarkets: checked },
                          });
                        }}
                        data-testid="switch-manage-markets"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t pt-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => resendInviteMutation.mutate(selectedStaff.id)}
                    data-testid="button-resend-invite"
                    disabled={resendInviteMutation.isPending}
                  >
                    <Send className="h-4 w-4 mr-2" />
                    {resendInviteMutation.isPending ? "Sending..." : "Resend"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyLinkMutation.mutate(selectedStaff.id)}
                    data-testid="button-copy-invite-link"
                    disabled={copyLinkMutation.isPending}
                  >
                    <Copy className="h-4 w-4 mr-2" />
                    {copyLinkMutation.isPending ? "Copying..." : "Copy Link"}
                  </Button>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (confirm("Are you sure you want to remove this staff member?")) {
                      deleteMutation.mutate(selectedStaff.id);
                    }
                  }}
                  data-testid="button-delete-staff"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Remove
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </OrganiserLayout>
  );
}
