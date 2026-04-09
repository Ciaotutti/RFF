import { useState, useEffect, useRef } from "react";
import { safeUrl } from "@/lib/safeUrl";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DatePicker } from "@/components/ui/date-picker";
import {
  ArrowLeft,
  User,
  Users,
  Mail,
  Phone,
  FileText,
  Globe,
  Instagram,
  Facebook,
  UtensilsCrossed,
  Truck,
  Ruler,
  Zap,
  Droplets,
  Flame,
  Star,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  Download,
  Loader2,
  Plus,
  AlertCircle,
  AlertTriangle,
  Upload,
} from "lucide-react";
import { useParams, useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import type { Trader, ComplianceDocument, TraderNote } from "@shared/schema";
import { DOCUMENT_TYPES } from "@shared/schema";
import { PRIMARY_TAG_LABELS, type PrimaryTag } from "@shared/tagConstants";
import { cn } from "@/lib/utils";

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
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

const docStatusConfig = {
  approved: { label: "Approved", color: "bg-green-100 text-green-700", icon: CheckCircle2 },
  pending: { label: "Pending", color: "bg-blue-100 text-blue-700", icon: Clock },
  rejected: { label: "Rejected", color: "bg-red-100 text-red-700", icon: XCircle },
};

export default function MMTraderProfile() {
  const { marketId, traderId } = useParams<{ marketId: string; traderId: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();

  const [trader, setTrader] = useState<Trader | null>(null);
  const [documents, setDocuments] = useState<ComplianceDocument[]>([]);
  const [notes, setNotes] = useState<TraderNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingDocuments, setLoadingDocuments] = useState(true);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [newNoteContent, setNewNoteContent] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [uploadDocType, setUploadDocType] = useState<string>("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadExpiryDate, setUploadExpiryDate] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isReplacing, setIsReplacing] = useState(false);
  const uploadFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (traderId) {
      fetchTrader();
      fetchDocuments();
      fetchNotes();
    }
  }, [traderId]);

  const fetchTrader = async () => {
    try {
      const res = await fetch(`/api/traders/${traderId}`);
      if (res.ok) {
        setTrader(await res.json());
      }
    } catch (error) {
      console.error('Failed to fetch trader:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDocuments = async () => {
    setLoadingDocuments(true);
    try {
      const res = await fetch(`/api/documents/trader/${traderId}`);
      if (res.ok) {
        setDocuments(await res.json());
      }
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    } finally {
      setLoadingDocuments(false);
    }
  };

  const fetchNotes = async () => {
    setLoadingNotes(true);
    try {
      const res = await fetch(`/api/traders/${traderId}/notes`);
      if (res.ok) {
        setNotes(await res.json());
      }
    } catch (error) {
      console.error('Failed to fetch notes:', error);
    } finally {
      setLoadingNotes(false);
    }
  };

  const handleAddNote = async () => {
    if (!newNoteContent.trim() || !traderId) return;
    setSavingNote(true);
    try {
      const res = await fetch(`/api/traders/${traderId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: user?.name || 'Market Manager',
          authorRole: 'market_manager',
          content: newNoteContent.trim(),
        }),
      });
      if (res.ok) {
        const note = await res.json();
        setNotes(prev => [note, ...prev]);
        setNewNoteContent("");
        toast({ title: "Note added" });
      }
    } catch (error) {
      console.error('Failed to save note:', error);
      toast({ variant: "destructive", title: "Error", description: "Failed to save note." });
    } finally {
      setSavingNote(false);
    }
  };

  const openUploadDialog = (docType: string, replacing: boolean) => {
    setUploadDocType(docType);
    setIsReplacing(replacing);
    setUploadFile(null);
    setUploadExpiryDate("");
    setUploadDialogOpen(true);
  };

  const handleDocumentUpload = async () => {
    if (!uploadFile || !uploadDocType || !trader) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", uploadFile);
      formData.append("documentType", uploadDocType);
      formData.append("traderId", trader.id);
      if (uploadExpiryDate) {
        formData.append("expiryDate", uploadExpiryDate);
      }

      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const uploadedDoc = await res.json();
        setDocuments(prev => [...prev, uploadedDoc]);
        toast({
          title: "Document Uploaded",
          description: `${DOCUMENT_TYPE_LABELS[uploadDocType] || uploadDocType.replace(/_/g, ' ')} has been uploaded and sent for organiser approval.`,
        });
        setUploadDialogOpen(false);
      } else {
        const errorData = await res.json().catch(() => null);
        throw new Error(errorData?.error || "Upload failed");
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Upload Failed",
        description: error instanceof Error ? error.message : "Failed to upload document.",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const getDocumentsByType = (docType: string): ComplianceDocument[] => {
    return documents.filter(d => d.documentType === docType);
  };

  const getHeadingStatus = (docs: ComplianceDocument[]): 'approved' | 'pending' | 'rejected' | 'missing' => {
    if (docs.length === 0) return 'missing';
    if (docs.some(d => d.status === 'approved')) return 'approved';
    if (docs.some(d => d.status === 'pending')) return 'pending';
    if (docs.some(d => d.status === 'rejected' || (d.status as string) === 'expired')) return 'rejected';
    return 'rejected';
  };

  const customDocumentTypes = documents
    .filter(doc => !DOCUMENT_TYPES.includes(doc.documentType as any))
    .map(doc => doc.documentType)
    .filter((type, index, self) => self.indexOf(type) === index);

  const allDocumentTypes = [...DOCUMENT_TYPES, ...customDocumentTypes];

  const getDocumentStats = () => {
    const total = allDocumentTypes.length;
    let approved = 0, pending = 0, rejected = 0, missing = 0;
    for (const docType of allDocumentTypes) {
      const typeDocs = getDocumentsByType(docType);
      const status = getHeadingStatus(typeDocs);
      if (status === 'approved') approved++;
      else if (status === 'pending') pending++;
      else if (status === 'rejected') rejected++;
      else missing++;
    }
    return { total, approved, pending, rejected, missing };
  };

  const getDocExpiryInfo = (expiryDate: string | null | undefined) => {
    if (!expiryDate) return null;
    const expiry = new Date(expiryDate);
    const now = new Date();
    expiry.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);
    const daysLeft = Math.floor((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (daysLeft <= 0) return { bg: 'bg-red-50 border-red-200', textClass: 'text-red-600', label: 'Expired' };
    if (daysLeft <= 30) return { bg: 'bg-orange-50 border-orange-200', textClass: 'text-orange-600', label: `Expires in ${daysLeft} day${daysLeft === 1 ? '' : 's'}` };
    return null;
  };

  if (isLoading) {
    return (
      <MarketManagerLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </MarketManagerLayout>
    );
  }

  if (!trader) {
    return (
      <MarketManagerLayout>
        <div className="p-4 text-center">
          <p className="text-muted-foreground" data-testid="text-trader-not-found">Trader not found</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate(`/market-manager/${marketId}/trader-checks`)} data-testid="button-back-to-checks">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Trader Checks
          </Button>
        </div>
      </MarketManagerLayout>
    );
  }

  const stats = getDocumentStats();

  return (
    <MarketManagerLayout>
      <div className="p-4 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/market-manager/${marketId}/trader-checks`)}
            data-testid="button-back-to-checks"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back
          </Button>
          <div className="flex items-center gap-3 min-w-0">
            {trader.logoUrl ? (
              <img
                src={trader.logoUrl}
                alt={`${trader.businessName} logo`}
                className="h-12 w-12 rounded-full object-cover border"
                data-testid="img-mm-trader-logo"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="text-lg font-bold text-primary">
                  {trader.businessName.split(' ').slice(0, 2).map(n => n[0]).join('')}
                </span>
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-xl font-serif font-bold truncate" data-testid="text-mm-trader-name">{trader.businessName}</h1>
              <p className="text-sm text-muted-foreground truncate">{trader.contactName}</p>
            </div>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Business Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {trader.logoUrl && (
              <div className="flex items-center gap-4 mb-4">
                <img
                  src={trader.logoUrl}
                  alt={`${trader.businessName} logo`}
                  className="h-20 w-20 rounded-lg object-cover border"
                  data-testid="img-mm-trader-logo-large"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div data-testid="text-mm-business-name">
                <p className="text-xs text-muted-foreground mb-1">Business Name</p>
                <p className="text-sm font-medium">{trader.businessName}</p>
              </div>
              <div data-testid="text-mm-category">
                <p className="text-xs text-muted-foreground mb-1">Category</p>
                <p className="text-sm font-medium">{trader.category}</p>
              </div>
              <div data-testid="text-mm-status">
                <p className="text-xs text-muted-foreground mb-1">Status</p>
                <p className="text-sm font-medium capitalize">{trader.status}</p>
              </div>
              <div data-testid="text-mm-member-since">
                <p className="text-xs text-muted-foreground mb-1">Member Since</p>
                <p className="text-sm font-medium">
                  {trader.createdAt
                    ? new Date(trader.createdAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
                    : 'Unknown'}
                </p>
              </div>
            </div>

            {trader.primaryTag && (
              <div data-testid="text-mm-trader-tags" className="space-y-2">
                <p className="text-xs text-muted-foreground mb-1">Tags</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-xs border",
                      trader.primaryTag === 'produce' && "bg-green-50 text-green-800 border-green-300",
                      trader.primaryTag === 'food' && "bg-amber-50 text-amber-800 border-amber-300",
                      trader.primaryTag === 'crafts' && "bg-purple-50 text-purple-800 border-purple-300",
                    )}
                  >
                    {PRIMARY_TAG_LABELS[trader.primaryTag as PrimaryTag] || trader.primaryTag}
                  </Badge>
                  {trader.subTags && (() => {
                    try {
                      const parsed: Record<string, string[]> = JSON.parse(trader.subTags);
                      const allTags = Object.values(parsed).flat();
                      return allTags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ));
                    } catch {
                      return null;
                    }
                  })()}
                </div>
              </div>
            )}

            {trader.description && (
              <div data-testid="text-mm-description">
                <p className="text-xs text-muted-foreground mb-1">Business Description</p>
                <p className="text-sm">{trader.description}</p>
              </div>
            )}

            <Separator />

            <div>
              <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">Contact Information</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-start gap-2" data-testid="text-mm-contact-name">
                  <Users className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground">Primary Contact</p>
                    <p className="text-sm font-medium">{trader.contactName}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2" data-testid="text-mm-email">
                  <Mail className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground">Email</p>
                    <a href={`mailto:${trader.email}`} className="text-sm font-medium text-primary hover:underline break-all">{trader.email}</a>
                  </div>
                </div>
                <div className="flex items-start gap-2" data-testid="text-mm-phone">
                  <Phone className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground">Phone</p>
                    {trader.phone ? (
                      <a href={`tel:${trader.phone}`} className="text-sm font-medium text-primary hover:underline">{trader.phone}</a>
                    ) : (
                      <p className="text-sm font-medium">Not provided</p>
                    )}
                  </div>
                </div>
              </div>

              {(() => {
                const maxLen = Math.max(
                  trader.contactNames?.length || 0,
                  trader.emails?.length || 0,
                  trader.phones?.length || 0
                );
                if (maxLen === 0) return null;
                return (
                  <div className="mt-4 pt-3 border-t">
                    <p className="text-xs text-muted-foreground mb-2">Additional Contacts</p>
                    <div className="space-y-2">
                      {Array.from({ length: maxLen }, (_, i) => (
                        <div key={`contact-${i}`} className="flex flex-col gap-0.5 text-sm" data-testid={`text-mm-additional-contact-${i}`}>
                          {trader.contactNames?.[i] && <span className="font-medium">{trader.contactNames[i]}</span>}
                          {trader.emails?.[i] && (
                            <a href={`mailto:${trader.emails[i]}`} className="text-primary hover:underline">{trader.emails[i]}</a>
                          )}
                          {trader.phones?.[i] && <span className="text-muted-foreground">{trader.phones[i]}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            {(trader.websiteUrl || trader.instagram || trader.facebook) && (
              <>
                <Separator />
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">Online Presence</p>
                  <div className="flex flex-wrap gap-3">
                    {trader.websiteUrl && (
                      <a
                        href={safeUrl(trader.websiteUrl.startsWith('http') ? trader.websiteUrl : `https://${trader.websiteUrl}`) || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                        data-testid="link-mm-website"
                      >
                        <Globe className="h-4 w-4" />
                        {trader.websiteUrl}
                      </a>
                    )}
                    {trader.instagram && (
                      <a
                        href={`https://instagram.com/${trader.instagram.replace('@', '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                        data-testid="link-mm-instagram"
                      >
                        <Instagram className="h-4 w-4" />
                        {trader.instagram}
                      </a>
                    )}
                    {trader.facebook && (
                      <a
                        href={safeUrl(trader.facebook.startsWith('http') ? trader.facebook : `https://facebook.com/${trader.facebook}`) || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                        data-testid="link-mm-facebook"
                      >
                        <Facebook className="h-4 w-4" />
                        {trader.facebook}
                      </a>
                    )}
                  </div>
                </div>
              </>
            )}

            {trader.notes && (
              <>
                <Separator />
                <div data-testid="text-mm-trader-notes">
                  <p className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wide">Trader Notes</p>
                  <p className="text-sm">{trader.notes}</p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UtensilsCrossed className="h-5 w-5" />
              Food & Menu
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div data-testid="text-mm-food-specialization">
                <p className="text-xs text-muted-foreground mb-1">Food Specialization</p>
                <p className="text-sm font-medium">{trader.foodSpecialization || 'Not specified'}</p>
              </div>
              <div data-testid="text-mm-dietary-options">
                <p className="text-xs text-muted-foreground mb-1">Dietary Options</p>
                {trader.dietaryOptions && trader.dietaryOptions.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {trader.dietaryOptions.map((option, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">{option}</Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">None specified</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5" />
              Operational Requirements
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="flex items-start gap-2" data-testid="text-mm-stall-size">
                <Ruler className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Stall Size</p>
                  <p className="text-sm font-medium capitalize">{trader.stallSize || 'Not specified'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2" data-testid="text-mm-power">
                <Zap className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Power</p>
                  <p className="text-sm font-medium">{trader.powerRequirements || 'Not specified'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2" data-testid="text-mm-water">
                <Droplets className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Water Required</p>
                  <p className="text-sm font-medium">{trader.waterRequired ? 'Yes' : 'No'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2" data-testid="text-mm-gas">
                <Flame className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Gas Usage</p>
                  <p className="text-sm font-medium">{trader.gasUsage ? 'Yes' : 'No'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2 col-span-2" data-testid="text-mm-vehicle">
                <Truck className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Vehicle Dimensions</p>
                  <p className="text-sm font-medium">{trader.vehicleDimensions || 'Not specified'}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5" />
              Experience & Standards
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div data-testid="text-mm-experience">
                <p className="text-xs text-muted-foreground mb-1">Experience</p>
                <p className="text-sm">{trader.experience || 'Not provided'}</p>
              </div>
              <div data-testid="text-mm-trading-dates">
                <p className="text-xs text-muted-foreground mb-1">Preferred Trading Dates</p>
                <p className="text-sm">{trader.tradingDates || 'Not specified'}</p>
              </div>
            </div>
            <div data-testid="text-mm-quality-standards">
              <p className="text-xs text-muted-foreground mb-1">Quality Standards</p>
              {trader.qualityStandards && trader.qualityStandards.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {trader.qualityStandards.map((standard, i) => (
                    <Badge key={i} variant="outline" className="text-xs">{standard}</Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">None specified</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Documents & Compliance
            </CardTitle>
            <CardDescription>Upload documents on behalf of the trader. Approval goes through the organiser.</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingDocuments ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <div className="text-center p-2 bg-muted/50 rounded-lg" data-testid="text-mm-docs-total">
                    <p className="text-lg font-bold">{stats.total}</p>
                    <p className="text-xs text-muted-foreground">Required</p>
                  </div>
                  <div className="text-center p-2 bg-green-50 rounded-lg" data-testid="text-mm-docs-approved">
                    <p className="text-lg font-bold text-green-600">{stats.approved}</p>
                    <p className="text-xs text-green-600">Approved</p>
                  </div>
                  <div className="text-center p-2 bg-blue-50 rounded-lg" data-testid="text-mm-docs-pending">
                    <p className="text-lg font-bold text-blue-600">{stats.pending}</p>
                    <p className="text-xs text-blue-600">Pending</p>
                  </div>
                  <div className="text-center p-2 bg-red-50 rounded-lg" data-testid="text-mm-docs-rejected">
                    <p className="text-lg font-bold text-red-600">{stats.rejected}</p>
                    <p className="text-xs text-red-600">Rejected</p>
                  </div>
                  <div className="text-center p-2 bg-amber-50 rounded-lg" data-testid="text-mm-docs-missing">
                    <p className="text-lg font-bold text-amber-600">{stats.missing}</p>
                    <p className="text-xs text-amber-600">Missing</p>
                  </div>
                </div>

                <div className="space-y-3">
                  {allDocumentTypes.map((docType) => {
                    const docs = getDocumentsByType(docType);
                    const headingStatus = getHeadingStatus(docs);

                    return (
                      <div
                        key={docType}
                        className="flex flex-col p-4 border rounded-lg gap-3"
                        data-testid={`mm-document-${docType}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <div className="p-2 bg-muted rounded-md mt-1">
                              <FileText className="h-5 w-5 text-foreground/70" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="font-medium">
                                  {DOCUMENT_TYPE_LABELS[docType] || docType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                                </h4>
                                {docs.length === 0 ? (
                                  <Badge variant="outline" className="bg-amber-50 text-amber-600 border-amber-200">
                                    Not Uploaded
                                  </Badge>
                                ) : (
                                  <Badge
                                    variant="outline"
                                    className={
                                      headingStatus === 'approved'
                                        ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                                        : headingStatus === 'rejected'
                                        ? 'bg-red-50 text-red-600 border-red-200'
                                        : 'bg-blue-50 text-blue-600 border-blue-200'
                                    }
                                  >
                                    {headingStatus === 'approved' && <CheckCircle2 className="h-3 w-3 mr-1" />}
                                    {headingStatus === 'rejected' && <XCircle className="h-3 w-3 mr-1" />}
                                    {headingStatus === 'pending' && <AlertTriangle className="h-3 w-3 mr-1" />}
                                    {headingStatus.charAt(0).toUpperCase() + headingStatus.slice(1)}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant={docs.length > 0 ? "ghost" : "outline"}
                            onClick={() => openUploadDialog(docType, false)}
                            data-testid={`upload-mm-document-${docType}`}
                          >
                            <Upload className="h-4 w-4 mr-1" />
                            {docs.length > 0 ? "Add" : "Upload"}
                          </Button>
                        </div>

                        {docs.length > 0 && (
                          <div className="ml-12 space-y-2">
                            {docs.map((doc) => {
                              const expiryInfo = getDocExpiryInfo(doc.expiryDate);
                              return (
                                <div key={doc.id} className={`flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-md gap-2 ${expiryInfo ? expiryInfo.bg : 'bg-muted/30'}`} data-testid={`document-entry-${doc.id}`}>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <Badge
                                        variant="outline"
                                        className={`text-xs ${
                                          doc.status === 'approved'
                                            ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                                            : doc.status === 'rejected'
                                            ? 'bg-red-50 text-red-600 border-red-200'
                                            : 'bg-blue-50 text-blue-600 border-blue-200'
                                        }`}
                                      >
                                        {doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
                                      </Badge>
                                      <span className="text-xs text-muted-foreground truncate">{doc.fileName}</span>
                                      {expiryInfo && (
                                        <Badge variant="outline" className={`text-xs ${expiryInfo.textClass} border-current`}>
                                          <AlertTriangle className="h-3 w-3 mr-1" />
                                          {expiryInfo.label}
                                        </Badge>
                                      )}
                                    </div>
                                    {doc.expiryDate && (
                                      <p className={`text-xs mt-1 ${expiryInfo ? expiryInfo.textClass : 'text-muted-foreground'}`}>Expires: {doc.expiryDate}</p>
                                    )}
                                    {doc.reviewNotes && (
                                      <p className={`text-xs mt-1 ${doc.status === 'rejected' ? 'text-red-600' : 'text-muted-foreground'}`}>
                                        Notes: {doc.reviewNotes}
                                      </p>
                                    )}
                                  </div>
                                  <div className="flex gap-1 shrink-0">
                                    {doc.fileUrl && (
                                      <>
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          onClick={() => { const u = safeUrl(doc.fileUrl); if (u) window.open(u + '?view=true', '_blank', 'noopener,noreferrer'); }}
                                          data-testid={`view-mm-document-${doc.id}`}
                                        >
                                          <Eye className="h-4 w-4 mr-1" />
                                          View
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          onClick={() => {
                                            const u = safeUrl(doc.fileUrl);
                                            if (!u) return;
                                            const link = window.document.createElement('a');
                                            link.href = u;
                                            link.download = doc.fileName;
                                            link.click();
                                          }}
                                          data-testid={`download-mm-document-${doc.id}`}
                                        >
                                          <Download className="h-4 w-4 mr-1" />
                                          Download
                                        </Button>
                                      </>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Notes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Textarea
                placeholder="Add a note..."
                rows={2}
                value={newNoteContent}
                onChange={(e) => setNewNoteContent(e.target.value)}
                className="text-[16px] sm:text-sm"
                data-testid="input-mm-profile-note"
              />
              <Button
                size="sm"
                className="shrink-0 self-end"
                onClick={handleAddNote}
                disabled={savingNote || !newNoteContent.trim()}
                data-testid="button-mm-profile-add-note"
              >
                {savingNote ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              </Button>
            </div>
            {loadingNotes ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              </div>
            ) : notes.length === 0 ? (
              <p className="text-center text-muted-foreground py-6" data-testid="text-mm-no-notes">No notes for this trader.</p>
            ) : (
              <div className="space-y-3" data-testid="mm-profile-notes-timeline">
                {notes.map((note) => (
                  <div key={note.id} className="border-l-2 border-primary/20 pl-3 py-1" data-testid={`mm-profile-note-${note.id}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                        {note.authorRole === 'market_manager' ? 'Market Manager' : 'Organiser'}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground">
                        {note.authorName} &middot; {new Date(note.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-sm">{note.content}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex gap-2 pb-6">
          <Button variant="outline" className="flex-1 gap-2" asChild>
            <a href={`tel:${trader.phone}`}>
              <Phone className="h-4 w-4" />
              Call
            </a>
          </Button>
          <Button variant="outline" className="flex-1 gap-2" asChild>
            <a href={`mailto:${trader.email}`}>
              <Mail className="h-4 w-4" />
              Email
            </a>
          </Button>
        </div>
      </div>

      <Dialog open={uploadDialogOpen} onOpenChange={(open) => {
        setUploadDialogOpen(open);
        if (!open) {
          setUploadFile(null);
          setUploadExpiryDate("");
        }
      }}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Upload {DOCUMENT_TYPE_LABELS[uploadDocType] || uploadDocType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
            </DialogTitle>
            <DialogDescription>
              Upload a document on behalf of the trader. The document will be sent to the organiser for approval.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label htmlFor="mm-upload-file">File</Label>
              <Input
                id="mm-upload-file"
                type="file"
                ref={uploadFileInputRef}
                accept=".pdf,.jpg,.jpeg,.png,.gif,.webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  setUploadFile(file || null);
                }}
                data-testid="mm-upload-file-input"
              />
            </div>
            <div>
              <Label htmlFor="mm-upload-expiry">Expiry Date (optional)</Label>
              <DatePicker
                id="mm-upload-expiry"
                value={uploadExpiryDate}
                onChange={(e) => setUploadExpiryDate(e.target.value)}
                data-testid="mm-upload-expiry-date"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadDialogOpen(false)} data-testid="button-mm-cancel-upload">
              Cancel
            </Button>
            <Button
              onClick={handleDocumentUpload}
              disabled={!uploadFile || isUploading}
              data-testid="button-mm-submit-upload"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MarketManagerLayout>
  );
}