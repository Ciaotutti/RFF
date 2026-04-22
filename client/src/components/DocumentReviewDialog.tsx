import { useState, useEffect, useRef } from "react";
import { safeUrl } from "@/lib/safeUrl";
import { throwIfFetchFailed } from "@/lib/queryClient";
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
import { DatePicker } from "@/components/ui/date-picker";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle2, AlertTriangle, Sparkles, FileText, Upload, Camera } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isNativePlatform } from "@/lib/capacitor";
import { takeNativePhoto } from "@/lib/nativeCamera";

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
  document?: ComplianceDocument | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentType?: string;
  traderId?: string;
}

export default function DocumentReviewDialog({ 
  document: initialDocument, 
  open, 
  onOpenChange,
  documentType,
  traderId
}: DocumentReviewDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [document, setDocument] = useState<ComplianceDocument | null>(initialDocument || null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>("");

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
    if (initialDocument) {
      setDocument(initialDocument);
      setFormData({
        expiryDate: initialDocument.expiryDate || "",
        issueDate: initialDocument.issueDate || "",
        extractedBusinessName: initialDocument.extractedBusinessName || "",
        coverageAmount: initialDocument.coverageAmount || "",
        insurerName: initialDocument.insurerName || "",
        policyNumber: initialDocument.policyNumber || "",
        insuredPartyName: initialDocument.insuredPartyName || "",
        certificateNumber: initialDocument.certificateNumber || "",
        issuingAuthority: initialDocument.issuingAuthority || "",
        hygieneRating: initialDocument.hygieneRating || "",
        engineerName: initialDocument.engineerName || "",
      });
    }
  }, [initialDocument]);

  useEffect(() => {
    if (!open) {
      setDocument(initialDocument || null);
      setSelectedFile(null);
      setFileName("");
      setFormData({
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
    }
  }, [open, initialDocument]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setFileName(file.name);
    }
  };

  const uploadMutation = useMutation({
    mutationFn: async ({ file, docType, traderId }: { file: File; docType: string; traderId: string }) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("documentType", docType);
      formData.append("traderId", traderId);
      
      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });
      await throwIfFetchFailed(res, "Upload failed");
      return res.json();
    },
    onSuccess: (data) => {
      setDocument(data);
      queryClient.invalidateQueries({ queryKey: ['/api/documents/trader', data.traderId] });
      toast({
        title: "Document uploaded",
        description: "Now you can analyze it with AI or fill in the details manually.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const parseMutation = useMutation({
    mutationFn: async ({ docId, traderId }: { docId: string; traderId: string }) => {
      const res = await fetch(`/api/documents/${docId}/parse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ traderId }),
      });
      await throwIfFetchFailed(res, "Failed to parse document");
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
      queryClient.invalidateQueries({ queryKey: ['/api/documents/trader', document?.traderId || traderId] });
      toast({
        title: "Document analyzed",
        description: "AI has extracted the document information. Please review and confirm.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Analysis failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const confirmMutation = useMutation({
    mutationFn: async ({ docId, traderId, data }: { docId: string; traderId: string; data: typeof formData }) => {
      const cleanedData = Object.fromEntries(
        Object.entries(data).map(([key, value]) => [key, value === "" ? null : value])
      );
      const res = await fetch(`/api/documents/${docId}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ traderId, ...cleanedData }),
      });
      await throwIfFetchFailed(res, "Failed to confirm document");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/documents/trader', document?.traderId || traderId] });
      toast({
        title: "Document saved",
        description: "Document information has been saved successfully.",
      });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleUpload = () => {
    if (selectedFile && documentType && traderId) {
      uploadMutation.mutate({ file: selectedFile, docType: documentType, traderId });
    }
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

  const docTypeLabel = documentType 
    ? DOCUMENT_TYPE_LABELS[documentType] || documentType
    : document 
      ? DOCUMENT_TYPE_LABELS[document.documentType] || document.documentType
      : 'Document';

  const currentDocType = document?.documentType || documentType || '';
  const isInsurance = currentDocType === "insurance";
  const isCertificate = ["food_hygiene_certificate", "haccp", "gas_safety_certificate", "pat_certificate"].includes(currentDocType);
  const isHygieneRating = currentDocType === "food_hygiene_rating";
  const hasUploadedFile = !!document;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {hasUploadedFile ? `Review: ${docTypeLabel}` : `Upload ${docTypeLabel}`}
          </DialogTitle>
          <DialogDescription>
            {hasUploadedFile 
              ? "Review the information and confirm, or use AI to extract details automatically."
              : "Upload your document, then analyze with AI or fill in the details manually."
            }
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4">
          {!hasUploadedFile && (
            <div className="border-2 border-dashed rounded-lg p-6 text-center bg-muted/30">
              <Upload className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
              <p className="text-sm text-muted-foreground mb-3">
                Select a file to upload (PDF, JPG, PNG)
              </p>
              <Input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".pdf,.jpg,.jpeg,.png,.gif,.webp"
                className="max-w-xs mx-auto"
                data-testid="file-input"
              />
              {isNativePlatform() && (
                <div className="flex justify-center gap-2 mt-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      try {
                        const file = await takeNativePhoto({ source: 'camera' });
                        if (file) { setSelectedFile(file); setFileName(file.name); }
                      } catch {
                        toast({ title: "Camera unavailable", description: "Please grant camera access in your phone's settings.", variant: "destructive" });
                      }
                    }}
                    data-testid="button-take-photo"
                  >
                    <Camera className="h-4 w-4 mr-2" /> Take Photo
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      try {
                        const file = await takeNativePhoto({ source: 'gallery' });
                        if (file) { setSelectedFile(file); setFileName(file.name); }
                      } catch {
                        toast({ title: "Gallery unavailable", description: "Please grant photo library access in your phone's settings.", variant: "destructive" });
                      }
                    }}
                    data-testid="button-pick-photo"
                  >
                    <Upload className="h-4 w-4 mr-2" /> Choose from Gallery
                  </Button>
                </div>
              )}
              {fileName && (
                <p className="text-sm text-foreground mt-2 font-medium">
                  Selected: {fileName}
                </p>
              )}
              {selectedFile && (
                <Button
                  onClick={handleUpload}
                  disabled={uploadMutation.isPending}
                  className="mt-4"
                  data-testid="upload-file-btn"
                >
                  {uploadMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload File
                    </>
                  )}
                </Button>
              )}
            </div>
          )}

          {hasUploadedFile && (
            <>
              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-muted-foreground" />
                  <span className="text-sm font-medium">{document.fileName}</span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { const u = safeUrl(document.fileUrl); if (u) window.open(u, "_blank", "noopener,noreferrer"); }}
                  data-testid="view-document-btn"
                >
                  View Document
                </Button>
              </div>

              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm">Document Details</h3>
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
                    Autofill
                  </>
                )}
              </Button>

              <div className="text-xs text-center text-muted-foreground">
                Or fill in the details manually below
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="expiryDate">Expiry Date</Label>
                    <DatePicker
                      id="expiryDate"
                      value={formData.expiryDate}
                      onChange={(e) => handleInputChange("expiryDate", e.target.value)}
                      data-testid="input-expiry-date"
                    />
                  </div>
                  <div>
                    <Label htmlFor="issueDate">Issue Date</Label>
                    <DatePicker
                      id="issueDate"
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

                {currentDocType === "gas_safety_certificate" && (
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
            </>
          )}
        </div>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="cancel-btn">
            Cancel
          </Button>
          {hasUploadedFile && (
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
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
