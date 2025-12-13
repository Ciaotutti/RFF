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
  <div className="break-inside-avoid print:mb-4 mb-8">
    <div className="rounded-xl overflow-hidden border shadow-lg bg-white mb-3 print:shadow-none print:border-slate-300 print:mb-1">
      {/* Browser Chrome */}
      <div className="bg-muted/50 border-b p-2 flex items-center gap-2 print:bg-slate-100 print:p-1">
        <div className="flex gap-1">
          <div className="w-2.5 h-2.5 rounded-full bg-slate-300 print:w-1.5 print:h-1.5" />
          <div className="w-2.5 h-2.5 rounded-full bg-slate-300 print:w-1.5 print:h-1.5" />
          <div className="w-2.5 h-2.5 rounded-full bg-slate-300 print:w-1.5 print:h-1.5" />
        </div>
      </div>
      <img src={src} alt={title} className="w-full h-auto block" />
    </div>
    <div className="px-1">
      <h3 className="font-bold text-lg text-slate-900 leading-tight print:text-sm">{title}</h3>
      <p className="text-sm text-slate-500 mt-1 leading-snug print:text-xs print:mt-0.5">{description}</p>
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

      <div className="max-w-[1100px] mx-auto p-12 print:p-0 print:max-w-none">
        
        {/* COVER PAGE */}
        <section className="min-h-screen flex flex-col justify-center text-center space-y-8 break-after-page print:min-h-0 print:h-auto print:block print:space-y-4">
          <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6 print:mb-2 print:w-16 print:h-16">
            <img 
              src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" 
              alt="Real Food Festival" 
              className="h-12 w-12 brightness-0 print:h-8 print:w-8" 
            />
          </div>
          
          <h1 className="text-6xl font-serif font-bold text-slate-900 tracking-tight print:text-4xl print:mb-2">
            Trader Portal & <br/>
            Compliance System
          </h1>
          
          <p className="text-2xl text-slate-500 max-w-2xl mx-auto font-light leading-relaxed print:text-lg print:mb-4">
            A specialized platform to streamline operations, automate compliance, and enhance safety for Real Food Festival markets.
          </p>

          <div className="grid grid-cols-3 gap-6 max-w-4xl mx-auto mt-12 text-left print:mt-6 print:gap-3">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 print:p-3 print:border-slate-200">
              <ShieldCheck className="h-8 w-8 text-emerald-600 mb-4 print:h-5 print:w-5 print:mb-1" />
              <h3 className="font-bold text-lg mb-2 print:text-base print:mb-1">Automated Compliance</h3>
              <p className="text-slate-600 print:text-xs">Self-service document uploads with automated expiry tracking.</p>
            </div>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 print:p-3 print:border-slate-200">
              <Users className="h-8 w-8 text-blue-600 mb-4 print:h-5 print:w-5 print:mb-1" />
              <h3 className="font-bold text-lg mb-2 print:text-base print:mb-1">Staff Inductions</h3>
              <p className="text-slate-600 print:text-xs">Venue-specific induction matrix ensuring site safety.</p>
            </div>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 print:p-3 print:border-slate-200">
              <LayoutDashboard className="h-8 w-8 text-purple-600 mb-4 print:h-5 print:w-5 print:mb-1" />
              <h3 className="font-bold text-lg mb-2 print:text-base print:mb-1">Live Ops Center</h3>
              <p className="text-slate-600 print:text-xs">Real-time visibility of market days and check-ins.</p>
            </div>
          </div>
          
          <div className="mt-auto pt-12 pb-12 text-sm text-slate-400 uppercase tracking-widest font-semibold print:static print:mt-8 print:pt-4 print:pb-0">
            Proposal for Real Food Festival
          </div>
        </section>

        {/* PAGE 2: TRADER EXPERIENCE */}
        <section className="break-after-page py-8 print:py-1 print:block print:h-auto">
          <div className="mb-8 border-b pb-4 print:mb-2 print:pb-2">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-serif font-bold print:text-xl">The Trader Experience</h2>
              <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50 print:scale-90">Frontend Portal</Badge>
            </div>
            <p className="text-lg text-slate-500 mt-2 print:text-sm print:mt-1">
              A professional, branded interface for traders to manage their business and compliance obligations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 print:grid-cols-3 print:gap-3">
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
              description="" 
            />
          </div>
        </section>

        {/* PAGE 3: COMPLIANCE & SAFETY */}
        <section className="break-after-page py-8 print:py-1 print:block print:h-auto">
          <div className="mb-8 border-b pb-4 print:mb-2 print:pb-2">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-serif font-bold print:text-xl">Compliance & Safety</h2>
              <Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50 print:scale-90">Risk Management</Badge>
            </div>
            <p className="text-lg text-slate-500 mt-2 print:text-sm print:mt-1">
              Tools to ensure every trader and staff member is compliant, inducted, and safe to work.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 print:grid-cols-3 print:gap-3">
            <ScreenshotCard 
              src={images.complianceDocs} 
              title="Self-Service Compliance" 
              description="Traders upload their own PLI and RAMS. The system tracks expiry dates automatically." 
            />
            <ScreenshotCard 
              src={images.inductions} 
              title="Staff Induction Matrix" 
              description="Venue-specific tracking ensures staff are inducted for the right locations." 
            />
            <ScreenshotCard 
              src={images.schedule} 
              title="Live Event Schedule" 
              description="Real-time 'Live Now' status and check-in tools for market days." 
            />
          </div>
        </section>

        {/* PAGE 4: ORGANISER CONTROL */}
        <section className="break-after-page py-8 print:py-1 print:block print:h-auto">
          <div className="mb-8 border-b pb-4 print:mb-2 print:pb-2">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-serif font-bold print:text-xl">Organiser Command Center</h2>
              <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50 print:scale-90">Admin Tools</Badge>
            </div>
            <p className="text-lg text-slate-500 mt-2 print:text-sm print:mt-1">
              A powerful dashboard for your team to oversee operations, approve docs, and manage events.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 print:grid-cols-3 print:gap-3">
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
        <section className="py-8 print:py-1 print:block print:h-auto">
          <div className="mb-8 border-b pb-4 print:mb-2 print:pb-2">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-serif font-bold print:text-xl">Detailed Management</h2>
              <Badge variant="outline" className="text-purple-600 border-purple-200 bg-purple-50 print:scale-90">Data & Records</Badge>
            </div>
            <p className="text-lg text-slate-500 mt-2 print:text-sm print:mt-1">
              Comprehensive records for every trader, document, and interaction.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 print:grid-cols-3 print:gap-3">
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
          .break-after-page { page-break-after: always; break-after: page; }
          .break-inside-avoid { page-break-inside: avoid; break-inside: avoid; }
        }
      `}</style>
    </div>
  );
}
