import * as React from "react";
import { format, parse, isValid } from "date-fns";
import { enGB } from "date-fns/locale";
import { DayPicker } from "react-day-picker";
import { CalendarIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface DatePickerProps {
  value?: string;
  defaultValue?: string;
  onChange?: (e: { target: { value: string; name?: string } }) => void;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
  name?: string;
  id?: string;
  required?: boolean;
  disabled?: boolean;
  min?: string;
  max?: string;
  className?: string;
  "data-testid"?: string;
}

function parseYMD(dateStr: string | undefined): Date | undefined {
  if (!dateStr) return undefined;
  const d = parse(dateStr, "yyyy-MM-dd", new Date());
  return isValid(d) ? d : undefined;
}

function formatYMD(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

function formatDisplay(date: Date): string {
  return format(date, "dd/MM/yyyy");
}

const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(
  (
    {
      value,
      defaultValue,
      onChange,
      onBlur,
      name,
      id,
      required,
      disabled,
      min,
      max,
      className,
      "data-testid": testId,
    },
    ref
  ) => {
    const [open, setOpen] = React.useState(false);
    const [internalValue, setInternalValue] = React.useState<string>(defaultValue || "");
    const inputRef = React.useRef<HTMLInputElement | null>(null);

    const setInputRef = React.useCallback(
      (node: HTMLInputElement | null) => {
        inputRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) (ref as React.MutableRefObject<HTMLInputElement | null>).current = node;
      },
      [ref]
    );

    const currentValue = value !== undefined ? value : internalValue;
    const selectedDate = parseYMD(currentValue);
    const minDate = parseYMD(min);
    const maxDate = parseYMD(max);

    const updateValue = (newValue: string) => {
      if (value === undefined) {
        setInternalValue(newValue);
      }
      onChange?.({ target: { value: newValue, name } });
    };

    const handleSelect = (date: Date | undefined) => {
      if (!date) return;
      updateValue(formatYMD(date));
      setOpen(false);
    };

    const handleClear = (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      updateValue("");
    };

    const handleOpenChange = (nextOpen: boolean) => {
      if (disabled) return;
      setOpen(nextOpen);
      if (!nextOpen && inputRef.current) {
        inputRef.current.focus();
        requestAnimationFrame(() => {
          inputRef.current?.blur();
        });
      }
    };

    return (
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild disabled={disabled}>
          <div
            className={cn(
              "relative flex h-11 w-full cursor-pointer items-center rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors focus-within:ring-1 focus-within:ring-ring md:text-sm",
              disabled && "cursor-not-allowed opacity-50 pointer-events-none",
              className
            )}
            role="group"
          >
            <CalendarIcon className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
            <span className={cn("flex-1", !selectedDate && "text-muted-foreground")}>
              {selectedDate ? formatDisplay(selectedDate) : "DD/MM/YYYY"}
            </span>
            {selectedDate && !required && !disabled && (
              <button
                type="button"
                onClick={handleClear}
                className="ml-1 h-4 w-4 shrink-0 text-muted-foreground hover:text-foreground"
                aria-label="Clear date"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <input
              ref={setInputRef}
              type="text"
              id={id}
              name={name}
              value={currentValue}
              required={required}
              disabled={disabled}
              onBlur={onBlur}
              tabIndex={-1}
              data-testid={testId}
              className="sr-only"
              aria-hidden="true"
              onChange={() => {}}
            />
          </div>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <DayPicker
            mode="single"
            selected={selectedDate}
            onSelect={handleSelect}
            defaultMonth={selectedDate}
            disabled={[
              ...(minDate ? [{ before: minDate }] : []),
              ...(maxDate ? [{ after: maxDate }] : []),
            ]}
            locale={enGB}
            classNames={{
              months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
              month: "space-y-4",
              month_caption: "flex justify-center pt-1 relative items-center",
              caption_label: "text-sm font-medium",
              nav: "space-x-1 flex items-center",
              button_previous: "absolute left-1 h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 inline-flex items-center justify-center",
              button_next: "absolute right-1 h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 inline-flex items-center justify-center",
              month_grid: "w-full border-collapse space-y-1",
              weekdays: "flex",
              weekday: "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]",
              week: "flex w-full mt-2",
              day: "h-9 w-9 text-center text-sm p-0 relative",
              day_button: "h-9 w-9 p-0 font-normal inline-flex items-center justify-center rounded-md hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
              selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
              today: "bg-accent text-accent-foreground",
              outside: "text-muted-foreground opacity-50",
              disabled: "text-muted-foreground opacity-50 pointer-events-none",
            }}
          />
        </PopoverContent>
      </Popover>
    );
  }
);
DatePicker.displayName = "DatePicker";

export { DatePicker };
