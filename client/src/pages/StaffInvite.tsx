import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, User, Phone, MapPin, Users, Shield } from "lucide-react";
import type { StaffMember } from "@shared/schema";

export default function StaffInvite() {
  const [, params] = useRoute("/staff-invite/:token");
  const token = params?.token || "";
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: staff, isLoading, error } = useQuery<StaffMember>({
    queryKey: ["/api/staff-invite", token],
    queryFn: async () => {
      const res = await fetch(`/api/staff-invite/${token}`);
      if (!res.ok) throw new Error("Invalid invite link");
      return res.json();
    },
    enabled: !!token,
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

  const completeMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      const res = await fetch(`/api/staff-invite/${token}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to complete profile");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff-invite", token] });
      toast({ title: "Profile completed", description: "Your details have been saved successfully." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save your details. Please try again.", variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-muted/20 flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (error || !staff) {
    return (
      <div className="min-h-screen bg-muted/20 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <div className="h-16 w-16 mx-auto rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-4">
              <Shield className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Invalid Invite Link</h2>
            <p className="text-muted-foreground">This invite link is not valid or has expired. Please contact your organiser for a new link.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (staff.profileCompleted) {
    return (
      <div className="min-h-screen bg-muted/20 flex items-center justify-center p-4">
        <Card className="max-w-lg w-full">
          <CardHeader className="text-center">
            <div className="h-16 w-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-2">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <CardTitle>Profile Complete</CardTitle>
            <CardDescription>Your profile has been set up successfully.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <User className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">{staff.name}</p>
                  <p className="text-sm text-muted-foreground">{staff.email}</p>
                </div>
                <Badge className="ml-auto capitalize">
                  {staff.role === "market_manager" ? "Market Manager" : "Organiser"}
                </Badge>
              </div>
              {staff.phone && (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Phone className="h-5 w-5 text-muted-foreground" />
                  <span className="text-sm">{staff.phone}</span>
                </div>
              )}
              {staff.address && (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <MapPin className="h-5 w-5 text-muted-foreground" />
                  <span className="text-sm">{staff.address}</span>
                </div>
              )}
              {staff.nextOfKinName && (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Users className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Next of Kin: {staff.nextOfKinName}</p>
                    <p className="text-xs text-muted-foreground">
                      {staff.nextOfKinRelation}{staff.nextOfKinPhone ? ` - ${staff.nextOfKinPhone}` : ""}
                    </p>
                  </div>
                </div>
              )}
            </div>
            {staff.role === "market_manager" && (
              <div className="mt-6 text-center">
                <a href="/market-manager">
                  <Button data-testid="button-go-market-manager">Go to Market Manager Portal</Button>
                </a>
              </div>
            )}
            {staff.role === "organiser" && (
              <div className="mt-6 text-center">
                <a href="/organiser">
                  <Button data-testid="button-go-organiser">Go to Organiser Portal</Button>
                </a>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/20 flex items-center justify-center p-4">
      <Card className="max-w-lg w-full">
        <CardHeader>
          <CardTitle>Complete Your Profile</CardTitle>
          <CardDescription>
            You've been invited to join as a team member. Please fill in your details below.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              completeMutation.mutate(form);
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="invite-name">Full Name</Label>
              <Input
                id="invite-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                data-testid="input-invite-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="invite-phone">Phone Number</Label>
              <Input
                id="invite-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                data-testid="input-invite-phone"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="invite-address">Address</Label>
              <Input
                id="invite-address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Full address"
                data-testid="input-invite-address"
              />
            </div>

            <div className="border-t pt-4 mt-4">
              <h4 className="font-medium text-sm mb-3">Next of Kin Details</h4>
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="nok-name">Name</Label>
                  <Input
                    id="nok-name"
                    value={form.nextOfKinName}
                    onChange={(e) => setForm({ ...form, nextOfKinName: e.target.value })}
                    placeholder="Next of kin full name"
                    data-testid="input-nok-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nok-phone">Phone</Label>
                  <Input
                    id="nok-phone"
                    type="tel"
                    value={form.nextOfKinPhone}
                    onChange={(e) => setForm({ ...form, nextOfKinPhone: e.target.value })}
                    placeholder="Next of kin phone"
                    data-testid="input-nok-phone"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nok-relation">Relationship</Label>
                  <Input
                    id="nok-relation"
                    value={form.nextOfKinRelation}
                    onChange={(e) => setForm({ ...form, nextOfKinRelation: e.target.value })}
                    placeholder="e.g. Spouse, Parent, Sibling"
                    data-testid="input-nok-relation"
                  />
                </div>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full mt-4"
              disabled={!form.name || completeMutation.isPending}
              data-testid="button-complete-profile"
            >
              {completeMutation.isPending ? "Saving..." : "Complete Profile"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
