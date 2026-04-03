import React, { useState } from "react";
import { Loader2, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function mockRedirectByRole(role: string) {
  if (role === "organiser") return "/organiser/dashboard";
  if (role === "market_manager") return "/market-manager";
  return "/dashboard";
}

export default function StackedSingleColumn() {
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      const redirectTo = mockRedirectByRole("trader");
      console.log("Would redirect to:", redirectTo);
      setIsLoading(false);
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1a3824] via-[#1a3824] to-[#0f2618] flex flex-col items-center relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center opacity-10"></div>
      <div className="absolute inset-0 bg-gradient-to-b from-[#1a3824]/95 to-[#0f2618]/98"></div>

      <div className="relative z-10 w-full max-w-[440px] px-6 py-8 flex flex-col min-h-screen">
        <div className="text-center mb-6">
          <img
            src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
            alt="Real Food Markets"
            className="h-9 brightness-0 invert mx-auto"
          />
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-2xl shadow-black/30">
          <div className="text-center mb-5">
            <h2 className="text-xl font-serif font-bold text-zinc-900" data-testid="text-login-title">
              Welcome back
            </h2>
            <p className="text-sm text-zinc-500 mt-1">
              Sign in to manage your bookings and profile.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm text-zinc-600">
                Email Address
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                className="h-11 bg-zinc-50 border-zinc-200 focus-visible:ring-[#1a3824] rounded-lg"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="input-email"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm text-zinc-600">
                  Password
                </Label>
                <button
                  type="button"
                  onClick={() => { setForgotEmail(email); setForgotOpen(true); }}
                  className="text-xs text-[#1a3824] hover:underline font-medium"
                  data-testid="link-forgot-password"
                >
                  Forgot password?
                </button>
              </div>
              <Input
                id="password"
                type="password"
                className="h-11 bg-zinc-50 border-zinc-200 focus-visible:ring-[#1a3824] rounded-lg"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                data-testid="input-password"
              />
            </div>

            <Button
              type="submit"
              className="w-full h-11 text-sm font-semibold bg-[#1a3824] hover:bg-[#254d32] text-white rounded-lg"
              disabled={isLoading}
              data-testid="button-login"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>
        </div>

        <div className="my-6 flex items-center gap-3">
          <div className="flex-1 h-px bg-white/15"></div>
          <span className="text-xs text-white/40 uppercase tracking-wider font-medium">
            New here?
          </span>
          <div className="flex-1 h-px bg-white/15"></div>
        </div>

        <div className="text-center mb-4">
          <h1 className="text-2xl font-serif font-medium text-white leading-tight">
            Join London's Best{" "}
            <span className="text-[#a8cda8] italic">Food & Craft</span> Markets
          </h1>
          <p className="text-sm text-white/60 mt-2 leading-relaxed">
            We connect independent producers and makers with vibrant communities.
            Submit your details to start trading at our curated events.
          </p>
        </div>

        <div className="space-y-3 mb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#a8cda8] text-center">
            Register your interest
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="secondary"
              className="h-12 text-sm font-semibold bg-white text-[#1a3824] hover:bg-[#f0f5f0] rounded-xl shadow-lg"
              onClick={() => window.location.href = '/register'}
              data-testid="button-register-food"
            >
              Food & Drink
            </Button>
            <Button
              variant="secondary"
              className="h-12 text-sm font-semibold bg-white/10 text-white border border-white/25 hover:bg-white/20 backdrop-blur-sm rounded-xl"
              onClick={() => window.location.href = '/register/craft'}
              data-testid="button-register-craft"
            >
              Craft & Design
            </Button>
          </div>
        </div>

        <div className="mt-auto">
          <div className="flex flex-wrap justify-center gap-x-2 gap-y-1">
            {["Euston", "Kings Cross", "Canopy Market", "Greenwich", "Elephant Park", "Duke of York Square"].map((loc) => (
              <span
                key={loc}
                className="inline-flex items-center gap-1 text-[11px] text-white/40 bg-white/5 px-2.5 py-1 rounded-full border border-white/8"
                data-testid={`pill-location-${loc.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <MapPin className="w-2.5 h-2.5" />
                {loc}
              </span>
            ))}
          </div>
          <p className="text-[10px] text-white/20 text-center mt-4">
            &copy; {new Date().getFullYear()} Real Food Markets. All rights reserved.
          </p>
        </div>
      </div>

      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reset Your Password</DialogTitle>
            <DialogDescription>
              Enter your email address and we'll send you a link to reset your password.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setForgotLoading(true);
              setTimeout(() => {
                setForgotLoading(false);
                setForgotOpen(false);
              }, 1000);
            }}
          >
            <div className="space-y-2 py-2">
              <Label htmlFor="forgot-email">Email Address</Label>
              <Input
                id="forgot-email"
                type="email"
                placeholder="you@example.com"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                required
                data-testid="input-forgot-email"
              />
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setForgotOpen(false)} data-testid="button-forgot-cancel">
                Cancel
              </Button>
              <Button type="submit" disabled={forgotLoading} className="bg-[#1a3824] hover:bg-[#254d32]" data-testid="button-forgot-submit">
                {forgotLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : "Send Reset Link"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
