import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { mockMarkets, mockTrader, VENUES } from "@/lib/mockData";
import { 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  ArrowRight,
  CalendarDays,
  MapPin,
  FileText,
  Calendar,
  User,
  Info
} from "lucide-react";
import { Link } from "wouter";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export default function Dashboard() {
  const upcomingMarket = mockMarkets[0];
  
  // Calculate completion percentage
  const docs = Object.values(mockTrader.documents).filter(val => typeof val === 'boolean' && val === true).length;
  const totalDocs = 7; // As requested
  const progress = (docs / totalDocs) * 100;

  return (
    <Layout>
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">
              Hello, {mockTrader.businessName}
            </h1>
            <p className="text-muted-foreground mt-1">
              Welcome back to your trader portal.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">Status:</span>
            <Badge variant="default" className="bg-emerald-600 hover:bg-emerald-700">
              Active Trader
            </Badge>
          </div>
        </div>

        {/* Action Required Banner */}
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="md:col-span-2 border-l-4 border-l-amber-500 shadow-sm">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2 text-amber-600 font-medium">
                <AlertTriangle className="h-5 w-5" />
                Action Required
              </div>
              <CardTitle className="text-xl">PLI Certificate Expiring Soon</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                Your Public Liability Insurance expires on <strong>June 1st, 2025</strong>. 
                Please upload your renewed certificate before this date to continue trading.
              </p>
              <Link href="/documents">
                <Button variant="outline" className="border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 hover:border-amber-300">
                  Update Certificate
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Compliance Status</CardTitle>
              <CardDescription>Document completion</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-end justify-between text-sm">
                  <span>{docs} of {totalDocs} completed</span>
                  <span className="font-bold">{progress}%</span>
                </div>
                <Progress value={progress} className="h-2" />
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" /> Induction Complete
                  </div>
                  <div className="flex items-center gap-2 text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" /> H&S Form
                  </div>
                  <div className="flex items-center gap-2 text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" /> RAMS Submitted
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Staff Induction Matrix */}
        <Card className="shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Staff Inductions</CardTitle>
                <CardDescription>Site induction status for your team members per venue.</CardDescription>
              </div>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="max-w-xs">Staff must complete an induction for each site they work at.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left font-medium py-3 px-2 min-w-[150px]">Employee Name</th>
                    {VENUES.map(venue => (
                      <th key={venue} className="text-center font-medium py-3 px-2 text-muted-foreground min-w-[100px] whitespace-nowrap">
                        {venue}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {mockTrader.employees.map((employee) => (
                    <tr key={employee.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-2 font-medium">{employee.name}</td>
                      {VENUES.map(venue => (
                        <td key={`${employee.id}-${venue}`} className="py-3 px-2 text-center">
                          <Checkbox 
                            checked={employee.inductions[venue] || false} 
                            disabled 
                            aria-label={`Induction for ${employee.name} at ${venue}`}
                            className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Next Market */}
        <div className="space-y-4">
          <h2 className="text-2xl font-serif font-bold">Next Market</h2>
          <Card className="overflow-hidden shadow-md group border-primary/10">
            <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
            <div className="p-6 grid md:grid-cols-[2fr_1fr] gap-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-2xl font-bold text-primary mb-1">{upcomingMarket.name}</h3>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <MapPin className="h-4 w-4" />
                    {upcomingMarket.location}
                  </div>
                </div>
                
                <div className="flex gap-4">
                  <div className="bg-muted/50 p-3 rounded-lg border">
                    <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">Date</div>
                    <div className="flex items-center gap-2 font-medium">
                      <CalendarDays className="h-4 w-4 text-primary" />
                      {upcomingMarket.nextDate}
                    </div>
                  </div>
                  <div className="bg-muted/50 p-3 rounded-lg border">
                    <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">Status</div>
                    <div className="flex items-center gap-2 font-medium text-amber-600">
                      <Clock className="h-4 w-4" />
                      Details Pending
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-center items-start md:items-end gap-3 border-t md:border-t-0 md:border-l pt-4 md:pt-0 md:pl-6">
                <p className="text-sm text-muted-foreground text-left md:text-right">
                  Please confirm your staff details and equipment for this market day.
                </p>
                <Link href={`/market/${upcomingMarket.id}`}>
                  <Button className="w-full md:w-auto shadow-sm group-hover:translate-x-1 transition-transform">
                    Submit Details <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link href="/documents" className="bg-white p-4 rounded-xl border shadow-sm hover:shadow-md hover:border-primary/30 transition-all flex flex-col items-center justify-center gap-3 text-center h-32 group">
              <div className="h-10 w-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <FileText className="h-5 w-5" />
              </div>
              <span className="font-medium text-sm">Manage Documents</span>
          </Link>
          <Link href="/schedule" className="bg-white p-4 rounded-xl border shadow-sm hover:shadow-md hover:border-primary/30 transition-all flex flex-col items-center justify-center gap-3 text-center h-32 group">
              <div className="h-10 w-10 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Calendar className="h-5 w-5" />
              </div>
              <span className="font-medium text-sm">Full Schedule</span>
          </Link>
          <Link href="/profile" className="bg-white p-4 rounded-xl border shadow-sm hover:shadow-md hover:border-primary/30 transition-all flex flex-col items-center justify-center gap-3 text-center h-32 group">
              <div className="h-10 w-10 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <User className="h-5 w-5" />
              </div>
              <span className="font-medium text-sm">Trader Profile</span>
          </Link>
          <div className="bg-muted/30 p-4 rounded-xl border border-dashed flex flex-col items-center justify-center gap-2 text-center h-32 text-muted-foreground">
            <span className="text-xs">Need help?</span>
            <a href="mailto:support@realfoodfestival.co.uk" className="text-sm font-medium underline hover:text-primary">Contact Support</a>
          </div>
        </div>
      </div>
    </Layout>
  );
}
