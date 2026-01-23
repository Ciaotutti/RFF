import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, Upload, CheckCircle2, AlertTriangle, XCircle, Clock, Trash2, Loader2, Eye, Download, Plus, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import DocumentReviewDialog from "@/components/DocumentReviewDialog";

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

const DOCUMENT_TYPE_DESCRIPTIONS: Record<string, string> = {
  insurance: 'Public Liability Insurance - minimum coverage of £5m required',
  food_hygiene_certificate: 'Level 2 or higher food hygiene certification',
  haccp: 'Hazard Analysis and Critical Control Points documentation',
  risk_assessment: 'Risk assessment for your stall setup and operations',
  fire_risk_assessment: 'Fire safety risk assessment for your trading setup',
  food_business_registration: 'Food Business Registration with local authority',
  food_hygiene_rating: 'Current food hygiene rating certificate',
  gas_safety_certificate: 'Required for any gas equipment (LPG)',
  pat_certificate: 'Portable Appliance Testing certificate for electrical equipment'
};

const DOCUMENT_TYPES = [
  'insurance',
  'food_hygiene_certificate',
  'haccp',
  'risk_assessment',
  'fire_risk_assessment',
  'food_business_registration',
  'food_hygiene_rating',
  'gas_safety_certificate',
  'pat_certificate'
] as const;

interface ComplianceDocument {
  id: string;
  traderId: string;
  documentType: string;
  fileName: string;
  fileUrl: string;
  expiryDate: string | null;
  status: 'pending' | 'approved' | 'rejected';
  reviewNotes: string | null;
  uploadedAt: string;
  reviewedAt: string | null;
  aiExtractionStatus?: 'pending' | 'processing' | 'completed' | 'failed';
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

interface DocItemProps {
  documentType: string;
  document: ComplianceDocument | null;
  onUpload: (docType: string) => void;
  onDelete: (docId: string) => void;
  onReview: (doc: ComplianceDocument) => void;
  isDeleting: boolean;
  label: string;
  description: string;
}

function DocItem({ documentType, document, onUpload, onDelete, onReview, isDeleting, label, description }: DocItemProps) {
  const getStatus = (): 'approved' | 'pending' | 'rejected' | 'missing' => {
    if (!document) return 'missing';
    return document.status as 'approved' | 'pending' | 'rejected';
  };

  const status = getStatus();

  const getStatusColor = (s: string) => {
    switch(s) {
      case 'approved': return "text-emerald-600 bg-emerald-50 border-emerald-100";
      case 'rejected': return "text-red-600 bg-red-50 border-red-100";
      case 'missing': return "text-amber-600 bg-amber-50 border-amber-100";
      case 'pending': return "text-blue-600 bg-blue-50 border-blue-100";
      default: return "text-muted-foreground bg-muted border-muted";
    }
  };

  const getStatusLabel = (s: string) => {
    switch(s) {
      case 'approved': return "Approved";
      case 'rejected': return "Rejected";
      case 'missing': return "Not Uploaded";
      case 'pending': return "Pending Review";
      default: return s;
    }
  };

  const getIcon = (s: string) => {
    switch(s) {
      case 'approved': return <CheckCircle2 className="h-5 w-5" />;
      case 'rejected': return <XCircle className="h-5 w-5" />;
      case 'missing': return <AlertTriangle className="h-5 w-5" />;
      case 'pending': return <Clock className="h-5 w-5" />;
      default: return <Clock className="h-5 w-5" />;
    }
  };

  return (
    <div 
      className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg bg-card hover:bg-muted/10 transition-colors gap-4"
      data-testid={`document-item-${documentType}`}
    >
      <div className="flex items-start gap-4">
        <div className="p-2 bg-muted rounded-md mt-1">
          <FileText className="h-6 w-6 text-foreground/70" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h3 className="font-medium text-lg leading-none">{label}</h3>
            <Badge variant="outline" className={`capitalize ${getStatusColor(status)}`}>
              <span className="mr-1">{getIcon(status)}</span>
              {getStatusLabel(status)}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
          {document && (
            <div className="mt-2 text-xs text-muted-foreground space-y-1">
              <p>File: {document.fileName}</p>
              {document.expiryDate && (
                <p>Expires: {document.expiryDate}</p>
              )}
              {document.reviewNotes && status === 'rejected' && (
                <p className="text-red-600">Reason: {document.reviewNotes}</p>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="flex gap-2 items-center">
        {document && document.fileUrl && (
          <>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => window.open(document.fileUrl, '_blank')}
              title="View document"
              data-testid={`view-document-${documentType}`}
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => {
                const link = window.document.createElement('a');
                link.href = document.fileUrl;
                link.download = document.fileName;
                link.click();
              }}
              title="Download document"
              data-testid={`download-document-${documentType}`}
            >
              <Download className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onReview(document)}
              title="Review with AI"
              data-testid={`review-document-${documentType}`}
              className="flex items-center gap-1"
            >
              <Sparkles className="h-4 w-4" />
              {document.confirmedByTrader ? "View" : "Review"}
            </Button>
          </>
        )}
        {document && (
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => onDelete(document.id)}
            disabled={isDeleting}
            className="text-destructive hover:text-destructive hover:bg-destructive/10"
            data-testid={`delete-document-${documentType}`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
        <Button 
          onClick={() => onUpload(documentType)} 
          variant={status === 'approved' ? "outline" : "default"}
          data-testid={`upload-document-${documentType}`}
        >
          <Upload className="h-4 w-4 mr-2" />
          {document ? 'Update' : 'Upload'}
        </Button>
      </div>
    </div>
  );
}

export default function Documents() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedDocType, setSelectedDocType] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [expiryDate, setExpiryDate] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [traderId, setTraderId] = useState<string | null>(null);
  const [traderLoading, setTraderLoading] = useState(true);
  const [addCategoryDialogOpen, setAddCategoryDialogOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDescription, setNewCategoryDescription] = useState("");
  const [localCustomTypes, setLocalCustomTypes] = useState<Array<{ type: string; label: string; description: string }>>([]);
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [reviewDocument, setReviewDocument] = useState<ComplianceDocument | null>(null);

  const handleReviewDocument = (doc: ComplianceDocument) => {
    setReviewDocument(doc);
    setReviewDialogOpen(true);
  };

  useEffect(() => {
    const fetchDemoTrader = async () => {
      try {
        const res = await fetch('/api/traders');
        if (res.ok) {
          const traders = await res.json();
          if (traders.length > 0) {
            setTraderId(traders[0].id);
          }
        }
      } catch (error) {
        console.error("Error fetching trader:", error);
      } finally {
        setTraderLoading(false);
      }
    };
    fetchDemoTrader();
  }, []);

  const { data: documents = [], isLoading } = useQuery<ComplianceDocument[]>({
    queryKey: ['/api/documents/trader', traderId],
    queryFn: async () => {
      if (!traderId) return [];
      const res = await fetch(`/api/documents/trader/${traderId}`);
      if (!res.ok) throw new Error('Failed to fetch documents');
      return res.json();
    },
    enabled: !!traderId
  });

  const uploadMutation = useMutation({
    mutationFn: async (data: { documentType: string; file: File; expiryDate: string }) => {
      if (!traderId) throw new Error('No trader selected');
      
      const formData = new FormData();
      formData.append('file', data.file);
      formData.append('traderId', traderId);
      formData.append('documentType', data.documentType);
      if (data.expiryDate) {
        formData.append('expiryDate', data.expiryDate);
      }
      
      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to upload document');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/documents/trader', traderId] });
      toast({
        title: "Document Uploaded",
        description: "Your document has been uploaded and is pending review.",
      });
      setUploadDialogOpen(false);
      setFileName("");
      setSelectedFile(null);
      setExpiryDate("");
      setSelectedDocType(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Upload Failed",
        description: error.message || "There was a problem uploading your document. Please try again.",
        variant: "destructive"
      });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (docId: string) => {
      const res = await fetch(`/api/documents/${docId}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed to delete document');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/documents/trader', traderId] });
      toast({
        title: "Document Deleted",
        description: "Your document has been removed.",
      });
    },
    onError: () => {
      toast({
        title: "Delete Failed",
        description: "There was a problem deleting your document. Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleUploadClick = (docType: string) => {
    setSelectedDocType(docType);
    setUploadDialogOpen(true);
  };

  const handleUploadSubmit = () => {
    if (!selectedDocType || !selectedFile) {
      toast({
        title: "Missing Information",
        description: "Please select a file to upload.",
        variant: "destructive"
      });
      return;
    }
    
    uploadMutation.mutate({
      documentType: selectedDocType,
      file: selectedFile,
      expiryDate
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFileName(file.name);
      setSelectedFile(file);
    }
  };

  const getDocumentByType = (docType: string): ComplianceDocument | null => {
    return documents.find(d => d.documentType === docType) || null;
  };

  // Derive custom document types from uploaded documents that aren't in the preset list
  const derivedCustomTypes = documents
    .filter(doc => !DOCUMENT_TYPES.includes(doc.documentType as any))
    .map(doc => doc.documentType)
    .filter((type, index, self) => self.indexOf(type) === index); // unique only

  // Combine local custom types with derived ones
  const customDocumentTypes = [
    ...localCustomTypes,
    ...derivedCustomTypes
      .filter(type => !localCustomTypes.some(c => c.type === type))
      .map(type => ({
        type,
        label: type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        description: `Custom document: ${type.replace(/_/g, ' ')}`
      }))
  ];

  const getDocumentLabel = (docType: string): string => {
    if (DOCUMENT_TYPE_LABELS[docType]) {
      return DOCUMENT_TYPE_LABELS[docType];
    }
    const custom = customDocumentTypes.find(c => c.type === docType);
    return custom?.label || docType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  };

  const getDocumentDescription = (docType: string): string => {
    if (DOCUMENT_TYPE_DESCRIPTIONS[docType]) {
      return DOCUMENT_TYPE_DESCRIPTIONS[docType];
    }
    const custom = customDocumentTypes.find(c => c.type === docType);
    return custom?.description || `Custom document: ${docType.replace(/_/g, ' ')}`;
  };

  const allDocumentTypes = [...DOCUMENT_TYPES, ...customDocumentTypes.map(c => c.type)];

  const getComplianceStats = () => {
    const total = allDocumentTypes.length;
    const uploaded = documents.length;
    const approved = documents.filter(d => d.status === 'approved').length;
    const pending = documents.filter(d => d.status === 'pending').length;
    const rejected = documents.filter(d => d.status === 'rejected').length;
    const missing = total - uploaded;
    
    return { total, uploaded, approved, pending, rejected, missing };
  };

  const handleAddCategory = () => {
    if (!newCategoryName.trim()) {
      toast({
        title: "Missing Name",
        description: "Please enter a name for the document category.",
        variant: "destructive"
      });
      return;
    }
    
    const typeKey = newCategoryName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    
    if (DOCUMENT_TYPES.includes(typeKey as any) || customDocumentTypes.some(c => c.type === typeKey)) {
      toast({
        title: "Category Exists",
        description: "A document category with this name already exists.",
        variant: "destructive"
      });
      return;
    }
    
    setLocalCustomTypes(prev => [...prev, {
      type: typeKey,
      label: newCategoryName.trim(),
      description: newCategoryDescription.trim() || `Custom document: ${newCategoryName.trim()}`
    }]);
    
    toast({
      title: "Category Added",
      description: `"${newCategoryName}" has been added as a document category.`,
    });
    
    setNewCategoryName("");
    setNewCategoryDescription("");
    setAddCategoryDialogOpen(false);
  };

  const stats = getComplianceStats();

  if (traderLoading || isLoading) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!traderId) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="text-center py-12">
            <p className="text-muted-foreground">No trader profile found. Please contact the organiser.</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="page-title">Compliance Documents</h1>
          <p className="text-muted-foreground mt-1">Manage your mandatory trading documentation.</p>
        </div>

        <Card data-testid="compliance-matrix">
          <CardHeader>
            <CardTitle>Compliance Status</CardTitle>
            <CardDescription>
              Overview of your document compliance
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <div className="text-center p-3 bg-muted/50 rounded-lg" data-testid="stat-total">
                <div className="text-2xl font-bold">{stats.total}</div>
                <div className="text-xs text-muted-foreground">Total Required</div>
              </div>
              <div className="text-center p-3 bg-emerald-50 rounded-lg" data-testid="stat-approved">
                <div className="text-2xl font-bold text-emerald-600">{stats.approved}</div>
                <div className="text-xs text-emerald-600">Approved</div>
              </div>
              <div className="text-center p-3 bg-blue-50 rounded-lg" data-testid="stat-pending">
                <div className="text-2xl font-bold text-blue-600">{stats.pending}</div>
                <div className="text-xs text-blue-600">Pending</div>
              </div>
              <div className="text-center p-3 bg-red-50 rounded-lg" data-testid="stat-rejected">
                <div className="text-2xl font-bold text-red-600">{stats.rejected}</div>
                <div className="text-xs text-red-600">Rejected</div>
              </div>
              <div className="text-center p-3 bg-amber-50 rounded-lg" data-testid="stat-missing">
                <div className="text-2xl font-bold text-amber-600">{stats.missing}</div>
                <div className="text-xs text-amber-600">Missing</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Required Documents</CardTitle>
                <CardDescription>
                  All documents must be uploaded and approved before you can trade.
                </CardDescription>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setAddCategoryDialogOpen(true)}
                data-testid="button-add-document-category"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Category
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {DOCUMENT_TYPES.map((docType) => (
              <DocItem 
                key={docType}
                documentType={docType}
                document={getDocumentByType(docType)}
                onUpload={handleUploadClick}
                onDelete={(id) => deleteMutation.mutate(id)}
                onReview={handleReviewDocument}
                isDeleting={deleteMutation.isPending}
                label={DOCUMENT_TYPE_LABELS[docType]}
                description={DOCUMENT_TYPE_DESCRIPTIONS[docType]}
              />
            ))}
            {customDocumentTypes.map((custom) => (
              <DocItem 
                key={custom.type}
                documentType={custom.type}
                document={getDocumentByType(custom.type)}
                onUpload={handleUploadClick}
                onDelete={(id) => deleteMutation.mutate(id)}
                onReview={handleReviewDocument}
                isDeleting={deleteMutation.isPending}
                label={custom.label}
                description={custom.description}
              />
            ))}
          </CardContent>
        </Card>
      </div>

      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Upload {selectedDocType ? getDocumentLabel(selectedDocType) : 'Document'}
            </DialogTitle>
            <DialogDescription>
              Upload your document for review. Once approved, it will be marked as valid.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label htmlFor="file">Select File</Label>
              <Input
                id="file"
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                data-testid="file-input"
              />
              {fileName && (
                <p className="text-sm text-muted-foreground mt-1">Selected: {fileName}</p>
              )}
            </div>
            <div>
              <Label htmlFor="expiry">Expiry Date (optional)</Label>
              <Input
                id="expiry"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                data-testid="expiry-input"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setUploadDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleUploadSubmit}
                disabled={!selectedFile || uploadMutation.isPending}
                data-testid="submit-upload"
              >
                {uploadMutation.isPending ? 'Uploading...' : 'Upload Document'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={addCategoryDialogOpen} onOpenChange={setAddCategoryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Document Category</DialogTitle>
            <DialogDescription>
              Create a custom document category for additional compliance documents.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label htmlFor="categoryName">Category Name</Label>
              <Input
                id="categoryName"
                placeholder="e.g., Health & Safety Training"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                data-testid="input-category-name"
              />
            </div>
            <div>
              <Label htmlFor="categoryDescription">Description (optional)</Label>
              <Input
                id="categoryDescription"
                placeholder="Brief description of this document type"
                value={newCategoryDescription}
                onChange={(e) => setNewCategoryDescription(e.target.value)}
                data-testid="input-category-description"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setAddCategoryDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleAddCategory}
                disabled={!newCategoryName.trim()}
                data-testid="button-submit-category"
              >
                Add Category
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <DocumentReviewDialog
        document={reviewDocument}
        open={reviewDialogOpen}
        onOpenChange={setReviewDialogOpen}
      />
    </Layout>
  );
}
