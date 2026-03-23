import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { Loader2, MapPin, Users, Calendar, Utensils, Brush, Quote, CheckCircle2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function SocialProofLogin() {
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Mock login
    setTimeout(() => setIsLoading(false), 1000);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      {/* Left Panel: Registration Attraction with Social Proof */}
      <div className="flex flex-col bg-[#1a3824] text-white relative overflow-hidden p-8 lg:p-12">
        {/* Background Image with Editorial Gradient */}
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=1200&auto=format&fit=crop')] bg-cover bg-center opacity-30 mix-blend-luminosity"></div>
        <div className="absolute inset-0 bg-gradient-to-br from-[#1a3824] via-[#1a3824]/90 to-transparent"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a1a10] via-transparent to-transparent opacity-80"></div>
        
        <div className="relative z-10 flex flex-col h-full">
          {/* Header & Logo */}
          <div className="mb-12">
            <img 
              src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" 
              alt="Real Food Markets" 
              className="h-12 lg:h-14 mb-8 brightness-0 invert" 
            />
            <h1 className="text-4xl lg:text-5xl font-serif font-medium leading-tight mb-6">
              Join London's Best <br />
              <span className="text-[#a8cda8] italic">Food & Craft</span> Markets
            </h1>

            {/* Social Proof Strip */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-sans tracking-wide text-[#e0e8e0]">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#a8cda8]" />
                <span>6 Premium Locations</span>
              </div>
              <div className="hidden sm:block w-1 h-1 rounded-full bg-[#4a7a5a]"></div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#a8cda8]" />
                <span>500+ Active Traders</span>
              </div>
              <div className="hidden sm:block w-1 h-1 rounded-full bg-[#4a7a5a]"></div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#a8cda8]" />
                <span>Est. 2007</span>
              </div>
            </div>
          </div>

          <div className="flex-grow flex flex-col justify-center max-w-lg space-y-8">
            <p className="text-lg text-[#c8d8c8] font-light leading-relaxed">
              We connect independent producers and makers with vibrant communities. 
              Submit your details to start trading at our curated events.
            </p>

            {/* Path Differentiation Cards */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold uppercase tracking-widest text-[#a8cda8] mb-4">Choose your path</h3>
              
              <div className="grid sm:grid-cols-2 gap-4">
                {/* Food Path */}
                <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-5 hover:bg-white/15 transition-colors group">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2 bg-[#a8cda8]/20 rounded-lg text-[#a8cda8]">
                      <Utensils className="w-5 h-5" />
                    </div>
                  </div>
                  <h4 className="text-lg font-serif mb-1">Food & Drink</h4>
                  <p className="text-xs text-[#c8d8c8] mb-4 min-h-[40px]">
                    Street food, artisan produce, baked goods, and specialty drinks.
                  </p>
                  <Button
                    variant="secondary"
                    className="w-full bg-white text-[#1a3824] hover:bg-[#e0e8e0] shadow-sm group-hover:shadow"
                  >
                    Register — Food
                  </Button>
                </div>

                {/* Craft Path */}
                <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-5 hover:bg-white/15 transition-colors group">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2 bg-[#d4b483]/20 rounded-lg text-[#d4b483]">
                      <Brush className="w-5 h-5" />
                    </div>
                  </div>
                  <h4 className="text-lg font-serif mb-1">Craft & Design</h4>
                  <p className="text-xs text-[#c8d8c8] mb-4 min-h-[40px]">
                    Handmade goods, jewellery, ceramics, art, and homeware.
                  </p>
                  <Button
                    variant="secondary"
                    className="w-full bg-white text-[#1a3824] hover:bg-[#e0e8e0] shadow-sm group-hover:shadow"
                  >
                    Register — Craft
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Footer & Market Names */}
          <div className="mt-12 pt-8 border-t border-white/10">
            <p className="text-sm text-[#a8cda8] font-medium tracking-wide flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              Canopy Market · Euston Market · Greenwich
            </p>
            <div className="text-xs text-white/50 mt-4">
              &copy; {new Date().getFullYear()} Real Food Markets. All rights reserved.
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel: Login Form */}
      <div className="flex items-center justify-center p-8 bg-zinc-50 relative">
        <div className="w-full max-w-[420px] space-y-8 animate-in fade-in duration-500">
          <div className="text-center lg:text-left space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-100 text-green-800 text-xs font-semibold tracking-wide mb-4 lg:hidden">
              <CheckCircle2 className="w-3.5 h-3.5" /> Trusted by 500+ Traders
            </div>
            <h2 className="text-3xl font-serif font-bold text-zinc-900">Welcome back</h2>
            <p className="text-zinc-500 font-sans text-sm">Sign in to manage your bookings and profile.</p>
          </div>

          <div className="bg-white p-8 rounded-2xl shadow-sm border border-zinc-100">
            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-zinc-700 font-medium">Email Address</Label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="you@example.com"
                  className="h-12 bg-zinc-50/50 border-zinc-200 focus-visible:ring-green-600 focus-visible:border-green-600 transition-colors"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-zinc-700 font-medium">Password</Label>
                  <button
                    type="button"
                    onClick={() => { setForgotEmail(email); setForgotOpen(true); }}
                    className="text-xs text-green-700 hover:text-green-800 hover:underline font-medium"
                  >
                    Forgot password?
                  </button>
                </div>
                <Input 
                  id="password" 
                  type="password" 
                  className="h-12 bg-zinc-50/50 border-zinc-200 focus-visible:ring-green-600 focus-visible:border-green-600 transition-colors"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <Button 
                type="submit" 
                className="w-full h-12 text-base font-semibold bg-[#1a3824] hover:bg-[#254d32] text-white shadow-md hover:shadow-lg transition-all" 
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : "Sign In"}
              </Button>
            </form>
          </div>

          {/* Right Panel Social Proof / Testimonial */}
          <div className="pt-6 mt-6 border-t border-zinc-200 hidden lg:block">
            <div className="flex items-start gap-3 text-zinc-600">
              <Quote className="w-6 h-6 text-green-600/30 flex-shrink-0 mt-1" />
              <div>
                <p className="text-sm font-medium italic">"Trading with Real Food Markets has transformed our business. The venues are top-notch and the community is incredibly supportive."</p>
                <p className="text-xs font-semibold text-zinc-400 mt-2">— Sarah J., Artisan Baker</p>
              </div>
            </div>
          </div>

          <div className="text-center text-sm text-zinc-500 lg:hidden pt-4">
            <p>New trader? <a href="#" className="text-green-700 hover:underline font-semibold">Register your interest</a></p>
          </div>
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
            <div className="space-y-2 py-4">
              <Label htmlFor="forgot-email">Email Address</Label>
              <Input
                id="forgot-email"
                type="email"
                placeholder="you@example.com"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setForgotOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={forgotLoading} className="bg-[#1a3824] hover:bg-[#254d32]">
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
