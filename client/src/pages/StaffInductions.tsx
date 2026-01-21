import Layout from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Info, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const VENUES = [
  "King's Cross",
  "Euston Station",
  "Canopy Market",
  "Elephant Park",
  "Duke of York Sq"
];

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
            <div className="text-center py-8 text-muted-foreground">
              <p>No staff members added yet.</p>
              <p className="text-sm mt-2">Add staff members from your profile to track their inductions.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
