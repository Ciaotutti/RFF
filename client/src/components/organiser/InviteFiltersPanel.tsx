import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";

export interface TraderFilters {
  categories: string[];
  dietaryOptions: string[];
  powerRequirements: string[];
  stallSizes: string[];
  qualityStandards: string[];
  waterRequired: boolean | null;
  gasUsage: boolean | null;
}

export const emptyFilters: TraderFilters = {
  categories: [],
  dietaryOptions: [],
  powerRequirements: [],
  stallSizes: [],
  qualityStandards: [],
  waterRequired: null,
  gasUsage: null,
};

export const DIETARY_FILTER_OPTIONS = [
  { value: "vegan", label: "Vegan" },
  { value: "vegetarian", label: "Vegetarian" },
  { value: "gluten-free", label: "Gluten-Free" },
  { value: "halal", label: "Halal" },
  { value: "kosher", label: "Kosher" },
  { value: "dairy-free", label: "Dairy-Free" },
  { value: "nut-free", label: "Nut-Free" },
];

export const POWER_FILTER_OPTIONS = [
  { value: "none", label: "No power needed" },
  { value: "0-500w", label: "0-500W" },
  { value: "500-1000w", label: "500W-1kW" },
  { value: "1000-2000w", label: "1kW-2kW" },
  { value: "2000w+", label: "2kW+" },
];

export const STALL_SIZE_OPTIONS = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
  { value: "extra-large", label: "Extra Large" },
];

export const QUALITY_FILTER_OPTIONS = [
  { value: "Organic or Biodynamic", label: "Organic / Biodynamic" },
  { value: "Free-range", label: "Free-range" },
  { value: "RSPCA Freedom Food Certified", label: "RSPCA Certified" },
  { value: "Sustainable/MSC Fish", label: "Sustainable Fish" },
  { value: "Fair Trade Certified", label: "Fair Trade" },
];

interface InviteFiltersPanelProps {
  filters: TraderFilters;
  setFilters: React.Dispatch<React.SetStateAction<TraderFilters>>;
  categoryOptions: string[];
}

export function InviteFiltersPanel({ filters, setFilters, categoryOptions }: InviteFiltersPanelProps) {
  const toggleArrayFilter = (
    key: keyof Pick<TraderFilters, 'categories' | 'dietaryOptions' | 'powerRequirements' | 'stallSizes' | 'qualityStandards'>,
    value: string,
  ) => {
    setFilters(prev => ({
      ...prev,
      [key]: prev[key].includes(value) ? prev[key].filter(v => v !== value) : [...prev[key], value]
    }));
  };

  return (
    <div className="space-y-3 pt-2">
      <div>
        <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Category</Label>
        <div className="flex flex-wrap gap-1.5">
          {categoryOptions.map(cat => (
            <Badge
              key={cat}
              variant={filters.categories.includes(cat) ? "default" : "outline"}
              className="cursor-pointer text-xs"
              onClick={() => toggleArrayFilter('categories', cat)}
              data-testid={`filter-category-${cat.toLowerCase().replace(/\s+/g, '-')}`}
            >
              {cat}
            </Badge>
          ))}
        </div>
      </div>

      <div>
        <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Dietary Options</Label>
        <div className="flex flex-wrap gap-1.5">
          {DIETARY_FILTER_OPTIONS.map(opt => (
            <Badge
              key={opt.value}
              variant={filters.dietaryOptions.includes(opt.value) ? "default" : "outline"}
              className="cursor-pointer text-xs"
              onClick={() => toggleArrayFilter('dietaryOptions', opt.value)}
              data-testid={`filter-dietary-${opt.value}`}
            >
              {opt.label}
            </Badge>
          ))}
        </div>
      </div>

      <div>
        <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Power Requirements</Label>
        <div className="flex flex-wrap gap-1.5">
          {POWER_FILTER_OPTIONS.map(opt => (
            <Badge
              key={opt.value}
              variant={filters.powerRequirements.includes(opt.value) ? "default" : "outline"}
              className="cursor-pointer text-xs"
              onClick={() => toggleArrayFilter('powerRequirements', opt.value)}
              data-testid={`filter-power-${opt.value}`}
            >
              {opt.label}
            </Badge>
          ))}
        </div>
      </div>

      <div>
        <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Stall Size</Label>
        <div className="flex flex-wrap gap-1.5">
          {STALL_SIZE_OPTIONS.map(opt => (
            <Badge
              key={opt.value}
              variant={filters.stallSizes.includes(opt.value) ? "default" : "outline"}
              className="cursor-pointer text-xs"
              onClick={() => toggleArrayFilter('stallSizes', opt.value)}
              data-testid={`filter-stall-${opt.value}`}
            >
              {opt.label}
            </Badge>
          ))}
        </div>
      </div>

      <div>
        <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Quality Standards</Label>
        <div className="flex flex-wrap gap-1.5">
          {QUALITY_FILTER_OPTIONS.map(opt => (
            <Badge
              key={opt.value}
              variant={filters.qualityStandards.includes(opt.value) ? "default" : "outline"}
              className="cursor-pointer text-xs"
              onClick={() => toggleArrayFilter('qualityStandards', opt.value)}
              data-testid={`filter-quality-${opt.value.toLowerCase().replace(/[\s/]+/g, '-')}`}
            >
              {opt.label}
            </Badge>
          ))}
        </div>
      </div>

      <div className="flex gap-4">
        <div className="flex items-center gap-2">
          <Label className="text-xs font-medium text-muted-foreground">Needs Water</Label>
          <div className="flex gap-1">
            <Badge
              variant={filters.waterRequired === true ? "default" : "outline"}
              className="cursor-pointer text-xs"
              onClick={() => setFilters(prev => ({ ...prev, waterRequired: prev.waterRequired === true ? null : true }))}
              data-testid="filter-water-yes"
            >
              Yes
            </Badge>
            <Badge
              variant={filters.waterRequired === false ? "default" : "outline"}
              className="cursor-pointer text-xs"
              onClick={() => setFilters(prev => ({ ...prev, waterRequired: prev.waterRequired === false ? null : false }))}
              data-testid="filter-water-no"
            >
              No
            </Badge>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Label className="text-xs font-medium text-muted-foreground">Uses Gas</Label>
          <div className="flex gap-1">
            <Badge
              variant={filters.gasUsage === true ? "default" : "outline"}
              className="cursor-pointer text-xs"
              onClick={() => setFilters(prev => ({ ...prev, gasUsage: prev.gasUsage === true ? null : true }))}
              data-testid="filter-gas-yes"
            >
              Yes
            </Badge>
            <Badge
              variant={filters.gasUsage === false ? "default" : "outline"}
              className="cursor-pointer text-xs"
              onClick={() => setFilters(prev => ({ ...prev, gasUsage: prev.gasUsage === false ? null : false }))}
              data-testid="filter-gas-no"
            >
              No
            </Badge>
          </div>
        </div>
      </div>
    </div>
  );
}
