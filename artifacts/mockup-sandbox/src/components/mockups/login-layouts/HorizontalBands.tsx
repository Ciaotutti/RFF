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

const locations = [
  "Euston",
  "Kings Cross",
  "Canopy Market",
  "Greenwich",
  "Elephant Park",
  "Duke of York Square",
];

function mockRedirectByRole(role: string) {
  if (role === "organiser") return "/organiser/dashboard";
  if (role === "market_manager") return "/market-manager";
  return "/dashboard";
}

export default function HorizontalBands() {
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
    <div className="min-h-screen bg-white flex flex-col">
      <div className="bg-[#1a3824] px-5 py-4">
        <div className="flex items-center gap-4 mb-3">
          <img
            src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
            alt="Real Food Markets"
            className="h-7 brightness-0 invert flex-shrink-0"
          />
          <div className="h-5 w-px bg-white/20 hidden sm:block"></div>
          <span className="text-[10px] text-white/50 uppercase tracking-widest font-medium hidden sm:block">
            Trader Portal
          </span>
        </div>

        <form onSubmit={handleLogin} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
            <Input
              type="email"
              placeholder="Email address"
              className="h-10 text-sm bg-white/10 border-white/15 text-white placeholder:text-white/40 focus-visible:ring-[#a8cda8] rounded-lg"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              data-testid="input-email"
            />
            <Input
              type="password"
              placeholder="Password"
              className="h-10 text-sm bg-white/10 border-white/15 text-white placeholder:text-white/40 focus-visible:ring-[#a8cda8] rounded-lg"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              data-testid="input-password"
            />
            <Button
              type="submit"
              className="h-10 px-6 text-sm font-semibold bg-white text-[#1a3824] hover:bg-[#f0f5f0] rounded-lg"
              disabled={isLoading}
              data-testid="button-login"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Sign In"
              )}
            </Button>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => { setForgotEmail(email); setForgotOpen(true); }}
              className="text-[11px] text-white/50 hover:text-white/80 hover:underline"
              data-testid="link-forgot-password"
            >
              Forgot password?
            </button>
          </div>
        </form>
      </div>

      <div className="relative h-[280px] sm:h-[340px] overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>
        <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8">
          <h1 className="text-3xl sm:text-4xl font-serif font-medium text-white leading-tight max-w-lg" data-testid="text-login-title">
            Join London's Best{" "}
            <span className="text-[#a8cda8] italic">Food & Craft</span> Markets
          </h1>
          <p className="text-sm text-white/70 mt-2 max-w-md leading-relaxed">
            We connect independent producers and makers with vibrant communities.
            Submit your details to start trading at our curated events.
          </p>
        </div>
      </div>

      <div className="px-5 py-6 bg-zinc-50 border-y border-zinc-100">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#1a3824] mb-4 text-center">
          Register your interest
        </p>
        <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
          <Button
            className="h-14 text-base font-semibold bg-[#1a3824] hover:bg-[#254d32] text-white rounded-xl shadow-lg"
            onClick={() => window.location.href = '/register'}
            data-testid="button-register-food"
          >
            Food & Drink
          </Button>
          <Button
            variant="outline"
            className="h-14 text-base font-semibold border-[#1a3824]/30 text-[#1a3824] hover:bg-[#1a3824]/5 rounded-xl"
            onClick={() => window.location.href = '/register/craft'}
            data-testid="button-register-craft"
          >
            Craft & Design
          </Button>
        </div>
        <p className="text-xs text-zinc-400 text-center mt-3">
          Street food, artisan produce, handmade goods, jewellery, ceramics & more.
        </p>
      </div>

      <div className="px-5 py-5 bg-[#f8f8f6]">
        <div className="flex items-center justify-center flex-wrap gap-x-3 gap-y-2">
          {locations.map((loc) => (
            <span
              key={loc}
              className="inline-flex items-center gap-1 text-xs text-zinc-500"
              data-testid={`text-location-${loc.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <MapPin className="w-3 h-3 text-[#1a3824]/50" />
              {loc}
            </span>
          ))}
        </div>
      </div>

      <div className="px-5 py-4 text-center">
        <p className="text-[10px] text-zinc-300">
          &copy; {new Date().getFullYear()} Real Food Markets. All rights reserved.
        </p>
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
