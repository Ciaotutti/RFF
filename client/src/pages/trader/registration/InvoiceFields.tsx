import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface InvoiceFieldsProps {
  invoiceAddress: string;
  invoiceCity: string;
  invoiceCounty: string;
  invoicePostcode: string;
  onChange: (field: string, value: string) => void;
  description?: string;
  idPrefix?: string;
  testIdPrefix?: string;
  required?: boolean;
}

export default function InvoiceFields({
  invoiceAddress,
  invoiceCity,
  invoiceCounty,
  invoicePostcode,
  onChange,
  description,
  idPrefix = "",
  testIdPrefix = "",
  required = false,
}: InvoiceFieldsProps) {
  const prefix = idPrefix ? `${idPrefix}-` : "";
  const testPrefix = testIdPrefix ? `${testIdPrefix}-` : "";

  return (
    <div className="space-y-4">
      <h3 className="font-medium text-lg border-b pb-2">Invoicing Details</h3>
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}

      <div className="space-y-2">
        <Label htmlFor={`${prefix}invoiceAddress`} className={idPrefix ? "text-sm text-muted-foreground" : undefined}>
          Street Address{required ? " *" : ""}
        </Label>
        <Input
          id={`${prefix}invoiceAddress`}
          required={required}
          value={invoiceAddress}
          onChange={(e) => onChange("invoiceAddress", e.target.value)}
          autoComplete="street-address"
          data-testid={`input-${testPrefix}invoice-address`}
        />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor={`${prefix}invoiceCity`} className={idPrefix ? "text-sm text-muted-foreground" : undefined}>
            City{required ? " *" : ""}
          </Label>
          <Input
            id={`${prefix}invoiceCity`}
            required={required}
            value={invoiceCity}
            onChange={(e) => onChange("invoiceCity", e.target.value)}
            autoComplete="address-level2"
            data-testid={`input-${testPrefix}invoice-city`}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${prefix}invoiceCounty`} className={idPrefix ? "text-sm text-muted-foreground" : undefined}>
            County
          </Label>
          <Input
            id={`${prefix}invoiceCounty`}
            value={invoiceCounty}
            onChange={(e) => onChange("invoiceCounty", e.target.value)}
            autoComplete="address-level1"
            data-testid={`input-${testPrefix}invoice-county`}
          />
        </div>
      </div>

      <div className="space-y-2 max-w-xs">
        <Label htmlFor={`${prefix}invoicePostcode`} className={idPrefix ? "text-sm text-muted-foreground" : undefined}>
          Postcode{required ? " *" : ""}
        </Label>
        <Input
          id={`${prefix}invoicePostcode`}
          required={required}
          value={invoicePostcode}
          onChange={(e) => onChange("invoicePostcode", e.target.value)}
          autoComplete="postal-code"
          data-testid={`input-${testPrefix}invoice-postcode`}
        />
      </div>
    </div>
  );
}
