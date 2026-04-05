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
  Zap, Droplets, Flame, Truck, Ruler, User, Pencil, Save, X, Check, Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PRIMARY_TAGS, PRIMARY_TAG_LABELS, SUB_CATEGORIES_BY_PRIMARY, type PrimaryTag } from "@shared/tagConstants";
import { useTraderDetail } from "./TraderDetailContext";
import { DOCUMENT_TYPE_LABELS, DOCUMENT_TYPES } from "./constants";

export default function ProfileSection() {
  const {
    trader, categories, categoryAccess, complianceDocuments,
    isEditingProfile, setIsEditingProfile, profileEditForm, setProfileEditForm,
    savingProfile, saveProfileEdit, stats,
  } = useTraderDetail();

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
            <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">Contact Details</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs text-muted-foreground">Contact Name *</Label>
                <Input value={profileEditForm.contactName || ''} onChange={(e) => setProfileEditForm({...profileEditForm, contactName: e.target.value})} autoComplete="name" data-testid="input-edit-contact-name" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Email *</Label>
                <Input value={profileEditForm.email || ''} onChange={(e) => setProfileEditForm({...profileEditForm, email: e.target.value})} type="email" autoComplete="email" data-testid="input-edit-email" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Phone</Label>
                <Input value={profileEditForm.phone || ''} onChange={(e) => setProfileEditForm({...profileEditForm, phone: e.target.value})} autoComplete="tel" data-testid="input-edit-phone" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Website</Label>
                <Input value={profileEditForm.website || ''} onChange={(e) => setProfileEditForm({...profileEditForm, website: e.target.value})} autoComplete="url" data-testid="input-edit-website" />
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Stall Size Preference</Label>
                  <Select value={profileEditForm.stallSize || ''} onValueChange={(v) => setProfileEditForm({...profileEditForm, stallSize: v})}>
                    <SelectTrigger data-testid="select-edit-stall-pref">
                      <SelectValue placeholder="Select size..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">Small (2x2m)</SelectItem>
                      <SelectItem value="medium">Medium (3x3m)</SelectItem>
                      <SelectItem value="large">Large (6x3m)</SelectItem>
                      <SelectItem value="extra-large">Extra Large</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Vehicle Type</Label>
                  <Input value={profileEditForm.vehicleDimensions || ''} onChange={(e) => setProfileEditForm({...profileEditForm, vehicleDimensions: e.target.value})} placeholder="e.g. 2.5m x 1.8m x 2m" data-testid="input-edit-vehicle" />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="flex items-center gap-2">
                  <input type="checkbox" checked={profileEditForm.waterRequired || false} onChange={(e) => setProfileEditForm({...profileEditForm, waterRequired: e.target.checked})} id="edit-water" data-testid="check-edit-water" />
                  <Label htmlFor="edit-water" className="text-xs">Water</Label>
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" checked={profileEditForm.gasUsage || false} onChange={(e) => setProfileEditForm({...profileEditForm, gasUsage: e.target.checked})} id="edit-gas" data-testid="check-edit-gas" />
                  <Label htmlFor="edit-gas" className="text-xs">Gas</Label>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            <div className="flex items-center gap-3" data-testid="detail-contact-name">
              <User className="h-4 w-4 text-muted-foreground shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Contact</p>
                <p className="text-sm font-medium">{trader.contactName}</p>
              </div>
            </div>
            <div className="flex items-center gap-3" data-testid="detail-email">
              <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Email</p>
                <a href={`mailto:${trader.email}`} className="text-sm font-medium text-primary hover:underline">{trader.email}</a>
              </div>
            </div>
            {trader.phone && (
              <div className="flex items-center gap-3" data-testid="detail-phone">
                <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Phone</p>
                  <a href={`tel:${trader.phone}`} className="text-sm font-medium text-primary hover:underline">{trader.phone}</a>
                </div>
              </div>
            )}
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
                <p className="text-sm font-medium">{trader.powerRequirements || 'None'}</p>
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
