import { safeUrl } from "@/lib/safeUrl";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Mail, Phone, Globe, Instagram, Facebook, UtensilsCrossed,
  Zap, Droplets, Flame, Truck, Ruler, User, Pencil, Save, X, Check, Loader2,
  Plus, Trash2, Calendar, Award, Leaf, ShieldCheck
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PRIMARY_TAGS, PRIMARY_TAG_LABELS, SUB_CATEGORIES_BY_PRIMARY, type PrimaryTag } from "@shared/tagConstants";
import { useTraderDetail } from "./TraderDetailContext";
import { DOCUMENT_TYPE_LABELS, DOCUMENT_TYPES } from "./constants";

const DIETARY_OPTIONS = [
  { value: "vegan", label: "Vegan" },
  { value: "vegetarian", label: "Vegetarian" },
  { value: "gluten-free", label: "Gluten-Free" },
  { value: "halal", label: "Halal" },
  { value: "kosher", label: "Kosher" },
  { value: "dairy-free", label: "Dairy-Free" },
  { value: "nut-free", label: "Nut-Free" },
];

const QUALITY_STANDARDS_OPTIONS = [
  { value: "Organic or Biodynamic", label: "Organic or Biodynamic" },
  { value: "Free-range", label: "Free-range" },
  { value: "RSPCA Freedom Food Certified", label: "RSPCA Freedom Food Certified" },
  { value: "Sustainable/MSC Fish", label: "Sustainable/MSC Fish" },
  { value: "Fair Trade Certified", label: "Fair Trade Certified" },
];

const TRADING_DATES_OPTIONS = [
  { value: "regular", label: "Regular weekly trading" },
  { value: "one-off", label: "One-off dates only" },
];

const POWER_OPTIONS = [
  { value: "none", label: "No power needed" },
  { value: "0-500w", label: "0-500W (Light use)" },
  { value: "500-1000w", label: "500W-1kW (Standard)" },
  { value: "1000-2000w", label: "1kW-2kW (Heavy use)" },
  { value: "2000w+", label: "2kW+ (Industrial)" },
];

export default function ProfileSection() {
  const {
    trader, categories, categoryAccess, complianceDocuments,
    isEditingProfile, setIsEditingProfile, profileEditForm, setProfileEditForm,
    savingProfile, saveProfileEdit, stats,
  } = useTraderDetail();

  const contacts: { name: string; email: string; phone: string }[] = (() => {
    const names = trader.contactNames || [];
    const emails = trader.emails || [];
    const phones = trader.phones || [];
    const len = Math.max(names.length, emails.length, phones.length, 1);
    return Array.from({ length: len }, (_, i) => ({
      name: names[i] || (i === 0 ? trader.contactName || '' : ''),
      email: emails[i] || (i === 0 ? trader.email || '' : ''),
      phone: phones[i] || (i === 0 ? trader.phone || '' : ''),
    })).filter((c, i) => i === 0 || c.name || c.email || c.phone);
  })();

  const editContacts: { name: string; email: string; phone: string }[] = (() => {
    const names = profileEditForm.contactNames || [];
    const emails = profileEditForm.emails || [];
    const phones = profileEditForm.phones || [];
    const len = Math.max(names.length, emails.length, phones.length, 1);
    return Array.from({ length: len }, (_, i) => ({
      name: names[i] || '',
      email: emails[i] || '',
      phone: phones[i] || '',
    }));
  })();

  const updateEditContact = (index: number, field: 'name' | 'email' | 'phone', value: string) => {
    const names = [...(profileEditForm.contactNames || [])];
    const emails = [...(profileEditForm.emails || [])];
    const phones = [...(profileEditForm.phones || [])];
    while (names.length <= index) names.push('');
    while (emails.length <= index) emails.push('');
    while (phones.length <= index) phones.push('');
    if (field === 'name') names[index] = value;
    if (field === 'email') emails[index] = value;
    if (field === 'phone') phones[index] = value;
    setProfileEditForm({
      ...profileEditForm,
      contactNames: names,
      emails: emails,
      phones: phones,
      ...(index === 0 ? { contactName: names[0], email: emails[0], phone: phones[0] } : {}),
    });
  };

  const addEditContact = () => {
    setProfileEditForm({
      ...profileEditForm,
      contactNames: [...(profileEditForm.contactNames || []), ''],
      emails: [...(profileEditForm.emails || []), ''],
      phones: [...(profileEditForm.phones || []), ''],
    });
  };

  const removeEditContact = (index: number) => {
    const names = [...(profileEditForm.contactNames || [])];
    const emails = [...(profileEditForm.emails || [])];
    const phones = [...(profileEditForm.phones || [])];
    if (names.length <= 1) return;
    names.splice(index, 1);
    emails.splice(index, 1);
    phones.splice(index, 1);
    setProfileEditForm({
      ...profileEditForm,
      contactNames: names,
      emails: emails,
      phones: phones,
      contactName: names[0] || '',
      email: emails[0] || '',
      phone: phones[0] || '',
    });
  };

  const toggleEditDietary = (value: string) => {
    const current: string[] = profileEditForm.dietaryOptions || [];
    setProfileEditForm({
      ...profileEditForm,
      dietaryOptions: current.includes(value) ? current.filter((v: string) => v !== value) : [...current, value],
    });
  };

  const toggleEditQualityStandard = (value: string) => {
    const current: string[] = profileEditForm.qualityStandards || [];
    setProfileEditForm({
      ...profileEditForm,
      qualityStandards: current.includes(value) ? current.filter((v: string) => v !== value) : [...current, value],
    });
  };

  if (isEditingProfile) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Pencil className="h-5 w-5" />
            Edit Trader Profile
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">Business Information</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs text-muted-foreground">Business Name *</Label>
                <Input value={profileEditForm.businessName || ''} onChange={(e) => setProfileEditForm({...profileEditForm, businessName: e.target.value})} autoComplete="organization" data-testid="input-edit-business-name" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Category</Label>
                <Input value={profileEditForm.category || ''} onChange={(e) => setProfileEditForm({...profileEditForm, category: e.target.value})} autoComplete="off" data-testid="input-edit-category" />
              </div>
            </div>
            <div className="mt-4">
              <Label className="text-xs text-muted-foreground">About Your Business</Label>
              <Textarea value={profileEditForm.description || ''} onChange={(e) => setProfileEditForm({...profileEditForm, description: e.target.value})} rows={3} placeholder="Describe the business, their story, what makes them unique..." data-testid="input-edit-description" />
            </div>
            <div className="mt-4">
              <Label className="text-xs text-muted-foreground">Logo URL</Label>
              <Input value={profileEditForm.logoUrl || ''} onChange={(e) => setProfileEditForm({...profileEditForm, logoUrl: e.target.value})} placeholder="https://example.com/logo.png" autoComplete="off" data-testid="input-edit-logo-url" />
              {profileEditForm.logoUrl && (
                <div className="mt-2">
                  <img src={profileEditForm.logoUrl} alt="Logo preview" className="h-16 w-16 rounded-lg object-cover border" data-testid="img-edit-logo-preview" />
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              <div>
                <Label className="text-xs text-muted-foreground">Primary Tag</Label>
                <Select value={profileEditForm.primaryTag || ''} onValueChange={(v) => setProfileEditForm({...profileEditForm, primaryTag: v, subTagsObj: {}})}>
                  <SelectTrigger data-testid="select-edit-primary-tag">
                    <SelectValue placeholder="Select tag" />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIMARY_TAGS.map((tag) => (
                      <SelectItem key={tag} value={tag}>{PRIMARY_TAG_LABELS[tag]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {profileEditForm.primaryTag && SUB_CATEGORIES_BY_PRIMARY[profileEditForm.primaryTag as PrimaryTag]?.map((cat) => (
              <div key={cat.key} className="mt-4">
                <Label className="text-xs text-muted-foreground mb-1 block">{cat.label}</Label>
                <div className="flex flex-wrap gap-1">
                  {cat.options.map((option) => {
                    const isSelected = ((profileEditForm.subTagsObj || {})[cat.key] || []).includes(option);
                    return (
                      <Badge
                        key={option}
                        variant={isSelected ? "default" : "outline"}
                        className={`cursor-pointer transition-colors text-[10px] py-0.5 px-1.5 ${
                          isSelected ? "bg-primary text-primary-foreground hover:bg-primary/90" : "hover:bg-muted"
                        }`}
                        onClick={() => {
                          const current = (profileEditForm.subTagsObj || {})[cat.key] || [];
                          const exists = current.includes(option);
                          setProfileEditForm({
                            ...profileEditForm,
                            subTagsObj: {
                              ...(profileEditForm.subTagsObj || {}),
                              [cat.key]: exists ? current.filter((t: string) => t !== option) : [...current, option],
                            },
                          });
                        }}
                        data-testid={`edit-subtag-${cat.key}-${option.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`}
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

          <Separator />

          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Contact Details</p>
              <Button variant="outline" size="sm" onClick={addEditContact} data-testid="button-add-contact">
                <Plus className="h-3.5 w-3.5 mr-1" /> Add Contact
              </Button>
            </div>
            <div className="space-y-4">
              {editContacts.map((contact, index) => (
                <div key={index} className="p-4 border rounded-lg bg-slate-50 relative">
                  {editContacts.length > 1 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
                      onClick={() => removeEditContact(index)}
                      data-testid={`button-remove-contact-${index}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
                    Contact {index + 1} {index === 0 ? '(Primary)' : ''}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">Name {index === 0 ? '*' : ''}</Label>
                      <Input value={contact.name} onChange={(e) => updateEditContact(index, 'name', e.target.value)} autoComplete="name" data-testid={`input-edit-contact-name-${index}`} />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Email {index === 0 ? '*' : ''}</Label>
                      <Input value={contact.email} onChange={(e) => updateEditContact(index, 'email', e.target.value)} type="email" autoComplete="email" data-testid={`input-edit-contact-email-${index}`} />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Phone</Label>
                      <Input value={contact.phone} onChange={(e) => updateEditContact(index, 'phone', e.target.value)} autoComplete="tel" data-testid={`input-edit-contact-phone-${index}`} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
              <div>
                <Label className="text-xs text-muted-foreground">Website</Label>
                <Input value={profileEditForm.websiteUrl || ''} onChange={(e) => setProfileEditForm({...profileEditForm, websiteUrl: e.target.value})} autoComplete="url" data-testid="input-edit-website" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Instagram</Label>
                <Input value={profileEditForm.instagram || ''} onChange={(e) => setProfileEditForm({...profileEditForm, instagram: e.target.value})} autoComplete="off" data-testid="input-edit-instagram" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Facebook</Label>
                <Input value={profileEditForm.facebook || ''} onChange={(e) => setProfileEditForm({...profileEditForm, facebook: e.target.value})} autoComplete="off" data-testid="input-edit-facebook" />
              </div>
            </div>
          </div>

          <Separator />

          <div>
            <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">Products & Operations</p>
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground">Products</Label>
                <Textarea value={profileEditForm.foodSpecialization || ''} onChange={(e) => setProfileEditForm({...profileEditForm, foodSpecialization: e.target.value})} rows={3} data-testid="input-edit-products" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-2 block">Dietary Options Available</Label>
                <div className="flex flex-wrap gap-2">
                  {DIETARY_OPTIONS.map((option) => {
                    const isSelected = (profileEditForm.dietaryOptions || []).includes(option.value);
                    return (
                      <Badge
                        key={option.value}
                        variant={isSelected ? "default" : "outline"}
                        className={`cursor-pointer transition-colors text-xs py-1 px-2.5 ${
                          isSelected ? "bg-primary text-primary-foreground hover:bg-primary/90" : "hover:bg-muted"
                        }`}
                        onClick={() => toggleEditDietary(option.value)}
                        data-testid={`edit-dietary-${option.value}`}
                      >
                        {isSelected && <Check className="h-3 w-3 mr-1" />}
                        {option.label}
                      </Badge>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Stall Size Preference</Label>
                  <Select value={profileEditForm.stallSize || ''} onValueChange={(v) => setProfileEditForm({...profileEditForm, stallSize: v})}>
                    <SelectTrigger data-testid="select-edit-stall-pref">
                      <SelectValue placeholder="Select size..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">Small (2m x 2m)</SelectItem>
                      <SelectItem value="medium">Medium (3m x 3m)</SelectItem>
                      <SelectItem value="large">Large (4m x 3m)</SelectItem>
                      <SelectItem value="extra-large">Extra Large (6m x 3m)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Power Requirements</Label>
                  <Select value={profileEditForm.powerRequirements || ''} onValueChange={(v) => setProfileEditForm({...profileEditForm, powerRequirements: v})}>
                    <SelectTrigger data-testid="select-edit-power">
                      <SelectValue placeholder="Select power needs..." />
                    </SelectTrigger>
                    <SelectContent>
                      {POWER_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Vehicle Type</Label>
                <Input value={profileEditForm.vehicleDimensions || ''} onChange={(e) => setProfileEditForm({...profileEditForm, vehicleDimensions: e.target.value})} placeholder="e.g. 2.5m x 1.8m x 2m" data-testid="input-edit-vehicle" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="flex items-center gap-2">
                  <input type="checkbox" checked={profileEditForm.waterRequired || false} onChange={(e) => setProfileEditForm({...profileEditForm, waterRequired: e.target.checked})} id="edit-water" data-testid="check-edit-water" />
                  <Label htmlFor="edit-water" className="text-xs">Water Required</Label>
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" checked={profileEditForm.gasUsage || false} onChange={(e) => setProfileEditForm({...profileEditForm, gasUsage: e.target.checked})} id="edit-gas" data-testid="check-edit-gas" />
                  <Label htmlFor="edit-gas" className="text-xs">Uses Gas (LPG)</Label>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          <div>
            <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">Experience & Trading Preferences</p>
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground">Market Experience</Label>
                <Textarea value={profileEditForm.experience || ''} onChange={(e) => setProfileEditForm({...profileEditForm, experience: e.target.value})} rows={3} placeholder="List any festivals or markets they have recently traded at..." data-testid="input-edit-experience" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Trading Dates Preference</Label>
                <Select value={profileEditForm.tradingDates || ''} onValueChange={(v) => setProfileEditForm({...profileEditForm, tradingDates: v})}>
                  <SelectTrigger data-testid="select-edit-trading-dates">
                    <SelectValue placeholder="Select trading preference..." />
                  </SelectTrigger>
                  <SelectContent>
                    {TRADING_DATES_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-2 block">Quality & Welfare Standards</Label>
                <div className="flex flex-wrap gap-2">
                  {QUALITY_STANDARDS_OPTIONS.map((option) => {
                    const isSelected = (profileEditForm.qualityStandards || []).includes(option.value);
                    return (
                      <Badge
                        key={option.value}
                        variant={isSelected ? "default" : "outline"}
                        className={`cursor-pointer transition-colors text-xs py-1 px-2.5 ${
                          isSelected ? "bg-primary text-primary-foreground hover:bg-primary/90" : "hover:bg-muted"
                        }`}
                        onClick={() => toggleEditQualityStandard(option.value)}
                        data-testid={`edit-quality-${option.value.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`}
                      >
                        {isSelected && <Check className="h-3 w-3 mr-1" />}
                        {option.label}
                      </Badge>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button onClick={saveProfileEdit} disabled={savingProfile} data-testid="button-save-profile">
              {savingProfile ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
              Save Changes
            </Button>
            <Button variant="outline" onClick={() => setIsEditingProfile(false)} data-testid="button-cancel-edit-profile">
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Contact & Business Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          {trader.description && (
            <div className="mb-4" data-testid="detail-description">
              <p className="text-xs text-muted-foreground mb-1">About</p>
              <p className="text-sm whitespace-pre-wrap">{trader.description}</p>
            </div>
          )}
          <div className="space-y-4">
            {contacts.map((contact, index) => (
              <div key={index} className={cn("p-3 border rounded-lg", index === 0 ? "bg-primary/5 border-primary/20" : "bg-slate-50")} data-testid={`detail-contact-${index}`}>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                  Contact {index + 1} {index === 0 ? '(Primary)' : ''}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {contact.name && (
                    <div className="min-w-0 flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="min-w-0 flex-1 text-sm font-medium truncate">{contact.name}</span>
                    </div>
                  )}
                  {contact.email && (
                    <div className="min-w-0 flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                      <a href={`mailto:${contact.email}`} className="min-w-0 flex-1 text-sm font-medium text-primary hover:underline truncate">{contact.email}</a>
                    </div>
                  )}
                  {contact.phone && (
                    <div className="min-w-0 flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                      <a href={`tel:${contact.phone}`} className="min-w-0 flex-1 text-sm font-medium text-primary hover:underline truncate">{contact.phone}</a>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-4 mt-4">
            {trader.websiteUrl && (
              <div className="flex items-center gap-3" data-testid="detail-website">
                <Globe className="h-4 w-4 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Website</p>
                  <a href={safeUrl(trader.websiteUrl.startsWith('http') ? trader.websiteUrl : `https://${trader.websiteUrl}`) || '#'} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline">{trader.websiteUrl}</a>
                </div>
              </div>
            )}
            {trader.instagram && (
              <div className="flex items-center gap-3" data-testid="detail-instagram">
                <Instagram className="h-4 w-4 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Instagram</p>
                  <a href={`https://instagram.com/${trader.instagram.replace('@', '')}`} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline">{trader.instagram}</a>
                </div>
              </div>
            )}
            {trader.facebook && (
              <div className="flex items-center gap-3" data-testid="detail-facebook">
                <Facebook className="h-4 w-4 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Facebook</p>
                  <a href={safeUrl(trader.facebook.startsWith('http') ? trader.facebook : `https://facebook.com/${trader.facebook}`) || '#'} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline">{trader.facebook}</a>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {trader.foodSpecialization && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UtensilsCrossed className="h-5 w-5" />
              Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap">{trader.foodSpecialization}</p>
          </CardContent>
        </Card>
      )}

      {((trader.dietaryOptions && trader.dietaryOptions.length > 0) || (trader.qualityStandards && trader.qualityStandards.length > 0)) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Leaf className="h-5 w-5" />
              Dietary & Quality Standards
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {trader.dietaryOptions && trader.dietaryOptions.length > 0 && (
              <div data-testid="detail-dietary-options">
                <p className="text-xs text-muted-foreground mb-2">Dietary Options</p>
                <div className="flex flex-wrap gap-1.5">
                  {trader.dietaryOptions.map((opt: string) => {
                    const label = DIETARY_OPTIONS.find(d => d.value === opt)?.label || opt;
                    return <Badge key={opt} variant="secondary" className="text-xs">{label}</Badge>;
                  })}
                </div>
              </div>
            )}
            {trader.qualityStandards && trader.qualityStandards.length > 0 && (
              <div data-testid="detail-quality-standards">
                <p className="text-xs text-muted-foreground mb-2">Quality & Welfare Standards</p>
                <div className="flex flex-wrap gap-1.5">
                  {trader.qualityStandards.map((std: string) => (
                    <Badge key={std} variant="secondary" className="text-xs">
                      <ShieldCheck className="h-3 w-3 mr-1" />
                      {std}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {(trader.experience || trader.tradingDates) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5" />
              Experience & Trading Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {trader.experience && (
              <div data-testid="detail-experience">
                <p className="text-xs text-muted-foreground mb-1">Market Experience</p>
                <p className="text-sm whitespace-pre-wrap">{trader.experience}</p>
              </div>
            )}
            {trader.tradingDates && (
              <div data-testid="detail-trading-dates">
                <p className="text-xs text-muted-foreground mb-1">Trading Dates Preference</p>
                <p className="text-sm font-medium">
                  {TRADING_DATES_OPTIONS.find(o => o.value === trader.tradingDates)?.label || trader.tradingDates}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Operations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="flex items-center gap-2" data-testid="detail-stall-size">
              <Ruler className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Stall Size</p>
                <p className="text-sm font-medium capitalize">{trader.stallSize || 'Not specified'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2" data-testid="detail-vehicle">
              <Truck className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Vehicle</p>
                <p className="text-sm font-medium">{trader.vehicleDimensions || 'None'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2" data-testid="detail-power">
              <Zap className={`h-4 w-4 ${trader.powerRequirements ? 'text-amber-500' : 'text-muted-foreground'}`} />
              <div>
                <p className="text-xs text-muted-foreground">Power</p>
                <p className="text-sm font-medium">
                  {POWER_OPTIONS.find(o => o.value === trader.powerRequirements)?.label || trader.powerRequirements || 'None'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2" data-testid="detail-water">
              <Droplets className={`h-4 w-4 ${trader.waterRequired ? 'text-blue-500' : 'text-muted-foreground'}`} />
              <div>
                <p className="text-xs text-muted-foreground">Water</p>
                <p className="text-sm font-medium">{trader.waterRequired ? 'Required' : 'No'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2" data-testid="detail-gas">
              <Flame className={`h-4 w-4 ${trader.gasUsage ? 'text-orange-500' : 'text-muted-foreground'}`} />
              <div>
                <p className="text-xs text-muted-foreground">Gas</p>
                <p className="text-sm font-medium">{trader.gasUsage ? 'Yes' : 'No'}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
