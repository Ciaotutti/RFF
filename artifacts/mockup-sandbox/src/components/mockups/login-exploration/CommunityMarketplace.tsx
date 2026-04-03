import React, { useState } from "react";
import { Loader2, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
const locations = [
  { name: "Euston", image: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400&h=300&fit=crop" },
  { name: "Kings Cross", image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&h=300&fit=crop" },
  { name: "Greenwich", image: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&h=300&fit=crop" },
  { name: "Canopy Market", image: "https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=400&h=300&fit=crop" },
  { name: "Elephant Park", image: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=400&h=300&fit=crop" },
  { name: "Duke of York", image: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=400&h=300&fit=crop" },
];

export default function CommunityMarketplace() {
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginOpen, setLoginOpen] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 1500);
  };

  return (
    <div className="min-h-screen bg-[#0f1f15] flex flex-col relative">
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center opacity-15"></div>

      <div className="relative z-10 px-5 pt-6 pb-3 flex items-center justify-between">
        <img
          src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
          alt="Real Food Markets"
          className="h-8 brightness-0 invert"
        />
        <button
          onClick={() => setLoginOpen(!loginOpen)}
          className="text-sm text-white/80 hover:text-white font-medium flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/10"
          data-testid="button-toggle-login"
        >
          Sign In
        </button>
      </div>

      {loginOpen && (
        <div className="relative z-20 mx-5 mb-4 bg-white rounded-xl p-5 shadow-xl animate-in slide-in-from-top-2 duration-300">
          <form onSubmit={handleLogin} className="space-y-3">
            <div className="flex gap-3">
              <div className="flex-1">
                <Input
                  type="email"
                  placeholder="Email"
                  className="h-10 text-sm bg-zinc-50 border-zinc-200 focus-visible:ring-[#1a3824]"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  data-testid="input-email"
                />
              </div>
              <div className="flex-1">
                <Input
                  type="password"
                  placeholder="Password"
                  className="h-10 text-sm bg-zinc-50 border-zinc-200 focus-visible:ring-[#1a3824]"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  data-testid="input-password"
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <button
                type="button"
                className="text-xs text-[#1a3824] hover:underline"
                data-testid="link-forgot-password"
              >
                Forgot password?
              </button>
              <Button
                type="submit"
                className="h-9 px-6 text-sm bg-[#1a3824] hover:bg-[#254d32] text-white"
                disabled={isLoading}
                data-testid="button-login"
              >
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Go"}
              </Button>
            </div>
          </form>
        </div>
      )}

      <div className="relative z-10 flex-1 px-5 pb-6 flex flex-col">
        <div className="mb-5">
          <h1 className="text-2xl font-serif font-medium text-white leading-tight">
            Find your <span className="text-[#a8cda8] italic">market</span>
          </h1>
          <p className="text-sm text-white/50 mt-1">
            Trade at London's best food & craft markets
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 flex-1">
          {locations.map((loc) => (
            <div
              key={loc.name}
              className="relative rounded-xl overflow-hidden group cursor-pointer"
            >
              <img
                src={loc.image}
                alt={loc.name}
                className="w-full h-full object-cover absolute inset-0 group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
              <div className="relative z-10 p-3 flex flex-col justify-end h-full min-h-[120px]">
                <div className="flex items-center gap-1 text-white/60 mb-0.5">
                  <MapPin className="w-2.5 h-2.5" />
                  <span className="text-[10px] uppercase tracking-wider font-medium">London</span>
                </div>
                <p className="text-white font-semibold text-sm">{loc.name}</p>
              </div>
              <div className="absolute inset-0 bg-[#1a3824]/0 group-hover:bg-[#1a3824]/30 transition-colors duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
                <span className="text-white text-xs font-semibold bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full">
                  Trade here →
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 pt-4 border-t border-white/10">
          <p className="text-xs text-white/30 uppercase tracking-wider font-medium mb-3">
            Register your interest
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="w-full h-10 text-sm font-medium bg-white/5 border-white/15 text-white hover:bg-white/10 rounded-lg"
              onClick={() => window.location.href = '/register'}
              data-testid="button-register-food"
            >
              Food & Drink
            </Button>
            <Button
              variant="outline"
              className="w-full h-10 text-sm font-medium bg-white/5 border-white/15 text-white hover:bg-white/10 rounded-lg"
              onClick={() => window.location.href = '/register/craft'}
              data-testid="button-register-craft"
            >
              Craft & Design
            </Button>
          </div>
        </div>

        <p className="text-[10px] text-white/20 mt-4">
          &copy; {new Date().getFullYear()} Real Food Markets
        </p>
      </div>
    </div>
  );
}
