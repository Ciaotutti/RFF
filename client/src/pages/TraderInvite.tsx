import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, Store, Mail, Phone, Shield, Lock, Eye, EyeOff, Loader2 } from "lucide-react";
import type { Trader } from "@shared/schema";

export default function TraderInvite() {
  const [, params] = useRoute("/trader-invite/:token");
  const token = params?.token || "";
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const { data: trader, isLoading, error } = useQuery<Trader>({
    queryKey: ["/api/trader-invite", token],
    queryFn: async () => {
      const res = await fetch(`/api/trader-invite/${token}`);
      if (!res.ok) throw new Error("Invalid invite link");
      return res.json();
    },
    enabled: !!token,
  });

  const [form, setForm] = useState({
    password: "",
    confirmPassword: "",
  });

  const acceptMutation = useMutation({
    mutationFn: async (data: { password: string }) => {
      const res = await fetch(`/api/trader-invite/${token}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: data.password }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create account");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trader-invite", token] });
      toast({ title: "Account created", description: "Your account has been set up. You can now sign in." });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message || "Failed to create your account. Please try again.", variant: "destructive" });
    },
  });

  const passwordsMatch = form.password === form.confirmPassword;
  const passwordLongEnough = form.password.length >= 8;
  const canSubmit = form.password && passwordsMatch && passwordLongEnough && !acceptMutation.isPending;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-muted/20 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !trader) {
    return (
      <div className="min-h-screen bg-muted/20 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <div className="h-16 w-16 mx-auto rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-4">
              <Shield className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-semibold mb-2" data-testid="text-invalid-invite">Invalid Invite Link</h2>
            <p className="text-muted-foreground">This invite link is not valid or has expired. Please contact the organiser for a new link.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (trader.inviteStatus === "accepted") {
    return (
      <div className="min-h-screen bg-muted/20 flex items-center justify-center p-4">
        <Card className="max-w-lg w-full">
          <CardHeader className="text-center">
            <div className="h-16 w-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-2">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <CardTitle data-testid="text-account-complete">Account Set Up</CardTitle>
            <CardDescription>Your trader account has been created. You can now sign in to access your portal.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <Store className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium" data-testid="text-business-name">{trader.businessName}</p>
                  <p className="text-sm text-muted-foreground" data-testid="text-contact-name">{trader.contactName}</p>
                </div>
                <Badge className="ml-auto" data-testid="badge-category">{trader.category}</Badge>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <Mail className="h-5 w-5 text-muted-foreground" />
                <span className="text-sm" data-testid="text-email">{trader.email}</span>
              </div>
              {trader.phone && (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Phone className="h-5 w-5 text-muted-foreground" />
                  <span className="text-sm" data-testid="text-phone">{trader.phone}</span>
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
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between bg-primary p-12 text-primary-foreground relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center opacity-20 mix-blend-overlay"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-primary via-transparent to-transparent"></div>
        <div className="relative z-10">
          <img
            src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
            alt="Real Food Festival"
            className="h-16 mb-8 brightness-0 invert"
          />
          <h1 className="text-4xl font-serif font-bold mb-4">Welcome, Trader!</h1>
          <p className="text-lg opacity-90 max-w-md">Your application has been approved. Set up your account to start trading with Real Food Festival.</p>
        </div>
        <div className="relative z-10 text-sm opacity-70">
          &copy; {new Date().getFullYear()} Real Food Festival. All rights reserved.
        </div>
      </div>

      <div className="flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md space-y-6 animate-in slide-in-from-right-10 duration-500">
          <div className="text-center lg:text-left">
            <img
              src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
              alt="Real Food Festival"
              className="h-12 mb-6 mx-auto lg:mx-0 lg:hidden"
            />
            <h2 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">Set Up Your Account</h2>
            <p className="text-muted-foreground mt-2">Review your details and create a password to get started.</p>
          </div>

          <div className="space-y-3 p-4 rounded-lg border bg-muted/30">
            <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wider">Your Details</h3>
            <div className="flex items-center gap-3">
              <Store className="h-5 w-5 text-muted-foreground shrink-0" />
              <div>
                <p className="font-medium" data-testid="text-review-business">{trader.businessName}</p>
                <p className="text-sm text-muted-foreground">{trader.contactName}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-muted-foreground shrink-0" />
              <span className="text-sm" data-testid="text-review-email">{trader.email}</span>
            </div>
            {trader.phone && (
              <div className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-muted-foreground shrink-0" />
                <span className="text-sm" data-testid="text-review-phone">{trader.phone}</span>
              </div>
            )}
            <div className="flex items-center gap-2 pt-1">
              <Badge variant="outline" data-testid="badge-review-category">{trader.category}</Badge>
              {trader.primaryTag && <Badge variant="secondary">{trader.primaryTag}</Badge>}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (canSubmit) {
                acceptMutation.mutate({ password: form.password });
              }
            }}
            className="space-y-5"
          >
            <div className="border-t pt-4">
              <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                <Lock className="h-4 w-4" />
                Create Your Password
              </h4>
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="trader-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="trader-password"
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="Minimum 8 characters"
                      className="h-11"
                      data-testid="input-trader-password"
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
                  <Label htmlFor="trader-confirm-password">Confirm Password</Label>
                  <div className="relative">
                    <Input
                      id="trader-confirm-password"
                      type={showConfirm ? "text" : "password"}
                      value={form.confirmPassword}
                      onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                      placeholder="Re-enter your password"
                      className="h-11"
                      data-testid="input-trader-confirm-password"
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

            <Button
              type="submit"
              className="w-full h-11 text-base shadow-md hover:shadow-lg transition-all"
              disabled={!canSubmit}
              data-testid="button-create-account"
            >
              {acceptMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating Account...
                </>
              ) : (
                "Create Account"
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
