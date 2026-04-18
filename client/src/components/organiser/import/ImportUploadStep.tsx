import { useRef, useState, useCallback } from "react";
import { Upload, Loader2, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ImportUploadStepProps {
  onFile: (file: File) => Promise<void>;
  isParsing: boolean;
}

export function ImportUploadStep({ onFile, isParsing }: ImportUploadStepProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = useCallback(async (file: File) => {
    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith(".docx") && !lowerName.endsWith(".xlsx")) {
      toast({ title: "Invalid file type", description: "Please upload a .docx or .xlsx file.", variant: "destructive" });
      return;
    }
    await onFile(file);
  }, [onFile, toast]);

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

  return (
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
  );
}
