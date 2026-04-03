import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export interface DisplayStall {
  id: string;
  number: string;
  size: 'small' | 'medium' | 'large';
  traderName: string | null;
  category: string | null;
  status: 'available' | 'booked' | 'reserved' | 'blocked';
  amenities: string[];
  positionX: number;
  positionY: number;
  width: number;
  height: number;
}

export function StallTooltipWrapper({ children, content, isMobile }: { children: React.ReactNode; content: React.ReactNode; isMobile: boolean }) {
  if (isMobile) {
    return (
      <Popover>
        <PopoverTrigger asChild>{children}</PopoverTrigger>
        <PopoverContent className="w-auto p-3" side="top">
          {content}
        </PopoverContent>
      </Popover>
    );
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{content}</TooltipContent>
    </Tooltip>
  );
}
