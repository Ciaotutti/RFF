import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { mockTrader } from "@/lib/mockData";
import { FileText, Upload, CheckCircle2, AlertTriangle, XCircle, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

interface DocItemProps {
  title: string;
  description: string;
  status: 'valid' | 'expired' | 'missing' | 'pending';
  expiry?: string;
  onUpload: () => void;
}

function DocItem({ title, description, status, expiry, onUpload }: DocItemProps) {
  const getStatusColor = (s: string) => {
    switch(s) {
      case 'valid': return "text-emerald-600 bg-emerald-50 border-emerald-100";
      case 'expired': return "text-red-600 bg-red-50 border-red-100";
      case 'missing': return "text-amber-600 bg-amber-50 border-amber-100";
      default: return "text-muted-foreground bg-muted border-muted";
    }
  };

  const getIcon = (s: string) => {
    switch(s) {
      case 'valid': return <CheckCircle2 className="h-5 w-5" />;
      case 'expired': return <XCircle className="h-5 w-5" />;
      case 'missing': return <AlertTriangle className="h-5 w-5" />;
      default: return <Clock className="h-5 w-5" />;
    }
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg bg-card hover:bg-muted/10 transition-colors gap-4">
      <div className="flex items-start gap-4">
        <div className="p-2 bg-muted rounded-md mt-1">
          <FileText className="h-6 w-6 text-foreground/70" />
        </div>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-medium text-lg leading-none">{title}</h3>
            <Badge variant="outline" className={`capitalize ${getStatusColor(status)}`}>
              {status}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
          {expiry && (
            <p className="text-xs text-muted-foreground mt-1">
              Expires: <span className={status === 'expired' ? "text-red-600 font-medium" : ""}>{expiry}</span>
            </p>
          )}
        </div>
      </div>
      <Button onClick={onUpload} variant={status === 'valid' ? "outline" : "default"}>
        <Upload className="h-4 w-4 mr-2" />
        {status === 'valid' ? 'Update' : 'Upload'}
      </Button>
    </div>
  );
}

export default function Documents() {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);

  const handleUpload = (docName: string) => {
    setIsUploading(true);
    // Simulate upload
    setTimeout(() => {
      setIsUploading(false);
      toast({
        title: "Document Uploaded",
        description: `${docName} has been successfully uploaded for review.`,
      });
    }, 1500);
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Compliance Documents</h1>
          <p className="text-muted-foreground mt-1">Manage your mandatory trading documentation.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Required Documents</CardTitle>
            <CardDescription>
              All documents must be valid and up to date to trade.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            
            <DocItem 
              title="Public Liability Insurance (PLI)" 
              description="Minimum coverage of £5m required."
              status="expired"
              expiry={mockTrader.documents.pliExpiry}
              onUpload={() => handleUpload("PLI Certificate")}
            />

            <DocItem 
              title="Risk Assessment (RAMS)" 
              description="Detailed risk assessment for your stall setup and operations."
              status="valid"
              expiry="2026-01-01"
              onUpload={() => handleUpload("RAMS")}
            />

            <DocItem 
              title="Food Hygiene Certificate" 
              description="Level 2 or higher for all handling staff."
              status="valid"
              expiry="2025-12-15"
              onUpload={() => handleUpload("Hygiene Certificate")}
            />

            <DocItem 
              title="Gas Safety Certificate" 
              description="Required for any gas equipment (LPG)."
              status="missing"
              onUpload={() => handleUpload("Gas Safety")}
            />

          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Induction</CardTitle>
            <CardDescription>Mandatory site induction for all staff.</CardDescription>
          </CardHeader>
          <CardContent>
             <div className="flex items-center justify-between p-4 bg-emerald-50 border border-emerald-100 rounded-lg">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                  <div>
                    <h3 className="font-medium text-emerald-900">Site Induction Complete</h3>
                    <p className="text-sm text-emerald-700">Completed on Jan 15, 2025</p>
                  </div>
                </div>
                <Button variant="ghost" className="text-emerald-700 hover:text-emerald-800 hover:bg-emerald-100">View Certificate</Button>
             </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
