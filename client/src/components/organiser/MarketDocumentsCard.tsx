import React, { useRef, useState } from "react";
import { safeUrl } from "@/lib/safeUrl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { FileText, Upload, Download, Trash2, ExternalLink, Loader2 } from "lucide-react";
import type { MarketDocument } from "@shared/schema";
import { MARKET_DOCUMENT_TYPE_LABELS, type MarketDocumentType } from "@shared/schema";

interface MarketDocumentsCardProps {
  marketId: string;
  marketDocs: MarketDocument[];
  setMarketDocs: React.Dispatch<React.SetStateAction<MarketDocument[]>>;
}

export function MarketDocumentsCard({ marketId, marketDocs, setMarketDocs }: MarketDocumentsCardProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadDocType, setUploadDocType] = useState<MarketDocumentType>("general");
  const [isUploading, setIsUploading] = useState(false);

  const handleMultiDocUpload = async (files: File[]) => {
    setIsUploading(true);
    let successCount = 0;
    let failCount = 0;
    for (const file of files) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('documentType', uploadDocType);
        const res = await fetch(`/api/markets/${marketId}/documents`, {
          method: 'POST',
          body: formData,
        });
        if (res.ok) {
          const doc = await res.json();
          setMarketDocs(prev => [...prev, doc]);
          successCount++;
        } else {
          failCount++;
        }
      } catch {
        failCount++;
      }
    }
    if (successCount > 0) {
      toast({ title: "Documents Uploaded", description: `${successCount} file${successCount > 1 ? 's' : ''} uploaded successfully.${failCount > 0 ? ` ${failCount} failed.` : ''}` });
    } else {
      toast({ title: "Error", description: "Failed to upload documents.", variant: "destructive" });
    }
    setIsUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDeleteDoc = async (docId: string) => {
    try {
      const res = await fetch(`/api/markets/${marketId}/documents/${docId}`, { method: 'DELETE' });
      if (res.ok) {
        setMarketDocs(prev => prev.filter(d => d.id !== docId));
        toast({ title: "Document Removed" });
      }
    } catch {
      toast({ title: "Error", description: "Failed to delete document.", variant: "destructive" });
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2"><FileText className="h-4 w-4" /> Market Documents</CardTitle>
          <CardDescription>Upload emergency exit routes, permits, and other documents.</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Select value={uploadDocType} onValueChange={(v) => setUploadDocType(v as MarketDocumentType)}>
            <SelectTrigger className="w-[180px]" data-testid="select-doc-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.entries(MARKET_DOCUMENT_TYPE_LABELS) as [MarketDocumentType, string][]).map(([key, label]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            multiple
            onChange={(e) => {
              const files = e.target.files;
              if (!files || files.length === 0) return;
              if (files.length > 5) {
                toast({ title: "Too many files", description: "You can upload a maximum of 5 files at a time.", variant: "destructive" });
                if (fileInputRef.current) fileInputRef.current.value = '';
                return;
              }
              handleMultiDocUpload(Array.from(files));
            }}
            data-testid="input-doc-file"
          />
          <Button
            variant="outline"
            size="sm"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            data-testid="button-upload-doc"
          >
            {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
            Upload
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {marketDocs.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground border border-dashed rounded-lg">
            <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No documents uploaded yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {marketDocs.map(doc => (
              <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg" data-testid={`doc-row-${doc.id}`}>
                <div className="flex items-center gap-3">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{doc.fileName}</p>
                    <p className="text-xs text-muted-foreground">
                      {MARKET_DOCUMENT_TYPE_LABELS[doc.documentType as MarketDocumentType] || doc.documentType}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a href={`${safeUrl(doc.fileUrl) || '#'}?view=true`} target="_blank" rel="noopener noreferrer">
                    <Button variant="ghost" size="sm" data-testid={`button-view-doc-${doc.id}`}>
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </a>
                  <a href={safeUrl(doc.fileUrl) || '#'} download={doc.fileName}>
                    <Button variant="ghost" size="sm" data-testid={`button-download-doc-${doc.id}`}>
                      <Download className="h-4 w-4" />
                    </Button>
                  </a>
                  <Button variant="ghost" size="sm" onClick={() => handleDeleteDoc(doc.id)} data-testid={`button-delete-doc-${doc.id}`}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
