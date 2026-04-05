import MarketManagerLayout from "@/components/MarketManagerLayout";
import { safeUrl } from "@/lib/safeUrl";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Download, ExternalLink, Loader2, AlertCircle } from "lucide-react";
import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Market, MarketCategory } from "@shared/schema";

interface DocumentItem {
  label: string;
  fileName: string | null;
  fileUrl: string | null;
}

export default function MMDocuments() {
  const params = useParams<{ marketId: string }>();
  const marketId = params.marketId || "1";

  const { data: market, isLoading: marketLoading } = useQuery<Market>({
    queryKey: ["/api/markets", marketId],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}`);
      if (!res.ok) throw new Error("Failed to fetch market");
      return res.json();
    },
  });

  const { data: category, isLoading: categoryLoading } = useQuery<MarketCategory>({
    queryKey: ["/api/market-categories", market?.categoryId],
    queryFn: async () => {
      const res = await fetch(`/api/market-categories/${market!.categoryId}`);
      if (!res.ok) throw new Error("Failed to fetch category");
      return res.json();
    },
    enabled: !!market?.categoryId,
  });

  const isLoading = marketLoading || categoryLoading;

  const documents: DocumentItem[] = category
    ? [
        {
          label: "Market Policy",
          fileName: category.marketManualFileName,
          fileUrl: category.marketManualUrl,
        },
        {
          label: "Code of Conduct",
          fileName: category.codeOfConductFileName,
          fileUrl: category.codeOfConductUrl,
        },
        {
          label: "Floorplan",
          fileName: category.floorplanFileName,
          fileUrl: category.floorplanUrl,
        },
      ]
    : [];

  const hasAnyDocuments = documents.some((doc) => doc.fileName && doc.fileUrl);

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-serif font-bold" data-testid="text-documents-title">Documents</h1>
          <p className="text-muted-foreground mt-1" data-testid="text-documents-subtitle">
            Reference documents for {market?.name || "this market"}
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12" data-testid="status-documents-loading">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : !market?.categoryId || !category ? (
          <Card data-testid="card-no-category">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <AlertCircle className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-muted-foreground font-medium">No documents available</p>
              <p className="text-sm text-muted-foreground mt-1">
                This market does not have a linked category with documents.
              </p>
            </CardContent>
          </Card>
        ) : !hasAnyDocuments ? (
          <Card data-testid="card-no-documents">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-muted-foreground font-medium">No documents available</p>
              <p className="text-sm text-muted-foreground mt-1">
                No documents have been uploaded for this market category yet.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {documents.map((doc) => (
              <Card key={doc.label} data-testid={`card-document-${doc.label.toLowerCase().replace(/\s+/g, "-")}`}>
                <CardContent className="flex items-center justify-between p-4 sm:p-6">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium" data-testid={`text-document-label-${doc.label.toLowerCase().replace(/\s+/g, "-")}`}>
                        {doc.label}
                      </p>
                      {doc.fileName ? (
                        <p className="text-sm text-muted-foreground truncate" data-testid={`text-document-filename-${doc.label.toLowerCase().replace(/\s+/g, "-")}`}>
                          {doc.fileName}
                        </p>
                      ) : (
                        <p className="text-sm text-muted-foreground italic">Not uploaded</p>
                      )}
                    </div>
                  </div>
                  {doc.fileName && doc.fileUrl ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                        data-testid={`button-view-${doc.label.toLowerCase().replace(/\s+/g, "-")}`}
                      >
                        <a href={safeUrl(doc.fileUrl) || '#'} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-4 w-4 mr-1.5" />
                          View
                        </a>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                        data-testid={`button-download-${doc.label.toLowerCase().replace(/\s+/g, "-")}`}
                      >
                        <a href={safeUrl(doc.fileUrl) || '#'} download={doc.fileName}>
                          <Download className="h-4 w-4 mr-1.5" />
                          Download
                        </a>
                      </Button>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </MarketManagerLayout>
  );
}
