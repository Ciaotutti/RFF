import { safeUrl } from "@/lib/safeUrl";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, AlertTriangle, Download, ExternalLink, Clock, Upload, Loader2 } from "lucide-react";
import { useTraderDetail } from "./TraderDetailContext";
import { DOCUMENT_TYPE_LABELS, DOCUMENT_TYPES } from "./constants";

export default function DocumentsSection() {
  const {
    complianceDocuments, stats, getDocumentByType,
    openReviewDialog, openUploadDialog, reviewingDocId,
  } = useTraderDetail();

  const customDocumentTypes = complianceDocuments
    .filter(d => !DOCUMENT_TYPES.includes(d.documentType as any))
    .map(d => d.documentType)
    .filter((v, i, a) => a.indexOf(v) === i);

  const allDocumentTypes = [...DOCUMENT_TYPES, ...customDocumentTypes];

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
          {allDocumentTypes.map((docType) => {
            const doc = getDocumentByType(docType);
            const isReviewing = reviewingDocId === doc?.id;

            const getDocExpiryStyle = (expiryDate: string | null | undefined) => {
              if (!expiryDate) return null;
              const expiry = new Date(expiryDate);
              const now = new Date();
              expiry.setHours(0, 0, 0, 0);
              now.setHours(0, 0, 0, 0);
              const daysUntil = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
              if (daysUntil < 0) return { text: `Expired ${Math.abs(daysUntil)}d ago`, className: "text-red-600 bg-red-50" };
              if (daysUntil <= 30) return { text: `Expires in ${daysUntil}d`, className: "text-amber-600 bg-amber-50" };
              return { text: `Expires ${expiry.toLocaleDateString('en-GB')}`, className: "text-muted-foreground" };
            };

            const docLabel = DOCUMENT_TYPE_LABELS[docType] || docType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

            return (
              <div key={docType} className="border rounded-lg p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    {doc ? (
                      doc.status === 'approved' ? <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" /> :
                      doc.status === 'rejected' ? <XCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" /> :
                      <Clock className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{docLabel}</p>
                      {doc ? (
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <Badge
                            variant={doc.status === 'approved' ? 'default' : doc.status === 'rejected' ? 'destructive' : 'secondary'}
                            className="text-xs"
                          >
                            {doc.status}
                          </Badge>
                          {doc.expiryDate && (() => {
                            const style = getDocExpiryStyle(doc.expiryDate);
                            if (!style) return null;
                            return <span className={`text-xs px-1.5 py-0.5 rounded ${style.className}`}>{style.text}</span>;
                          })()}
                          {doc.fileName && (
                            <span className="text-xs text-muted-foreground truncate max-w-[150px]">{doc.fileName}</span>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-amber-600 mt-1">Not uploaded</p>
                      )}
                      {doc?.reviewNotes && (
                        <p className="text-xs text-muted-foreground mt-1 italic">Note: {doc.reviewNotes}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {doc?.fileUrl && (
                      <a href={safeUrl(doc.fileUrl) || '#'} target="_blank" rel="noopener noreferrer">
                        <Button variant="ghost" size="icon" className="h-8 w-8" data-testid={`button-view-doc-${docType}`}>
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </a>
                    )}
                    {doc && doc.status !== 'approved' && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-green-600"
                        onClick={() => openReviewDialog(doc, 'approved')}
                        disabled={isReviewing}
                        data-testid={`button-approve-doc-${docType}`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </Button>
                    )}
                    {doc && doc.status !== 'rejected' && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-red-600"
                        onClick={() => openReviewDialog(doc, 'rejected')}
                        disabled={isReviewing}
                        data-testid={`button-reject-doc-${docType}`}
                      >
                        <XCircle className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openUploadDialog(docType, !!doc)}
                      data-testid={`button-upload-doc-${docType}`}
                    >
                      <Upload className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </>
  );
}
