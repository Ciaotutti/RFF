import OrganiserLayout from "@/components/OrganiserLayout";
import { safeUrl } from "@/lib/safeUrl";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { 
  AlertCircle,
  Clock,
  Loader2,
  ExternalLink,
  CheckCircle,
  XCircle,
  Eye,
  Sparkles
} from "lucide-react";
import { Link } from "wouter";
import type { ComplianceDocument, Trader } from "@shared/schema";
import OrganiserDocumentDetailsDialog from "@/components/OrganiserDocumentDetailsDialog";

interface DocumentWithTrader extends ComplianceDocument {
  trader: Trader;
}

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  insurance: 'Insurance',
  food_hygiene_certificate: 'Food Hygiene Certificate',
  haccp: 'HACCP',
  risk_assessment: 'Risk Assessment',
  fire_risk_assessment: 'Fire Risk Assessment',
  food_business_registration: 'Food Business Registration',
  food_hygiene_rating: 'Food Hygiene Rating',
  gas_safety_certificate: 'Gas Safety Certificate',
  pat_certificate: 'PAT Certificate'
};

export default function OrganiserApprovals() {
  const { toast } = useToast();
  const [pendingDocuments, setPendingDocuments] = useState<DocumentWithTrader[]>([]);
  const [expiredDocuments, setExpiredDocuments] = useState<DocumentWithTrader[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("pending");
  const [selectedDocument, setSelectedDocument] = useState<DocumentWithTrader | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);

  const handleViewDetails = (doc: DocumentWithTrader) => {
    setSelectedDocument(doc);
    setDetailsDialogOpen(true);
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const [pendingRes, expiredRes] = await Promise.all([
        fetch('/api/documents/pending'),
        fetch('/api/documents/expired')
      ]);
      
      if (pendingRes.ok) {
        const pendingData = await pendingRes.json();
        setPendingDocuments(pendingData);
      }
      if (expiredRes.ok) {
        const expiredData = await expiredRes.json();
        setExpiredDocuments(expiredData);
      }
    } catch (error) {
      console.error('Failed to fetch documents:', error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load documents. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (documentId: string) => {
    try {
      const res = await fetch(`/api/documents/${documentId}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'approved' })
      });
      if (res.ok) {
        fetchDocuments();
      } else {
        const errorData = await res.json().catch(() => null);
        toast({
          variant: "destructive",
          title: "Cannot Approve",
          description: errorData?.error || "Failed to approve document.",
        });
      }
    } catch (error) {
      console.error('Failed to approve document:', error);
      toast({ variant: "destructive", title: "Error", description: "Failed to approve document. Please try again." });
    }
  };

  const handleReject = async (documentId: string) => {
    try {
      const res = await fetch(`/api/documents/${documentId}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'rejected' })
      });
      if (res.ok) {
        fetchDocuments();
      }
    } catch (error) {
      console.error('Failed to reject document:', error);
      toast({ variant: "destructive", title: "Error", description: "Failed to reject document. Please try again." });
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const renderDocumentList = (documents: DocumentWithTrader[], type: 'pending' | 'expired') => {
    if (documents.length === 0) {
      return (
        <Card className="border-dashed">
          <CardContent className="py-8 text-center">
            <CheckCircle className="h-10 w-10 mx-auto text-emerald-500 mb-2" />
            <p className="font-medium text-foreground mb-1">
              {type === 'pending' ? 'All caught up!' : 'No expired documents'}
            </p>
            <p className="text-sm text-muted-foreground">
              {type === 'pending' 
                ? 'There are no documents waiting for your review.' 
                : 'All trader documents are within their validity period.'}
            </p>
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="space-y-3">
        {documents.map((doc) => (
          <Card key={doc.id} className="hover:shadow-md transition-shadow" data-testid={`card-document-${doc.id}`}>
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    type === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {type === 'pending' ? <Clock className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
                  </div>
                  
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium truncate" data-testid={`text-trader-name-${doc.id}`}>
                        {doc.trader?.businessName || 'Unknown Trader'}
                      </span>
                      <Badge variant={type === 'pending' ? 'secondary' : 'destructive'} className="text-xs">
                        {type === 'pending' ? 'Pending Review' : 'Expired'}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {DOCUMENT_TYPE_LABELS[doc.documentType] || doc.documentType}
                      </span>
                      {doc.expiryDate && (
                        <span>
                          {type === 'expired' ? 'Expired: ' : 'Expires: '}
                          {formatDate(doc.expiryDate)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 flex-wrap">
                  {doc.fileUrl && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewDetails(doc)}
                        data-testid={`button-view-details-${doc.id}`}
                      >
                        <Sparkles className="h-4 w-4 mr-1" />
                        Details
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => { const u = safeUrl(doc.fileUrl); if (u) window.open(u, '_blank', 'noopener,noreferrer'); }}
                        data-testid={`button-view-file-${doc.id}`}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                    </>
                  )}
                  
                  {type === 'pending' && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                        onClick={() => handleApprove(doc.id)}
                        data-testid={`button-approve-${doc.id}`}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => handleReject(doc.id)}
                        data-testid={`button-reject-${doc.id}`}
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Reject
                      </Button>
                    </>
                  )}
                  
                  <Link href={`/organiser/traders/${doc.traderId}`}>
                    <Button variant="ghost" size="sm" data-testid={`button-view-trader-${doc.id}`}>
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  if (isLoading) {
    return (
      <OrganiserLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </OrganiserLayout>
    );
  }

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4 mb-6">
          <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">Document Approvals</h1>
          <p className="text-muted-foreground mt-1" data-testid="text-page-description">Review and manage trader compliance documents</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="grid grid-cols-2 gap-4 mb-4">
            <Card 
              className={`cursor-pointer transition-all hover:shadow-md border-l-4 border-primary/20 ${activeTab === 'pending' ? 'ring-2 ring-amber-500 bg-amber-50/50' : ''}`} 
              onClick={() => setActiveTab('pending')}
              data-testid="card-pending-summary"
            >
              <CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-amber-100 flex items-center justify-center">
                    <Clock className="h-6 w-6 text-amber-600" />
                  </div>
                  <div>
                    <span className="text-3xl font-bold text-amber-600" data-testid="text-pending-count">{pendingDocuments.length}</span>
                    <p className="text-sm text-muted-foreground" data-testid="label-pending-review">Pending Review</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card 
              className={`cursor-pointer transition-all hover:shadow-md border-l-4 border-primary/20 ${activeTab === 'expired' ? 'ring-2 ring-red-500 bg-red-50/50' : ''}`} 
              onClick={() => setActiveTab('expired')}
              data-testid="card-expired-summary"
            >
              <CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center">
                    <AlertCircle className="h-6 w-6 text-red-600" />
                  </div>
                  <div>
                    <span className="text-3xl font-bold text-red-600" data-testid="text-expired-count">{expiredDocuments.length}</span>
                    <p className="text-sm text-muted-foreground" data-testid="label-expired">Expired Documents</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="pending" className="flex items-center gap-2" data-testid="tab-pending">
              <Clock className="h-4 w-4" />
              Pending ({pendingDocuments.length})
            </TabsTrigger>
            <TabsTrigger value="expired" className="flex items-center gap-2" data-testid="tab-expired">
              <AlertCircle className="h-4 w-4" />
              Expired ({expiredDocuments.length})
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="pending" className="mt-4">
            {renderDocumentList(pendingDocuments, 'pending')}
          </TabsContent>
          
          <TabsContent value="expired" className="mt-4">
            {renderDocumentList(expiredDocuments, 'expired')}
          </TabsContent>
        </Tabs>
      </div>

      <OrganiserDocumentDetailsDialog
        document={selectedDocument}
        traderName={selectedDocument?.trader?.businessName}
        open={detailsDialogOpen}
        onOpenChange={setDetailsDialogOpen}
      />
    </OrganiserLayout>
  );
}
