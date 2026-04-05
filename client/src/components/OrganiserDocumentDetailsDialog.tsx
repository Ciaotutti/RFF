import { safeUrl } from "@/lib/safeUrl";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { CheckCircle2, AlertTriangle, FileText, Calendar, Building, Shield, Hash, User } from "lucide-react";

interface ComplianceDocument {
  id: string;
  traderId: string;
  documentType: string;
  fileName: string;
  fileUrl: string;
  expiryDate: string | null;
  status: string;
  reviewNotes: string | null;
  uploadedAt: string | Date;
  reviewedAt: string | Date | null;
  aiExtractionStatus?: string | null;
  aiExtractionError?: string | null;
  confirmedByTrader?: boolean | null;
  confirmedAt?: string | Date | null;
  coverageAmount?: string | null;
  insurerName?: string | null;
  policyNumber?: string | null;
  insuredPartyName?: string | null;
  certificateNumber?: string | null;
  issuingAuthority?: string | null;
  hygieneRating?: string | null;
  engineerName?: string | null;
  issueDate?: string | null;
  extractedBusinessName?: string | null;
}

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  insurance: "Insurance",
  food_hygiene_certificate: "Food Hygiene Certificate",
  haccp: "HACCP",
  risk_assessment: "Risk Assessment",
  fire_risk_assessment: "Fire Risk Assessment",
  food_business_registration: "Food Business Registration",
  food_hygiene_rating: "Food Hygiene Rating",
  gas_safety_certificate: "Gas Safety Certificate",
  pat_certificate: "PAT Certificate",
};

interface OrganiserDocumentDetailsDialogProps {
  document: ComplianceDocument | null;
  traderName?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function OrganiserDocumentDetailsDialog({
  document,
  traderName,
  open,
  onOpenChange,
}: OrganiserDocumentDetailsDialogProps) {
  if (!document) return null;

  const isImage = document.fileUrl?.match(/\.(jpg|jpeg|png|gif|webp)$/i);
  const isPdf = document.fileUrl?.match(/\.pdf$/i);
  const hasExtractedData =
    document.aiExtractionStatus === "completed" ||
    document.coverageAmount ||
    document.insurerName ||
    document.certificateNumber ||
    document.issuingAuthority;

  const formatDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return "Not specified";
    return new Date(dateStr).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {DOCUMENT_TYPE_LABELS[document.documentType] || document.documentType}
          </DialogTitle>
          <DialogDescription>
            {traderName && `Document from ${traderName} - `}
            {document.fileName}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-0">
          <div className="flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm">Original Document</h3>
              <Badge
                variant="outline"
                className={
                  document.status === "approved"
                    ? "bg-emerald-50 text-emerald-700"
                    : document.status === "rejected"
                    ? "bg-red-50 text-red-700"
                    : "bg-amber-50 text-amber-700"
                }
              >
                {document.status}
              </Badge>
            </div>
            <div className="flex-1 border rounded-lg overflow-hidden bg-muted/30 min-h-[400px]">
              {isImage && safeUrl(document.fileUrl) && (
                <img
                  src={safeUrl(document.fileUrl)}
                  alt={document.fileName}
                  className="w-full h-full object-contain"
                  data-testid="organiser-document-preview-image"
                />
              )}
              {isPdf && safeUrl(document.fileUrl) && (
                <iframe
                  src={safeUrl(document.fileUrl)}
                  title={document.fileName}
                  className="w-full h-full min-h-[400px]"
                  data-testid="organiser-document-preview-pdf"
                />
              )}
              {!isImage && !isPdf && (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <div className="text-center">
                    <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Preview not available</p>
                    <Button
                      variant="link"
                      onClick={() => { const u = safeUrl(document.fileUrl); if (u) window.open(u, "_blank", "noopener,noreferrer"); }}
                      className="mt-2"
                    >
                      Open in new tab
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col min-h-0 overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm">Extracted Details</h3>
              <div className="flex items-center gap-2">
                {document.confirmedByTrader && (
                  <Badge className="bg-emerald-100 text-emerald-700" variant="outline">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Trader Confirmed
                  </Badge>
                )}
                {!document.confirmedByTrader && hasExtractedData && (
                  <Badge className="bg-amber-100 text-amber-700" variant="outline">
                    <AlertTriangle className="h-3 w-3 mr-1" />
                    Pending Confirmation
                  </Badge>
                )}
              </div>
            </div>

            {!hasExtractedData ? (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                <div className="text-center py-8">
                  <AlertTriangle className="h-10 w-10 mx-auto mb-2 opacity-50" />
                  <p className="font-medium">No extracted data</p>
                  <p className="text-sm mt-1">
                    The trader hasn't analyzed this document with AI yet.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4 pr-2">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-muted/30 rounded-lg p-3">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                      <Calendar className="h-3 w-3" />
                      Issue Date
                    </div>
                    <p className="font-medium" data-testid="detail-issue-date">
                      {formatDate(document.issueDate)}
                    </p>
                  </div>
                  <div className="bg-muted/30 rounded-lg p-3">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                      <Calendar className="h-3 w-3" />
                      Expiry Date
                    </div>
                    <p className="font-medium" data-testid="detail-expiry-date">
                      {formatDate(document.expiryDate)}
                    </p>
                  </div>
                </div>

                {document.extractedBusinessName && (
                  <div className="bg-muted/30 rounded-lg p-3">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                      <Building className="h-3 w-3" />
                      Business Name (from document)
                    </div>
                    <p className="font-medium" data-testid="detail-business-name">
                      {document.extractedBusinessName}
                    </p>
                  </div>
                )}

                {document.documentType === "insurance" && (
                  <>
                    <Separator />
                    <h4 className="font-medium text-sm">Insurance Details</h4>

                    {document.coverageAmount && (
                      <div className="bg-muted/30 rounded-lg p-3">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                          <Shield className="h-3 w-3" />
                          Coverage Amount
                        </div>
                        <p className="font-medium text-lg" data-testid="detail-coverage-amount">
                          {document.coverageAmount}
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      {document.insurerName && (
                        <div className="bg-muted/30 rounded-lg p-3">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                            <Building className="h-3 w-3" />
                            Insurer
                          </div>
                          <p className="font-medium" data-testid="detail-insurer-name">
                            {document.insurerName}
                          </p>
                        </div>
                      )}
                      {document.policyNumber && (
                        <div className="bg-muted/30 rounded-lg p-3">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                            <Hash className="h-3 w-3" />
                            Policy Number
                          </div>
                          <p className="font-medium" data-testid="detail-policy-number">
                            {document.policyNumber}
                          </p>
                        </div>
                      )}
                    </div>

                    {document.insuredPartyName && (
                      <div className="bg-muted/30 rounded-lg p-3">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                          <User className="h-3 w-3" />
                          Insured Party
                        </div>
                        <p className="font-medium" data-testid="detail-insured-party">
                          {document.insuredPartyName}
                        </p>
                      </div>
                    )}
                  </>
                )}

                {(document.certificateNumber || document.issuingAuthority) && (
                  <>
                    <Separator />
                    <h4 className="font-medium text-sm">Certificate Details</h4>
                    <div className="grid grid-cols-2 gap-4">
                      {document.certificateNumber && (
                        <div className="bg-muted/30 rounded-lg p-3">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                            <Hash className="h-3 w-3" />
                            Certificate Number
                          </div>
                          <p className="font-medium" data-testid="detail-certificate-number">
                            {document.certificateNumber}
                          </p>
                        </div>
                      )}
                      {document.issuingAuthority && (
                        <div className="bg-muted/30 rounded-lg p-3">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                            <Building className="h-3 w-3" />
                            Issuing Authority
                          </div>
                          <p className="font-medium" data-testid="detail-issuing-authority">
                            {document.issuingAuthority}
                          </p>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {document.hygieneRating && (
                  <div className="bg-muted/30 rounded-lg p-3">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                      Hygiene Rating
                    </div>
                    <p className="font-medium text-2xl" data-testid="detail-hygiene-rating">
                      {document.hygieneRating}/5
                    </p>
                  </div>
                )}

                {document.engineerName && (
                  <div className="bg-muted/30 rounded-lg p-3">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                      <User className="h-3 w-3" />
                      Engineer Name
                    </div>
                    <p className="font-medium" data-testid="detail-engineer-name">
                      {document.engineerName}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
