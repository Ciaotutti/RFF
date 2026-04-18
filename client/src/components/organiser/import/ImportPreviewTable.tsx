import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Trash2 } from "lucide-react";
import type { ParsedTrader } from "./types";

interface ImportPreviewTableProps {
  parsedRows: ParsedTrader[];
  extraColumns: string[];
  removeRow: (index: number) => void;
  updateField: (index: number, field: keyof ParsedTrader, value: string) => void;
  resetAll: () => void;
}

export function ImportPreviewTable({
  parsedRows,
  extraColumns,
  removeRow,
  updateField,
  resetAll,
}: ImportPreviewTableProps) {
  return (
    <div className="bg-white border rounded-lg shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b">
              <th className="px-3 py-2 text-left font-medium text-muted-foreground w-8">#</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">Status</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">Business Name</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">Contact Name</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">Email</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">Phone</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">Category</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">Stall Size</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">Power</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">Description</th>
              {extraColumns.map(col => (
                <th key={col} className="px-3 py-2 text-left font-medium text-muted-foreground">
                  {col}
                </th>
              ))}
              <th className="px-3 py-2 w-10"></th>
            </tr>
          </thead>
          {(["create", "create_review", "match_existing", "cannot_process"] as const).map(group => {
            const groupRows = parsedRows
              .map((row, originalIndex) => ({ row, originalIndex }))
              .filter(({ row }) => (row.disposition || "create") === group);
            if (groupRows.length === 0) return null;
            const groupMeta: Record<string, { label: string; bg: string; text: string }> = {
              create: { label: "Will be created", bg: "bg-emerald-50", text: "text-emerald-800" },
              create_review: { label: "Will be created — needs review", bg: "bg-amber-50", text: "text-amber-800" },
              match_existing: { label: "Match existing trader — grant category access", bg: "bg-blue-50", text: "text-blue-800" },
              cannot_process: { label: "Cannot process — will be skipped", bg: "bg-red-50", text: "text-red-800" },
            };
            const meta = groupMeta[group];
            return (
              <tbody key={group} data-testid={`import-group-${group}`}>
                <tr className={`${meta.bg} border-b border-t`}>
                  <td colSpan={10 + extraColumns.length + 1} className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-wide ${meta.text}`}>
                    {meta.label} ({groupRows.length})
                  </td>
                </tr>
                {groupRows.map(({ row, originalIndex: i }) => {
                  const isMatch = row.disposition === "match_existing";
                  const isCannot = row.disposition === "cannot_process";
                  const isReview = row.disposition === "create_review";
                  const hasExtraEmails = row.extraEmails && row.extraEmails.length > 0;
                  const hasExtraPhones = row.extraPhones && row.extraPhones.length > 0;
                  const rowBg = isCannot ? "bg-red-50/50 hover:bg-red-100"
                    : isMatch ? "bg-blue-50/30 hover:bg-blue-100/50"
                    : isReview ? "bg-amber-50/30 hover:bg-amber-100/50"
                    : "hover:bg-gray-50";
                  return (
                    <tr
                      key={i}
                      className={`border-b last:border-b-0 ${rowBg}`}
                      data-testid={`import-row-${i}`}
                    >
                      <td className="px-3 py-1.5 text-muted-foreground text-xs">{i + 1}</td>
                      <td className="px-3 py-1.5">
                        <div className="flex flex-col gap-0.5 max-w-[180px]">
                          <Badge
                            variant="outline"
                            className={`text-[10px] px-1.5 py-0 w-fit ${
                              isCannot ? "bg-red-100 text-red-700 border-red-200"
                              : isMatch ? "bg-blue-100 text-blue-700 border-blue-200"
                              : isReview ? "bg-amber-100 text-amber-700 border-amber-200"
                              : "bg-emerald-100 text-emerald-700 border-emerald-200"
                            }`}
                            data-testid={`badge-disposition-${i}`}
                          >
                            {isCannot ? "Skip" : isMatch ? "Existing" : isReview ? "Review" : "New"}
                          </Badge>
                          {row.reasons && row.reasons.length > 0 && (
                            <span className="text-[10px] text-muted-foreground" data-testid={`text-reasons-${i}`}>
                              {row.reasons.join("; ")}
                            </span>
                          )}
                        </div>
                      </td>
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
                              className={`h-7 text-sm min-w-[160px] ${isMatch ? "border-blue-400 focus-visible:ring-blue-400" : ""}`}
                              placeholder="Email"
                              type="email"
                              data-testid={`input-email-${i}`}
                            />
                            {isMatch && (
                              <AlertTriangle className="h-4 w-4 text-blue-500 shrink-0" />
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
                      <td className="px-3 py-1.5">
                        <Input
                          value={row.stallSize || ""}
                          onChange={(e) => updateField(i, "stallSize", e.target.value)}
                          className="h-7 text-sm min-w-[90px]"
                          placeholder="Stall size"
                          data-testid={`input-stall-size-${i}`}
                        />
                      </td>
                      <td className="px-3 py-1.5">
                        <Input
                          value={row.powerRequirements || ""}
                          onChange={(e) => updateField(i, "powerRequirements", e.target.value)}
                          className="h-7 text-sm min-w-[90px]"
                          placeholder="Power"
                          data-testid={`input-power-${i}`}
                        />
                      </td>
                      <td className="px-3 py-1.5">
                        <Input
                          value={row.description || ""}
                          onChange={(e) => updateField(i, "description", e.target.value)}
                          className="h-7 text-sm min-w-[160px]"
                          placeholder="Description"
                          data-testid={`input-description-${i}`}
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
            );
          })}
        </table>
      </div>
      {parsedRows.length === 0 && (
        <div className="text-center py-8 text-muted-foreground text-sm">
          All rows removed. <button className="underline text-primary" onClick={resetAll}>Upload a new file</button> to start again.
        </div>
      )}
    </div>
  );
}
