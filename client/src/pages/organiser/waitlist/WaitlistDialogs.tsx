import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Clock, CheckCircle2, XCircle, Mail, Phone, MapPin, Eye, Archive, Trash2, Loader2,
  Building2, Globe, Instagram, Zap, Flame, Truck, FileText, Send, UserPlus,
  AlertTriangle, Tag, Pencil, Save, X
} from "lucide-react";
import { PRIMARY_TAG_LABELS, type PrimaryTag } from "@shared/tagConstants";

interface TraderApplication {
  id: string;
  status: string;
  applicationType: string;
  selectedMarkets: string[];
  tradingDates: string;
  tradingCommitmentConfirmed: boolean;
  companyName: string;
  proposedOffer: string;
  website: string;
  socialMedia: string;
  uniqueDescription: string;
  experience: string | null;
  instagram: string | null;
  twitter: string | null;
  facebook: string | null;
  qualityStandards: string[];
  powerRequirements: string;
  gasUsage: string;
  stallPreference: string;
  vehicleDimensions: string | null;
  marketingDescription: string | null;
  handmadeStatus: string | null;
  handmadeByYou: string | null;
  designedByYou: string | null;
  manufacturedParts: string | null;
  manufacturerDetails: string | null;
  ethicalSourcing: string | null;
  ethicalSourcingDetails: string | null;
  craftCategories: string[];
  craftCategoryOther: string | null;
  boothPhotoUrl: string | null;
  workImageUrl: string | null;
  regulatoryCompliance: string | null;
  insuranceUploadUrl: string | null;
  insuranceCommitment: boolean;
  invoiceName: string | null;
  invoiceAddress: string | null;
  invoiceCity: string | null;
  invoiceCounty: string | null;
  invoicePostcode: string | null;
  contactName: string;
  phone: string;
  email: string;
  otherQuestions: string | null;
  primaryTag: string | null;
  subTags: string | null;
  marketCategoryIds: string[];
  createdAt: string;
  updatedAt: string;
}

interface DuplicateMatch {
  id: string;
  companyName?: string;
  businessName?: string;
  fields: string[];
}

interface DuplicateInfo {
  matchedFields: string[];
  matchedApplications: DuplicateMatch[];
  matchedTraders: DuplicateMatch[];
}

type DuplicateMap = Record<string, DuplicateInfo>;

export interface WaitlistDialogsProps {
  detailsDialogOpen: boolean;
  setDetailsDialogOpen: (v: boolean) => void;
  selectedApplication: TraderApplication | null;
  isEditingApplication: boolean;
  setIsEditingApplication: (v: boolean) => void;
  editForm: Partial<TraderApplication>;
  setEditForm: (v: Partial<TraderApplication>) => void;
  duplicateMap: DuplicateMap;
  isPending: boolean;
  startEditingApplication: () => void;
  saveApplicationEdit: () => void;
  editApplicationMutationIsPending: boolean;
  handleApproveClick: (app: TraderApplication) => void;
  handleSaveToRepositoryClick: (app: TraderApplication) => void;
  rejectMutate: (args: { id: string; application: TraderApplication }) => void;
  rejectIsPending: boolean;
  restoreToPendingMutate: (id: string) => void;
  restoreToPendingIsPending: boolean;

  inviteDialogOpen: boolean;
  setInviteDialogOpen: (v: boolean) => void;
  approvedApplication: TraderApplication | null;
  setApprovedApplication: (v: TraderApplication | null) => void;
  inviteEmail: string;
  setInviteEmail: (v: string) => void;
  customApprovalMessage: string;
  setCustomApprovalMessage: (v: string) => void;
  approvedTraderId: string | null;
  setApprovedTraderId: (v: string | null) => void;
  resendInviteMutate: (traderId: string) => void;
  sendApprovalMessageMutate: (args: { traderId: string; subject: string; content: string }) => void;
  toast: (args: { title: string; description: string }) => void;
}

export default function WaitlistDialogs(props: WaitlistDialogsProps) {
  return (
    <>
      <DetailsDialog {...props} />
      <InviteDialog {...props} />
    </>
  );
}

function DetailsDialog(props: WaitlistDialogsProps) {
  const app = props.selectedApplication;

  return (
    <Dialog open={props.detailsDialogOpen} onOpenChange={(open) => { props.setDetailsDialogOpen(open); if (!open) props.setIsEditingApplication(false); }}>
      <DialogContent className="max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl">{app?.companyName}</DialogTitle>
              <DialogDescription>
                Application submitted {app && new Date(app.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
              </DialogDescription>
            </div>
            {app && !props.isEditingApplication && (
              <Button variant="outline" size="sm" onClick={props.startEditingApplication} data-testid="button-edit-application">
                <Pencil className="h-4 w-4 mr-1" />
                Edit
              </Button>
            )}
          </div>
        </DialogHeader>

        {app && props.isEditingApplication ? (
          <EditApplicationView {...props} app={app} />
        ) : app && (
          <ViewApplicationView {...props} app={app} />
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          {app?.status === 'pending' && (
            <>
              <Button variant="destructive" onClick={() => props.rejectMutate({ id: app.id, application: app })} disabled={props.isPending} data-testid="button-reject">
                {props.rejectIsPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Trash2 className="h-4 w-4 mr-1" />}
                Reject
              </Button>
              <Button variant="outline" onClick={() => props.handleSaveToRepositoryClick(app)} disabled={props.isPending} data-testid="button-save-repository">
                <Archive className="h-4 w-4 mr-1" />
                Save to Repository
              </Button>
              <Button onClick={() => props.handleApproveClick(app)} disabled={props.isPending} data-testid="button-approve">
                <CheckCircle2 className="h-4 w-4 mr-1" />
                Approve
              </Button>
            </>
          )}
          {app?.status === 'saved' && (
            <>
              <Button variant="destructive" onClick={() => props.rejectMutate({ id: app.id, application: app })} disabled={props.isPending} data-testid="button-reject">
                {props.rejectIsPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Trash2 className="h-4 w-4 mr-1" />}
                Reject
              </Button>
              <Button variant="outline" onClick={() => props.restoreToPendingMutate(app.id)} disabled={props.isPending} data-testid="button-restore-pending">
                {props.restoreToPendingIsPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Clock className="h-4 w-4 mr-1" />}
                Move to Pending
              </Button>
              <Button onClick={() => props.handleApproveClick(app)} disabled={props.isPending} data-testid="button-approve">
                <CheckCircle2 className="h-4 w-4 mr-1" />
                Approve
              </Button>
            </>
          )}
          {app?.status === 'rejected' && (
            <>
              <Button variant="outline" onClick={() => props.restoreToPendingMutate(app.id)} disabled={props.isPending} data-testid="button-restore-pending-rejected">
                {props.restoreToPendingIsPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Clock className="h-4 w-4 mr-1" />}
                Restore to Pending
              </Button>
              <Button onClick={() => props.handleApproveClick(app)} disabled={props.isPending} data-testid="button-approve-rejected">
                <CheckCircle2 className="h-4 w-4 mr-1" />
                Approve
              </Button>
            </>
          )}
          {app?.status === 'approved' && (
            <Button
              onClick={() => {
                if (app) {
                  props.setApprovedApplication(app);
                  props.setInviteEmail(app.email);
                  const matchedTrader = props.duplicateMap[app.id]?.matchedTraders?.[0];
                  props.setApprovedTraderId(matchedTrader?.id || null);
                  props.setDetailsDialogOpen(false);
                  props.setInviteDialogOpen(true);
                }
              }}
              data-testid="button-resend-invite"
            >
              <Send className="h-4 w-4 mr-1" />
              Resend Invite
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditApplicationView({ app, ...props }: WaitlistDialogsProps & { app: TraderApplication }) {
  return (
    <ScrollArea className="max-h-[60vh] pr-4">
      <div className="space-y-6 py-4">
        <div>
          <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Contact Information</h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Company Name *</Label>
              <Input value={props.editForm.companyName || ''} onChange={(e) => props.setEditForm({...props.editForm, companyName: e.target.value})} data-testid="input-edit-company-name" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Contact Name *</Label>
              <Input value={props.editForm.contactName || ''} onChange={(e) => props.setEditForm({...props.editForm, contactName: e.target.value})} data-testid="input-edit-contact-name" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Email *</Label>
              <Input type="email" value={props.editForm.email || ''} onChange={(e) => props.setEditForm({...props.editForm, email: e.target.value})} data-testid="input-edit-email" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Phone *</Label>
              <Input value={props.editForm.phone || ''} onChange={(e) => props.setEditForm({...props.editForm, phone: e.target.value})} data-testid="input-edit-phone" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Website</Label>
              <Input value={props.editForm.website || ''} onChange={(e) => props.setEditForm({...props.editForm, website: e.target.value})} data-testid="input-edit-website" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Social Media</Label>
              <Input value={props.editForm.socialMedia || ''} onChange={(e) => props.setEditForm({...props.editForm, socialMedia: e.target.value})} data-testid="input-edit-social-media" />
            </div>
          </div>
        </div>

        <Separator />

        <div>
          <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Business Details</h4>
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">Proposed Offer *</Label>
              <Textarea value={props.editForm.proposedOffer || ''} onChange={(e) => props.setEditForm({...props.editForm, proposedOffer: e.target.value})} className="min-h-[80px]" data-testid="input-edit-proposed-offer" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">What makes them unique *</Label>
              <Textarea value={props.editForm.uniqueDescription || ''} onChange={(e) => props.setEditForm({...props.editForm, uniqueDescription: e.target.value})} className="min-h-[80px]" data-testid="input-edit-unique-description" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Previous Experience</Label>
              <Textarea value={props.editForm.experience || ''} onChange={(e) => props.setEditForm({...props.editForm, experience: e.target.value})} className="min-h-[60px]" data-testid="input-edit-experience" />
            </div>
          </div>
        </div>

        <Separator />

        <div>
          <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Logistics</h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Power Requirements</Label>
              <Select value={props.editForm.powerRequirements || ''} onValueChange={(v) => props.setEditForm({...props.editForm, powerRequirements: v})}>
                <SelectTrigger data-testid="select-edit-power">
                  <SelectValue placeholder="Select power needs" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0-500w">0-500W</SelectItem>
                  <SelectItem value="500-1000w">500W-1kW</SelectItem>
                  <SelectItem value="1000-2000w">1kW-2kW</SelectItem>
                  <SelectItem value="2000w+">2kW+</SelectItem>
                  <SelectItem value="none">None</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Gas Usage</Label>
              <Select value={props.editForm.gasUsage || ''} onValueChange={(v) => props.setEditForm({...props.editForm, gasUsage: v})}>
                <SelectTrigger data-testid="select-edit-gas">
                  <SelectValue placeholder="Select gas usage" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Yes</SelectItem>
                  <SelectItem value="no">No</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Stall Preference</Label>
              <Select value={props.editForm.stallPreference || ''} onValueChange={(v) => props.setEditForm({...props.editForm, stallPreference: v})}>
                <SelectTrigger data-testid="select-edit-stall">
                  <SelectValue placeholder="Select stall type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="stall">Market stall (provided)</SelectItem>
                  <SelectItem value="mobile">Mobile unit / vehicle</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Vehicle Dimensions</Label>
              <Input value={props.editForm.vehicleDimensions || ''} onChange={(e) => props.setEditForm({...props.editForm, vehicleDimensions: e.target.value})} data-testid="input-edit-vehicle-dimensions" />
            </div>
          </div>
        </div>

        <Separator />

        <div>
          <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Invoicing Details</h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label className="text-xs text-muted-foreground">Street Address</Label>
              <Input value={props.editForm.invoiceAddress || ''} onChange={(e) => props.setEditForm({...props.editForm, invoiceAddress: e.target.value})} data-testid="input-edit-invoice-address" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">City</Label>
              <Input value={props.editForm.invoiceCity || ''} onChange={(e) => props.setEditForm({...props.editForm, invoiceCity: e.target.value})} data-testid="input-edit-invoice-city" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">County</Label>
              <Input value={props.editForm.invoiceCounty || ''} onChange={(e) => props.setEditForm({...props.editForm, invoiceCounty: e.target.value})} data-testid="input-edit-invoice-county" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Postcode</Label>
              <Input value={props.editForm.invoicePostcode || ''} onChange={(e) => props.setEditForm({...props.editForm, invoicePostcode: e.target.value})} data-testid="input-edit-invoice-postcode" />
            </div>
          </div>
        </div>

        <Separator />

        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={() => props.setIsEditingApplication(false)} data-testid="button-cancel-edit-application">
            <X className="h-4 w-4 mr-1" />
            Cancel
          </Button>
          <Button onClick={props.saveApplicationEdit} disabled={props.editApplicationMutationIsPending} data-testid="button-save-edit-application">
            {props.editApplicationMutationIsPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Save className="h-4 w-4 mr-1" />}
            Save Changes
          </Button>
        </div>
      </div>
    </ScrollArea>
  );
}

function ViewApplicationView({ app, ...props }: WaitlistDialogsProps & { app: TraderApplication }) {
  return (
    <ScrollArea className="max-h-[60vh] pr-4">
      <div className="space-y-6 py-4">
        {app.status === 'pending' && props.duplicateMap[app.id] && (
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-3" data-testid="duplicate-warning-detail">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="h-4 w-4 text-orange-600" />
              <span className="font-semibold text-orange-700 text-sm">Possible Duplicate Application</span>
            </div>
            <div className="text-sm text-orange-700 space-y-1">
              {props.duplicateMap[app.id].matchedTraders.map(trader => (
                <p key={trader.id}>
                  Matches existing trader <span className="font-semibold">{trader.businessName}</span> — {trader.fields.map(f => f === 'name' ? 'same name' : f === 'email' ? 'same email' : 'same phone').join(', ')}
                </p>
              ))}
              {props.duplicateMap[app.id].matchedApplications.map(a => (
                <p key={a.id}>
                  Matches other application <span className="font-semibold">{a.companyName}</span> — {a.fields.map(f => f === 'name' ? 'same name' : f === 'email' ? 'same email' : 'same phone').join(', ')}
                </p>
              ))}
            </div>
          </div>
        )}
        {app.primaryTag && (
          <>
            <div>
              <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Assigned Tags</h4>
              <div className="space-y-2">
                <Badge className={`text-xs ${
                  app.primaryTag === 'produce' ? 'bg-emerald-100 text-emerald-700' :
                  app.primaryTag === 'food' ? 'bg-orange-100 text-orange-700' :
                  'bg-violet-100 text-violet-700'
                }`}>
                  <Tag className="h-3 w-3 mr-1" />
                  {PRIMARY_TAG_LABELS[app.primaryTag as PrimaryTag] || app.primaryTag}
                </Badge>
                {app.subTags && (() => {
                  try {
                    const parsed = JSON.parse(app.subTags) as Record<string, string[]>;
                    return (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {Object.entries(parsed).flatMap(([, values]) =>
                          values.map((v) => (
                            <Badge key={v} variant="secondary" className="text-xs">{v}</Badge>
                          ))
                        )}
                      </div>
                    );
                  } catch { return null; }
                })()}
              </div>
            </div>
            <Separator />
          </>
        )}

        <div>
          <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Contact Information</h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
                <Building2 className="h-4 w-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Contact Name</p>
                <p className="font-medium">{app.contactName}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
                <Mail className="h-4 w-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="font-medium break-all">{app.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
                <Phone className="h-4 w-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Phone</p>
                <p className="font-medium">{app.phone}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
                <Globe className="h-4 w-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Website</p>
                <a href={app.website} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">{app.website}</a>
              </div>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
              <Instagram className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Social Media</p>
              <p className="font-medium">{app.socialMedia}</p>
            </div>
          </div>
        </div>

        <Separator />

        <div>
          <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Market Preferences</h4>
          <div className="flex flex-wrap gap-2 mb-3">
            {app.selectedMarkets.map(market => (
              <Badge key={market} variant="outline">
                <MapPin className="h-3 w-3 mr-1" />
                {market}
              </Badge>
            ))}
          </div>
          <p className="text-sm">
            <span className="text-muted-foreground">Trading preference:</span>{" "}
            <span className="font-medium capitalize">
              {app.applicationType === 'craft'
                ? (app.tradingDates || 'Not specified')
                : (app.tradingDates === 'regular' ? 'Regular weekly trading' : 'One-off dates only')}
            </span>
          </p>
          {app.applicationType === 'craft' && app.tradingCommitmentConfirmed && (
            <p className="text-sm mt-1">
              <Badge className="bg-green-100 text-green-700 text-xs">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Fri-Sun trading commitment confirmed
              </Badge>
            </p>
          )}
        </div>

        <Separator />

        <div>
          <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Business Details</h4>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Proposed Offer</p>
              <p className="text-sm bg-muted/50 p-3 rounded-lg">{app.proposedOffer}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">What makes them unique</p>
              <p className="text-sm bg-muted/50 p-3 rounded-lg">{app.uniqueDescription}</p>
            </div>
            {app.experience && (
              <div>
                <p className="text-sm text-muted-foreground mb-1">Previous Experience</p>
                <p className="text-sm bg-muted/50 p-3 rounded-lg">{app.experience}</p>
              </div>
            )}
          </div>
        </div>

        <Separator />

        {app.applicationType === 'craft' && (
          <>
            <Separator />
            <div>
              <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Craft Details</h4>
              <div className="space-y-4">
                {app.marketingDescription && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Marketing Description</p>
                    <p className="text-sm bg-muted/50 p-3 rounded-lg">{app.marketingDescription}</p>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  {app.handmadeStatus && (
                    <div>
                      <p className="text-xs text-muted-foreground">Wholly Handmade</p>
                      <p className="font-medium capitalize">{app.handmadeStatus}</p>
                    </div>
                  )}
                  {app.handmadeByYou && (
                    <div>
                      <p className="text-xs text-muted-foreground">Handmade By Applicant</p>
                      <p className="font-medium capitalize">{app.handmadeByYou}</p>
                    </div>
                  )}
                  {app.designedByYou && (
                    <div>
                      <p className="text-xs text-muted-foreground">Designed By Applicant</p>
                      <p className="font-medium capitalize">{app.designedByYou}</p>
                    </div>
                  )}
                  {app.ethicalSourcing && (
                    <div>
                      <p className="text-xs text-muted-foreground">Ethical Sourcing</p>
                      <p className="font-medium capitalize">{app.ethicalSourcing}</p>
                    </div>
                  )}
                </div>
                {app.manufacturedParts && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Manufactured/Outsourced Parts</p>
                    <p className="text-sm bg-muted/50 p-3 rounded-lg">{app.manufacturedParts}</p>
                  </div>
                )}
                {app.manufacturerDetails && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Manufacturer Details</p>
                    <p className="text-sm bg-muted/50 p-3 rounded-lg">{app.manufacturerDetails}</p>
                  </div>
                )}
                {app.ethicalSourcingDetails && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Ethical Sourcing Details</p>
                    <p className="text-sm bg-muted/50 p-3 rounded-lg">{app.ethicalSourcingDetails}</p>
                  </div>
                )}
                {app.craftCategories && app.craftCategories.length > 0 && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Craft Categories</p>
                    <div className="flex flex-wrap gap-2">
                      {app.craftCategories.map(cat => (
                        <Badge key={cat} className="bg-purple-100 text-purple-700">{cat}</Badge>
                      ))}
                      {app.craftCategoryOther && (
                        <Badge className="bg-purple-100 text-purple-700">Other: {app.craftCategoryOther}</Badge>
                      )}
                    </div>
                  </div>
                )}
                {app.regulatoryCompliance && (
                  <div>
                    <p className="text-xs text-muted-foreground">Regulatory Compliance</p>
                    <p className="font-medium uppercase">{app.regulatoryCompliance}</p>
                  </div>
                )}
                {app.insuranceCommitment && (
                  <div>
                    <p className="text-xs text-muted-foreground">Insurance</p>
                    <p className="font-medium text-sm">Will arrange insurance if application successful</p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {app.qualityStandards.length > 0 && (
          <>
            <div>
              <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Quality Standards</h4>
              <div className="flex flex-wrap gap-2">
                {app.qualityStandards.map(standard => (
                  <Badge key={standard} className="bg-green-100 text-green-700">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    {standard}
                  </Badge>
                ))}
              </div>
            </div>
            <Separator />
          </>
        )}

        <div>
          <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Logistics</h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
                <Zap className="h-4 w-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Power Requirements</p>
                <p className="font-medium uppercase">{app.powerRequirements}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
                <Flame className="h-4 w-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Gas Usage</p>
                <p className="font-medium uppercase">{app.gasUsage}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
                <Truck className="h-4 w-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Stall Preference</p>
                <p className="font-medium capitalize">
                  {app.stallPreference === 'stall' ? 'Market stall (provided)' : 'Mobile Unit'}
                  {app.vehicleDimensions && ` - ${app.vehicleDimensions}`}
                </p>
              </div>
            </div>
          </div>
        </div>

        {(app.invoiceAddress || app.invoiceCity || app.invoiceCounty || app.invoicePostcode) && (
          <>
            <Separator />
            <div>
              <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Invoicing Details</h4>
              <div className="flex items-start gap-2">
                <div className="h-8 w-8 rounded bg-muted flex items-center justify-center mt-0.5">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Registered Business Address</p>
                  <p className="font-medium" data-testid="text-invoice-address">
                    {[app.invoiceAddress, app.invoiceCity, app.invoiceCounty, app.invoicePostcode].filter(Boolean).join(', ')}
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </ScrollArea>
  );
}

function InviteDialog(props: WaitlistDialogsProps) {
  return (
    <Dialog open={props.inviteDialogOpen} onOpenChange={props.setInviteDialogOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            Application Approved!
          </DialogTitle>
          <DialogDescription>
            Trader profile has been created for {props.approvedApplication?.companyName}
          </DialogDescription>
        </DialogHeader>

        {props.approvedApplication && (
          <div className="space-y-4 py-4">
            <div className="space-y-3">
              <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Contact Information</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Company</p>
                    <p className="font-medium">{props.approvedApplication.companyName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <UserPlus className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Contact Name</p>
                    <p className="font-medium">{props.approvedApplication.contactName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Phone</p>
                    <p className="font-medium">{props.approvedApplication.phone}</p>
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Send Invitation To</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <Input value={props.inviteEmail} onChange={(e) => props.setInviteEmail(e.target.value)} placeholder="Email address" className="flex-1" data-testid="input-invite-email" />
                </div>
                <p className="text-xs text-muted-foreground">Confirm or edit the email address to send the invite to</p>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Custom Welcome Message</h4>
              <div className="space-y-2">
                <Label htmlFor="approval-message" className="text-sm text-muted-foreground">Personalise the message sent to the trader</Label>
                <Textarea id="approval-message" value={props.customApprovalMessage} onChange={(e) => props.setCustomApprovalMessage(e.target.value)} placeholder="Write a custom welcome message..." className="min-h-[160px] text-sm" data-testid="textarea-approval-message" />
                <p className="text-xs text-muted-foreground">This message will be sent to the trader as a welcome notification</p>
              </div>
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => {
            props.setInviteDialogOpen(false);
            props.setApprovedApplication(null);
            props.setApprovedTraderId(null);
            props.setCustomApprovalMessage('');
            props.toast({ title: "Profile Created", description: "Trader profile created. You can send the invite later from the Approved tab." });
          }} data-testid="button-skip-invite">
            Skip for Now
          </Button>
          <Button onClick={() => {
            if (props.approvedTraderId) {
              props.resendInviteMutate(props.approvedTraderId);
              if (props.customApprovalMessage.trim() && props.approvedApplication) {
                props.sendApprovalMessageMutate({
                  traderId: props.approvedTraderId,
                  subject: `Welcome to Real Food Markets, ${props.approvedApplication.contactName}!`,
                  content: props.customApprovalMessage,
                });
              }
            }
            props.setInviteDialogOpen(false);
            props.setApprovedApplication(null);
            props.setApprovedTraderId(null);
            props.setCustomApprovalMessage('');
          }} data-testid="button-send-invite">
            <Send className="h-4 w-4 mr-1" />
            Send Invite & Message
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
