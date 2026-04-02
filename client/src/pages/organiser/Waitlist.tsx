import OrganiserLayout from "@/components/OrganiserLayout";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { 
  Search,
  Filter,
  Clock,
  CheckCircle2,
  XCircle,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Eye,
  Archive,
  Trash2,
  Loader2,
  Building2,
  Globe,
  Instagram,
  Zap,
  Flame,
  Truck,
  FileText,
  Send,
  UserPlus,
  AlertTriangle,
  Tag,
  Pencil,
  Save,
  X
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { useState } from "react";
import TraderTaggingDialog, { type PerMarketTags } from "@/components/TraderTaggingDialog";
import TagFilter from "@/components/TagFilter";
import { PRIMARY_TAG_LABELS, type PrimaryTag, type TraderSubTags } from "@shared/tagConstants";
import { useCallback } from "react";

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

const getStatusColor = (status: string) => {
  switch (status) {
    case 'pending': return 'bg-blue-100 text-blue-700';
    case 'saved': return 'bg-purple-100 text-purple-700';
    case 'approved': return 'bg-green-100 text-green-700';
    case 'rejected': return 'bg-red-100 text-red-700';
    default: return 'bg-gray-100 text-gray-700';
  }
};

export default function Waitlist() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedApplication, setSelectedApplication] = useState<TraderApplication | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('pending');
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [approvedApplication, setApprovedApplication] = useState<TraderApplication | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [customApprovalMessage, setCustomApprovalMessage] = useState('');
  const [taggingDialogOpen, setTaggingDialogOpen] = useState(false);
  const [taggingAction, setTaggingAction] = useState<'approve' | 'save'>('approve');
  const [taggingApplication, setTaggingApplication] = useState<TraderApplication | null>(null);
  const [filterPrimaryTag, setFilterPrimaryTag] = useState<PrimaryTag | "">("");
  const [filterSubTags, setFilterSubTags] = useState<Record<string, string[]>>({});
  const [filterMarkets, setFilterMarkets] = useState<string[]>([]);
  const [filterApplicationType, setFilterApplicationType] = useState<string>("");
  const [isEditingApplication, setIsEditingApplication] = useState(false);
  const [editForm, setEditForm] = useState<Partial<TraderApplication>>({});
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const getDefaultApprovalMessage = (name: string) => 
    `Dear ${name},\n\nWe are delighted to inform you that your application to trade at Real Food Markets has been approved!\n\nYou will receive further details about your trading schedule and stall allocation shortly. In the meantime, please ensure your compliance documents are up to date.\n\nWe look forward to welcoming you to our markets.\n\nBest regards,\nReal Food Markets Team`;

  const getRejectionMessage = (name: string) => ({
    subject: `Application Update - Real Food Markets`,
    content: `Dear ${name},\n\nThank you for your interest in trading at Real Food Markets. After careful consideration, we regret to inform you that we are unable to offer you a trading position at this time.\n\nThis decision does not reflect on the quality of your business, and we encourage you to apply again in the future as our needs evolve.\n\nIf you have any questions, please don't hesitate to get in touch.\n\nBest regards,\nReal Food Markets Team`
  });

  const getRepositoryMessage = (name: string) => ({
    subject: `Application Update - Real Food Markets`,
    content: `Dear ${name},\n\nThank you for your application to trade at Real Food Markets. We have reviewed your submission and would like to keep it on file for future consideration.\n\nWhile we don't have a suitable opening at the moment, we were impressed by your offering and will be in touch when a relevant opportunity arises.\n\nThank you for your patience and continued interest.\n\nBest regards,\nReal Food Markets Team`
  });

  const { data: pendingApplications = [], isLoading: loadingPending } = useQuery<TraderApplication[]>({
    queryKey: ['/api/trader-applications', 'pending'],
    queryFn: async () => {
      const res = await fetch('/api/trader-applications?status=pending');
      return res.json();
    }
  });

  const { data: savedApplications = [], isLoading: loadingSaved } = useQuery<TraderApplication[]>({
    queryKey: ['/api/trader-applications', 'saved'],
    queryFn: async () => {
      const res = await fetch('/api/trader-applications?status=saved');
      return res.json();
    }
  });

  const { data: approvedApplications = [], isLoading: loadingApproved } = useQuery<TraderApplication[]>({
    queryKey: ['/api/trader-applications', 'approved'],
    queryFn: async () => {
      const res = await fetch('/api/trader-applications?status=approved');
      return res.json();
    }
  });

  const { data: rejectedApplications = [], isLoading: loadingRejected } = useQuery<TraderApplication[]>({
    queryKey: ['/api/trader-applications', 'rejected'],
    queryFn: async () => {
      const res = await fetch('/api/trader-applications?status=rejected');
      return res.json();
    }
  });

  const { data: duplicateMap = {} } = useQuery<DuplicateMap>({
    queryKey: ['/api/trader-applications/duplicates'],
    queryFn: async () => {
      const res = await fetch('/api/trader-applications/duplicates');
      return res.json();
    }
  });

  const { data: marketCategories = [] } = useQuery<{ id: string; name: string }[]>({
    queryKey: ['/api/market-categories'],
    queryFn: async () => {
      const res = await fetch('/api/market-categories', { credentials: 'include' });
      return res.json();
    }
  });

  const [approvedTraderId, setApprovedTraderId] = useState<string | null>(null);

  const approveMutation = useMutation({
    mutationFn: async ({ id, primaryTag, subTags, marketCategoryIds, perMarketTags }: { id: string; application: TraderApplication; primaryTag?: string; subTags?: Record<string, string[]>; marketCategoryIds?: string[]; perMarketTags?: PerMarketTags[] }) => {
      const res = await apiRequest('POST', `/api/trader-applications/${id}/approve`, {
        primaryTag,
        subTags: subTags ? JSON.stringify(subTags) : undefined,
        marketCategoryIds,
        perMarketTags,
      });
      return await res.json();
    },
    onSuccess: (data, { application }) => {
      queryClient.invalidateQueries({ queryKey: ['/api/trader-applications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/traders'] });
      setDetailsDialogOpen(false);
      setApprovedApplication(application);
      setApprovedTraderId(data.trader?.id || null);
      setInviteEmail(application.email);
      setCustomApprovalMessage(getDefaultApprovalMessage(application.contactName));
      setInviteDialogOpen(true);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const resendInviteMutation = useMutation({
    mutationFn: async (traderId: string) => {
      const res = await apiRequest('POST', `/api/traders/${traderId}/resend-invite`);
      return res.json();
    },
    onSuccess: async (data) => {
      let copied = false;
      let link = "";
      if (data.inviteToken) {
        link = `${window.location.origin}/trader-invite/${data.inviteToken}`;
        try {
          await navigator.clipboard.writeText(link);
          copied = true;
        } catch {}
      }
      if (data.emailSent === false) {
        toast({
          title: copied ? "Link copied but email couldn't be sent" : "Email couldn't be sent",
          description: copied
            ? "The invite link has been copied to your clipboard, but the email could not be delivered. Please share the link manually."
            : "The email could not be delivered and the link could not be copied automatically. Use the button to copy the invite link.",
          variant: "destructive",
          action: !copied && link ? (
            <ToastAction altText="Copy Link" onClick={() => navigator.clipboard.writeText(link)}>Copy Link</ToastAction>
          ) : undefined,
        });
      } else {
        toast({ title: copied ? "Invite resent & link copied" : "Invite resent", description: copied ? "A fresh invite email has been sent and the link copied to clipboard." : "A fresh invite email has been sent." });
      }
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const sendApprovalMessageMutation = useMutation({
    mutationFn: async ({ traderId, subject, content }: { traderId: string; subject: string; content: string }) => {
      const res = await apiRequest('POST', '/api/conversations', {
        traderId,
        subject,
        message: content,
        senderType: 'organiser',
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/conversations/organiser'] });
    }
  });

  const saveToRepositoryMutation = useMutation({
    mutationFn: async ({ id, application, primaryTag, subTags, marketCategoryIds, perMarketTags }: { id: string; application: TraderApplication; primaryTag?: string; subTags?: Record<string, string[]>; marketCategoryIds?: string[]; perMarketTags?: PerMarketTags[] }) => {
      const automatedMessage = getRepositoryMessage(application.contactName);
      const res = await apiRequest('PATCH', `/api/trader-applications/${id}/status`, { 
        status: 'saved',
        automatedMessage,
        primaryTag,
        subTags: subTags ? JSON.stringify(subTags) : undefined,
        marketCategoryIds,
        perMarketTags,
      });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Saved to Repository", description: "Application saved. An automated notification has been logged for the trader." });
      queryClient.invalidateQueries({ queryKey: ['/api/trader-applications'] });
      setDetailsDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ id, application }: { id: string; application: TraderApplication }) => {
      const automatedMessage = getRejectionMessage(application.contactName);
      const res = await apiRequest('PATCH', `/api/trader-applications/${id}/status`, { 
        status: 'rejected',
        automatedMessage
      });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Application Rejected", description: "Application rejected. An automated notification has been logged for the trader." });
      queryClient.invalidateQueries({ queryKey: ['/api/trader-applications'] });
      setDetailsDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const restoreToPendingMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest('PATCH', `/api/trader-applications/${id}/status`, { status: 'pending' });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Restored to Pending", description: "Application moved back to pending queue." });
      queryClient.invalidateQueries({ queryKey: ['/api/trader-applications'] });
      setDetailsDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const editApplicationMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<TraderApplication> }) => {
      const res = await apiRequest('PATCH', `/api/trader-applications/${id}`, data);
      return await res.json();
    },
    onSuccess: (updatedApp) => {
      toast({ title: "Application Updated", description: "Changes have been saved." });
      queryClient.invalidateQueries({ queryKey: ['/api/trader-applications'] });
      setSelectedApplication(updatedApp);
      setIsEditingApplication(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const startEditingApplication = () => {
    if (!selectedApplication) return;
    setEditForm({
      companyName: selectedApplication.companyName,
      contactName: selectedApplication.contactName,
      email: selectedApplication.email,
      phone: selectedApplication.phone,
      website: selectedApplication.website,
      socialMedia: selectedApplication.socialMedia,
      proposedOffer: selectedApplication.proposedOffer,
      uniqueDescription: selectedApplication.uniqueDescription,
      experience: selectedApplication.experience,
      powerRequirements: selectedApplication.powerRequirements,
      gasUsage: selectedApplication.gasUsage,
      stallPreference: selectedApplication.stallPreference,
      vehicleDimensions: selectedApplication.vehicleDimensions,
      invoiceAddress: selectedApplication.invoiceAddress,
      invoiceCity: selectedApplication.invoiceCity,
      invoiceCounty: selectedApplication.invoiceCounty,
      invoicePostcode: selectedApplication.invoicePostcode,
      qualityStandards: selectedApplication.qualityStandards,
      selectedMarkets: selectedApplication.selectedMarkets,
      tradingDates: selectedApplication.tradingDates,
    });
    setIsEditingApplication(true);
  };

  const saveApplicationEdit = () => {
    if (!selectedApplication) return;
    const { companyName, contactName, email, phone } = editForm;
    if (!companyName?.trim() || !contactName?.trim() || !email?.trim() || !phone?.trim()) {
      toast({ title: "Validation Error", description: "Company name, contact name, email, and phone are required.", variant: "destructive" });
      return;
    }
    editApplicationMutation.mutate({ id: selectedApplication.id, data: editForm });
  };

  const currentApplications = activeTab === 'pending' ? pendingApplications : 
                              activeTab === 'saved' ? savedApplications : 
                              activeTab === 'rejected' ? rejectedApplications :
                              activeTab === 'approved' ? approvedApplications : pendingApplications;
  const isLoading = activeTab === 'pending' ? loadingPending : 
                    activeTab === 'saved' ? loadingSaved : 
                    activeTab === 'rejected' ? loadingRejected :
                    activeTab === 'approved' ? loadingApproved : loadingPending;

  const handleFilterPrimaryTagChange = useCallback((tag: PrimaryTag | "") => {
    setFilterPrimaryTag(tag);
    setFilterSubTags({});
  }, []);

  const handleFilterSubTagToggle = useCallback((categoryKey: string, option: string) => {
    setFilterSubTags((prev) => {
      const current = prev[categoryKey] || [];
      const exists = current.includes(option);
      return {
        ...prev,
        [categoryKey]: exists
          ? current.filter((t) => t !== option)
          : [...current, option],
      };
    });
  }, []);

  const handleFilterMarketToggle = useCallback((marketName: string) => {
    setFilterMarkets((prev) =>
      prev.includes(marketName)
        ? prev.filter((m) => m !== marketName)
        : [...prev, marketName]
    );
  }, []);

  const handleFilterClear = useCallback(() => {
    setFilterPrimaryTag("");
    setFilterSubTags({});
    setFilterMarkets([]);
    setFilterApplicationType("");
  }, []);

  const filteredApplications = currentApplications.filter(app => {
    const matchesSearch = app.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.contactName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.email.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (filterApplicationType && filterApplicationType !== "all" && (app.applicationType || 'food') !== filterApplicationType) return false;

    if (filterMarkets.length > 0) {
      const appMarkets = app.selectedMarkets || [];
      const matchesMarket = filterMarkets.some((m) => appMarkets.includes(m));
      if (!matchesMarket) return false;
    }

    if (!filterPrimaryTag) return true;
    if (app.primaryTag !== filterPrimaryTag) return false;

    const activeSubFilters = Object.entries(filterSubTags).filter(([, values]) => values.length > 0);
    if (activeSubFilters.length === 0) return true;

    if (!app.subTags) return false;
    try {
      const appSubTags: Record<string, string[]> = JSON.parse(app.subTags);
      return activeSubFilters.every(([categoryKey, filterValues]) => {
        const appValues = appSubTags[categoryKey] || [];
        return filterValues.some((fv) => appValues.includes(fv));
      });
    } catch {
      return false;
    }
  });

  const stats = {
    pending: pendingApplications.length,
    saved: savedApplications.length,
    approved: approvedApplications.length,
    rejected: rejectedApplications.length,
  };

  const handleApproveClick = (application: TraderApplication) => {
    setTaggingApplication(application);
    setTaggingAction('approve');
    setDetailsDialogOpen(false);
    setTaggingDialogOpen(true);
  };

  const handleSaveToRepositoryClick = (application: TraderApplication) => {
    setTaggingApplication(application);
    setTaggingAction('save');
    setDetailsDialogOpen(false);
    setTaggingDialogOpen(true);
  };

  const handleTaggingConfirm = (primaryTag: PrimaryTag, subTags: TraderSubTags, marketCategoryIds: string[], perMarketTags?: PerMarketTags[]) => {
    if (!taggingApplication) return;
    if (taggingAction === 'approve') {
      approveMutation.mutate({
        id: taggingApplication.id,
        application: taggingApplication,
        primaryTag,
        subTags,
        marketCategoryIds,
        perMarketTags,
      });
    } else {
      saveToRepositoryMutation.mutate({
        id: taggingApplication.id,
        application: taggingApplication,
        primaryTag,
        subTags,
        marketCategoryIds,
        perMarketTags,
      });
    }
    setTaggingDialogOpen(false);
    setTaggingApplication(null);
  };

  const isPending = approveMutation.isPending || saveToRepositoryMutation.isPending || rejectMutation.isPending || restoreToPendingMutation.isPending;

  return (
    <OrganiserLayout>
      <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4 mb-6">
        <h1 className="text-3xl font-serif font-bold text-foreground">Waitlist Management</h1>
        <p className="text-muted-foreground mt-1">Review and manage trader applications</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="bg-white border border-l-4 border-primary/20">
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground mb-1">Repository</p>
            <p className="text-3xl font-serif font-bold text-foreground" data-testid="text-pending-count">{stats.pending}</p>
          </CardContent>
        </Card>
        <Card className="bg-white border border-l-4 border-primary/20">
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground mb-1">Approved</p>
            <p className="text-3xl font-serif font-bold text-foreground" data-testid="text-saved-count">{stats.saved}</p>
          </CardContent>
        </Card>
        <Card className="bg-white border border-l-4 border-primary/20">
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground mb-1">Active</p>
            <p className="text-3xl font-serif font-bold text-foreground" data-testid="text-approved-count">{stats.approved}</p>
          </CardContent>
        </Card>
        <Card className="bg-white border border-l-4 border-primary/20">
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground mb-1">Rejected</p>
            <p className="text-3xl font-serif font-bold text-foreground" data-testid="text-rejected-count">{stats.rejected}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b pb-4">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="flex flex-col gap-4">
              <div className="sm:hidden">
                <Select value={activeTab} onValueChange={setActiveTab}>
                  <SelectTrigger data-testid="select-tab-mobile" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Repository {stats.pending > 0 ? `(${stats.pending})` : ''}</SelectItem>
                    <SelectItem value="saved">Approved {stats.saved > 0 ? `(${stats.saved})` : ''}</SelectItem>
                    <SelectItem value="rejected">Rejected {stats.rejected > 0 ? `(${stats.rejected})` : ''}</SelectItem>
                    <SelectItem value="approved">Active {stats.approved > 0 ? `(${stats.approved})` : ''}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <TabsList className="w-full hidden sm:grid grid-cols-4 h-11 p-1 bg-muted/60 rounded-lg">
                <TabsTrigger value="pending" data-testid="tab-pending" className="rounded-md text-sm font-medium transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm">
                  Repository
                  {stats.pending > 0 && (
                    <Badge className="ml-2 bg-blue-500 text-white text-xs px-1.5 py-0.5 min-w-[20px] flex items-center justify-center">{stats.pending}</Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="saved" data-testid="tab-repository" className="rounded-md text-sm font-medium transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm">
                  Approved
                  {stats.saved > 0 && (
                    <Badge className="ml-2 bg-purple-500 text-white text-xs px-1.5 py-0.5 min-w-[20px] flex items-center justify-center">{stats.saved}</Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="rejected" data-testid="tab-rejected" className="rounded-md text-sm font-medium transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm">
                  Rejected
                  {stats.rejected > 0 && (
                    <Badge className="ml-2 bg-red-500 text-white text-xs px-1.5 py-0.5 min-w-[20px] flex items-center justify-center">{stats.rejected}</Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="approved" data-testid="tab-approved" className="rounded-md text-sm font-medium transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm">
                  Active
                  {stats.approved > 0 && (
                    <Badge className="ml-2 bg-green-500 text-white text-xs px-1.5 py-0.5 min-w-[20px] flex items-center justify-center">{stats.approved}</Badge>
                  )}
                </TabsTrigger>
              </TabsList>
              <div className="flex gap-3 items-center">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Search applications..." 
                    className="pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    data-testid="input-search-applications"
                  />
                </div>
                <Select value={filterApplicationType} onValueChange={setFilterApplicationType}>
                  <SelectTrigger className="w-[140px]" data-testid="select-filter-application-type">
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="food">Food</SelectItem>
                    <SelectItem value="craft">Craft</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Tabs>
        </CardHeader>
        <TagFilter
          selectedPrimaryTag={filterPrimaryTag}
          selectedSubTags={filterSubTags}
          onPrimaryTagChange={handleFilterPrimaryTagChange}
          onSubTagToggle={handleFilterSubTagToggle}
          onClear={handleFilterClear}
          markets={marketCategories}
          selectedMarkets={filterMarkets}
          onMarketToggle={handleFilterMarketToggle}
        />
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 text-center">
              <Loader2 className="h-8 w-8 mx-auto mb-4 animate-spin text-muted-foreground" />
              <p className="text-muted-foreground">Loading applications...</p>
            </div>
          ) : filteredApplications.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
              <p className="font-medium text-muted-foreground">
                {(filterPrimaryTag || searchQuery || filterMarkets.length > 0 || (filterApplicationType && filterApplicationType !== 'all')) ? 'No matching applications' :
                 activeTab === 'pending' ? 'No repository applications' : 
                 activeTab === 'saved' ? 'No approved applications' :
                 activeTab === 'rejected' ? 'No rejected applications' :
                 'No active applications'}
              </p>
              <p className="text-sm text-muted-foreground">
                {(filterPrimaryTag || searchQuery || filterMarkets.length > 0 || (filterApplicationType && filterApplicationType !== 'all'))
                  ? 'Try adjusting your search or filters'
                  : activeTab === 'pending' 
                  ? 'New trader registrations will appear here' 
                  : activeTab === 'saved'
                  ? 'Approved applications will appear here'
                  : activeTab === 'rejected'
                  ? 'Rejected applications will appear here'
                  : 'Active traders will appear here'}
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {filteredApplications.map((application) => (
                <div 
                  key={application.id} 
                  className="p-4 hover:bg-muted/30 transition-colors"
                  data-testid={`application-${application.id}`}
                >
                  <div className="flex items-center gap-4">
                    <Avatar className="h-12 w-12">
                      <AvatarFallback className="bg-muted text-muted-foreground font-semibold">
                        {application.companyName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold">{application.companyName}</h3>
                        <Badge
                          className={`text-xs ${(application.applicationType || 'food') === 'craft' ? 'bg-purple-100 text-purple-700' : 'bg-amber-100 text-amber-700'}`}
                          data-testid={`badge-type-${application.id}`}
                        >
                          {(application.applicationType || 'food') === 'craft' ? 'Craft' : 'Food'}
                        </Badge>
                        {activeTab === 'pending' && duplicateMap[application.id] && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Badge 
                                  className="bg-orange-100 text-orange-700 border-orange-300 cursor-help gap-1"
                                  variant="outline"
                                  data-testid={`badge-duplicate-${application.id}`}
                                >
                                  <AlertTriangle className="h-3 w-3" />
                                  Possible Duplicate
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="max-w-sm p-3">
                                <p className="font-medium mb-2">Possible duplicate of:</p>
                                {duplicateMap[application.id].matchedTraders.map(trader => (
                                  <div key={trader.id} className="text-xs mb-1.5 bg-white/10 rounded px-1.5 py-1">
                                    <span className="font-semibold">{trader.businessName}</span>
                                    <span className="opacity-80"> (existing trader) — </span>
                                    <span className="opacity-80">{trader.fields.map(f => f === 'name' ? 'same name' : f === 'email' ? 'same email' : 'same phone').join(', ')}</span>
                                  </div>
                                ))}
                                {duplicateMap[application.id].matchedApplications.map(app => (
                                  <div key={app.id} className="text-xs mb-1.5 bg-white/10 rounded px-1.5 py-1">
                                    <span className="font-semibold">{app.companyName}</span>
                                    <span className="opacity-80"> (other application) — </span>
                                    <span className="opacity-80">{app.fields.map(f => f === 'name' ? 'same name' : f === 'email' ? 'same email' : 'same phone').join(', ')}</span>
                                  </div>
                                ))}
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground min-w-0">
                        <span>{application.contactName}</span>
                        <span className="flex items-center gap-1 min-w-0 break-all">
                          <Mail className="h-3 w-3 shrink-0" />
                          {application.email}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Applied {new Date(application.createdAt).toLocaleDateString('en-GB')}
                        </span>
                      </div>
                      <div className="flex gap-1 mt-2 flex-wrap">
                        {application.primaryTag && (
                          <Badge className={`text-xs ${
                            application.primaryTag === 'produce' ? 'bg-emerald-100 text-emerald-700' :
                            application.primaryTag === 'food' ? 'bg-orange-100 text-orange-700' :
                            'bg-violet-100 text-violet-700'
                          }`} data-testid={`badge-primary-tag-${application.id}`}>
                            <Tag className="h-2.5 w-2.5 mr-1" />
                            {PRIMARY_TAG_LABELS[application.primaryTag as PrimaryTag] || application.primaryTag}
                          </Badge>
                        )}
                        {application.selectedMarkets.slice(0, 3).map(market => (
                          <Badge key={market} variant="outline" className="text-xs">
                            <MapPin className="h-2.5 w-2.5 mr-1" />
                            {market.replace('Real Food Market, ', '').replace(' Food Market', '')}
                          </Badge>
                        ))}
                        {application.selectedMarkets.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{application.selectedMarkets.length - 3} more
                          </Badge>
                        )}
                      </div>
                    </div>

                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setSelectedApplication(application);
                        setDetailsDialogOpen(true);
                      }}
                      data-testid={`button-view-${application.id}`}
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      View
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={detailsDialogOpen} onOpenChange={(open) => { setDetailsDialogOpen(open); if (!open) setIsEditingApplication(false); }}>
        <DialogContent className="max-w-2xl max-h-[90vh]">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-xl">{selectedApplication?.companyName}</DialogTitle>
                <DialogDescription>
                  Application submitted {selectedApplication && new Date(selectedApplication.createdAt).toLocaleDateString('en-GB', { 
                    day: 'numeric', 
                    month: 'long', 
                    year: 'numeric' 
                  })}
                </DialogDescription>
              </div>
              {selectedApplication && !isEditingApplication && (
                <Button variant="outline" size="sm" onClick={startEditingApplication} data-testid="button-edit-application">
                  <Pencil className="h-4 w-4 mr-1" />
                  Edit
                </Button>
              )}
            </div>
          </DialogHeader>
          
          {selectedApplication && isEditingApplication ? (
            <ScrollArea className="max-h-[60vh] pr-4">
              <div className="space-y-6 py-4">
                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Contact Information</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">Company Name *</Label>
                      <Input value={editForm.companyName || ''} onChange={(e) => setEditForm({...editForm, companyName: e.target.value})} data-testid="input-edit-company-name" />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Contact Name *</Label>
                      <Input value={editForm.contactName || ''} onChange={(e) => setEditForm({...editForm, contactName: e.target.value})} data-testid="input-edit-contact-name" />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Email *</Label>
                      <Input type="email" value={editForm.email || ''} onChange={(e) => setEditForm({...editForm, email: e.target.value})} data-testid="input-edit-email" />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Phone *</Label>
                      <Input value={editForm.phone || ''} onChange={(e) => setEditForm({...editForm, phone: e.target.value})} data-testid="input-edit-phone" />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Website</Label>
                      <Input value={editForm.website || ''} onChange={(e) => setEditForm({...editForm, website: e.target.value})} data-testid="input-edit-website" />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Social Media</Label>
                      <Input value={editForm.socialMedia || ''} onChange={(e) => setEditForm({...editForm, socialMedia: e.target.value})} data-testid="input-edit-social-media" />
                    </div>
                  </div>
                </div>

                <Separator />

                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Business Details</h4>
                  <div className="space-y-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">Proposed Offer *</Label>
                      <Textarea value={editForm.proposedOffer || ''} onChange={(e) => setEditForm({...editForm, proposedOffer: e.target.value})} className="min-h-[80px]" data-testid="input-edit-proposed-offer" />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">What makes them unique *</Label>
                      <Textarea value={editForm.uniqueDescription || ''} onChange={(e) => setEditForm({...editForm, uniqueDescription: e.target.value})} className="min-h-[80px]" data-testid="input-edit-unique-description" />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Previous Experience</Label>
                      <Textarea value={editForm.experience || ''} onChange={(e) => setEditForm({...editForm, experience: e.target.value})} className="min-h-[60px]" data-testid="input-edit-experience" />
                    </div>
                  </div>
                </div>

                <Separator />

                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Logistics</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">Power Requirements</Label>
                      <Select value={editForm.powerRequirements || ''} onValueChange={(v) => setEditForm({...editForm, powerRequirements: v})}>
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
                      <Select value={editForm.gasUsage || ''} onValueChange={(v) => setEditForm({...editForm, gasUsage: v})}>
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
                      <Select value={editForm.stallPreference || ''} onValueChange={(v) => setEditForm({...editForm, stallPreference: v})}>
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
                      <Input value={editForm.vehicleDimensions || ''} onChange={(e) => setEditForm({...editForm, vehicleDimensions: e.target.value})} data-testid="input-edit-vehicle-dimensions" />
                    </div>
                  </div>
                </div>

                <Separator />

                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Invoicing Details</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <Label className="text-xs text-muted-foreground">Street Address</Label>
                      <Input value={editForm.invoiceAddress || ''} onChange={(e) => setEditForm({...editForm, invoiceAddress: e.target.value})} data-testid="input-edit-invoice-address" />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">City</Label>
                      <Input value={editForm.invoiceCity || ''} onChange={(e) => setEditForm({...editForm, invoiceCity: e.target.value})} data-testid="input-edit-invoice-city" />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">County</Label>
                      <Input value={editForm.invoiceCounty || ''} onChange={(e) => setEditForm({...editForm, invoiceCounty: e.target.value})} data-testid="input-edit-invoice-county" />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Postcode</Label>
                      <Input value={editForm.invoicePostcode || ''} onChange={(e) => setEditForm({...editForm, invoicePostcode: e.target.value})} data-testid="input-edit-invoice-postcode" />
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="flex gap-2 justify-end">
                  <Button variant="outline" onClick={() => setIsEditingApplication(false)} data-testid="button-cancel-edit-application">
                    <X className="h-4 w-4 mr-1" />
                    Cancel
                  </Button>
                  <Button onClick={saveApplicationEdit} disabled={editApplicationMutation.isPending} data-testid="button-save-edit-application">
                    {editApplicationMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Save className="h-4 w-4 mr-1" />}
                    Save Changes
                  </Button>
                </div>
              </div>
            </ScrollArea>
          ) : selectedApplication && (
            <ScrollArea className="max-h-[60vh] pr-4">
              <div className="space-y-6 py-4">
                {selectedApplication.status === 'pending' && duplicateMap[selectedApplication.id] && (
                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-3" data-testid="duplicate-warning-detail">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="h-4 w-4 text-orange-600" />
                      <span className="font-semibold text-orange-700 text-sm">Possible Duplicate Application</span>
                    </div>
                    <div className="text-sm text-orange-700 space-y-1">
                      {duplicateMap[selectedApplication.id].matchedTraders.map(trader => (
                        <p key={trader.id}>
                          Matches existing trader <span className="font-semibold">{trader.businessName}</span> — {trader.fields.map(f => f === 'name' ? 'same name' : f === 'email' ? 'same email' : 'same phone').join(', ')}
                        </p>
                      ))}
                      {duplicateMap[selectedApplication.id].matchedApplications.map(app => (
                        <p key={app.id}>
                          Matches other application <span className="font-semibold">{app.companyName}</span> — {app.fields.map(f => f === 'name' ? 'same name' : f === 'email' ? 'same email' : 'same phone').join(', ')}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
                {selectedApplication.primaryTag && (
                  <>
                    <div>
                      <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Assigned Tags</h4>
                      <div className="space-y-2">
                        <Badge className={`text-xs ${
                          selectedApplication.primaryTag === 'produce' ? 'bg-emerald-100 text-emerald-700' :
                          selectedApplication.primaryTag === 'food' ? 'bg-orange-100 text-orange-700' :
                          'bg-violet-100 text-violet-700'
                        }`}>
                          <Tag className="h-3 w-3 mr-1" />
                          {PRIMARY_TAG_LABELS[selectedApplication.primaryTag as PrimaryTag] || selectedApplication.primaryTag}
                        </Badge>
                        {selectedApplication.subTags && (() => {
                          try {
                            const parsed = JSON.parse(selectedApplication.subTags) as Record<string, string[]>;
                            return (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {Object.entries(parsed).flatMap(([, values]) =>
                                  values.map((v) => (
                                    <Badge key={v} variant="secondary" className="text-xs">
                                      {v}
                                    </Badge>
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

                {/* Contact Information */}
                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Contact Information</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Contact Name</p>
                        <p className="font-medium">{selectedApplication.contactName}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Email</p>
                        <p className="font-medium break-all">{selectedApplication.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Phone</p>
                        <p className="font-medium">{selectedApplication.phone}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
                        <Globe className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Website</p>
                        <a href={selectedApplication.website} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">
                          {selectedApplication.website}
                        </a>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
                      <Instagram className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Social Media</p>
                      <p className="font-medium">{selectedApplication.socialMedia}</p>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Markets */}
                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Market Preferences</h4>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {selectedApplication.selectedMarkets.map(market => (
                      <Badge key={market} variant="outline">
                        <MapPin className="h-3 w-3 mr-1" />
                        {market}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-sm">
                    <span className="text-muted-foreground">Trading preference:</span>{" "}
                    <span className="font-medium capitalize">
                      {selectedApplication.applicationType === 'craft'
                        ? (selectedApplication.tradingDates || 'Not specified')
                        : (selectedApplication.tradingDates === 'regular' ? 'Regular weekly trading' : 'One-off dates only')}
                    </span>
                  </p>
                  {selectedApplication.applicationType === 'craft' && selectedApplication.tradingCommitmentConfirmed && (
                    <p className="text-sm mt-1">
                      <Badge className="bg-green-100 text-green-700 text-xs">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Fri-Sun trading commitment confirmed
                      </Badge>
                    </p>
                  )}
                </div>

                <Separator />

                {/* Business Details */}
                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Business Details</h4>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Proposed Offer</p>
                      <p className="text-sm bg-muted/50 p-3 rounded-lg">{selectedApplication.proposedOffer}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">What makes them unique</p>
                      <p className="text-sm bg-muted/50 p-3 rounded-lg">{selectedApplication.uniqueDescription}</p>
                    </div>
                    {selectedApplication.experience && (
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Previous Experience</p>
                        <p className="text-sm bg-muted/50 p-3 rounded-lg">{selectedApplication.experience}</p>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                {selectedApplication.applicationType === 'craft' && (
                  <>
                    <Separator />
                    <div>
                      <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Craft Details</h4>
                      <div className="space-y-4">
                        {selectedApplication.marketingDescription && (
                          <div>
                            <p className="text-sm text-muted-foreground mb-1">Marketing Description</p>
                            <p className="text-sm bg-muted/50 p-3 rounded-lg">{selectedApplication.marketingDescription}</p>
                          </div>
                        )}
                        <div className="grid grid-cols-2 gap-4">
                          {selectedApplication.handmadeStatus && (
                            <div>
                              <p className="text-xs text-muted-foreground">Wholly Handmade</p>
                              <p className="font-medium capitalize">{selectedApplication.handmadeStatus}</p>
                            </div>
                          )}
                          {selectedApplication.handmadeByYou && (
                            <div>
                              <p className="text-xs text-muted-foreground">Handmade By Applicant</p>
                              <p className="font-medium capitalize">{selectedApplication.handmadeByYou}</p>
                            </div>
                          )}
                          {selectedApplication.designedByYou && (
                            <div>
                              <p className="text-xs text-muted-foreground">Designed By Applicant</p>
                              <p className="font-medium capitalize">{selectedApplication.designedByYou}</p>
                            </div>
                          )}
                          {selectedApplication.ethicalSourcing && (
                            <div>
                              <p className="text-xs text-muted-foreground">Ethical Sourcing</p>
                              <p className="font-medium capitalize">{selectedApplication.ethicalSourcing}</p>
                            </div>
                          )}
                        </div>
                        {selectedApplication.manufacturedParts && (
                          <div>
                            <p className="text-sm text-muted-foreground mb-1">Manufactured/Outsourced Parts</p>
                            <p className="text-sm bg-muted/50 p-3 rounded-lg">{selectedApplication.manufacturedParts}</p>
                          </div>
                        )}
                        {selectedApplication.manufacturerDetails && (
                          <div>
                            <p className="text-sm text-muted-foreground mb-1">Manufacturer Details</p>
                            <p className="text-sm bg-muted/50 p-3 rounded-lg">{selectedApplication.manufacturerDetails}</p>
                          </div>
                        )}
                        {selectedApplication.ethicalSourcingDetails && (
                          <div>
                            <p className="text-sm text-muted-foreground mb-1">Ethical Sourcing Details</p>
                            <p className="text-sm bg-muted/50 p-3 rounded-lg">{selectedApplication.ethicalSourcingDetails}</p>
                          </div>
                        )}
                        {selectedApplication.craftCategories && selectedApplication.craftCategories.length > 0 && (
                          <div>
                            <p className="text-sm text-muted-foreground mb-2">Craft Categories</p>
                            <div className="flex flex-wrap gap-2">
                              {selectedApplication.craftCategories.map(cat => (
                                <Badge key={cat} className="bg-purple-100 text-purple-700">{cat}</Badge>
                              ))}
                              {selectedApplication.craftCategoryOther && (
                                <Badge className="bg-purple-100 text-purple-700">Other: {selectedApplication.craftCategoryOther}</Badge>
                              )}
                            </div>
                          </div>
                        )}
                        {selectedApplication.regulatoryCompliance && (
                          <div>
                            <p className="text-xs text-muted-foreground">Regulatory Compliance</p>
                            <p className="font-medium uppercase">{selectedApplication.regulatoryCompliance}</p>
                          </div>
                        )}
                        {selectedApplication.insuranceCommitment && (
                          <div>
                            <p className="text-xs text-muted-foreground">Insurance</p>
                            <p className="font-medium text-sm">Will arrange insurance if application successful</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* Quality Standards */}
                {selectedApplication.qualityStandards.length > 0 && (
                  <>
                    <div>
                      <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Quality Standards</h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedApplication.qualityStandards.map(standard => (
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

                {/* Logistics */}
                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Logistics</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
                        <Zap className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Power Requirements</p>
                        <p className="font-medium uppercase">{selectedApplication.powerRequirements}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
                        <Flame className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Gas Usage</p>
                        <p className="font-medium uppercase">{selectedApplication.gasUsage}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
                        <Truck className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Stall Preference</p>
                        <p className="font-medium capitalize">
                          {selectedApplication.stallPreference === 'stall' ? 'Market stall (provided)' : 'Mobile Unit'}
                          {selectedApplication.vehicleDimensions && ` - ${selectedApplication.vehicleDimensions}`}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {(selectedApplication.invoiceAddress || selectedApplication.invoiceCity || selectedApplication.invoiceCounty || selectedApplication.invoicePostcode) && (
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
                            {[selectedApplication.invoiceAddress, selectedApplication.invoiceCity, selectedApplication.invoiceCounty, selectedApplication.invoicePostcode].filter(Boolean).join(', ')}
                          </p>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </ScrollArea>
          )}
          
          <DialogFooter className="gap-2 sm:gap-0">
            {selectedApplication?.status === 'pending' && (
              <>
                <Button 
                  variant="destructive" 
                  onClick={() => selectedApplication && rejectMutation.mutate({ id: selectedApplication.id, application: selectedApplication })}
                  disabled={isPending}
                  data-testid="button-reject"
                >
                  {rejectMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Trash2 className="h-4 w-4 mr-1" />}
                  Reject
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => selectedApplication && handleSaveToRepositoryClick(selectedApplication)}
                  disabled={isPending}
                  data-testid="button-save-repository"
                >
                  <Archive className="h-4 w-4 mr-1" />
                  Save to Repository
                </Button>
                <Button 
                  onClick={() => selectedApplication && handleApproveClick(selectedApplication)}
                  disabled={isPending}
                  data-testid="button-approve"
                >
                  <CheckCircle2 className="h-4 w-4 mr-1" />
                  Approve
                </Button>
              </>
            )}
            {selectedApplication?.status === 'saved' && (
              <>
                <Button 
                  variant="destructive" 
                  onClick={() => selectedApplication && rejectMutation.mutate({ id: selectedApplication.id, application: selectedApplication })}
                  disabled={isPending}
                  data-testid="button-reject"
                >
                  {rejectMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Trash2 className="h-4 w-4 mr-1" />}
                  Reject
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => selectedApplication && restoreToPendingMutation.mutate(selectedApplication.id)}
                  disabled={isPending}
                  data-testid="button-restore-pending"
                >
                  {restoreToPendingMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Clock className="h-4 w-4 mr-1" />}
                  Move to Pending
                </Button>
                <Button 
                  onClick={() => selectedApplication && handleApproveClick(selectedApplication)}
                  disabled={isPending}
                  data-testid="button-approve"
                >
                  <CheckCircle2 className="h-4 w-4 mr-1" />
                  Approve
                </Button>
              </>
            )}
            {selectedApplication?.status === 'rejected' && (
              <>
                <Button 
                  variant="outline" 
                  onClick={() => selectedApplication && restoreToPendingMutation.mutate(selectedApplication.id)}
                  disabled={isPending}
                  data-testid="button-restore-pending-rejected"
                >
                  {restoreToPendingMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Clock className="h-4 w-4 mr-1" />}
                  Restore to Pending
                </Button>
                <Button 
                  onClick={() => selectedApplication && handleApproveClick(selectedApplication)}
                  disabled={isPending}
                  data-testid="button-approve-rejected"
                >
                  <CheckCircle2 className="h-4 w-4 mr-1" />
                  Approve
                </Button>
              </>
            )}
            {selectedApplication?.status === 'approved' && (
              <>
                <Button 
                  onClick={() => {
                    if (selectedApplication) {
                      setApprovedApplication(selectedApplication);
                      setInviteEmail(selectedApplication.email);
                      const matchedTrader = duplicateMap[selectedApplication.id]?.matchedTraders?.[0];
                      setApprovedTraderId(matchedTrader?.id || null);
                      setDetailsDialogOpen(false);
                      setInviteDialogOpen(true);
                    }
                  }}
                  data-testid="button-resend-invite"
                >
                  <Send className="h-4 w-4 mr-1" />
                  Resend Invite
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Invite Dialog - shown after approval */}
      <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Application Approved!
            </DialogTitle>
            <DialogDescription>
              Trader profile has been created for {approvedApplication?.companyName}
            </DialogDescription>
          </DialogHeader>
          
          {approvedApplication && (
            <div className="space-y-4 py-4">
              {/* Contact Information */}
              <div className="space-y-3">
                <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Contact Information</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Company</p>
                      <p className="font-medium">{approvedApplication.companyName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                    <UserPlus className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Contact Name</p>
                      <p className="font-medium">{approvedApplication.contactName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Phone</p>
                      <p className="font-medium">{approvedApplication.phone}</p>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Email Confirmation */}
              <div className="space-y-3">
                <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Send Invitation To</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <Input 
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="Email address"
                      className="flex-1"
                      data-testid="input-invite-email"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Confirm or edit the email address to send the invite to
                  </p>
                </div>
              </div>

              <Separator />

              {/* Custom Approval Message */}
              <div className="space-y-3">
                <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Custom Welcome Message</h4>
                <div className="space-y-2">
                  <Label htmlFor="approval-message" className="text-sm text-muted-foreground">
                    Personalise the message sent to the trader
                  </Label>
                  <Textarea
                    id="approval-message"
                    value={customApprovalMessage}
                    onChange={(e) => setCustomApprovalMessage(e.target.value)}
                    placeholder="Write a custom welcome message..."
                    className="min-h-[160px] text-sm"
                    data-testid="textarea-approval-message"
                  />
                  <p className="text-xs text-muted-foreground">
                    This message will be sent to the trader as a welcome notification
                  </p>
                </div>
              </div>
            </div>
          )}
          
          <DialogFooter className="gap-2 sm:gap-0">
            <Button 
              variant="outline" 
              onClick={() => {
                setInviteDialogOpen(false);
                setApprovedApplication(null);
                setApprovedTraderId(null);
                setCustomApprovalMessage('');
                toast({ title: "Profile Created", description: "Trader profile created. You can send the invite later from the Approved tab." });
              }}
              data-testid="button-skip-invite"
            >
              Skip for Now
            </Button>
            <Button 
              onClick={() => {
                if (approvedTraderId) {
                  resendInviteMutation.mutate(approvedTraderId);
                  if (customApprovalMessage.trim() && approvedApplication) {
                    sendApprovalMessageMutation.mutate({
                      traderId: approvedTraderId,
                      subject: `Welcome to Real Food Markets, ${approvedApplication.contactName}!`,
                      content: customApprovalMessage,
                    });
                  }
                }
                setInviteDialogOpen(false);
                setApprovedApplication(null);
                setApprovedTraderId(null);
                setCustomApprovalMessage('');
              }}
              data-testid="button-send-invite"
            >
              <Send className="h-4 w-4 mr-1" />
              Send Invite & Message
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <TraderTaggingDialog
        open={taggingDialogOpen}
        onOpenChange={(open) => {
          setTaggingDialogOpen(open);
          if (!open) setTaggingApplication(null);
        }}
        traderName={taggingApplication?.companyName || ''}
        actionLabel={taggingAction === 'approve' ? 'Approve & Tag' : 'Save to Repository & Tag'}
        onConfirm={handleTaggingConfirm}
        isPending={approveMutation.isPending || saveToRepositoryMutation.isPending}
        initialPrimaryTag={taggingApplication?.primaryTag}
        initialSubTags={taggingApplication?.subTags}
        initialMarketCategoryIds={taggingApplication?.marketCategoryIds}
      />
    </OrganiserLayout>
  );
}
