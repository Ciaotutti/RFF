import { Badge } from "@/components/ui/badge";
import { Star, ThumbsUp, AlertTriangle, Flag, Info } from "lucide-react";

export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  insurance: 'Insurance',
  food_hygiene_certificate: 'Food Hygiene Certificate',
  haccp: 'HACCP',
  risk_assessment: 'Risk Assessment',
  fire_risk_assessment: 'Fire Risk Assessment',
  food_business_registration: 'Food Business Registration',
  food_hygiene_rating: 'Food Hygiene Rating',
  gas_safety_certificate: 'Gas Safety Certificate',
  pat_certificate: 'PAT Certificate'
};

export const DOCUMENT_TYPES = [
  'insurance',
  'food_hygiene_certificate',
  'haccp',
  'risk_assessment',
  'fire_risk_assessment',
  'food_business_registration',
  'food_hygiene_rating',
  'gas_safety_certificate',
  'pat_certificate'
] as const;

export function ScorecardStarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          className="focus:outline-none"
        >
          <Star
            className={`h-6 w-6 transition-colors ${
              star <= value ? "fill-amber-400 text-amber-400" : "text-slate-300 hover:text-amber-300"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

export function ScorecardDisplayStars({ rating }: { rating: number }) {
  if (rating === 0) return <span className="text-sm text-slate-400">Not rated</span>;
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-4 w-4 ${
            star <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-slate-200"
          }`}
        />
      ))}
    </div>
  );
}

export function getScorecardNoteTypeIcon(type: string) {
  switch (type) {
    case "positive": return <ThumbsUp className="h-4 w-4 text-emerald-600" />;
    case "warning": return <AlertTriangle className="h-4 w-4 text-amber-600" />;
    case "complaint": return <Flag className="h-4 w-4 text-red-600" />;
    default: return <Info className="h-4 w-4 text-blue-600" />;
  }
}

export function getScorecardNoteTypeBadge(type: string) {
  switch (type) {
    case "positive": return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Positive</Badge>;
    case "warning": return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">Warning</Badge>;
    case "complaint": return <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Complaint</Badge>;
    default: return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">General</Badge>;
  }
}

export function getScorecardScoreColor(score: number): string {
  if (score >= 4) return "text-emerald-600";
  if (score >= 3) return "text-amber-600";
  if (score >= 1) return "text-red-600";
  return "text-slate-400";
}
