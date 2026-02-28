import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, User, Phone, MapPin, Users, Shield, Lock, Eye, EyeOff } from "lucide-react";
import type { StaffMember } from "@shared/schema";

export default function StaffInvite() {
  const [, params] = useRoute("/staff-invite/:token");
  const token = params?.token || "";
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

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
    password: "",
    confirmPassword: "",
  });

  useEffect(() => {
    if (staff) {
      setForm((prev) => ({
        ...prev,
        name: staff.name || "",
        phone: staff.phone || "",
        address: staff.address || "",
        nextOfKinName: staff.nextOfKinName || "",
        nextOfKinPhone: staff.nextOfKinPhone || "",
        nextOfKinRelation: staff.nextOfKinRelation || "",
      }));
    }
  }, [staff]);

  const completeMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      const { confirmPassword, ...submitData } = data;
      const res = await fetch(`/api/staff-invite/${token}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submitData),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to complete profile");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff-invite", token] });
      toast({ title: "Profile completed", description: "Your account has been created. You can now sign in." });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message || "Failed to save your details. Please try again.", variant: "destructive" });
    },
  });

  const passwordsMatch = form.password === form.confirmPassword;
  const passwordLongEnough = form.password.length >= 8;
  const canSubmit = form.name && form.password && passwordsMatch && passwordLongEnough && !completeMutation.isPending;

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
            <CardDescription>Your profile has been set up successfully. You can now sign in.</CardDescription>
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
            <div className="mt-6 text-center">
              <a href="/login">
                <Button data-testid="button-go-login">Sign In</Button>
              </a>
            </div>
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
            You've been invited to join as a{" "}
            <span className="font-medium">
              {staff.role === "market_manager" ? "Market Manager" : "Organiser"}
            </span>
            . Set your password and fill in your details below.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (canSubmit) {
                completeMutation.mutate(form);
              }
            }}
            className="space-y-4"
          >
            <div className="border-b pb-4 mb-4">
              <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                <Lock className="h-4 w-4" />
                Set Your Password
              </h4>
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="invite-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="invite-password"
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="Minimum 8 characters"
                      data-testid="input-invite-password"
                      required
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      onClick={() => setShowPassword(!showPassword)}
                      data-testid="button-toggle-password"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {form.password && !passwordLongEnough && (
                    <p className="text-xs text-destructive">Password must be at least 8 characters</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="invite-confirm-password">Confirm Password</Label>
                  <div className="relative">
                    <Input
                      id="invite-confirm-password"
                      type={showConfirm ? "text" : "password"}
                      value={form.confirmPassword}
                      onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                      placeholder="Re-enter your password"
                      data-testid="input-invite-confirm-password"
                      required
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      onClick={() => setShowConfirm(!showConfirm)}
                      data-testid="button-toggle-confirm-password"
                    >
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {form.confirmPassword && !passwordsMatch && (
                    <p className="text-xs text-destructive">Passwords do not match</p>
                  )}
                </div>
              </div>
            </div>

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
              disabled={!canSubmit}
              data-testid="button-complete-profile"
            >
              {completeMutation.isPending ? "Creating Account..." : "Create Account & Complete Profile"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
