import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle2, AlertTriangle, Sparkles, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";

interface ComplianceDocument {
  id: string;
  traderId: string;
  documentType: string;
  fileName: string;
  fileUrl: string;
  expiryDate: string | null;
  status: string;
  reviewNotes: string | null;
  uploadedAt: string;
  reviewedAt: string | null;
  aiExtractionStatus?: string;
  aiExtractionError?: string | null;
  confirmedByTrader?: boolean;
  confirmedAt?: string | null;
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

interface DocumentReviewDialogProps {
  document: ComplianceDocument | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function DocumentReviewDialog({ 
  document, 
  open, 
  onOpenChange 
}: DocumentReviewDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    expiryDate: "",
    issueDate: "",
    extractedBusinessName: "",
    coverageAmount: "",
    insurerName: "",
    policyNumber: "",
    insuredPartyName: "",
    certificateNumber: "",
    issuingAuthority: "",
    hygieneRating: "",
    engineerName: "",
  });

  useEffect(() => {
    if (document) {
      setFormData({
        expiryDate: document.expiryDate || "",
        issueDate: document.issueDate || "",
        extractedBusinessName: document.extractedBusinessName || "",
        coverageAmount: document.coverageAmount || "",
        insurerName: document.insurerName || "",
        policyNumber: document.policyNumber || "",
        insuredPartyName: document.insuredPartyName || "",
        certificateNumber: document.certificateNumber || "",
        issuingAuthority: document.issuingAuthority || "",
        hygieneRating: document.hygieneRating || "",
        engineerName: document.engineerName || "",
      });
    }
  }, [document]);

  const parseMutation = useMutation({
    mutationFn: async ({ docId, traderId }: { docId: string; traderId: string }) => {
      const res = await fetch(`/api/documents/${docId}/parse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ traderId }),
      });
      if (!res.ok) throw new Error("Failed to parse document");
      return res.json();
    },
    onSuccess: (data) => {
      setFormData({
        expiryDate: data.expiryDate || "",
        issueDate: data.issueDate || "",
        extractedBusinessName: data.extractedBusinessName || "",
        coverageAmount: data.coverageAmount || "",
        insurerName: data.insurerName || "",
        policyNumber: data.policyNumber || "",
        insuredPartyName: data.insuredPartyName || "",
        certificateNumber: data.certificateNumber || "",
        issuingAuthority: data.issuingAuthority || "",
        hygieneRating: data.hygieneRating || "",
        engineerName: data.engineerName || "",
      });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      toast({
        title: "Document analyzed",
        description: "AI has extracted the document information. Please review and confirm.",
      });
    },
    onError: () => {
      toast({
        title: "Analysis failed",
        description: "Could not analyze the document. Please enter information manually.",
        variant: "destructive",
      });
    },
  });

  const confirmMutation = useMutation({
    mutationFn: async ({ docId, traderId, data }: { docId: string; traderId: string; data: typeof formData }) => {
      const res = await fetch(`/api/documents/${docId}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ traderId, ...data }),
      });
      if (!res.ok) throw new Error("Failed to confirm document");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      toast({
        title: "Document confirmed",
        description: "Document information has been saved successfully.",
      });
      onOpenChange(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save document information.",
        variant: "destructive",
      });
    },
  });

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleConfirm = () => {
    if (document) {
      confirmMutation.mutate({ docId: document.id, traderId: document.traderId, data: formData });
    }
  };

  const handleAnalyze = () => {
    if (document) {
      parseMutation.mutate({ docId: document.id, traderId: document.traderId });
    }
  };

  if (!document) return null;

  const isImage = document.fileUrl?.match(/\.(jpg|jpeg|png|gif|webp)$/i);
  const isPdf = document.fileUrl?.match(/\.pdf$/i);
  const isInsurance = document.documentType === "insurance";
  const isCertificate = ["food_hygiene_certificate", "haccp", "gas_safety_certificate", "pat_certificate"].includes(document.documentType);
  const isHygieneRating = document.documentType === "food_hygiene_rating";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Review: {DOCUMENT_TYPE_LABELS[document.documentType] || document.documentType}
          </DialogTitle>
          <DialogDescription>
            Review the document and confirm the extracted information. The AI reader can automatically extract key details.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-0">
          <div className="flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm">Original Document</h3>
              <Badge variant="outline" className="text-xs">
                {document.fileName}
              </Badge>
            </div>
            <div className="flex-1 border rounded-lg overflow-hidden bg-muted/30 min-h-[400px]">
              {isImage && (
                <img
                  src={document.fileUrl}
                  alt={document.fileName}
                  className="w-full h-full object-contain"
                  data-testid="document-preview-image"
                />
              )}
              {isPdf && (
                <iframe
                  src={document.fileUrl}
                  title={document.fileName}
                  className="w-full h-full min-h-[400px]"
                  data-testid="document-preview-pdf"
                />
              )}
              {!isImage && !isPdf && (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <div className="text-center">
                    <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Preview not available</p>
                    <Button
                      variant="link"
                      onClick={() => window.open(document.fileUrl, "_blank")}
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
              <h3 className="font-semibold text-sm">Extracted Information</h3>
              <div className="flex items-center gap-2">
                {document.confirmedByTrader && (
                  <Badge className="bg-emerald-100 text-emerald-700" variant="outline">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Confirmed
                  </Badge>
                )}
                {document.aiExtractionStatus === "completed" && !document.confirmedByTrader && (
                  <Badge className="bg-amber-100 text-amber-700" variant="outline">
                    <AlertTriangle className="h-3 w-3 mr-1" />
                    Pending Review
                  </Badge>
                )}
              </div>
            </div>

            <div className="space-y-4 pr-2">
              <Button
                onClick={handleAnalyze}
                disabled={parseMutation.isPending}
                variant="outline"
                className="w-full"
                data-testid="analyze-document-btn"
              >
                {parseMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Analyze with AI
                  </>
                )}
              </Button>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="expiryDate">Expiry Date</Label>
                    <Input
                      id="expiryDate"
                      type="date"
                      value={formData.expiryDate}
                      onChange={(e) => handleInputChange("expiryDate", e.target.value)}
                      data-testid="input-expiry-date"
                    />
                  </div>
                  <div>
                    <Label htmlFor="issueDate">Issue Date</Label>
                    <Input
                      id="issueDate"
                      type="date"
                      value={formData.issueDate}
                      onChange={(e) => handleInputChange("issueDate", e.target.value)}
                      data-testid="input-issue-date"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="extractedBusinessName">Business Name</Label>
                  <Input
                    id="extractedBusinessName"
                    value={formData.extractedBusinessName}
                    onChange={(e) => handleInputChange("extractedBusinessName", e.target.value)}
                    placeholder="Business name from document"
                    data-testid="input-business-name"
                  />
                </div>

                {isInsurance && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="coverageAmount">Coverage Amount</Label>
                        <Input
                          id="coverageAmount"
                          value={formData.coverageAmount}
                          onChange={(e) => handleInputChange("coverageAmount", e.target.value)}
                          placeholder="e.g., £5,000,000"
                          data-testid="input-coverage-amount"
                        />
                      </div>
                      <div>
                        <Label htmlFor="policyNumber">Policy Number</Label>
                        <Input
                          id="policyNumber"
                          value={formData.policyNumber}
                          onChange={(e) => handleInputChange("policyNumber", e.target.value)}
                          placeholder="Policy reference"
                          data-testid="input-policy-number"
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="insurerName">Insurer Name</Label>
                      <Input
                        id="insurerName"
                        value={formData.insurerName}
                        onChange={(e) => handleInputChange("insurerName", e.target.value)}
                        placeholder="Insurance company name"
                        data-testid="input-insurer-name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="insuredPartyName">Insured Party</Label>
                      <Input
                        id="insuredPartyName"
                        value={formData.insuredPartyName}
                        onChange={(e) => handleInputChange("insuredPartyName", e.target.value)}
                        placeholder="Name of insured party"
                        data-testid="input-insured-party"
                      />
                    </div>
                  </>
                )}

                {(isCertificate || isHygieneRating) && (
                  <>
                    <div>
                      <Label htmlFor="certificateNumber">Certificate Number</Label>
                      <Input
                        id="certificateNumber"
                        value={formData.certificateNumber}
                        onChange={(e) => handleInputChange("certificateNumber", e.target.value)}
                        placeholder="Certificate reference"
                        data-testid="input-certificate-number"
                      />
                    </div>
                    <div>
                      <Label htmlFor="issuingAuthority">Issuing Authority</Label>
                      <Input
                        id="issuingAuthority"
                        value={formData.issuingAuthority}
                        onChange={(e) => handleInputChange("issuingAuthority", e.target.value)}
                        placeholder="Authority or organization"
                        data-testid="input-issuing-authority"
                      />
                    </div>
                  </>
                )}

                {isHygieneRating && (
                  <div>
                    <Label htmlFor="hygieneRating">Hygiene Rating</Label>
                    <Input
                      id="hygieneRating"
                      value={formData.hygieneRating}
                      onChange={(e) => handleInputChange("hygieneRating", e.target.value)}
                      placeholder="e.g., 5"
                      data-testid="input-hygiene-rating"
                    />
                  </div>
                )}

                {document.documentType === "gas_safety_certificate" && (
                  <div>
                    <Label htmlFor="engineerName">Engineer Name</Label>
                    <Input
                      id="engineerName"
                      value={formData.engineerName}
                      onChange={(e) => handleInputChange("engineerName", e.target.value)}
                      placeholder="Gas Safe registered engineer"
                      data-testid="input-engineer-name"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={confirmMutation.isPending}
            data-testid="confirm-document-btn"
          >
            {confirmMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Confirm & Save
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
