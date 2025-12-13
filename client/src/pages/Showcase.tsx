import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Download, 
  CheckCircle2, 
  ShieldCheck, 
  LayoutDashboard, 
  CalendarDays,
  Users
} from "lucide-react";
import Dashboard from "@/pages/Dashboard";
import OrganiserDashboard from "@/pages/organiser/OrganiserDashboard";
import StaffInductions from "@/pages/StaffInductions";
import Schedule from "@/pages/Schedule";
import { useRef } from "react";

const BrowserFrame = ({ children, url, title }: { children: React.ReactNode, url: string, title: string }) => (
  <div className="rounded-xl overflow-hidden border shadow-2xl bg-white my-8 break-inside-avoid">
    {/* Browser Chrome */}
    <div className="bg-muted/50 border-b p-3 flex items-center gap-4">
      <div className="flex gap-1.5">
        <div className="w-3 h-3 rounded-full bg-red-400/80" />
        <div className="w-3 h-3 rounded-full bg-amber-400/80" />
        <div className="w-3 h-3 rounded-full bg-emerald-400/80" />
      </div>
      <div className="flex-1 bg-white border rounded-md px-3 py-1 text-xs text-muted-foreground font-mono truncate flex items-center justify-center max-w-md mx-auto shadow-sm">
        <span className="opacity-50 mr-2">🔒</span> realfoodfestival.portal.com{url}
      </div>
    </div>
    {/* Content viewport - scaled to fit if needed */}
    <div className="relative h-[600px] overflow-hidden bg-background">
      <div className="absolute inset-0 origin-top transform scale-[0.65] w-[153.8%] h-[153.8%] overflow-hidden pointer-events-none">
        {children}
      </div>
    </div>
    <div className="p-4 bg-muted/10 border-t">
      <h3 className="font-bold text-lg">{title}</h3>
    </div>
  </div>
);

export default function Showcase() {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans">
      {/* Floating Action Button */}
      <div className="fixed top-6 right-6 z-50 print:hidden animate-in fade-in slide-in-from-top-4">
        <Button onClick={handlePrint} size="lg" className="shadow-xl bg-primary hover:bg-primary/90">
          <Download className="mr-2 h-4 w-4" /> Download PDF / Print
        </Button>
      </div>

      <div className="max-w-[1100px] mx-auto p-12 space-y-24 print:p-0 print:space-y-12">
        
        {/* COVER PAGE */}
        <section className="min-h-[80vh] flex flex-col justify-center text-center space-y-8 print:min-h-screen print:justify-center">
          <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <img 
              src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" 
              alt="Real Food Festival" 
              className="h-12 w-12 brightness-0" 
            />
          </div>
          
          <h1 className="text-6xl font-serif font-bold text-slate-900 tracking-tight">
            Trader Portal & <br/>
            Compliance System
          </h1>
          
          <p className="text-2xl text-slate-500 max-w-2xl mx-auto font-light leading-relaxed">
            A specialized platform to streamline operations, automate compliance, and enhance safety for Real Food Festival markets.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto mt-12 text-left">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100">
              <ShieldCheck className="h-8 w-8 text-emerald-600 mb-4" />
              <h3 className="font-bold text-lg mb-2">Automated Compliance</h3>
              <p className="text-slate-600">Self-service document uploads with automated expiry tracking for PLI and RAMS.</p>
            </div>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100">
              <Users className="h-8 w-8 text-blue-600 mb-4" />
              <h3 className="font-bold text-lg mb-2">Staff Inductions</h3>
              <p className="text-slate-600">Venue-specific induction matrix ensuring only cleared staff work at sensitive locations.</p>
            </div>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100">
              <LayoutDashboard className="h-8 w-8 text-purple-600 mb-4" />
              <h3 className="font-bold text-lg mb-2">Live Ops Center</h3>
              <p className="text-slate-600">Real-time visibility of market days, check-ins, and trader status.</p>
            </div>
          </div>
          
          <div className="pt-12 text-sm text-slate-400 uppercase tracking-widest font-semibold print:absolute print:bottom-12 print:left-0 print:right-0">
            Proposal for Real Food Festival
          </div>
        </section>

        {/* SECTION 1: TRADER EXPERIENCE */}
        <section className="break-before-page">
          <div className="mb-8">
            <Badge className="mb-4 bg-blue-100 text-blue-700 hover:bg-blue-100 border-none px-3 py-1">Trader Experience</Badge>
            <h2 className="text-4xl font-serif font-bold mb-4">The Trader Dashboard</h2>
            <p className="text-xl text-slate-600 max-w-3xl">
              A central hub for traders to manage their business. The "Action Required" banner immediately highlights expiring documents, reducing the need for manual chasing.
            </p>
          </div>

          <BrowserFrame url="/dashboard" title="Trader Dashboard: Compliance alerts & quick actions">
            <Dashboard />
          </BrowserFrame>
          
          <div className="grid grid-cols-2 gap-8 mt-8">
            <div className="flex gap-4 items-start">
              <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 text-emerald-700 font-bold">1</div>
              <div>
                <h4 className="font-bold text-lg">Self-Service Compliance</h4>
                <p className="text-slate-600">Traders can see exactly what's missing and upload it directly. The progress bar gamifies completion.</p>
              </div>
            </div>
            <div className="flex gap-4 items-start">
              <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 text-emerald-700 font-bold">2</div>
              <div>
                <h4 className="font-bold text-lg">Next Market Info</h4>
                <p className="text-slate-600">Critical information for the upcoming market day is front-and-center, with one click to submit staff details.</p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: STAFF INDUCTIONS */}
        <section className="break-before-page">
          <div className="mb-8">
            <Badge className="mb-4 bg-purple-100 text-purple-700 hover:bg-purple-100 border-none px-3 py-1">Safety & Liability</Badge>
            <h2 className="text-4xl font-serif font-bold mb-4">Staff Induction Matrix</h2>
            <p className="text-xl text-slate-600 max-w-3xl">
              Eliminate liability risks by ensuring every staff member is inducted for the specific venue they are working at (e.g., King's Cross vs. Euston).
            </p>
          </div>

          <BrowserFrame url="/staff-inductions" title="Induction Management: Venue-specific tracking">
            <StaffInductions />
          </BrowserFrame>
        </section>

        {/* SECTION 3: ORGANISER CONTROL */}
        <section className="break-before-page">
          <div className="mb-8">
            <Badge className="mb-4 bg-amber-100 text-amber-700 hover:bg-amber-100 border-none px-3 py-1">Organiser Tools</Badge>
            <h2 className="text-4xl font-serif font-bold mb-4">Organiser Command Center</h2>
            <p className="text-xl text-slate-600 max-w-3xl">
              Your "morning coffee" view. See everything that needs attention—approvals, expiring docs, and market capacity—in one glance.
            </p>
          </div>

          <BrowserFrame url="/organiser/dashboard" title="Admin Dashboard: Overview of all operations">
            <OrganiserDashboard />
          </BrowserFrame>

           <div className="grid grid-cols-3 gap-6 mt-8">
            <div className="p-4 border rounded-lg bg-slate-50">
              <h4 className="font-bold mb-2">1-Click Approvals</h4>
              <p className="text-sm text-slate-600">Review and approve RAMS/PLI directly from the dashboard without opening emails.</p>
            </div>
            <div className="p-4 border rounded-lg bg-slate-50">
              <h4 className="font-bold mb-2">Live Capacity</h4>
              <p className="text-sm text-slate-600">See real-time booking numbers for upcoming markets to manage space effectively.</p>
            </div>
            <div className="p-4 border rounded-lg bg-slate-50">
              <h4 className="font-bold mb-2">Compliance Alerts</h4>
              <p className="text-sm text-slate-600">The red "Compliance Alert" box shows exactly how many traders are at risk.</p>
            </div>
          </div>
        </section>

         {/* SECTION 4: SCHEDULE & LIVE OPS */}
         <section className="break-before-page">
          <div className="mb-8">
            <Badge className="mb-4 bg-pink-100 text-pink-700 hover:bg-pink-100 border-none px-3 py-1">Live Operations</Badge>
            <h2 className="text-4xl font-serif font-bold mb-4">Live Event Management</h2>
            <p className="text-xl text-slate-600 max-w-3xl">
              Clear distinction between upcoming, past, and "Live Now" events helps traders and staff stay synchronized on market day.
            </p>
          </div>

          <BrowserFrame url="/schedule" title="Full Schedule: Live event tracking">
            <Schedule />
          </BrowserFrame>
        </section>

        <section className="break-before-page min-h-[50vh] flex flex-col items-center justify-center text-center">
           <h2 className="text-3xl font-serif font-bold mb-6">Ready to streamline your operations?</h2>
           <p className="text-xl text-slate-600 max-w-2xl mb-12">
             This system is designed to grow with Real Food Festival, ensuring safety and compliance without the administrative burden.
           </p>
           
           <div className="p-8 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50 max-w-md w-full">
             <div className="text-sm uppercase tracking-widest text-slate-400 font-bold mb-2">Contact</div>
             <div className="font-bold text-lg">[Your Name]</div>
             <div className="text-slate-600">[Your Email]</div>
             <div className="text-slate-600">[Your Phone]</div>
           </div>
        </section>

      </div>
      
      {/* Print Styles */}
      <style>{`
        @media print {
          @page { margin: 0; size: auto; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .break-before-page { page-break-before: always; }
          .break-inside-avoid { break-inside: avoid; }
        }
      `}</style>
    </div>
  );
}
