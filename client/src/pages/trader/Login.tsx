import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { Loader2, LogIn, UserPlus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useEffect } from "react";
import { useLocation } from "wouter";

export default function Login() {
  const { isAuthenticated, isLoading, login } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (isAuthenticated) {
      setLocation("/organiser/dashboard");
    }
  }, [isAuthenticated, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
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
          <h1 className="text-4xl font-serif font-bold mb-4">Supporting Independent<br/>Food Producers</h1>
          <p className="text-lg opacity-90 max-w-md">Join our community of artisan traders and bring real food to the heart of London.</p>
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
            <h2 className="text-3xl font-serif font-bold text-foreground">Welcome</h2>
            <p className="text-muted-foreground mt-2">Sign in to access the Market Management Platform.</p>
          </div>

          <div className="space-y-4">
            <Button
              data-testid="button-login"
              onClick={login}
              className="w-full h-12 text-base shadow-md hover:shadow-lg transition-all"
            >
              <LogIn className="mr-2 h-5 w-5" />
              Sign In
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-muted"></span>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">New Trader?</span>
              </div>
            </div>

            <Link href="/register">
              <Button
                data-testid="button-register"
                variant="outline"
                className="w-full h-11 border-primary/20 hover:bg-primary/5 text-primary"
              >
                <UserPlus className="mr-2 h-4 w-4" />
                Register Interest
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
