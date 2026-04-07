import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useRef, useCallback } from "react";
import { Link } from "wouter";
import {
  ArrowLeft,
  Upload,
  FileText,
  AlertTriangle,
  Trash2,
  CheckCircle2,
  Loader2,
  X,
  FileCheck,
  Mail,
  MapPin,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { MarketCategory } from "@shared/schema";

// Set to true to restore the "Send Invites to All" prompt on the import summary screen.
const BULK_INVITE_ENABLED = false;

interface ParsedTrader {
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  category: string;
  extraEmails: string[];
  extraPhones: string[];
  extras: Record<string, string>;
  _isDuplicate?: boolean;
}

interface ImportSummary {
  created: number;
  skipped: number;
  errors: number;
  createdTraders: { id: string; name: string }[];
  createdNames: string[];
  skippedNames: string[];
  errorNames: string[];
}

interface InviteSummary {
  sent: number;
  failed: number;
  alreadyAccepted: number;
  sentNames: string[];
}

export default function TraderImport() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<"upload" | "review" | "summary">("upload");
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [parsedRows, setParsedRows] = useState<ParsedTrader[]>([]);
  const [duplicateEmails, setDuplicateEmails] = useState<Set<string>>(new Set());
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
    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith(".docx") && !lowerName.endsWith(".xlsx")) {
      toast({ title: "Invalid file type", description: "Please upload a .docx or .xlsx file.", variant: "destructive" });
      return;
    }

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

      const emailSet = new Set<string>();
      const dupEmails = new Set<string>();
      for (const t of traders) {
        const em = t.email.toLowerCase().trim();
        if (em && emailSet.has(em)) {
          dupEmails.add(em);
        }
        if (em) emailSet.add(em);
      }
      setDuplicateEmails(dupEmails);
      setParsedRows(traders);
      setParseWarnings(data.warnings || []);
      setExtraColumns(data.extraColumns || []);
      setStep("review");
    } catch (err: any) {
      toast({ title: "Parse error", description: err.message || "Failed to parse document.", variant: "destructive" });
    } finally {
      setIsParsing(false);
    }
  }, [toast]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const onFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  }, [handleFile]);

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

  const isDuplicateEmail = (email: string) => {
    return duplicateEmails.has(email.toLowerCase().trim());
  };

  const validRows = parsedRows.filter(r => r.email.trim() && !isDuplicateEmail(r.email));
  const duplicateRows = parsedRows.filter(r => isDuplicateEmail(r.email));

  const handleConfirmImport = () => {
    setConfirmOpen(false);
    setSelectedMarketCategoryIds([]);
    setMarketAccessOpen(true);
  };

  const handleImport = async (categoryIds: string[] = []) => {
    setMarketAccessOpen(false);
    setIsImporting(true);
    try {
      const importData = validRows.map(r => ({
        businessName: r.businessName,
        contactName: r.contactName,
        email: r.email,
        phone: r.phone,
        category: r.category,
        extraEmails: r.extraEmails || [],
        extraPhones: r.extraPhones || [],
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
    setDuplicateEmails(new Set());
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
          <div className="bg-white border rounded-lg p-8 shadow-sm">
            <div className="max-w-xl mx-auto space-y-6">
              <div className="space-y-2">
                <h2 className="text-lg font-semibold">Upload a Document or Spreadsheet</h2>
                <p className="text-sm text-muted-foreground">
                  The file should contain trader information in a table or as labelled fields (e.g. "Business Name: ..." on separate lines).
                  Supported fields: Business Name, Contact Name, Email, Phone, Category.
                </p>
              </div>

              <div
                data-testid="dropzone-upload"
                className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${
                  isDragging ? "border-primary bg-primary/5" : "border-gray-300 hover:border-primary/50 hover:bg-gray-50"
                }`}
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={onDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".docx,.xlsx"
                  className="hidden"
                  onChange={onFileChange}
                  data-testid="input-file-upload"
                />
                {isParsing ? (
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="h-10 w-10 text-primary animate-spin" />
                    <p className="text-sm font-medium">Parsing document...</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                      <Upload className="h-7 w-7 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">Drop your .docx or .xlsx file here</p>
                      <p className="text-sm text-muted-foreground mt-1">or click to browse</p>
                    </div>
                    <p className="text-xs text-muted-foreground">Maximum file size: 20 MB</p>
                  </div>
                )}
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-700 space-y-1">
                <p className="font-medium flex items-center gap-1.5">
                  <FileText className="h-4 w-4" /> File format tips
                </p>
                <ul className="list-disc list-inside space-y-0.5 text-blue-600">
                  <li>Excel (.xlsx) and Word (.docx) tables work best — use column headers like "Business Name", "Email", "Phone"</li>
                  <li>For Word documents, you can also use labelled lines: "Business Name: Acme Foods"</li>
                  <li>Separate traders with blank lines when using the list format</li>
                  <li>For Excel files with multiple emails or phones, the first value is used</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {step === "review" && (
          <div className="space-y-4">
            <div className="bg-white border rounded-lg p-4 shadow-sm flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-sm px-3 py-1" data-testid="badge-total-parsed">
                  {parsedRows.length} rows parsed
                </Badge>
                {duplicateRows.length > 0 && (
                  <Badge variant="destructive" className="text-sm px-3 py-1" data-testid="badge-duplicate-count">
                    {duplicateRows.length} duplicate{duplicateRows.length !== 1 ? "s" : ""} (will be skipped)
                  </Badge>
                )}
                <Badge className="bg-emerald-100 text-emerald-700 text-sm px-3 py-1" data-testid="badge-valid-count">
                  {validRows.length} ready to import
                </Badge>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={resetAll} data-testid="button-reset-upload">
                  <X className="h-4 w-4 mr-1.5" /> Start Over
                </Button>
                <Button
                  size="sm"
                  onClick={() => setConfirmOpen(true)}
                  disabled={validRows.length === 0 || isImporting}
                  data-testid="button-confirm-import"
                >
                  {isImporting ? (
                    <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Importing...</>
                  ) : (
                    <><FileCheck className="h-4 w-4 mr-1.5" /> Import {validRows.length} Trader{validRows.length !== 1 ? "s" : ""}</>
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

            {duplicateRows.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex gap-2 text-sm text-red-700">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">Duplicate emails detected</p>
                  <p className="text-red-600 mt-0.5">
                    These rows have emails already registered in the system. They are highlighted below and will be skipped on import.
                    Remove the rows or correct the email addresses.
                  </p>
                </div>
              </div>
            )}

            <div className="bg-white border rounded-lg shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b">
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground w-8">#</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground">Business Name</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground">Contact Name</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground">Email</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground">Phone</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground">Category</th>
                      {extraColumns.map(col => (
                        <th key={col} className="px-3 py-2 text-left font-medium text-muted-foreground">
                          {col}
                        </th>
                      ))}
                      <th className="px-3 py-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedRows.map((row, i) => {
                      const isDup = isDuplicateEmail(row.email);
                      const hasExtraEmails = row.extraEmails && row.extraEmails.length > 0;
                      const hasExtraPhones = row.extraPhones && row.extraPhones.length > 0;
                      return (
                        <tr
                          key={i}
                          className={`border-b last:border-b-0 ${isDup ? "bg-red-50 hover:bg-red-100" : "hover:bg-gray-50"}`}
                          data-testid={`import-row-${i}`}
                        >
                          <td className="px-3 py-1.5 text-muted-foreground text-xs">{i + 1}</td>
                          <td className="px-3 py-1.5">
                            <Input
                              value={row.businessName}
                              onChange={(e) => updateField(i, "businessName", e.target.value)}
                              className="h-7 text-sm min-w-[140px]"
                              placeholder="Business name"
                              data-testid={`input-business-name-${i}`}
                            />
                          </td>
                          <td className="px-3 py-1.5">
                            <Input
                              value={row.contactName}
                              onChange={(e) => updateField(i, "contactName", e.target.value)}
                              className="h-7 text-sm min-w-[120px]"
                              placeholder="Contact name"
                              data-testid={`input-contact-name-${i}`}
                            />
                          </td>
                          <td className="px-3 py-1.5">
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5">
                                <Input
                                  value={row.email}
                                  onChange={(e) => updateField(i, "email", e.target.value)}
                                  className={`h-7 text-sm min-w-[160px] ${isDup ? "border-red-400 focus-visible:ring-red-400" : ""}`}
                                  placeholder="Email"
                                  type="email"
                                  data-testid={`input-email-${i}`}
                                />
                                {isDup && (
                                  <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
                                )}
                              </div>
                              {hasExtraEmails && (
                                <div className="text-xs text-muted-foreground pl-1" data-testid={`text-extra-emails-${i}`}>
                                  {row.extraEmails.map((e, j) => (
                                    <div key={j}>{e}</div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-1.5">
                            <div className="space-y-1">
                              <Input
                                value={row.phone}
                                onChange={(e) => updateField(i, "phone", e.target.value)}
                                className="h-7 text-sm min-w-[110px]"
                                placeholder="Phone"
                                data-testid={`input-phone-${i}`}
                              />
                              {hasExtraPhones && (
                                <div className="text-xs text-muted-foreground pl-1" data-testid={`text-extra-phones-${i}`}>
                                  {row.extraPhones.map((p, j) => (
                                    <div key={j}>{p}</div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-1.5">
                            <Input
                              value={row.category}
                              onChange={(e) => updateField(i, "category", e.target.value)}
                              className="h-7 text-sm min-w-[100px]"
                              placeholder="Category"
                              data-testid={`input-category-${i}`}
                            />
                          </td>
                          {extraColumns.map(col => (
                            <td key={col} className="px-3 py-1.5">
                              <span className="text-sm text-muted-foreground" data-testid={`text-extra-${col}-${i}`}>
                                {row.extras?.[col] || ""}
                              </span>
                            </td>
                          ))}
                          <td className="px-3 py-1.5">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                              onClick={() => removeRow(i)}
                              data-testid={`button-remove-row-${i}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {parsedRows.length === 0 && (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  All rows removed. <button className="underline text-primary" onClick={resetAll}>Upload a new file</button> to start again.
                </div>
              )}
            </div>
          </div>
        )}

        {step === "summary" && summary && (
          <div className="bg-white border rounded-lg p-8 shadow-sm max-w-lg mx-auto space-y-6">
            <div className="text-center space-y-2">
              <div className="h-16 w-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-8 w-8 text-emerald-600" />
              </div>
              <h2 className="text-xl font-semibold">Import Complete</h2>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-50 border border-emerald-200" data-testid="summary-created">
                <span className="text-sm font-medium text-emerald-700">Traders imported</span>
                <Badge className="bg-emerald-600 text-white text-sm px-3">{summary.created}</Badge>
              </div>
              {summary.skipped > 0 && (
                <div className="flex items-center justify-between p-3 rounded-lg bg-amber-50 border border-amber-200" data-testid="summary-skipped">
                  <span className="text-sm font-medium text-amber-700">Skipped (duplicates)</span>
                  <Badge className="bg-amber-500 text-white text-sm px-3">{summary.skipped}</Badge>
                </div>
              )}
              {summary.errors > 0 && (
                <div className="flex items-center justify-between p-3 rounded-lg bg-red-50 border border-red-200" data-testid="summary-errors">
                  <span className="text-sm font-medium text-red-700">Failed</span>
                  <Badge variant="destructive" className="text-sm px-3">{summary.errors}</Badge>
                </div>
              )}
            </div>

            {summary.skippedNames.length > 0 && (
              <div className="text-sm text-muted-foreground">
                <p className="font-medium text-foreground mb-1">Skipped traders:</p>
                <ul className="list-disc list-inside space-y-0.5">
                  {summary.skippedNames.map((name, i) => <li key={i}>{name}</li>)}
                </ul>
              </div>
            )}

            {!inviteSummary ? (
              <>
                <p className="text-sm text-muted-foreground text-center">
                  All imported traders will be created as <strong>Active</strong>. They must be added to a market before they can be invited.
                </p>

                {BULK_INVITE_ENABLED && summary.createdTraders && summary.createdTraders.length > 0 && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center space-y-3">
                    <p className="text-sm font-medium text-blue-700">
                      Would you like to send invite emails to all {summary.createdTraders.length} imported trader{summary.createdTraders.length !== 1 ? "s" : ""} now?
                    </p>
                    <Button
                      onClick={handleSendInvites}
                      disabled={isSendingInvites}
                      className="bg-blue-600 hover:bg-blue-700"
                      data-testid="button-send-invites-now"
                    >
                      {isSendingInvites ? (
                        <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending Invites...</>
                      ) : (
                        <><Mail className="h-4 w-4 mr-2" /> Send Invites to All {summary.createdTraders.length} Traders</>
                      )}
                    </Button>
                    <p className="text-xs text-blue-500">You can also do this later from the Traders page</p>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50 border border-blue-200" data-testid="summary-invites-sent">
                  <span className="text-sm font-medium text-blue-700">Invites sent</span>
                  <Badge className="bg-blue-600 text-white text-sm px-3">{inviteSummary.sent}</Badge>
                </div>
                {inviteSummary.failed > 0 && (
                  <div className="flex items-center justify-between p-3 rounded-lg bg-red-50 border border-red-200" data-testid="summary-invites-failed">
                    <span className="text-sm font-medium text-red-700">Failed to send</span>
                    <Badge variant="destructive" className="text-sm px-3">{inviteSummary.failed}</Badge>
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-2 justify-center">
              <Button variant="outline" onClick={resetAll} data-testid="button-import-more">
                Import More
              </Button>
              <Link href="/organiser/traders">
                <Button data-testid="button-go-to-traders">
                  Go to Traders
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle data-testid="confirm-import-title">Confirm Import</DialogTitle>
            <DialogDescription>
              You are about to import <strong>{validRows.length}</strong> trader{validRows.length !== 1 ? "s" : ""}.
              {duplicateRows.length > 0 && ` ${duplicateRows.length} duplicate row${duplicateRows.length !== 1 ? "s" : ""} will be skipped.`}
              <br /><br />
              All imported traders will be created as <strong>Active</strong>. They must be added to a market before they can be invited.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setConfirmOpen(false)} data-testid="button-cancel-import">
              Cancel
            </Button>
            <Button onClick={handleConfirmImport} data-testid="button-confirm-import-dialog">
              Import {validRows.length} Trader{validRows.length !== 1 ? "s" : ""}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={marketAccessOpen} onOpenChange={setMarketAccessOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2" data-testid="market-access-title">
              <MapPin className="h-5 w-5" />
              Which markets should these traders have access to?
            </DialogTitle>
            <DialogDescription>
              Select one or more market categories to grant access to all {validRows.length} imported trader{validRows.length !== 1 ? "s" : ""}. You can skip this step if you prefer to set market access later.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 max-h-[40vh] overflow-y-auto py-2">
            {marketCategories.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No market categories available.</p>
            ) : (
              marketCategories.map((market) => {
                const isSelected = selectedMarketCategoryIds.includes(market.id);
                return (
                  <div
                    key={market.id}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                      isSelected ? "bg-primary/5 border-primary" : "hover:bg-muted/50"
                    }`}
                    onClick={() => toggleMarketCategory(market.id)}
                    data-testid={`market-access-option-${market.id}`}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => {}}
                      className="pointer-events-none"
                      data-testid={`market-access-checkbox-${market.id}`}
                    />
                    <Label className="cursor-pointer flex items-center gap-2 flex-1">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      {market.name}
                    </Label>
                  </div>
                );
              })
            )}
          </div>

          {selectedMarketCategoryIds.length > 0 && (
            <p className="text-xs text-muted-foreground" data-testid="market-access-count">
              {selectedMarketCategoryIds.length} market{selectedMarketCategoryIds.length !== 1 ? "s" : ""} selected
            </p>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => handleImport([])}
              data-testid="button-skip-market-access"
            >
              Skip
            </Button>
            <Button onClick={() => handleImport(selectedMarketCategoryIds)} data-testid="button-confirm-market-access">
              {selectedMarketCategoryIds.length > 0
                ? `Import with ${selectedMarketCategoryIds.length} Market${selectedMarketCategoryIds.length !== 1 ? "s" : ""}`
                : `Import without Market Access`
              }
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </OrganiserLayout>
  );
}
