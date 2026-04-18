import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useCallback } from "react";
import { Link } from "wouter";
import {
  ArrowLeft,
  AlertTriangle,
  Loader2,
  X,
  FileCheck,
  Download,
} from "lucide-react";
import type { MarketCategory } from "@shared/schema";
import { ImportUploadStep } from "@/components/organiser/import/ImportUploadStep";
import { ImportPreviewTable } from "@/components/organiser/import/ImportPreviewTable";
import { ImportSummaryCard } from "@/components/organiser/import/ImportSummaryCard";
import { ImportConfirmDialog, ImportMarketAccessDialog } from "@/components/organiser/import/ImportConfirmDialogs";
import type { ParsedTrader, ImportSummary, InviteSummary } from "@/components/organiser/import/types";

// Set to true to restore the "Send Invites to All" prompt on the import summary screen.
const BULK_INVITE_ENABLED = false;

export default function TraderImport() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<"upload" | "review" | "summary">("upload");
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [parsedRows, setParsedRows] = useState<ParsedTrader[]>([]);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [parseWarnings, setParseWarnings] = useState<string[]>([]);
  const [isSendingInvites, setIsSendingInvites] = useState(false);
  const [inviteSummary, setInviteSummary] = useState<InviteSummary | null>(null);
  const [extraColumns, setExtraColumns] = useState<string[]>([]);
  const [marketAccessOpen, setMarketAccessOpen] = useState(false);
  const [selectedMarketCategoryIds, setSelectedMarketCategoryIds] = useState<string[]>([]);

  const { data: marketCategories = [] } = useQuery<MarketCategory[]>({
    queryKey: ['/api/market-categories'],
    queryFn: async () => {
      const response = await fetch('/api/market-categories', { credentials: 'include' });
      if (!response.ok) throw new Error('Failed to fetch market categories');
      return response.json();
    },
  });

  const toggleMarketCategory = useCallback((categoryId: string) => {
    setSelectedMarketCategoryIds((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );
  }, []);

  const handleFile = useCallback(async (file: File) => {
    setIsParsing(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/traders/import/parse", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(err.error || "Failed to parse file");
      }

      const data = await res.json();
      const traders: ParsedTrader[] = data.traders || [];

      if (traders.length === 0) {
        toast({
          title: "No traders found",
          description: "The document didn't contain any recognisable trader data. Check that it uses tables or 'Field: Value' format.",
          variant: "destructive",
        });
        setIsParsing(false);
        return;
      }

      // Ask the server to categorise the rows so we can show a preview
      // (will-create / will-update / cannot-process) before any writes happen.
      let categorised: ParsedTrader[] = traders;
      try {
        const prepRes = await fetch("/api/traders/import/prepare", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ traders }),
        });
        if (prepRes.ok) {
          const prep = await prepRes.json();
          const prepRows: Array<ParsedTrader & { index: number }> = prep.rows || [];
          // Merge the disposition info onto the parsed rows by index.
          categorised = traders.map((t, i) => {
            const p = prepRows.find(r => r.index === i);
            return p ? { ...t, ...p } : t;
          });
        }
      } catch (e) {
        // Non-fatal — the bulk endpoint will categorise again on submit.
        console.warn("Prepare step failed, continuing without preview categorisation", e);
      }

      setParsedRows(categorised);
      setParseWarnings(data.warnings || []);
      setExtraColumns(data.extraColumns || []);
      setStep("review");
    } catch (err: any) {
      toast({ title: "Parse error", description: err.message || "Failed to parse document.", variant: "destructive" });
    } finally {
      setIsParsing(false);
    }
  }, [toast]);

  const removeRow = (index: number) => {
    setParsedRows(prev => prev.filter((_, i) => i !== index));
  };

  const updateField = (index: number, field: keyof ParsedTrader, value: string) => {
    setParsedRows(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  // Counts derived from the server's prepare-step categorisation. Rows we
  // can't process at all are still shown but excluded from the "ready" count.
  const dispositionCounts = {
    create: parsedRows.filter(r => r.disposition === "create").length,
    createReview: parsedRows.filter(r => r.disposition === "create_review").length,
    matchExisting: parsedRows.filter(r => r.disposition === "match_existing").length,
    cannotProcess: parsedRows.filter(r => r.disposition === "cannot_process").length,
  };
  const writableRows = parsedRows.filter(r => r.disposition !== "cannot_process");

  const downloadPreviewCsv = () => {
    const csvEscape = (s: unknown) => `"${String(s ?? "").replace(/"/g, '""')}"`;
    const headers = ["Row", "Disposition", "Business Name", "Contact", "Email", "Phone", "Category", "Stall Size", "Power", "Description", "Reasons"];
    const lines: string[] = [headers.join(",")];
    parsedRows.forEach((r, i) => {
      const reasons = (r.reasons || []).join("; ");
      lines.push([
        i + 1,
        r.disposition || "create",
        csvEscape(r.businessName),
        csvEscape(r.contactName),
        csvEscape(r.email),
        csvEscape(r.phone),
        csvEscape(r.category),
        csvEscape(r.stallSize || ""),
        csvEscape(r.powerRequirements || ""),
        csvEscape(r.description || ""),
        csvEscape(reasons),
      ].join(","));
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `trader-import-preview-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleConfirmImport = () => {
    setConfirmOpen(false);
    setSelectedMarketCategoryIds([]);
    setMarketAccessOpen(true);
  };

  const handleImport = async (categoryIds: string[] = []) => {
    setMarketAccessOpen(false);
    setIsImporting(true);
    try {
      // Send every row to the server; it categorises again and creates /
      // grants access / skips as appropriate.
      const importData = parsedRows.map(r => ({
        businessName: r.businessName,
        contactName: r.contactName,
        email: r.email,
        phone: r.phone,
        category: r.category,
        stallSize: r.stallSize || "",
        powerRequirements: r.powerRequirements || "",
        description: r.description || "",
        extraEmails: r.extraEmails || [],
        extraPhones: r.extraPhones || [],
        needsReviewFields: r.needsReviewFields || {},
      }));
      const res = await fetch("/api/traders/import/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ traders: importData, marketCategoryIds: categoryIds }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(err.error || "Failed to import traders");
      }

      const result: ImportSummary = await res.json();
      setSummary(result);
      setStep("summary");
      queryClient.invalidateQueries({ queryKey: ["traders"] });
    } catch (err: any) {
      toast({ title: "Import error", description: err.message || "Failed to import traders.", variant: "destructive" });
    } finally {
      setIsImporting(false);
    }
  };

  const resetAll = () => {
    setStep("upload");
    setParsedRows([]);
    setSummary(null);
    setParseWarnings([]);
    setInviteSummary(null);
    setExtraColumns([]);
    setSelectedMarketCategoryIds([]);
  };

  const handleSendInvites = async () => {
    if (!summary?.createdTraders?.length) return;
    setIsSendingInvites(true);
    try {
      const res = await fetch("/api/traders/import/bulk-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ traderIds: summary.createdTraders.map(t => t.id) }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(err.error || "Failed to send invites");
      }
      const result: InviteSummary = await res.json();
      setInviteSummary(result);
      queryClient.invalidateQueries({ queryKey: ["traders"] });
      toast({
        title: "Invites sent",
        description: `${result.sent} invite${result.sent !== 1 ? "s" : ""} sent successfully.`,
      });
    } catch (err: any) {
      toast({ title: "Error sending invites", description: err.message, variant: "destructive" });
    } finally {
      setIsSendingInvites(false);
    }
  };

  return (
    <OrganiserLayout>
      <div className="space-y-6 max-w-6xl mx-auto">
        <div className="flex items-center gap-4">
          <Link href="/organiser/traders">
            <Button variant="ghost" size="sm" className="gap-1" data-testid="button-back-to-traders">
              <ArrowLeft className="h-4 w-4" />
              Back to Traders
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Import Traders</h1>
            <p className="text-muted-foreground mt-1">
              Upload a Word document (.docx) or Excel spreadsheet (.xlsx) to bulk-import trader profiles.
            </p>
          </div>
        </div>

        {step === "upload" && (
          <ImportUploadStep onFile={handleFile} isParsing={isParsing} />
        )}

        {step === "review" && (
          <div className="space-y-4">
            <div className="bg-white border rounded-lg p-4 shadow-sm flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-sm px-3 py-1" data-testid="badge-total-parsed">
                  {parsedRows.length} rows parsed
                </Badge>
                {dispositionCounts.create > 0 && (
                  <Badge className="bg-emerald-100 text-emerald-700 text-sm px-3 py-1" data-testid="badge-create-count">
                    {dispositionCounts.create} new
                  </Badge>
                )}
                {dispositionCounts.createReview > 0 && (
                  <Badge className="bg-amber-100 text-amber-700 text-sm px-3 py-1" data-testid="badge-review-count">
                    {dispositionCounts.createReview} new (needs review)
                  </Badge>
                )}
                {dispositionCounts.matchExisting > 0 && (
                  <Badge className="bg-blue-100 text-blue-700 text-sm px-3 py-1" data-testid="badge-match-count">
                    {dispositionCounts.matchExisting} existing (grant access)
                  </Badge>
                )}
                {dispositionCounts.cannotProcess > 0 && (
                  <Badge variant="destructive" className="text-sm px-3 py-1" data-testid="badge-cannot-process-count">
                    {dispositionCounts.cannotProcess} can't process
                  </Badge>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={resetAll} data-testid="button-reset-upload">
                  <X className="h-4 w-4 mr-1.5" /> Start Over
                </Button>
                <Button variant="outline" size="sm" onClick={downloadPreviewCsv} data-testid="button-download-preview">
                  <Download className="h-4 w-4 mr-1.5" /> Download Preview
                </Button>
                <Button
                  size="sm"
                  onClick={() => setConfirmOpen(true)}
                  disabled={writableRows.length === 0 || isImporting}
                  data-testid="button-confirm-import"
                >
                  {isImporting ? (
                    <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Importing...</>
                  ) : (
                    <><FileCheck className="h-4 w-4 mr-1.5" /> Review &amp; Import {writableRows.length} Row{writableRows.length !== 1 ? "s" : ""}</>
                  )}
                </Button>
              </div>
            </div>

            {parseWarnings.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex gap-2 text-sm text-amber-700">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">Parser warnings</p>
                  <ul className="list-disc list-inside mt-1 space-y-0.5 text-amber-600">
                    {parseWarnings.slice(0, 5).map((w, i) => <li key={i}>{w}</li>)}
                    {parseWarnings.length > 5 && <li>...and {parseWarnings.length - 5} more</li>}
                  </ul>
                </div>
              </div>
            )}

            {dispositionCounts.matchExisting > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex gap-2 text-sm text-blue-700">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">Existing traders matched</p>
                  <p className="text-blue-600 mt-0.5">
                    {dispositionCounts.matchExisting} row{dispositionCounts.matchExisting !== 1 ? 's' : ''} match existing traders by email — instead of creating duplicates we'll grant them access to the selected market categories.
                  </p>
                </div>
              </div>
            )}

            <ImportPreviewTable
              parsedRows={parsedRows}
              extraColumns={extraColumns}
              removeRow={removeRow}
              updateField={updateField}
              resetAll={resetAll}
            />
          </div>
        )}

        {step === "summary" && summary && (
          <ImportSummaryCard
            summary={summary}
            inviteSummary={inviteSummary}
            isSendingInvites={isSendingInvites}
            bulkInviteEnabled={BULK_INVITE_ENABLED}
            onSendInvites={handleSendInvites}
            onReset={resetAll}
          />
        )}
      </div>

      <ImportConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        writableRowCount={writableRows.length}
        dispositionCounts={dispositionCounts}
        onContinue={handleConfirmImport}
      />

      <ImportMarketAccessDialog
        open={marketAccessOpen}
        onOpenChange={setMarketAccessOpen}
        writableRowCount={writableRows.length}
        marketCategories={marketCategories}
        selectedMarketCategoryIds={selectedMarketCategoryIds}
        toggleMarketCategory={toggleMarketCategory}
        onConfirm={handleImport}
      />
    </OrganiserLayout>
  );
}
