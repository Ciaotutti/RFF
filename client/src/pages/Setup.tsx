import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Shield, CheckCircle2, Eye, EyeOff } from "lucide-react";

export default function Setup() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const { data: canSetup, isLoading: checkingSetup } = useQuery<{ available: boolean }>({
    queryKey: ["/api/auth/setup-available"],
    queryFn: async () => {
      const res = await fetch("/api/auth/setup-available");
      return res.json();
    },
  });

  const setupMutation = useMutation({
    mutationFn: async (data: { name: string; email: string; password: string }) => {
      const res = await fetch("/api/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Setup failed");
      }
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Account created", description: "Welcome! Redirecting to the dashboard..." });
      setTimeout(() => setLocation("/organiser/dashboard"), 1000);
    },
    onError: (err: Error) => {
      toast({ title: "Setup Failed", description: err.message, variant: "destructive" });
    },
  });

  const passwordsMatch = form.password === form.confirmPassword;
  const passwordLongEnough = form.password.length >= 8;
  const canSubmit = form.name && form.email && form.password && passwordsMatch && passwordLongEnough && !setupMutation.isPending;

  if (checkingSetup) {
    return (
      <div className="min-h-screen bg-muted/20 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (canSetup && !canSetup.available) {
    return (
      <div className="min-h-screen bg-muted/20 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <div className="h-16 w-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Setup Complete</h2>
            <p className="text-muted-foreground mb-6">An organiser account has already been created. Please sign in to continue.</p>
            <a href="/login">
              <Button data-testid="button-go-login">Go to Sign In</Button>
            </a>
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
          <h1 className="text-4xl font-serif font-bold mb-4">First Time Setup</h1>
          <p className="text-lg opacity-90 max-w-md">Create your organiser account to get started managing your markets.</p>
        </div>
        <div className="relative z-10 text-sm opacity-70">
          &copy; {new Date().getFullYear()} Real Food Festival. All rights reserved.
        </div>
      </div>

      <div className="flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md space-y-8 animate-in slide-in-from-right-10 duration-500">
          <div className="text-center lg:text-left">
            <img
              src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
              alt="Real Food Festival"
              className="h-12 mb-6 mx-auto lg:mx-0 lg:hidden"
            />
            <div className="flex items-center gap-2 mb-2">
              <Shield className="h-6 w-6 text-primary" />
              <h2 className="text-3xl font-serif font-bold text-foreground">First Time Setup</h2>
            </div>
            <p className="text-muted-foreground mt-2">Create your organiser account to get started.</p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (canSubmit) {
                const { confirmPassword, ...data } = form;
                setupMutation.mutate(data);
              }
            }}
            className="space-y-5"
          >
            <div className="space-y-2">
              <Label htmlFor="setup-name">Full Name</Label>
              <Input
                id="setup-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your full name"
                className="h-11"
                required
                data-testid="input-setup-name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="setup-email">Email Address</Label>
              <Input
                id="setup-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="h-11"
                required
                data-testid="input-setup-email"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="setup-password">Password</Label>
              <div className="relative">
                <Input
                  id="setup-password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimum 8 characters"
                  className="h-11"
                  required
                  data-testid="input-setup-password"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {form.password && !passwordLongEnough && (
                <p className="text-xs text-destructive">Password must be at least 8 characters</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="setup-confirm">Confirm Password</Label>
              <div className="relative">
                <Input
                  id="setup-confirm"
                  type={showConfirm ? "text" : "password"}
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  placeholder="Re-enter your password"
                  className="h-11"
                  required
                  data-testid="input-setup-confirm"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowConfirm(!showConfirm)}
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {form.confirmPassword && !passwordsMatch && (
                <p className="text-xs text-destructive">Passwords do not match</p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full h-11 text-base shadow-md hover:shadow-lg transition-all"
              disabled={!canSubmit}
              data-testid="button-setup-submit"
            >
              {setupMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating Account...
                </>
              ) : (
                "Create Organiser Account"
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
