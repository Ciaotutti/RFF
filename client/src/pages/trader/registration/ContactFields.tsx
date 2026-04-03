import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ContactFieldsProps {
  contactName: string;
  phone: string;
  email: string;
  onChange: (field: string, value: string) => void;
  idPrefix?: string;
  testIdPrefix?: string;
}

export default function ContactFields({ contactName, phone, email, onChange, idPrefix = "", testIdPrefix = "" }: ContactFieldsProps) {
  const prefix = idPrefix ? `${idPrefix}-` : "";
  const testPrefix = testIdPrefix ? `${testIdPrefix}-` : "";

  return (
    <div className="space-y-4">
      <h3 className="font-medium text-lg border-b pb-2">Your Contact Details</h3>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor={`${prefix}contactName`}>Contact Name *</Label>
          <Input
            id={`${prefix}contactName`}
            required
            value={contactName}
            onChange={(e) => onChange("contactName", e.target.value)}
            autoComplete="name"
            data-testid={`input-${testPrefix}contact-name`}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${prefix}phone`}>Telephone No. *</Label>
          <Input
            id={`${prefix}phone`}
            type="tel"
            required
            value={phone}
            onChange={(e) => onChange("phone", e.target.value)}
            autoComplete="tel"
            data-testid={`input-${testPrefix}phone`}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${prefix}email`}>E-mail Address *</Label>
        <Input
          id={`${prefix}email`}
          type="email"
          required
          value={email}
          onChange={(e) => onChange("email", e.target.value)}
          autoComplete="email"
          data-testid={`input-${testPrefix}email`}
        />
      </div>
    </div>
  );
}
