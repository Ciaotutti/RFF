import { useState, useEffect } from "react";
import { throwIfFetchFailed } from "@/lib/queryClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Users, Shield, CheckCircle2, Save } from "lucide-react";
import type { StaffMember } from "@shared/schema";

interface StaffMyProfileProps {
  staffId: string;
  layout: React.ComponentType<{ children: React.ReactNode }>;
}

export default function StaffMyProfile({ staffId, layout: Layout }: StaffMyProfileProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: staff, isLoading } = useQuery<StaffMember>({
    queryKey: ["/api/staff-members", staffId],
    queryFn: async () => {
      const res = await fetch(`/api/staff-members/${staffId}`);
      if (!res.ok) throw new Error("Failed to fetch profile");
      return res.json();
    },
  });

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    nextOfKinName: "",
    nextOfKinPhone: "",
    nextOfKinRelation: "",
  });

  useEffect(() => {
    if (staff) {
      setForm({
        name: staff.name || "",
        phone: staff.phone || "",
        address: staff.address || "",
        nextOfKinName: staff.nextOfKinName || "",
        nextOfKinPhone: staff.nextOfKinPhone || "",
        nextOfKinRelation: staff.nextOfKinRelation || "",
      });
    }
  }, [staff]);

  const updateMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      const res = await fetch(`/api/staff-members/${staffId}/profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      await throwIfFetchFailed(res, "Failed to update profile");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff-members", staffId] });
      toast({ title: "Profile updated", description: "Your details have been saved." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-12 text-muted-foreground">Loading...</div>
      </Layout>
    );
  }

  if (!staff) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-12 text-muted-foreground">Profile not found.</div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 max-w-2xl">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-my-profile-title">My Profile</h1>
          <p className="text-muted-foreground">View and update your personal details</p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
                {staff.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
              </div>
              <div>
                <CardTitle>{staff.name}</CardTitle>
                <CardDescription>{staff.email}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 mb-6">
              <Badge variant="outline" className="capitalize" data-testid="badge-staff-role">
                {staff.role === "market_manager" ? "Market Manager" : "Organiser"}
              </Badge>
              <Badge variant={staff.inviteStatus === "accepted" ? "default" : "secondary"} data-testid="badge-staff-status">
                {staff.inviteStatus === "accepted" ? (
                  <><CheckCircle2 className="h-3 w-3 mr-1" /> Active</>
                ) : "Pending"}
              </Badge>
            </div>

            {staff.role === "organiser" && (
              <div className="mb-6 p-4 rounded-lg bg-muted/50 space-y-2">
                <p className="text-sm font-medium flex items-center gap-2">
                  <Shield className="h-4 w-4 text-muted-foreground" />
                  Permissions
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <div className={`h-2 w-2 rounded-full ${staff.canApproveDocuments ? "bg-emerald-500" : "bg-gray-300"}`} />
                    <span className="text-muted-foreground">Documents</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={`h-2 w-2 rounded-full ${staff.canManageWaitlist ? "bg-emerald-500" : "bg-gray-300"}`} />
                    <span className="text-muted-foreground">Waitlist</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={`h-2 w-2 rounded-full ${staff.canManageMarkets ? "bg-emerald-500" : "bg-gray-300"}`} />
                    <span className="text-muted-foreground">Markets</span>
                  </div>
                </div>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateMutation.mutate(form);
              }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <Label htmlFor="profile-name">Full Name</Label>
                <Input
                  id="profile-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  data-testid="input-profile-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="profile-phone">Phone Number</Label>
                <Input
                  id="profile-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  data-testid="input-profile-phone"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="profile-address">Address</Label>
                <Input
                  id="profile-address"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Full address"
                  data-testid="input-profile-address"
                />
              </div>

              <div className="border-t pt-4 mt-4">
                <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  Next of Kin Details
                </h4>
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="profile-nok-name">Name</Label>
                    <Input
                      id="profile-nok-name"
                      value={form.nextOfKinName}
                      onChange={(e) => setForm({ ...form, nextOfKinName: e.target.value })}
                      placeholder="Next of kin full name"
                      data-testid="input-profile-nok-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="profile-nok-phone">Phone</Label>
                    <Input
                      id="profile-nok-phone"
                      type="tel"
                      value={form.nextOfKinPhone}
                      onChange={(e) => setForm({ ...form, nextOfKinPhone: e.target.value })}
                      placeholder="Next of kin phone"
                      data-testid="input-profile-nok-phone"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="profile-nok-relation">Relationship</Label>
                    <Input
                      id="profile-nok-relation"
                      value={form.nextOfKinRelation}
                      onChange={(e) => setForm({ ...form, nextOfKinRelation: e.target.value })}
                      placeholder="e.g. Spouse, Parent, Sibling"
                      data-testid="input-profile-nok-relation"
                    />
                  </div>
                </div>
              </div>

              <Button
                type="submit"
                className="mt-4"
                disabled={!form.name || updateMutation.isPending}
                data-testid="button-save-profile"
              >
                <Save className="h-4 w-4 mr-2" />
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
