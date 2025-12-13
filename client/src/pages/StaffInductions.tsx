import Layout from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { mockTrader, VENUES } from "@/lib/mockData";
import { Info, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export default function StaffInductions() {
  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Staff Inductions</h1>
            <p className="text-muted-foreground mt-1">Manage site inductions for your team.</p>
          </div>
        </div>

        <Card className="shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Induction Matrix</CardTitle>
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
      </div>
    </Layout>
  );
}
