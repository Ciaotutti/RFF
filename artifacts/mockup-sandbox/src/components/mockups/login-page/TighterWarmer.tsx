import React, { useState } from "react";
import { Loader2 } from "lucide-react";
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

export default function TighterWarmer() {
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Mock login delay
    setTimeout(() => {
      setIsLoading(false);
    }, 1500);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background font-sans">
      {/* Left Panel - Attraction */}
      <div className="flex flex-col justify-between bg-[#2d5a3a] p-8 lg:p-16 text-white relative overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=1200&auto=format&fit=crop')] bg-cover bg-center opacity-25 mix-blend-overlay"></div>
        {/* Gradient Overlay for better readability */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#2d5a3a]/90 via-[#2d5a3a]/60 to-[#1a3824]/90"></div>
        
        {/* Top Content (Floating higher with more breathing room) */}
        <div className="relative z-10 space-y-12">
          <img 
            src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" 
            alt="Real Food Markets" 
            className="h-12 lg:h-14 brightness-0 invert" 
          />
          
          <div className="space-y-6 max-w-lg">
            <h1 className="text-4xl lg:text-5xl xl:text-6xl font-serif font-bold leading-tight text-white drop-shadow-sm">
              Trade at London's finest food & craft markets.
            </h1>
            <p className="text-lg lg:text-xl text-white/80 font-medium leading-relaxed max-w-md">
              Join our community of independent producers, artisan makers, and street food pioneers.
            </p>
          </div>
        </div>

        {/* Bottom Content - Registration */}
        <div className="relative z-10 mt-16 lg:mt-0">
          <div className="space-y-6 bg-black/20 backdrop-blur-sm p-6 lg:p-8 rounded-2xl border border-white/10 max-w-md">
            <p className="text-sm font-semibold uppercase tracking-wider text-white/90">
              Apply to trade
            </p>
            <div className="grid grid-cols-2 gap-4">
              <Button
                variant="outline"
                className="w-full h-12 text-base font-medium bg-transparent border-white/30 text-white hover:bg-[#d4af37] hover:text-[#1a3824] hover:border-[#d4af37] transition-all duration-300"
              >
                Food
              </Button>
              <Button
                variant="outline"
                className="w-full h-12 text-base font-medium bg-transparent border-white/30 text-white hover:bg-[#d4af37] hover:text-[#1a3824] hover:border-[#d4af37] transition-all duration-300"
              >
                Craft
              </Button>
            </div>
          </div>

          <div className="mt-12 text-xs text-white/40 font-medium tracking-wide">
            &copy; {new Date().getFullYear()} Real Food Markets
          </div>
        </div>
      </div>

      {/* Right Panel - Login */}
      <div className="flex items-center justify-center p-8 bg-white relative">
        {/* Subtle Brand Accent */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#2d5a3a] lg:hidden"></div>
        
        <div className="w-full max-w-md space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
          {/* Subtle logo mark on right side for brand connection */}
          <div className="hidden lg:flex justify-center mb-8 opacity-5">
            <img 
              src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" 
              alt="" 
              className="h-24 filter grayscale invert" 
            />
          </div>

          <div className="space-y-2 text-center lg:text-left">
            <h2 className="text-3xl font-serif font-bold text-slate-900">Trader Sign In</h2>
            <div className="h-0.5 w-12 bg-[#d4af37] my-4 mx-auto lg:mx-0 rounded-full"></div>
            <p className="text-slate-500">Welcome back. Enter your credentials to manage your account.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-slate-700 font-medium">Email Address</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="name@example.com"
                className="h-12 bg-slate-50 border-slate-200 focus-visible:ring-[#2d5a3a] transition-all"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-slate-700 font-medium">Password</Label>
                <button
                  type="button"
                  onClick={() => { setForgotEmail(email); setForgotOpen(true); }}
                  className="text-sm text-[#2d5a3a] hover:text-[#1a3824] hover:underline font-medium transition-colors"
                >
                  Forgot password?
                </button>
              </div>
              <Input 
                id="password" 
                type="password" 
                className="h-12 bg-slate-50 border-slate-200 focus-visible:ring-[#2d5a3a] transition-all"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <Button 
              type="submit" 
              className="w-full h-12 text-base font-semibold bg-[#2d5a3a] hover:bg-[#1a3824] text-white shadow-lg shadow-[#2d5a3a]/20 transition-all mt-4" 
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Authenticating...
                </>
              ) : "Sign In"}
            </Button>
          </form>

          <div className="text-center text-sm text-slate-500 lg:hidden mt-8 pt-8 border-t border-slate-100">
            <p>New here? <a href="#" className="text-[#2d5a3a] hover:underline font-semibold">Apply to trade</a></p>
          </div>
        </div>
      </div>

      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">Reset Password</DialogTitle>
            <DialogDescription>
              Enter your email address to receive a secure reset link.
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
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="forgot-email">Email Address</Label>
                <Input
                  id="forgot-email"
                  type="email"
                  placeholder="name@example.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  className="h-11 focus-visible:ring-[#2d5a3a]"
                  required
                />
              </div>
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="ghost" onClick={() => setForgotOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#2d5a3a] hover:bg-[#1a3824] text-white" disabled={forgotLoading}>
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
