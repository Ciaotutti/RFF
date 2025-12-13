import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Download, 
  ShieldCheck, 
  Users, 
  LayoutDashboard,
} from "lucide-react";

// Image Assets
const images = {
  login: "/showcase_images/login.png",
  registration: "/showcase_images/registration.png",
  traderDashboard: "/showcase_images/trader-dashboard-full.png",
  complianceDocs: "/showcase_images/compliance-docs.png",
  schedule: "/showcase_images/schedule.png",
  inductions: "/showcase_images/inductions.png",
  organiserDashboard: "/showcase_images/organiser-dashboard.png",
  organiserApprovals: "/showcase_images/organiser-approvals.png",
  organiserEvents: "/showcase_images/organiser-events.png",
  organiserTraderList: "/showcase_images/organiser-trader-list.png",
  organiserTraderDetail: "/showcase_images/organiser-trader-detail.png",
  organiserDocReview: "/showcase_images/organiser-doc-review.png",
};

const ScreenshotCard = ({ src, title, description }: { src: string, title: string, description: string }) => (
  <div className="break-inside-avoid mb-8">
    <div className="rounded-xl overflow-hidden border shadow-lg bg-white mb-3">
      {/* Browser Chrome */}
      <div className="bg-muted/50 border-b p-2 flex items-center gap-2">
        <div className="flex gap-1">
          <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
        </div>
      </div>
      <img src={src} alt={title} className="w-full h-auto block" />
    </div>
    <div className="px-1">
      <h3 className="font-bold text-lg text-slate-900 leading-tight">{title}</h3>
      <p className="text-sm text-slate-500 mt-1 leading-snug">{description}</p>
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

      <div className="max-w-[1100px] mx-auto p-12 print:p-0">
        
        {/* COVER PAGE */}
        <section className="min-h-screen flex flex-col justify-center text-center space-y-8 break-after-page">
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

          <div className="grid grid-cols-3 gap-6 max-w-4xl mx-auto mt-12 text-left">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100">
              <ShieldCheck className="h-8 w-8 text-emerald-600 mb-4" />
              <h3 className="font-bold text-lg mb-2">Automated Compliance</h3>
              <p className="text-slate-600">Self-service document uploads with automated expiry tracking.</p>
            </div>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100">
              <Users className="h-8 w-8 text-blue-600 mb-4" />
              <h3 className="font-bold text-lg mb-2">Staff Inductions</h3>
              <p className="text-slate-600">Venue-specific induction matrix ensuring site safety.</p>
            </div>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100">
              <LayoutDashboard className="h-8 w-8 text-purple-600 mb-4" />
              <h3 className="font-bold text-lg mb-2">Live Ops Center</h3>
              <p className="text-slate-600">Real-time visibility of market days and check-ins.</p>
            </div>
          </div>
          
          <div className="mt-auto pt-12 pb-12 text-sm text-slate-400 uppercase tracking-widest font-semibold">
            Proposal for Real Food Festival
          </div>
        </section>

        {/* PAGE 2: TRADER EXPERIENCE */}
        <section className="break-after-page py-8">
          <div className="mb-8 border-b pb-4">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-serif font-bold">The Trader Experience</h2>
              <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50">Frontend Portal</Badge>
            </div>
            <p className="text-lg text-slate-500 mt-2">
              A professional, branded interface for traders to manage their business and compliance obligations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <ScreenshotCard 
              src={images.login} 
              title="Professional Login" 
              description="Secure access for traders and staff, reinforcing your brand identity." 
            />
            <ScreenshotCard 
              src={images.registration} 
              title="Streamlined Onboarding" 
              description="Digital application forms replace messy email chains for new traders." 
            />
            <ScreenshotCard 
              src={images.traderDashboard} 
              title="Action-Oriented Dashboard" 
              description="Traders immediately see 'Action Required' alerts for expiring documents." 
            />
          </div>
        </section>

        {/* PAGE 3: COMPLIANCE & SAFETY */}
        <section className="break-after-page py-8">
          <div className="mb-8 border-b pb-4">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-serif font-bold">Compliance & Safety</h2>
              <Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50">Risk Management</Badge>
            </div>
            <p className="text-lg text-slate-500 mt-2">
              Tools to ensure every trader and staff member is compliant, inducted, and safe to work.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <ScreenshotCard 
              src={images.complianceDocs} 
              title="Self-Service Compliance" 
              description="Traders upload their own PLI and RAMS. The system tracks expiry dates automatically." 
            />
            <ScreenshotCard 
              src={images.inductions} 
              title="Staff Induction Matrix" 
              description="Venue-specific tracking ensures staff are inducted for the right locations (e.g., King's Cross)." 
            />
            <ScreenshotCard 
              src={images.schedule} 
              title="Live Event Schedule" 
              description="Real-time 'Live Now' status and check-in tools for market days." 
            />
          </div>
        </section>

        {/* PAGE 4: ORGANISER CONTROL */}
        <section className="break-after-page py-8">
          <div className="mb-8 border-b pb-4">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-serif font-bold">Organiser Command Center</h2>
              <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50">Admin Tools</Badge>
            </div>
            <p className="text-lg text-slate-500 mt-2">
              A powerful dashboard for your team to oversee operations, approve docs, and manage events.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <ScreenshotCard 
              src={images.organiserDashboard} 
              title="Operations Dashboard" 
              description="High-level overview of compliance status, pending approvals, and upcoming markets." 
            />
            <ScreenshotCard 
              src={images.organiserApprovals} 
              title="1-Click Approvals" 
              description="Review and approve RAMS/PLI documents directly from the dashboard." 
            />
            <ScreenshotCard 
              src={images.organiserEvents} 
              title="Capacity Management" 
              description="Track bookings and capacity for every market location in real-time." 
            />
          </div>
        </section>

        {/* PAGE 5: DEEP DIVE */}
        <section className="py-8">
          <div className="mb-8 border-b pb-4">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-serif font-bold">Detailed Management</h2>
              <Badge variant="outline" className="text-purple-600 border-purple-200 bg-purple-50">Data & Records</Badge>
            </div>
            <p className="text-lg text-slate-500 mt-2">
              Comprehensive records for every trader, document, and interaction.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <ScreenshotCard 
              src={images.organiserTraderList} 
              title="Trader Database" 
              description="Searchable database of all active, pending, and incomplete trader applications." 
            />
            <ScreenshotCard 
              src={images.organiserTraderDetail} 
              title="Detailed Profiles" 
              description="Full history of bookings, documents, and communication for each business." 
            />
            <ScreenshotCard 
              src={images.organiserDocReview} 
              title="Document Review" 
              description="Detailed view for inspecting certificates before approval." 
            />
          </div>
        </section>

      </div>
      
      {/* Print Styles */}
      <style>{`
        @media print {
          @page { margin: 0.5cm; size: A4 landscape; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .break-after-page { page-break-after: always; }
          .break-inside-avoid { break-inside: avoid; }
        }
      `}</style>
    </div>
  );
}
