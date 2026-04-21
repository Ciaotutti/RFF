import { safeUrl } from "@/lib/safeUrl";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, AlertTriangle, ExternalLink, Download, Clock, Upload, Plus, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { throwIfFetchFailed } from "@/lib/queryClient";
import { useTraderDetail } from "./TraderDetailContext";
import type { ComplianceDocument, DocumentTypeDefinition, TraderCustomDocumentCategory } from "@shared/schema";

function getHeadingStatus(docs: ComplianceDocument[]): 'approved' | 'pending' | 'rejected' | 'missing' {
  if (docs.length === 0) return 'missing';
  if (docs.some(d => d.status === 'approved')) return 'approved';
  if (docs.some(d => d.status === 'pending')) return 'pending';
  return 'rejected';
}


function getDocExpiryStyle(expiryDate: string | null | undefined) {
  if (!expiryDate) return null;
  const expiry = new Date(expiryDate);
  const now = new Date();
  expiry.setHours(0, 0, 0, 0);
  now.setHours(0, 0, 0, 0);
  const daysUntil = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysUntil < 0) return { text: `Expired ${Math.abs(daysUntil)}d ago`, className: "text-red-600 bg-red-50" };
  if (daysUntil <= 30) return { text: `Expires in ${daysUntil}d`, className: "text-amber-600 bg-amber-50" };
  return { text: `Expires ${expiry.toLocaleDateString('en-GB')}`, className: "text-muted-foreground" };
}

export default function DocumentsSection() {
  const {
    traderId,
    complianceDocuments, stats, getDocumentsByType,
    openReviewDialog, openUploadDialog, reviewingDocId,
  } = useTraderDetail();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [addCategoryDialogOpen, setAddCategoryDialogOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDescription, setNewCategoryDescription] = useState("");
  const [removeTarget, setRemoveTarget] = useState<{ id: string; label: string } | null>(null);

  const { data: documentTypeDefs = [] } = useQuery<DocumentTypeDefinition[]>({
    queryKey: ['/api/document-types'],
    queryFn: async () => {
      const res = await fetch('/api/document-types');
      if (!res.ok) throw new Error('Failed to fetch document types');
      return res.json();
    },
  });

  const { data: customCategories = [] } = useQuery<TraderCustomDocumentCategory[]>({
    queryKey: ['/api/document-types/custom', traderId],
    queryFn: async () => {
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
      await throwIfFetchFailed(res, 'Failed to add document type');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/document-types/custom', traderId] });
    },
  });

  const deleteCustomCategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/document-types/custom/${id}`, { method: 'DELETE' });
      await throwIfFetchFailed(res, 'Failed to remove document type');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/document-types/custom', traderId] });
    },
  });

  const activeKeys = documentTypeDefs.filter(d => d.active).sort((a, b) => a.sortOrder - b.sortOrder).map(d => d.key);
  const archivedKeySet = new Set(documentTypeDefs.filter(d => !d.active).map(d => d.key));
  const labelMap = new Map(documentTypeDefs.map(d => [d.key, d.label]));
  const catalogueKeySet = new Set(documentTypeDefs.map(d => d.key));

  const customLabelMap = new Map(customCategories.map(c => [c.key, c.label]));
  const customKeyToIdMap = new Map(customCategories.map(c => [c.key, c.id]));
  const registeredCustomKeys = customCategories.map(c => c.key);

  const derivedCustomKeys = complianceDocuments
    .filter(d => !catalogueKeySet.has(d.documentType) && !customLabelMap.has(d.documentType))
    .map(d => d.documentType)
    .filter((v, i, a) => a.indexOf(v) === i);

  const customDocumentTypes = [...registeredCustomKeys, ...derivedCustomKeys];
  const customKeySet = new Set(customDocumentTypes);

  const archivedTypesWithHistory = Array.from(new Set(
    complianceDocuments.map(d => d.documentType).filter(t => archivedKeySet.has(t))
  ));

  const allDocumentTypes = [...activeKeys, ...customDocumentTypes];

  const headingIcon = (status: string) => {
    if (status === 'approved') return <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />;
    if (status === 'rejected') return <XCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />;
    if (status === 'pending') return <Clock className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />;
    return <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />;
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    try {
      await deleteCustomCategoryMutation.mutateAsync(removeTarget.id);
      toast({ title: "Document type removed", description: `"${removeTarget.label}" no longer applies to this trader.` });
      setRemoveTarget(null);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Please try again.";
      toast({ title: "Couldn't remove document type", description: message, variant: "destructive" });
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      toast({ title: "Missing name", description: "Please enter a name for the document type.", variant: "destructive" });
      return;
    }
    const typeKey = newCategoryName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    if (!typeKey) {
      toast({ title: "Invalid name", description: "Please use letters or numbers in the name.", variant: "destructive" });
      return;
    }
    if (catalogueKeySet.has(typeKey) || customKeySet.has(typeKey)) {
      toast({ title: "Type exists", description: "A document type with this name already exists for this trader.", variant: "destructive" });
      return;
    }
    try {
      await createCustomCategoryMutation.mutateAsync({
        key: typeKey,
        label: newCategoryName.trim(),
        description: newCategoryDescription.trim(),
      });
      toast({ title: "Document type added", description: `"${newCategoryName}" is now required for this trader.` });
      setNewCategoryName("");
      setNewCategoryDescription("");
      setAddCategoryDialogOpen(false);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Please try again.";
      toast({
        title: "Failed to add document type",
        description: message,
        variant: "destructive",
      });
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Compliance Status</CardTitle>
          <CardDescription>Overview of document compliance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            <div className="text-center p-3 bg-muted/50 rounded-lg">
              <div className="text-2xl font-bold">{stats.total}</div>
              <div className="text-xs text-muted-foreground">Total Required</div>
            </div>
            <div className="text-center p-3 bg-emerald-50 rounded-lg">
              <div className="text-2xl font-bold text-emerald-600">{stats.approved}</div>
              <div className="text-xs text-emerald-600">Approved</div>
            </div>
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{stats.pending}</div>
              <div className="text-xs text-blue-600">Pending</div>
            </div>
            <div className="text-center p-3 bg-red-50 rounded-lg">
              <div className="text-2xl font-bold text-red-600">{stats.rejected}</div>
              <div className="text-xs text-red-600">Rejected</div>
            </div>
            <div className="text-center p-3 bg-amber-50 rounded-lg">
              <div className="text-2xl font-bold text-amber-600">{stats.missing}</div>
              <div className="text-xs text-amber-600">Missing</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle>Required Documents</CardTitle>
              <CardDescription>Review and approve or reject uploaded documents</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAddCategoryDialogOpen(true)}
              data-testid="button-add-trader-document-type"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add document type
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {[...allDocumentTypes.map(t => ({ docType: t, readOnly: false })), ...archivedTypesWithHistory.map(t => ({ docType: t, readOnly: true }))].map(({ docType, readOnly }) => {
            const docs = getDocumentsByType(docType);
            const status = getHeadingStatus(docs);
            const docLabel = labelMap.get(docType) || customLabelMap.get(docType) || docType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
            const isCustom = customKeySet.has(docType);

            return (
              <div key={docType} className={`border rounded-lg p-3 ${readOnly ? 'opacity-70 bg-muted/20' : ''}`} data-testid={`section-doc-${docType}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    {headingIcon(status)}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium">{docLabel}</p>
                        {isCustom && !readOnly && (
                          <Badge variant="outline" className="text-[10px] py-0 px-1.5 h-4" data-testid={`badge-trader-specific-${docType}`}>
                            Trader-specific
                          </Badge>
                        )}
                      </div>
                      {docs.length === 0 && (
                        <p className="text-xs text-amber-600 mt-1">Not uploaded</p>
                      )}
                    </div>
                  </div>
                  {!readOnly && (
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openUploadDialog(docType, false)}
                        data-testid={`button-upload-doc-${docType}`}
                      >
                        <Upload className="h-4 w-4" />
                      </Button>
                      {isCustom && customKeyToIdMap.has(docType) && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          title="Remove this document type"
                          onClick={() => setRemoveTarget({ id: customKeyToIdMap.get(docType)!, label: docLabel })}
                          data-testid={`button-remove-trader-document-type-${docType}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  )}
                  {readOnly && (
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground shrink-0 mt-1.5">Archived</span>
                  )}
                </div>

                {docs.length > 0 && (
                  <div className="ml-7 mt-2 space-y-2">
                    {docs.map((doc) => {
                      const isReviewing = reviewingDocId === doc.id;
                      const expiryStyle = getDocExpiryStyle(doc.expiryDate);
                      return (
                        <div key={doc.id} className="flex items-start justify-between gap-2 p-2 bg-muted/30 rounded-md" data-testid={`document-entry-${doc.id}`}>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge
                                variant={doc.status === 'approved' ? 'default' : doc.status === 'rejected' ? 'destructive' : 'secondary'}
                                className="text-xs"
                              >
                                {doc.status}
                              </Badge>
                              {expiryStyle && (
                                <span className={`text-xs px-1.5 py-0.5 rounded ${expiryStyle.className}`}>{expiryStyle.text}</span>
                              )}
                              {doc.fileName && (
                                <span className="text-xs text-muted-foreground truncate max-w-[150px]">{doc.fileName}</span>
                              )}
                            </div>
                            {(doc.uploadedByName || doc.reviewedByName) && (
                              <p className="text-xs text-muted-foreground mt-1" data-testid={`text-doc-attribution-${doc.id}`}>
                                {doc.uploadedByName && (
                                  <span data-testid={`text-doc-uploader-${doc.id}`}>Uploaded by {doc.uploadedByName}</span>
                                )}
                                {doc.uploadedByName && doc.reviewedByName && <span> · </span>}
                                {doc.reviewedByName && (
                                  <span data-testid={`text-doc-reviewer-${doc.id}`}>
                                    {doc.status === 'approved' ? 'Approved' : doc.status === 'rejected' ? 'Rejected' : 'Reviewed'} by {doc.reviewedByName}
                                  </span>
                                )}
                              </p>
                            )}
                            {doc.reviewNotes && (
                              <p className="text-xs text-muted-foreground mt-1 italic">Note: {doc.reviewNotes}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {doc.fileUrl && (
                              <>
                                <a href={`${safeUrl(doc.fileUrl) || '#'}?view=true`} target="_blank" rel="noopener noreferrer">
                                  <Button variant="ghost" size="icon" className="h-7 w-7" title="View in browser" data-testid={`button-view-doc-${doc.id}`}>
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </Button>
                                </a>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  title="Download"
                                  onClick={() => {
                                    const u = safeUrl(doc.fileUrl);
                                    if (!u) return;
                                    const link = window.document.createElement('a');
                                    link.href = u;
                                    link.download = doc.fileName;
                                    link.click();
                                  }}
                                  data-testid={`button-download-doc-${doc.id}`}
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </Button>
                              </>
                            )}
                            {doc.status !== 'approved' && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-green-600"
                                onClick={() => openReviewDialog(doc, 'approved')}
                                disabled={isReviewing}
                                data-testid={`button-approve-doc-${doc.id}`}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            {doc.status !== 'rejected' && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-red-600"
                                onClick={() => openReviewDialog(doc, 'rejected')}
                                disabled={isReviewing}
                                data-testid={`button-reject-doc-${doc.id}`}
                              >
                                <XCircle className="h-3.5 w-3.5" />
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
          })}
        </CardContent>
      </Card>

      <Dialog open={addCategoryDialogOpen} onOpenChange={setAddCategoryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add document type for this trader</DialogTitle>
            <DialogDescription>
              Create an extra document type that only applies to this trader. It will appear on their Documents page too.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label htmlFor="organiser-categoryName">Name</Label>
              <Input
                id="organiser-categoryName"
                placeholder="e.g., Health & Safety Training"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                data-testid="input-trader-category-name"
              />
            </div>
            <div>
              <Label htmlFor="organiser-categoryDescription">Description (optional)</Label>
              <Input
                id="organiser-categoryDescription"
                placeholder="Brief description of this document type"
                value={newCategoryDescription}
                onChange={(e) => setNewCategoryDescription(e.target.value)}
                data-testid="input-trader-category-description"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setAddCategoryDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleAddCategory}
                disabled={!newCategoryName.trim() || createCustomCategoryMutation.isPending}
                data-testid="button-submit-trader-category"
              >
                Add document type
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!removeTarget} onOpenChange={(open) => !open && setRemoveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this document type?</AlertDialogTitle>
            <AlertDialogDescription>
              "{removeTarget?.label}" will no longer be required for this trader and will disappear from their Documents page. If any documents have already been uploaded under it, the removal will be blocked so you don't lose history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-remove-trader-document-type">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); handleConfirmRemove(); }}
              disabled={deleteCustomCategoryMutation.isPending}
              data-testid="button-confirm-remove-trader-document-type"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
