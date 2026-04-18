import { safeUrl } from "@/lib/safeUrl";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, AlertTriangle, ExternalLink, Download, Clock, Upload } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useTraderDetail } from "./TraderDetailContext";
import type { ComplianceDocument, DocumentTypeDefinition } from "@shared/schema";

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
    complianceDocuments, stats, getDocumentsByType,
    openReviewDialog, openUploadDialog, reviewingDocId,
  } = useTraderDetail();

  const { data: documentTypeDefs = [] } = useQuery<DocumentTypeDefinition[]>({
    queryKey: ['/api/document-types'],
    queryFn: async () => {
      const res = await fetch('/api/document-types');
      if (!res.ok) throw new Error('Failed to fetch document types');
      return res.json();
    },
  });

  const activeKeys = documentTypeDefs.filter(d => d.active).sort((a, b) => a.sortOrder - b.sortOrder).map(d => d.key);
  const archivedKeySet = new Set(documentTypeDefs.filter(d => !d.active).map(d => d.key));
  const labelMap = new Map(documentTypeDefs.map(d => [d.key, d.label]));
  const catalogueKeySet = new Set(documentTypeDefs.map(d => d.key));

  const customDocumentTypes = complianceDocuments
    .filter(d => !catalogueKeySet.has(d.documentType))
    .map(d => d.documentType)
    .filter((v, i, a) => a.indexOf(v) === i);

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
          <CardTitle>Required Documents</CardTitle>
          <CardDescription>Review and approve or reject uploaded documents</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {[...allDocumentTypes.map(t => ({ docType: t, readOnly: false })), ...archivedTypesWithHistory.map(t => ({ docType: t, readOnly: true }))].map(({ docType, readOnly }) => {
            const docs = getDocumentsByType(docType);
            const status = getHeadingStatus(docs);
            const docLabel = labelMap.get(docType) || docType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

            return (
              <div key={docType} className={`border rounded-lg p-3 ${readOnly ? 'opacity-70 bg-muted/20' : ''}`} data-testid={`section-doc-${docType}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    {headingIcon(status)}
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{docLabel}</p>
                      {docs.length === 0 && (
                        <p className="text-xs text-amber-600 mt-1">Not uploaded</p>
                      )}
                    </div>
                  </div>
                  {!readOnly && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0"
                      onClick={() => openUploadDialog(docType, false)}
                      data-testid={`button-upload-doc-${docType}`}
                    >
                      <Upload className="h-4 w-4" />
                    </Button>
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
    </>
  );
}
