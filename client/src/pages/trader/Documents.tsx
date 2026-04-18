import Layout from "@/components/Layout";
import { safeUrl } from "@/lib/safeUrl";
import { throwIfFetchFailed } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, Upload, CheckCircle2, AlertTriangle, XCircle, Clock, Trash2, Loader2, Eye, Download, Plus, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useState, useEffect } from "react";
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

interface DocumentTypeDefinition {
  id: string;
  key: string;
  label: string;
  description: string;
  expiryRequired: boolean;
  active: boolean;
  sortOrder: number;
}

interface TraderCustomCategory {
  id: string;
  traderId: string;
  key: string;
  label: string;
  description: string;
}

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
  documents: ComplianceDocument[];
  onUpload: (docType: string) => void;
  onDelete: (docId: string) => void;
  onReview: (doc: ComplianceDocument) => void;
  isDeleting: boolean;
  label: string;
  description: string;
  readOnly?: boolean;
}

function getExpiryStyle(expiryDate: string | null | undefined): { bg: string; textClass: string; label: string } | null {
  if (!expiryDate) return null;
  const expiry = new Date(expiryDate);
  const now = new Date();
  expiry.setHours(0, 0, 0, 0);
  now.setHours(0, 0, 0, 0);
  const daysLeft = Math.floor((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysLeft <= 0) return { bg: 'bg-red-50 border-red-200', textClass: 'text-red-600', label: 'Expired' };
  if (daysLeft <= 30) return { bg: 'bg-orange-50 border-orange-200', textClass: 'text-orange-600', label: `Expires in ${daysLeft} day${daysLeft === 1 ? '' : 's'}` };
  return null;
}

function getHeadingStatus(docs: ComplianceDocument[]): 'approved' | 'pending' | 'rejected' | 'missing' {
  if (docs.length === 0) return 'missing';
  if (docs.some(d => d.status === 'approved')) return 'approved';
  if (docs.some(d => d.status === 'pending')) return 'pending';
  if (docs.some(d => d.status === 'rejected' || (d.status as string) === 'expired')) return 'rejected';
  return 'rejected';
}

function DocItem({ documentType, documents: docs, onUpload, onDelete, onReview, isDeleting, label, description, readOnly = false }: DocItemProps) {
  const status = getHeadingStatus(docs);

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
      className="p-4 border rounded-lg transition-colors bg-card hover:bg-muted/10"
      data-testid={`document-item-${documentType}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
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
            {readOnly && (
              <p className="text-xs text-muted-foreground mt-1 italic">This document type has been retired and is shown here for historical reference only.</p>
            )}
          </div>
        </div>
        {!readOnly && (
          <Button
            onClick={() => onUpload(documentType)}
            variant={status === 'approved' ? "outline" : "default"}
            data-testid={`upload-document-${documentType}`}
            className="shrink-0"
          >
            <Upload className="h-4 w-4 mr-2" />
            {docs.length > 0 ? 'Add' : 'Upload'}
          </Button>
        )}
      </div>

      {docs.length > 0 && (
        <div className="ml-0 sm:ml-14 space-y-2 mt-3">
          {docs.map((doc) => {
            const expiryStyle = getExpiryStyle(doc.expiryDate);
            return (
              <div 
                key={doc.id} 
                className={`flex flex-col sm:flex-row sm:items-center justify-between p-3 border rounded-md gap-3 ${expiryStyle ? expiryStyle.bg : 'bg-muted/30'}`}
                data-testid={`document-entry-${doc.id}`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium truncate">{doc.fileName}</span>
                    <Badge variant="outline" className={`text-xs capitalize ${getStatusColor(doc.status)}`}>
                      {doc.status}
                    </Badge>
                    {expiryStyle && (
                      <Badge variant="outline" className={`text-xs ${expiryStyle.textClass} border-current`}>
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        {expiryStyle.label}
                      </Badge>
                    )}
                  </div>
                  {doc.expiryDate && (
                    <p className={`text-xs mt-1 ${expiryStyle ? expiryStyle.textClass : 'text-muted-foreground'}`}>Expires: {doc.expiryDate}</p>
                  )}
                  {doc.reviewNotes && doc.status === 'rejected' && (
                    <p className="text-xs text-red-600 mt-1">Reason: {doc.reviewNotes}</p>
                  )}
                </div>
                <div className="flex gap-1 items-center shrink-0">
                  {doc.fileUrl && (
                    <>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => { const u = safeUrl(doc.fileUrl); if (u) window.open(u + '?view=true', '_blank', 'noopener,noreferrer'); }}
                        title="View in browser"
                        data-testid={`view-document-${doc.id}`}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => {
                          const u = safeUrl(doc.fileUrl);
                          if (!u) return;
                          const link = window.document.createElement('a');
                          link.href = u;
                          link.download = doc.fileName;
                          link.click();
                        }}
                        title="Download document"
                        data-testid={`download-document-${doc.id}`}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onReview(doc)}
                        title="Review with AI"
                        data-testid={`review-document-${doc.id}`}
                        className="flex items-center gap-1 h-8"
                      >
                        <Sparkles className="h-3 w-3" />
                        {doc.confirmedByTrader ? "View" : "Review"}
                      </Button>
                    </>
                  )}
                  {!readOnly && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDelete(doc.id)}
                      disabled={isDeleting}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 w-8"
                      data-testid={`delete-document-${doc.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function Documents() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDocType, setSelectedDocType] = useState<string | null>(null);
  const [traderId, setTraderId] = useState<string | null>(null);
  const [traderLoading, setTraderLoading] = useState(true);
  const [addCategoryDialogOpen, setAddCategoryDialogOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDescription, setNewCategoryDescription] = useState("");
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [reviewDocument, setReviewDocument] = useState<ComplianceDocument | null>(null);

  const handleReviewDocument = (doc: ComplianceDocument) => {
    setReviewDocument(doc);
    setSelectedDocType(null);
    setReviewDialogOpen(true);
  };

  const handleUploadClick = (docType: string) => {
    setSelectedDocType(docType);
    setReviewDocument(null);
    setReviewDialogOpen(true);
  };

  const { user } = useAuth();

  useEffect(() => {
    if (user?.entityId && user?.role === 'trader') {
      setTraderId(user.entityId);
    }
    setTraderLoading(false);
  }, [user]);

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

  const { data: documentTypeDefs = [], isLoading: docTypesLoading } = useQuery<DocumentTypeDefinition[]>({
    queryKey: ['/api/document-types'],
    queryFn: async () => {
      const res = await fetch('/api/document-types');
      if (!res.ok) throw new Error('Failed to fetch document types');
      return res.json();
    }
  });

  const { data: customCategories = [] } = useQuery<TraderCustomCategory[]>({
    queryKey: ['/api/document-types/custom', traderId],
    queryFn: async () => {
      if (!traderId) return [];
      const res = await fetch(`/api/document-types/custom/${traderId}`);
      if (!res.ok) throw new Error('Failed to fetch custom categories');
      return res.json();
    },
    enabled: !!traderId,
  });

  const createCustomCategoryMutation = useMutation({
    mutationFn: async (data: { key: string; label: string; description: string }) => {
      const res = await fetch('/api/document-types/custom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, traderId }),
      });
      await throwIfFetchFailed(res, 'Failed to add category');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/document-types/custom', traderId] });
    },
  });

  const activeDocumentTypeDefs = documentTypeDefs.filter(d => d.active).sort((a, b) => a.sortOrder - b.sortOrder);
  const activeDocumentTypeKeys = activeDocumentTypeDefs.map(d => d.key);
  const documentTypeMap = new Map(documentTypeDefs.map(d => [d.key, d]));
  const archivedKeySet = new Set(documentTypeDefs.filter(d => !d.active).map(d => d.key));

  const deleteMutation = useMutation({
    mutationFn: async (docId: string) => {
      const res = await fetch(`/api/documents/${docId}`, {
        method: 'DELETE'
      });
      await throwIfFetchFailed(res, 'Failed to delete document');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/documents/trader', traderId] });
      toast({
        title: "Document Deleted",
        description: "Your document has been removed.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Delete Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const getDocumentsByType = (docType: string): ComplianceDocument[] => {
    return documents.filter(d => d.documentType === docType);
  };

  // Derive custom document types from uploaded documents that aren't in the catalogue at all
  const derivedCustomTypes = documents
    .filter(doc => !documentTypeMap.has(doc.documentType))
    .map(doc => doc.documentType)
    .filter((type, index, self) => self.indexOf(type) === index); // unique only

  // Archived global types this trader still has historical documents for (read-only)
  const archivedTypesWithHistory = Array.from(new Set(
    documents
      .map(d => d.documentType)
      .filter(t => archivedKeySet.has(t))
  ));

  // Combine registered custom categories from the server with any derived ones
  // (legacy uploads whose key doesn't match either catalogue or registry).
  const registeredCustomTypes = customCategories.map(c => ({
    type: c.key,
    label: c.label,
    description: c.description || `Custom document: ${c.label}`,
  }));
  const customDocumentTypes = [
    ...registeredCustomTypes,
    ...derivedCustomTypes
      .filter(type => !registeredCustomTypes.some(c => c.type === type))
      .map(type => ({
        type,
        label: type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        description: `Custom document: ${type.replace(/_/g, ' ')}`
      }))
  ];

  const getDocumentLabel = (docType: string): string => {
    const def = documentTypeMap.get(docType);
    if (def) return def.label;
    const custom = customDocumentTypes.find(c => c.type === docType);
    return custom?.label || docType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  };

  const getDocumentDescription = (docType: string): string => {
    const def = documentTypeMap.get(docType);
    if (def) return def.description;
    const custom = customDocumentTypes.find(c => c.type === docType);
    return custom?.description || `Custom document: ${docType.replace(/_/g, ' ')}`;
  };

  const allDocumentTypes = [...activeDocumentTypeKeys, ...customDocumentTypes.map(c => c.type)];

  const getComplianceStats = () => {
    const total = allDocumentTypes.length;
    let approved = 0, pending = 0, rejected = 0, missing = 0;
    for (const docType of allDocumentTypes) {
      const typeDocs = getDocumentsByType(docType);
      const headingStatus = getHeadingStatus(typeDocs);
      if (headingStatus === 'approved') approved++;
      else if (headingStatus === 'pending') pending++;
      else if (headingStatus === 'rejected') rejected++;
      else missing++;
    }
    return { total, uploaded: documents.length, approved, pending, rejected, missing };
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      toast({
        title: "Missing Name",
        description: "Please enter a name for the document category.",
        variant: "destructive"
      });
      return;
    }

    const typeKey = newCategoryName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    if (!typeKey) {
      toast({
        title: "Invalid Name",
        description: "Please use letters or numbers in the category name.",
        variant: "destructive",
      });
      return;
    }

    if (documentTypeMap.has(typeKey) || customDocumentTypes.some(c => c.type === typeKey)) {
      toast({
        title: "Category Exists",
        description: "A document category with this name already exists.",
        variant: "destructive"
      });
      return;
    }

    try {
      await createCustomCategoryMutation.mutateAsync({
        key: typeKey,
        label: newCategoryName.trim(),
        description: newCategoryDescription.trim(),
      });
      toast({
        title: "Category Added",
        description: `"${newCategoryName}" has been added as a document category.`,
      });
      setNewCategoryName("");
      setNewCategoryDescription("");
      setAddCategoryDialogOpen(false);
    } catch (error: any) {
      toast({
        title: "Failed to add category",
        description: error?.message || "Please try again.",
        variant: "destructive",
      });
    }
  };

  const stats = getComplianceStats();

  if (traderLoading || isLoading || docTypesLoading) {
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
        <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4 mb-6">
          <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="page-title">Compliance Documents</h1>
          <p className="text-muted-foreground mt-1">Manage your mandatory trading documentation.</p>
        </div>

        <Card data-testid="compliance-matrix" className="border-l-4 border-primary/20">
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

        <Card className="border-l-4 border-primary/20">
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
            {activeDocumentTypeDefs.map((def) => (
              <DocItem
                key={def.key}
                documentType={def.key}
                documents={getDocumentsByType(def.key)}
                onUpload={handleUploadClick}
                onDelete={(id) => deleteMutation.mutate(id)}
                onReview={handleReviewDocument}
                isDeleting={deleteMutation.isPending}
                label={def.label}
                description={def.description}
              />
            ))}
            {customDocumentTypes.map((custom) => (
              <DocItem 
                key={custom.type}
                documentType={custom.type}
                documents={getDocumentsByType(custom.type)}
                onUpload={handleUploadClick}
                onDelete={(id) => deleteMutation.mutate(id)}
                onReview={handleReviewDocument}
                isDeleting={deleteMutation.isPending}
                label={custom.label}
                description={custom.description}
              />
            ))}
            {archivedTypesWithHistory.length > 0 && (
              <div className="pt-4 mt-2 border-t">
                <h3 className="text-sm font-semibold text-muted-foreground mb-3" data-testid="heading-archived-history">Archived (historical)</h3>
                <div className="space-y-4">
                  {archivedTypesWithHistory.map((docType) => {
                    const def = documentTypeMap.get(docType);
                    return (
                      <DocItem
                        key={docType}
                        documentType={docType}
                        documents={getDocumentsByType(docType)}
                        onUpload={handleUploadClick}
                        onDelete={(id) => deleteMutation.mutate(id)}
                        onReview={handleReviewDocument}
                        isDeleting={deleteMutation.isPending}
                        label={def?.label || docType}
                        description={def?.description || ''}
                        readOnly
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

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
        documentType={selectedDocType || undefined}
        traderId={traderId || undefined}
      />
    </Layout>
  );
}
