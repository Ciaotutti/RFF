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

type Tab = "signin" | "register";

function mockRedirectByRole(role: string) {
  if (role === "organiser") return "/organiser/dashboard";
  if (role === "market_manager") return "/market-manager";
  return "/dashboard";
}

export default function UnifiedEntry() {
  const [activeTab, setActiveTab] = useState<Tab>("signin");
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
    <div className="min-h-screen bg-gradient-to-br from-[#1a3824] via-[#1f4a2e] to-[#0f2618] flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute inset-0 opacity-[0.03]" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
      }}></div>

      <div className="relative z-10 w-full max-w-[380px]">
        <div className="text-center mb-8">
          <img
            src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
            alt="Real Food Markets"
            className="h-10 brightness-0 invert mx-auto mb-4"
          />
          <p className="text-white/40 text-xs tracking-wider uppercase" data-testid="text-portal-label">
            Trader Portal
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl shadow-black/20 overflow-hidden">
          <div className="grid grid-cols-2 border-b border-zinc-100">
            <button
              onClick={() => setActiveTab("signin")}
              className={`py-3.5 text-sm font-semibold transition-colors relative ${
                activeTab === "signin"
                  ? "text-[#1a3824]"
                  : "text-zinc-400 hover:text-zinc-600"
              }`}
              data-testid="tab-signin"
            >
              Sign In
              {activeTab === "signin" && (
                <div className="absolute bottom-0 left-4 right-4 h-0.5 bg-[#1a3824] rounded-full"></div>
              )}
            </button>
            <button
              onClick={() => setActiveTab("register")}
              className={`py-3.5 text-sm font-semibold transition-colors relative ${
                activeTab === "register"
                  ? "text-[#1a3824]"
                  : "text-zinc-400 hover:text-zinc-600"
              }`}
              data-testid="tab-register"
            >
              Register Interest
              {activeTab === "register" && (
                <div className="absolute bottom-0 left-4 right-4 h-0.5 bg-[#1a3824] rounded-full"></div>
              )}
            </button>
          </div>

          <div className="p-6">
            {activeTab === "signin" ? (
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
                  className="w-full h-11 text-sm font-semibold bg-[#1a3824] hover:bg-[#254d32] text-white rounded-lg mt-2"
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
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-zinc-600 leading-relaxed">
                  We connect independent producers and makers with vibrant
                  communities across London. Choose your category to get
                  started.
                </p>

                <div className="space-y-2.5">
                  <button
                    onClick={() => window.location.href = '/register'}
                    className="group w-full text-left p-4 rounded-xl border border-zinc-200 hover:border-[#1a3824]/30 hover:bg-[#1a3824]/[0.02] transition-all"
                    data-testid="button-register-food"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-zinc-800 group-hover:text-[#1a3824]">
                          Food & Drink
                        </p>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          Street food, artisan produce, bakeries, beverages
                        </p>
                      </div>
                      <span className="text-zinc-300 group-hover:text-[#1a3824] transition-colors text-lg">
                        →
                      </span>
                    </div>
                  </button>

                  <button
                    onClick={() => window.location.href = '/register/craft'}
                    className="group w-full text-left p-4 rounded-xl border border-zinc-200 hover:border-[#1a3824]/30 hover:bg-[#1a3824]/[0.02] transition-all"
                    data-testid="button-register-craft"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-zinc-800 group-hover:text-[#1a3824]">
                          Craft & Design
                        </p>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          Handmade goods, jewellery, ceramics, art
                        </p>
                      </div>
                      <span className="text-zinc-300 group-hover:text-[#1a3824] transition-colors text-lg">
                        →
                      </span>
                    </div>
                  </button>
                </div>

                <p className="text-[11px] text-zinc-400 text-center pt-2">
                  Euston · Kings Cross · Canopy Market · Greenwich · Elephant Park · Duke of York Square
                </p>
              </div>
            )}
          </div>
        </div>

        <p className="text-[10px] text-white/20 text-center mt-6">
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
