import { useState, useCallback } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Check, X, Filter, ChevronDown, ChevronUp, MapPin } from "lucide-react";
import {
  PRIMARY_TAGS,
  PRIMARY_TAG_LABELS,
  SUB_CATEGORIES_BY_PRIMARY,
  type PrimaryTag,
} from "@shared/tagConstants";

interface MarketOption {
  id: string;
  name: string;
}

interface TagFilterProps {
  selectedPrimaryTag: PrimaryTag | "";
  selectedSubTags: Record<string, string[]>;
  onPrimaryTagChange: (tag: PrimaryTag | "") => void;
  onSubTagToggle: (categoryKey: string, option: string) => void;
  onClear: () => void;
  markets?: MarketOption[];
  selectedMarkets?: string[];
  onMarketToggle?: (marketId: string) => void;
}

const PRIMARY_TAG_COLORS: Record<PrimaryTag, { active: string; inactive: string }> = {
  produce: {
    active: "bg-green-700 text-white hover:bg-green-800 border-green-700",
    inactive: "bg-white text-green-800 hover:bg-green-50 border-green-300",
  },
  food: {
    active: "bg-amber-700 text-white hover:bg-amber-800 border-amber-700",
    inactive: "bg-white text-amber-800 hover:bg-amber-50 border-amber-300",
  },
  crafts: {
    active: "bg-purple-700 text-white hover:bg-purple-800 border-purple-700",
    inactive: "bg-white text-purple-800 hover:bg-purple-50 border-purple-300",
  },
};

export default function TagFilter({
  selectedPrimaryTag,
  selectedSubTags,
  onPrimaryTagChange,
  onSubTagToggle,
  onClear,
  markets = [],
  selectedMarkets = [],
  onMarketToggle,
}: TagFilterProps) {
  const [expanded, setExpanded] = useState(false);

  const subCategories = selectedPrimaryTag ? SUB_CATEGORIES_BY_PRIMARY[selectedPrimaryTag] : [];

  const totalSelectedSubTags = Object.values(selectedSubTags).reduce(
    (sum, arr) => sum + arr.length,
    0
  );

  const hasFilters = selectedPrimaryTag !== "" || totalSelectedSubTags > 0 || selectedMarkets.length > 0;

  const handlePrimaryClick = useCallback((tag: PrimaryTag) => {
    if (selectedPrimaryTag === tag) {
      onPrimaryTagChange("");
    } else {
      onPrimaryTagChange(tag);
      setExpanded(true);
    }
  }, [selectedPrimaryTag, onPrimaryTagChange]);

  const handleClear = useCallback(() => {
    onClear();
    setExpanded(false);
  }, [onClear]);

  return (
    <div className="border-b bg-muted/20 px-4 py-3" data-testid="tag-filter">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Filter className="h-3.5 w-3.5" />
          <span className="font-medium">Filter by tag:</span>
        </div>

        <div className="flex gap-2">
          {PRIMARY_TAGS.map((tag) => {
            const isActive = selectedPrimaryTag === tag;
            const colors = PRIMARY_TAG_COLORS[tag];
            return (
              <Badge
                key={tag}
                variant="outline"
                className={`cursor-pointer transition-colors text-xs py-1.5 px-3.5 border ${
                  isActive ? colors.active : colors.inactive
                }`}
                onClick={() => handlePrimaryClick(tag)}
                data-testid={`filter-primary-${tag}`}
              >
                {isActive && <Check className="h-3 w-3 mr-1" />}
                {PRIMARY_TAG_LABELS[tag]}
              </Badge>
            );
          })}
        </div>

        {selectedPrimaryTag && (
          <Button
            variant="ghost"
            size="sm"
            className="h-9 text-xs text-muted-foreground"
            onClick={() => setExpanded(!expanded)}
            data-testid="button-toggle-sub-filters"
          >
            Sub-categories
            {expanded ? <ChevronUp className="h-3 w-3 ml-1" /> : <ChevronDown className="h-3 w-3 ml-1" />}
          </Button>
        )}

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            className="h-9 text-xs text-muted-foreground hover:text-destructive ml-auto"
            onClick={handleClear}
            data-testid="button-clear-filters"
          >
            <X className="h-3 w-3 mr-1" />
            Clear filters
            {(totalSelectedSubTags + selectedMarkets.length) > 0 && (
              <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5 py-0">
                {totalSelectedSubTags + selectedMarkets.length}
              </Badge>
            )}
          </Button>
        )}
      </div>

      {selectedPrimaryTag && expanded && (
        <div className="mt-3 space-y-3 max-h-[300px] overflow-y-auto">
          {subCategories.map((category) => (
            <div key={category.key}>
              <p className="text-xs font-medium text-muted-foreground mb-1.5">
                {category.label}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {category.options.map((option) => {
                  const isSelected = (selectedSubTags[category.key] || []).includes(option);
                  return (
                    <Badge
                      key={option}
                      variant={isSelected ? "default" : "outline"}
                      className={`cursor-pointer transition-colors text-xs py-1 px-2.5 ${
                        isSelected
                          ? "bg-primary text-primary-foreground hover:bg-primary/90"
                          : "hover:bg-muted text-muted-foreground"
                      }`}
                      onClick={() => onSubTagToggle(category.key, option)}
                      data-testid={`filter-sub-${category.key}-${option.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`}
                    >
                      {isSelected && <Check className="h-2.5 w-2.5 mr-0.5" />}
                      {option}
                    </Badge>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {markets.length > 0 && onMarketToggle && (
        <div className="mt-3 flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" />
            <span className="font-medium">Filter by market:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {markets.map((market) => {
              const isSelected = selectedMarkets.includes(market.name);
              return (
                <Badge
                  key={market.id}
                  variant={isSelected ? "default" : "outline"}
                  className={`cursor-pointer transition-colors text-xs py-1.5 px-3.5 border ${
                    isSelected
                      ? "bg-sky-700 text-white hover:bg-sky-800 border-sky-700"
                      : "bg-white text-sky-800 hover:bg-sky-50 border-sky-300"
                  }`}
                  onClick={() => onMarketToggle(market.name)}
                  data-testid={`filter-market-${market.id}`}
                >
                  {isSelected && <Check className="h-3 w-3 mr-1" />}
                  {market.name}
                </Badge>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
