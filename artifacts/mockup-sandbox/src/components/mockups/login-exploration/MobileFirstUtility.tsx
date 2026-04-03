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

function mockRedirectByRole(role: string) {
  if (role === "organiser") return "/organiser/dashboard";
  if (role === "market_manager") return "/market-manager";
  return "/dashboard";
}

export default function MobileFirstUtility() {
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
      <div className="px-6 pt-8 pb-4">
        <img
          src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
          alt="Real Food Markets"
          className="h-8"
        />
      </div>

      <div className="px-6 flex-1 flex flex-col">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-zinc-900" data-testid="text-login-title">
            Sign in
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Manage your bookings and profile
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-sm text-zinc-600">
              Email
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

        <div className="mt-8 pt-6 border-t border-zinc-100">
          <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider mb-3">
            New to Real Food Markets?
          </p>
          <div className="space-y-2">
            <Button
              variant="outline"
              className="w-full h-10 text-sm font-medium border-zinc-200 text-zinc-700 hover:bg-zinc-50 rounded-lg justify-between"
              onClick={() => window.location.href = '/register'}
              data-testid="button-register-food"
            >
              Register as Food & Drink trader
              <span className="text-zinc-400">→</span>
            </Button>
            <Button
              variant="outline"
              className="w-full h-10 text-sm font-medium border-zinc-200 text-zinc-700 hover:bg-zinc-50 rounded-lg justify-between"
              onClick={() => window.location.href = '/register/craft'}
              data-testid="button-register-craft"
            >
              Register as Craft & Design trader
              <span className="text-zinc-400">→</span>
            </Button>
          </div>
        </div>

        <div className="mt-auto pt-8 pb-6">
          <p className="text-[11px] text-zinc-300">
            &copy; {new Date().getFullYear()} Real Food Markets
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
