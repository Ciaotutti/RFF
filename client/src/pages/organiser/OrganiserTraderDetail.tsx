import OrganiserLayout from "@/components/OrganiserLayout";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { useState, useEffect, useRef } from "react";
import { 
  ArrowLeft, 
  Mail, 
  Phone, 
  FileText, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Download,
  ExternalLink,
  Users,
  Loader2,
  Calendar,
  MapPin,
  Send,
  Plus,
  MessageSquare,
  Globe,
  Instagram,
  Facebook,
  UtensilsCrossed,
  Zap,
  Droplets,
  Flame,
  Truck,
  Ruler,
  Star,
  User,
  UserCheck,
  Shield,
  MessageSquarePlus,
  Clock,
  Trash2,
  Flag,
  ThumbsUp,
  Info,
  Tag,
  Pencil,
  Save,
  X,
  Check,
  Upload,
  Camera,
  Image,
  Eye,
  Filter
} from "lucide-react";
import { Link, useRoute } from "wouter";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { Trader, MarketCategory, TraderCategoryAccess, ComplianceDocument, TraderNote, ConversationThread, ConversationMessage, ScorecardFeedback, ScorecardNote, Market, TraderIssuePhoto } from "@shared/schema";
import { PRIMARY_TAGS, PRIMARY_TAG_LABELS, SUB_CATEGORIES_BY_PRIMARY, type PrimaryTag, type TraderSubTags } from "@shared/tagConstants";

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

const DOCUMENT_TYPES = [
  'insurance',
  'food_hygiene_certificate',
  'haccp',
  'risk_assessment',
  'fire_risk_assessment',
  'food_business_registration',
  'food_hygiene_rating',
  'gas_safety_certificate',
  'pat_certificate'
] as const;

function ScorecardStarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          className="focus:outline-none"
        >
          <Star
            className={`h-6 w-6 transition-colors ${
              star <= value ? "fill-amber-400 text-amber-400" : "text-slate-300 hover:text-amber-300"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

function ScorecardDisplayStars({ rating }: { rating: number }) {
  if (rating === 0) return <span className="text-sm text-slate-400">Not rated</span>;
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-4 w-4 ${
            star <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-slate-200"
          }`}
        />
      ))}
    </div>
  );
}

function getScorecardNoteTypeIcon(type: string) {
  switch (type) {
    case "positive": return <ThumbsUp className="h-4 w-4 text-emerald-600" />;
    case "warning": return <AlertTriangle className="h-4 w-4 text-amber-600" />;
    case "complaint": return <Flag className="h-4 w-4 text-red-600" />;
    default: return <Info className="h-4 w-4 text-blue-600" />;
  }
}

function getScorecardNoteTypeBadge(type: string) {
  switch (type) {
    case "positive": return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Positive</Badge>;
    case "warning": return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">Warning</Badge>;
    case "complaint": return <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Complaint</Badge>;
    default: return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">General</Badge>;
  }
}

function getScorecardScoreColor(score: number): string {
  if (score >= 4) return "text-emerald-600";
  if (score >= 3) return "text-amber-600";
  if (score >= 1) return "text-red-600";
  return "text-slate-400";
}

export default function OrganiserTraderDetail() {
  const [match, params] = useRoute("/organiser/traders/:id");
  const { toast } = useToast();
  const { user } = useAuth();
  const [trader, setTrader] = useState<Trader | null>(null);
  const [categories, setCategories] = useState<MarketCategory[]>([]);
  const [categoryAccess, setCategoryAccess] = useState<TraderCategoryAccess[]>([]);
  const [marketsAttended, setMarketsAttended] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [togglingCategory, setTogglingCategory] = useState<string | null>(null);
  const [editingMarketTags, setEditingMarketTags] = useState<string | null>(null);
  const [editMarketPrimaryTag, setEditMarketPrimaryTag] = useState<PrimaryTag | "">("");
  const [editMarketSubTags, setEditMarketSubTags] = useState<TraderSubTags>({});
  const [savingMarketTags, setSavingMarketTags] = useState(false);
  
  const [messageDialogOpen, setMessageDialogOpen] = useState(false);
  const [messageSubject, setMessageSubject] = useState("");
  const [messageContent, setMessageContent] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const validTabs = ["profile", "notes", "documents", "bookings", "scorecard", "issue-log", "market-access", "calendar"];
  const urlTab = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('tab') : null;
  const [activeDetailTab, setActiveDetailTab] = useState(urlTab && validTabs.includes(urlTab) ? urlTab : "profile");
  const [leftSection, setLeftSection] = useState(urlTab && validTabs.includes(urlTab) ? urlTab : "profile");
  const [rightSection, setRightSection] = useState("documents");
  const [conversationThreads, setConversationThreads] = useState<ConversationThread[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [threadMessages, setThreadMessages] = useState<ConversationMessage[]>([]);
  const [loadingThreads, setLoadingThreads] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [replyContent, setReplyContent] = useState("");
  const [isNewThread, setIsNewThread] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [noteContent, setNoteContent] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [traderNotes, setTraderNotes] = useState<TraderNote[]>([]);
  
  const [complianceDocuments, setComplianceDocuments] = useState<ComplianceDocument[]>([]);
  const [reviewingDocId, setReviewingDocId] = useState<string | null>(null);
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [reviewStatus, setReviewStatus] = useState<'approved' | 'rejected'>('approved');
  const [reviewNotes, setReviewNotes] = useState("");
  const [selectedDocForReview, setSelectedDocForReview] = useState<ComplianceDocument | null>(null);
  
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [uploadDocType, setUploadDocType] = useState<string>("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadExpiryDate, setUploadExpiryDate] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isReplacing, setIsReplacing] = useState(false);
  const uploadFileInputRef = useRef<HTMLInputElement>(null);
  
  const [bookingSummaryDialogOpen, setBookingSummaryDialogOpen] = useState(false);
  const [summaryStartDate, setSummaryStartDate] = useState('');
  const [summaryEndDate, setSummaryEndDate] = useState('');
  const [summaryPreview, setSummaryPreview] = useState<{ bookings: any[]; totalBookings: number } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [sendingSummary, setSendingSummary] = useState(false);
  
  const [scorecardSummary, setScorecardSummary] = useState<{
    attendance: { total: number; onTime: number; late: number; noShow: number; rate: number; punctualityRate: number };
    compliance: { total: number; approved: number; expired: number; rate: number };
    feedback: { count: number; avgAttitude: number; avgPresentation: number; avgRules: number; avgOverallQuality: number; avgProduce: number };
    overallScore: number;
  } | null>(null);
  const [scorecardFeedbackList, setScorecardFeedbackList] = useState<ScorecardFeedback[]>([]);
  const [scorecardNotes, setScorecardNotes] = useState<ScorecardNote[]>([]);
  const [scorecardMarkets, setScorecardMarkets] = useState<Market[]>([]);
  const [showScorecardFeedbackDialog, setShowScorecardFeedbackDialog] = useState(false);
  const [showScorecardNoteDialog, setShowScorecardNoteDialog] = useState(false);
  const [scorecardFeedbackData, setScorecardFeedbackData] = useState({
    attitudeRating: 0,
    presentationRating: 0,
    rulesRating: 0,
    overallQualityRating: 0,
    produceRating: 0,
    comment: "",
  });
  const [scorecardNoteData, setScorecardNoteData] = useState({
    noteType: "general",
    content: "",
  });
  const [submittingScorecardFeedback, setSubmittingScorecardFeedback] = useState(false);
  const [submittingScorecardNote, setSubmittingScorecardNote] = useState(false);
  const [deletingScorecardNote, setDeletingScorecardNote] = useState<string | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileEditForm, setProfileEditForm] = useState<Record<string, any>>({});
  
  type IssueLogEntry = {
    id: string;
    type: string;
    category: string;
    content: string;
    severity?: string;
    authorName: string;
    createdAt: string;
    photos: TraderIssuePhoto[];
    resolved?: boolean;
    marketId?: string;
  };
  const [issueLogEntries, setIssueLogEntries] = useState<IssueLogEntry[]>([]);
  const [issueLogLoading, setIssueLogLoading] = useState(false);
  const [issueLogFilter, setIssueLogFilter] = useState<string>("all");
  const [issuePhotoDialogOpen, setIssuePhotoDialogOpen] = useState(false);
  const [issuePhotoFiles, setIssuePhotoFiles] = useState<File[]>([]);
  const [issuePhotoCaptions, setIssuePhotoCaptions] = useState<string[]>([]);
  const [issuePhotoNoteId, setIssuePhotoNoteId] = useState<string>("");
  const [issuePhotoScorecardNoteId, setIssuePhotoScorecardNoteId] = useState<string>("");
  const [uploadingIssuePhotos, setUploadingIssuePhotos] = useState(false);
  const [fullSizePhoto, setFullSizePhoto] = useState<string | null>(null);
  const [deletingPhotoId, setDeletingPhotoId] = useState<string | null>(null);
  const issuePhotoInputRef = useRef<HTMLInputElement>(null);

  const [calendarMonth, setCalendarMonth] = useState(new Date().getMonth());
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());
  const [calendarInvitations, setCalendarInvitations] = useState<any[]>([]);
  const [calendarAvailable, setCalendarAvailable] = useState<Market[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarSelectedDate, setCalendarSelectedDate] = useState<string | null>(null);
  
  const traderId = params?.id;

  useEffect(() => {
    if (traderId) {
      fetchData();
    }
  }, [traderId]);

  const fetchData = async () => {
    try {
      const [traderRes, categoriesRes, accessRes, checkInsRes, documentsRes, notesRes, scorecardSummaryRes, scorecardFeedbackRes, scorecardNotesRes, marketsRes] = await Promise.all([
        fetch(`/api/traders/${traderId}`),
        fetch('/api/market-categories'),
        fetch(`/api/category-access/trader/${traderId}`),
        fetch(`/api/traders/${traderId}/check-ins`),
        fetch(`/api/documents/trader/${traderId}`),
        fetch(`/api/traders/${traderId}/notes`),
        fetch(`/api/scorecard-summary/trader/${traderId}`),
        fetch(`/api/scorecard-feedback/trader/${traderId}`),
        fetch(`/api/scorecard-notes/trader/${traderId}`),
        fetch('/api/markets')
      ]);
      
      if (traderRes.ok) {
        const traderData = await traderRes.json();
        setTrader(traderData);
      }
      if (categoriesRes.ok) {
        const categoriesData = await categoriesRes.json();
        setCategories(categoriesData);
      }
      if (accessRes.ok) {
        const accessData = await accessRes.json();
        setCategoryAccess(accessData);
      }
      if (checkInsRes.ok) {
        const checkInsData = await checkInsRes.json();
        const attendedCategoryIds = new Set(
          checkInsData
            .filter((c: { status: string; categoryId?: string | null; marketId: string }) => c.status === 'checked-in')
            .map((c: { categoryId?: string | null; marketId: string }) => c.categoryId || c.marketId)
        );
        setMarketsAttended(attendedCategoryIds.size);
      }
      if (documentsRes.ok) {
        const documentsData = await documentsRes.json();
        setComplianceDocuments(documentsData);
      }
      if (notesRes.ok) {
        const notesData = await notesRes.json();
        setTraderNotes(notesData);
      }
      if (scorecardSummaryRes.ok) {
        setScorecardSummary(await scorecardSummaryRes.json());
      }
      if (scorecardFeedbackRes.ok) {
        setScorecardFeedbackList(await scorecardFeedbackRes.json());
      }
      if (scorecardNotesRes.ok) {
        setScorecardNotes(await scorecardNotesRes.json());
      }
      if (marketsRes.ok) {
        setScorecardMarkets(await marketsRes.json());
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchScorecardData = async () => {
    if (!traderId) return;
    try {
      const [summaryRes, feedbackRes, notesRes, marketsRes] = await Promise.all([
        fetch(`/api/scorecard-summary/trader/${traderId}`),
        fetch(`/api/scorecard-feedback/trader/${traderId}`),
        fetch(`/api/scorecard-notes/trader/${traderId}`),
        fetch('/api/markets')
      ]);
      if (summaryRes.ok) setScorecardSummary(await summaryRes.json());
      if (feedbackRes.ok) setScorecardFeedbackList(await feedbackRes.json());
      if (notesRes.ok) setScorecardNotes(await notesRes.json());
      if (marketsRes.ok) setScorecardMarkets(await marketsRes.json());
    } catch (error) {
      console.error('Failed to fetch scorecard data:', error);
    }
  };

  const startEditingProfile = () => {
    if (!trader) return;
    let parsedSubTags: Record<string, string[]> = {};
    if (trader.subTags) {
      try { parsedSubTags = JSON.parse(trader.subTags); } catch {}
    }
    setProfileEditForm({
      businessName: trader.businessName || '',
      description: trader.description || '',
      logoUrl: trader.logoUrl || '',
      primaryTag: trader.primaryTag || '',
      subTagsObj: parsedSubTags,
      contactName: trader.contactName || '',
      email: trader.email || '',
      phone: trader.phone || '',
      contactNames: trader.contactNames || [],
      emails: trader.emails || [],
      phones: trader.phones || [],
      websiteUrl: trader.websiteUrl || '',
      instagram: trader.instagram || '',
      facebook: trader.facebook || '',
      foodSpecialization: trader.foodSpecialization || '',
      dietaryOptions: trader.dietaryOptions || [],
      stallSize: trader.stallSize || '',
      powerRequirements: trader.powerRequirements || '',
      waterRequired: trader.waterRequired || false,
      gasUsage: trader.gasUsage || false,
      vehicleDimensions: trader.vehicleDimensions || '',
      experience: trader.experience || '',
      tradingDates: trader.tradingDates || '',
      qualityStandards: trader.qualityStandards || [],
      category: trader.category || '',
      notes: trader.notes || '',
    });
    setIsEditingProfile(true);
  };

  const saveProfileEdit = async () => {
    if (!trader) return;
    if (!profileEditForm.businessName?.trim() || !profileEditForm.contactName?.trim() || !profileEditForm.email?.trim()) {
      toast({ title: "Validation Error", description: "Business name, contact name, and email are required.", variant: "destructive" });
      return;
    }
    setSavingProfile(true);
    try {
      const { subTagsObj, ...rest } = profileEditForm;
      const payload = {
        ...rest,
        subTags: Object.keys(subTagsObj || {}).length > 0 ? JSON.stringify(subTagsObj) : null,
        primaryTag: profileEditForm.primaryTag || null,
        logoUrl: profileEditForm.logoUrl?.trim() || null,
      };
      const res = await fetch(`/api/traders/${trader.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const updatedTrader = await res.json();
        setTrader(updatedTrader);
        setIsEditingProfile(false);
        toast({ title: "Profile Updated", description: "Trader profile has been saved." });
      } else {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save');
      }
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to save profile", variant: "destructive" });
    } finally {
      setSavingProfile(false);
    }
  };

  const getScorecardMarketName = (marketId: string | null) => {
    if (!marketId) return "General";
    const market = scorecardMarkets.find(m => m.id === marketId);
    return market ? market.name : "Unknown Market";
  };

  const handleSubmitScorecardFeedback = async () => {
    const hasRating = scorecardFeedbackData.attitudeRating > 0 || scorecardFeedbackData.presentationRating > 0 || scorecardFeedbackData.rulesRating > 0 || scorecardFeedbackData.overallQualityRating > 0 || scorecardFeedbackData.produceRating > 0;
    if (!hasRating && !scorecardFeedbackData.comment.trim()) {
      toast({ title: "Error", description: "Please provide at least one rating or comment", variant: "destructive" });
      return;
    }
    setSubmittingScorecardFeedback(true);
    try {
      const res = await fetch("/api/scorecard-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          traderId,
          submittedBy: "Organiser",
          submitterRole: "organiser",
          attitudeRating: scorecardFeedbackData.attitudeRating || undefined,
          presentationRating: scorecardFeedbackData.presentationRating || undefined,
          rulesRating: scorecardFeedbackData.rulesRating || undefined,
          overallQualityRating: scorecardFeedbackData.overallQualityRating || undefined,
          produceRating: scorecardFeedbackData.produceRating || undefined,
          comment: scorecardFeedbackData.comment.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed to submit feedback");
      toast({ title: "Feedback Submitted", description: "Your rating has been recorded" });
      setShowScorecardFeedbackDialog(false);
      setScorecardFeedbackData({ attitudeRating: 0, presentationRating: 0, rulesRating: 0, overallQualityRating: 0, produceRating: 0, comment: "" });
      fetchScorecardData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to submit feedback", variant: "destructive" });
    } finally {
      setSubmittingScorecardFeedback(false);
    }
  };

  const handleSubmitScorecardNote = async () => {
    if (!scorecardNoteData.content.trim()) {
      toast({ title: "Error", description: "Please enter a note", variant: "destructive" });
      return;
    }
    setSubmittingScorecardNote(true);
    try {
      const res = await fetch("/api/scorecard-notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          traderId,
          authorName: user?.name || "Organiser",
          noteType: scorecardNoteData.noteType,
          content: scorecardNoteData.content.trim(),
        }),
      });
      if (!res.ok) throw new Error("Failed to add note");
      toast({ title: "Note Added", description: "Your note has been saved to the scorecard" });
      setShowScorecardNoteDialog(false);
      setScorecardNoteData({ noteType: "general", content: "" });
      fetchScorecardData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to add note", variant: "destructive" });
    } finally {
      setSubmittingScorecardNote(false);
    }
  };

  const handleDeleteScorecardNote = async (noteId: string) => {
    setDeletingScorecardNote(noteId);
    try {
      const res = await fetch(`/api/scorecard-notes/${noteId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete note");
      toast({ title: "Note Deleted" });
      fetchScorecardData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete note", variant: "destructive" });
    } finally {
      setDeletingScorecardNote(null);
    }
  };

  const fetchCalendarData = async () => {
    if (!traderId) return;
    setCalendarLoading(true);
    try {
      const [invRes, availRes] = await Promise.all([
        fetch(`/api/markets/trader/${traderId}/relevant`),
        fetch(`/api/markets/trader/${traderId}/available`)
      ]);
      if (invRes.ok) setCalendarInvitations(await invRes.json());
      if (availRes.ok) setCalendarAvailable(await availRes.json());
    } catch (error) {
      console.error("Error fetching calendar data:", error);
    } finally {
      setCalendarLoading(false);
    }
  };

  useEffect(() => {
    if ((activeDetailTab === 'calendar' || leftSection === 'calendar' || rightSection === 'calendar') && traderId) {
      fetchCalendarData();
    }
  }, [activeDetailTab, leftSection, rightSection, traderId]);

  const fetchIssueLog = async () => {
    if (!traderId) return;
    setIssueLogLoading(true);
    try {
      const filterParam = issueLogFilter !== 'all' ? `?type=${issueLogFilter}` : '';
      const res = await fetch(`/api/traders/${traderId}/issue-log${filterParam}`);
      if (res.ok) {
        setIssueLogEntries(await res.json());
      }
    } catch (error) {
      console.error('Failed to fetch issue log:', error);
    } finally {
      setIssueLogLoading(false);
    }
  };

  useEffect(() => {
    if ((activeDetailTab === 'issue-log' || leftSection === 'issue-log' || rightSection === 'issue-log') && traderId) {
      fetchIssueLog();
    }
  }, [activeDetailTab, leftSection, rightSection, traderId, issueLogFilter]);

  const handleUploadIssuePhotos = async () => {
    if (!traderId || issuePhotoFiles.length === 0) return;
    if (issuePhotoFiles.length > 3) {
      toast({ variant: "destructive", title: "Too many photos", description: "You can upload a maximum of 3 photos per request." });
      return;
    }
    setUploadingIssuePhotos(true);
    try {
      const formData = new FormData();
      issuePhotoFiles.forEach(file => formData.append('photos', file));
      if (issuePhotoNoteId) formData.append('traderNoteId', issuePhotoNoteId);
      if (issuePhotoScorecardNoteId) formData.append('scorecardNoteId', issuePhotoScorecardNoteId);
      if (issuePhotoCaptions.some(c => c.trim())) {
        formData.append('captions', JSON.stringify(issuePhotoCaptions));
      }
      const res = await fetch(`/api/traders/${traderId}/issue-photos`, {
        method: 'POST',
        body: formData,
      });
      if (res.ok) {
        toast({ title: "Photos Uploaded", description: `${issuePhotoFiles.length} photo(s) attached successfully.` });
        setIssuePhotoDialogOpen(false);
        setIssuePhotoFiles([]);
        setIssuePhotoCaptions([]);
        setIssuePhotoNoteId("");
        setIssuePhotoScorecardNoteId("");
        fetchIssueLog();
      } else {
        throw new Error('Failed to upload photos');
      }
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to upload photos." });
    } finally {
      setUploadingIssuePhotos(false);
    }
  };

  const handleDeleteIssuePhoto = async (photoId: string) => {
    if (!window.confirm('Are you sure you want to delete this photo? This cannot be undone.')) return;
    setDeletingPhotoId(photoId);
    try {
      const res = await fetch(`/api/traders/issue-photos/${photoId}`, { method: 'DELETE' });
      if (res.ok) {
        toast({ title: "Photo Deleted" });
        fetchIssueLog();
      } else {
        throw new Error('Failed to delete');
      }
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to delete photo." });
    } finally {
      setDeletingPhotoId(null);
    }
  };

  const getIssueTypeLabel = (type: string, category: string) => {
    if (type === 'note') return 'Internal Note';
    if (type === 'photo') return 'Photo Evidence';
    if (type === 'scorecard_note') {
      switch (category) {
        case 'warning': return 'Warning';
        case 'complaint': return 'Complaint';
        case 'positive': return 'Positive';
        default: return 'Scorecard Note';
      }
    }
    if (type === 'incident') {
      return category.charAt(0).toUpperCase() + category.slice(1) + ' Incident';
    }
    return type;
  };

  const getIssueTypeBadgeColor = (type: string, category: string) => {
    if (type === 'incident') return 'bg-red-100 text-red-700';
    if (type === 'photo') return 'bg-violet-100 text-violet-700';
    if (type === 'scorecard_note') {
      switch (category) {
        case 'warning': return 'bg-amber-100 text-amber-700';
        case 'complaint': return 'bg-red-100 text-red-700';
        case 'positive': return 'bg-emerald-100 text-emerald-700';
        default: return 'bg-blue-100 text-blue-700';
      }
    }
    return 'bg-slate-100 text-slate-700';
  };

  const getSeverityBadge = (severity?: string) => {
    if (!severity) return null;
    const colors: Record<string, string> = {
      critical: 'bg-red-600 text-white',
      high: 'bg-orange-100 text-orange-700',
      medium: 'bg-yellow-100 text-yellow-700',
      low: 'bg-green-100 text-green-700',
    };
    return <Badge className={`text-[10px] ${colors[severity] || 'bg-slate-100 text-slate-700'}`}>{severity.toUpperCase()}</Badge>;
  };

  const isCategoryAssigned = (categoryId: string) => {
    return categoryAccess.some(access => access.categoryId === categoryId);
  };

  const toggleCategoryAccess = async (category: MarketCategory) => {
    if (!traderId) return;
    
    setTogglingCategory(category.id);
    const isCurrentlyAssigned = isCategoryAssigned(category.id);
    
    try {
      if (isCurrentlyAssigned) {
        const res = await fetch(`/api/category-access/trader/${traderId}/category/${category.id}`, {
          method: 'DELETE'
        });
        if (res.ok) {
          setCategoryAccess(prev => prev.filter(access => access.categoryId !== category.id));
          toast({
            title: "Market Access Removed",
            description: `${trader?.businessName} can no longer request spots at ${category.name}.`,
          });
        } else {
          const error = await res.json();
          console.error('Failed to remove access:', error);
          throw new Error(error.error || 'Failed to remove access');
        }
      } else {
        const res = await fetch('/api/category-access', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            traderId: traderId,
            categoryId: category.id
          })
        });
        if (res.ok) {
          const newAccess = await res.json();
          setCategoryAccess(prev => [...prev, newAccess]);
          toast({
            title: "Market Access Granted",
            description: `${trader?.businessName} can now request spots at ${category.name} events.`,
          });
        } else {
          const error = await res.json();
          console.error('Failed to grant access:', error);
          throw new Error(error.error || 'Failed to grant access');
        }
      }
    } catch (error) {
      console.error('Failed to toggle category access:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update market access. Please try again.",
      });
    } finally {
      setTogglingCategory(null);
    }
  };

  const startEditingMarketTags = (categoryId: string) => {
    const access = categoryAccess.find(a => a.categoryId === categoryId);
    if (access?.primaryTag && PRIMARY_TAGS.includes(access.primaryTag as PrimaryTag)) {
      setEditMarketPrimaryTag(access.primaryTag as PrimaryTag);
    } else if (trader?.primaryTag && PRIMARY_TAGS.includes(trader.primaryTag as PrimaryTag)) {
      setEditMarketPrimaryTag(trader.primaryTag as PrimaryTag);
    } else {
      setEditMarketPrimaryTag("");
    }
    if (access?.subTags) {
      try {
        setEditMarketSubTags(JSON.parse(access.subTags));
      } catch {
        setEditMarketSubTags({});
      }
    } else if (trader?.subTags) {
      try {
        setEditMarketSubTags(JSON.parse(trader.subTags));
      } catch {
        setEditMarketSubTags({});
      }
    } else {
      setEditMarketSubTags({});
    }
    setEditingMarketTags(categoryId);
  };

  const saveMarketTags = async (categoryId: string) => {
    if (!traderId || !editMarketPrimaryTag) return;
    setSavingMarketTags(true);
    try {
      const res = await fetch(`/api/category-access/trader/${traderId}/category/${categoryId}/tags`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          primaryTag: editMarketPrimaryTag,
          subTags: JSON.stringify(editMarketSubTags),
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setCategoryAccess(prev => prev.map(a => a.categoryId === categoryId && a.traderId === traderId ? updated : a));
        toast({ title: "Tags Updated", description: "Per-market tags have been saved." });
        setEditingMarketTags(null);
      } else {
        throw new Error('Failed to save');
      }
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to save per-market tags." });
    } finally {
      setSavingMarketTags(false);
    }
  };

  const getAccessTagDisplay = (categoryId: string) => {
    const access = categoryAccess.find(a => a.categoryId === categoryId);
    if (access?.primaryTag) {
      return {
        primaryTag: access.primaryTag as PrimaryTag,
        subTags: access.subTags,
        isOverride: access.primaryTag !== trader?.primaryTag,
      };
    }
    if (trader?.primaryTag) {
      return {
        primaryTag: trader.primaryTag as PrimaryTag,
        subTags: trader.subTags,
        isOverride: false,
      };
    }
    return null;
  };

  const openReviewDialog = (doc: ComplianceDocument, status: 'approved' | 'rejected') => {
    setSelectedDocForReview(doc);
    setReviewStatus(status);
    setReviewNotes("");
    setReviewDialogOpen(true);
  };

  const handleReviewSubmit = async () => {
    if (!selectedDocForReview) return;
    
    setReviewingDocId(selectedDocForReview.id);
    try {
      const res = await fetch(`/api/documents/${selectedDocForReview.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: reviewStatus,
          reviewNotes: reviewNotes || null
        })
      });
      
      if (res.ok) {
        const updatedDoc = await res.json();
        setComplianceDocuments(prev => 
          prev.map(d => d.id === updatedDoc.id ? updatedDoc : d)
        );
        const docLabel = DOCUMENT_TYPE_LABELS[selectedDocForReview.documentType] || 
          selectedDocForReview.documentType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        toast({
          title: reviewStatus === 'approved' ? "Document Approved" : "Document Rejected",
          description: `${docLabel} has been ${reviewStatus}.`,
          variant: reviewStatus === 'rejected' ? 'destructive' : 'default'
        });
        setReviewDialogOpen(false);
      } else {
        const errorData = await res.json().catch(() => null);
        throw new Error(errorData?.error || 'Failed to review document');
      }
    } catch (error) {
      console.error('Failed to review document:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update document status. Please try again.",
      });
    } finally {
      setReviewingDocId(null);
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
    
    if (isReplacing) {
      const confirmed = window.confirm(
        `This will replace the existing ${DOCUMENT_TYPE_LABELS[uploadDocType] || uploadDocType.replace(/_/g, ' ')} document. Are you sure?`
      );
      if (!confirmed) return;
    }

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
        setComplianceDocuments(prev => {
          const existing = prev.findIndex(d => d.documentType === uploadDocType);
          if (existing >= 0) {
            return prev.map(d => d.documentType === uploadDocType ? uploadedDoc : d);
          }
          return [...prev, uploadedDoc];
        });
        toast({
          title: isReplacing ? "Document Replaced" : "Document Uploaded",
          description: `${DOCUMENT_TYPE_LABELS[uploadDocType] || uploadDocType.replace(/_/g, ' ')} has been uploaded and approved.`,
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

  const getDocumentByType = (docType: string): ComplianceDocument | null => {
    return complianceDocuments.find(d => d.documentType === docType) || null;
  };

  // Derive custom document types from uploaded documents that aren't in the preset list
  const customDocumentTypes = complianceDocuments
    .filter(doc => !DOCUMENT_TYPES.includes(doc.documentType as any))
    .map(doc => doc.documentType)
    .filter((type, index, self) => self.indexOf(type) === index);

  const allDocumentTypes = [...DOCUMENT_TYPES, ...customDocumentTypes];

  const getComplianceStats = () => {
    const total = allDocumentTypes.length;
    const approved = complianceDocuments.filter(d => d.status === 'approved').length;
    const pending = complianceDocuments.filter(d => d.status === 'pending').length;
    const rejected = complianceDocuments.filter(d => d.status === 'rejected').length;
    const missing = total - complianceDocuments.length;
    
    return { total, approved, pending, rejected, missing };
  };

  const stats = getComplianceStats();

  const fetchConversationThreads = async () => {
    if (!traderId) return;
    setLoadingThreads(true);
    try {
      const res = await fetch(`/api/conversations/trader/${traderId}`);
      if (res.ok) {
        const threads = await res.json();
        setConversationThreads(threads);
      }
    } catch (error) {
      console.error('Failed to fetch threads:', error);
    } finally {
      setLoadingThreads(false);
    }
  };

  const fetchThreadMessages = async (threadId: string) => {
    setLoadingMessages(true);
    try {
      const res = await fetch(`/api/conversations/${threadId}/messages`);
      if (res.ok) {
        const msgs = await res.json();
        setThreadMessages(msgs);
        await fetch(`/api/conversations/${threadId}/read`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ side: 'organiser' }),
        });
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    if (selectedThreadId) {
      fetchThreadMessages(selectedThreadId);
    } else {
      setThreadMessages([]);
    }
  }, [selectedThreadId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [threadMessages]);

  const openMessageDialog = () => {
    setMessageDialogOpen(true);
    setIsNewThread(false);
    setSelectedThreadId(null);
    setThreadMessages([]);
    setReplyContent("");
    setMessageSubject("");
    setMessageContent("");
    fetchConversationThreads();
  };

  const handleSendNewMessage = async () => {
    if (!traderId || !messageSubject.trim() || !messageContent.trim()) return;
    
    setSendingMessage(true);
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          traderId,
          subject: messageSubject,
          message: messageContent,
          senderType: 'organiser',
        })
      });
      
      if (res.ok) {
        const data = await res.json();
        toast({
          title: "Message Sent",
          description: `Your message has been sent to ${trader?.businessName}.`,
        });
        setIsNewThread(false);
        setMessageSubject("");
        setMessageContent("");
        await fetchConversationThreads();
        setSelectedThreadId(data.thread.id);
      } else {
        throw new Error('Failed to send message');
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to send message. Please try again.",
      });
    } finally {
      setSendingMessage(false);
    }
  };

  const handleSendReply = async () => {
    if (!selectedThreadId || !replyContent.trim()) return;
    
    setSendingMessage(true);
    try {
      const res = await fetch(`/api/conversations/${selectedThreadId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: replyContent,
          senderType: 'organiser',
        })
      });
      
      if (res.ok) {
        setReplyContent("");
        await fetchThreadMessages(selectedThreadId);
        await fetchConversationThreads();
      } else {
        throw new Error('Failed to send reply');
      }
    } catch (error) {
      console.error('Failed to send reply:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to send reply. Please try again.",
      });
    } finally {
      setSendingMessage(false);
    }
  };

  const handleSaveNote = async () => {
    if (!traderId || !noteContent.trim()) return;
    
    setSavingNote(true);
    try {
      const res = await fetch(`/api/traders/${traderId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          authorName: user?.name || 'Organiser',
          authorRole: user?.role || 'organiser',
          content: noteContent.trim()
        })
      });
      
      if (res.ok) {
        const newNote = await res.json();
        setTraderNotes(prev => [newNote, ...prev]);
        toast({
          title: "Note Added",
          description: "Your note has been saved.",
        });
        setNoteDialogOpen(false);
        setNoteContent("");
      } else {
        throw new Error('Failed to save note');
      }
    } catch (error) {
      console.error('Failed to save note:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save note. Please try again.",
      });
    } finally {
      setSavingNote(false);
    }
  };

  const handlePreviewBookingSummary = async () => {
    if (!traderId || !summaryStartDate || !summaryEndDate) return;
    setLoadingPreview(true);
    setSummaryPreview(null);
    try {
      const res = await fetch(`/api/booking-summary/preview/${traderId}?startDate=${summaryStartDate}&endDate=${summaryEndDate}`);
      if (res.ok) {
        const data = await res.json();
        setSummaryPreview(data);
      }
    } catch (error) {
      console.error('Failed to preview booking summary:', error);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSendBookingSummary = async () => {
    if (!traderId) return;
    setSendingSummary(true);
    try {
      const res = await fetch('/api/booking-summary/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          traderIds: [traderId],
          startDate: summaryStartDate,
          endDate: summaryEndDate,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const result = data.results?.[0];
        toast({
          title: "Booking Summary Sent",
          description: result?.bookingCount > 0
            ? `Summary with ${result.bookingCount} booking${result.bookingCount !== 1 ? 's' : ''} sent to ${trader?.businessName}.`
            : `No bookings found for the selected period. No message was sent.`,
        });
        setBookingSummaryDialogOpen(false);
        setSummaryPreview(null);
        setSummaryStartDate('');
        setSummaryEndDate('');
      } else {
        throw new Error('Failed to send booking summary');
      }
    } catch (error) {
      console.error('Failed to send booking summary:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to send booking summary. Please try again.",
      });
    } finally {
      setSendingSummary(false);
    }
  };

  if (isLoading) {
    return (
      <OrganiserLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </OrganiserLayout>
    );
  }

  if (!trader) {
    return (
      <OrganiserLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Trader not found.</p>
          <Link href="/organiser/traders">
            <Button variant="link">Return to Traders List</Button>
          </Link>
        </div>
      </OrganiserLayout>
    );
  }


  const sectionLabels: Record<string, string> = {
    "profile": "Trader Profile",
    "notes": `Notes${traderNotes.length > 0 ? ` (${traderNotes.length})` : ''}`,
    "documents": "Documents & Compliance",
    "bookings": "Booking History",
    "scorecard": "Scorecard",
    "issue-log": `Issue Log${issueLogEntries.length > 0 ? ` (${issueLogEntries.length})` : ''}`,
    "market-access": "Market Access",
    "calendar": "Calendar",
  };

  const renderSectionContent = (section: string) => {
    switch (section) {
      case "profile":
        return (
          <>
        {isEditingProfile ? (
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
                  <div key={cat.key} className="mt-3">
                    <Label className="text-xs text-muted-foreground">{cat.label}</Label>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {cat.options.map((option) => {
                        const isSelected = ((profileEditForm.subTagsObj || {})[cat.key] || []).includes(option);
                        return (
                          <Badge
                            key={option}
                            variant={isSelected ? "default" : "outline"}
                            className={`cursor-pointer transition-colors text-xs py-0.5 px-2 ${isSelected ? "bg-primary text-primary-foreground hover:bg-primary/90" : "hover:bg-muted"}`}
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
                            data-testid={`edit-profile-subtag-${cat.key}-${option.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`}
                          >
                            {isSelected && <Check className="h-2.5 w-2.5 mr-0.5" />}
                            {option}
                          </Badge>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <div className="mt-4">
                  <Label className="text-xs text-muted-foreground">Business Description</Label>
                  <Textarea value={profileEditForm.description || ''} onChange={(e) => setProfileEditForm({...profileEditForm, description: e.target.value})} className="min-h-[80px]" autoComplete="off" data-testid="input-edit-description" />
                </div>
              </div>

              <Separator />

              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Contact Information</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs px-2"
                    onClick={() => {
                      setProfileEditForm({
                        ...profileEditForm,
                        contactNames: [...(profileEditForm.contactNames || []), ''],
                        emails: [...(profileEditForm.emails || []), ''],
                        phones: [...(profileEditForm.phones || []), ''],
                      });
                    }}
                    data-testid="button-add-contact"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Add Contact
                  </Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Primary Contact *</Label>
                    <Input value={profileEditForm.contactName || ''} onChange={(e) => setProfileEditForm({...profileEditForm, contactName: e.target.value})} autoComplete="name" data-testid="input-edit-contact-name" />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Email *</Label>
                    <Input type="email" value={profileEditForm.email || ''} onChange={(e) => setProfileEditForm({...profileEditForm, email: e.target.value})} autoComplete="email" data-testid="input-edit-email" />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Phone</Label>
                    <Input value={profileEditForm.phone || ''} onChange={(e) => setProfileEditForm({...profileEditForm, phone: e.target.value})} autoComplete="tel" data-testid="input-edit-phone" />
                  </div>
                </div>

                {(profileEditForm.contactNames?.length > 0 || profileEditForm.emails?.length > 0 || profileEditForm.phones?.length > 0) && (
                  <div className="mt-4 pt-3 border-t space-y-3">
                    <p className="text-xs text-muted-foreground">Additional Contacts</p>
                    {Array.from({ length: Math.max(profileEditForm.contactNames?.length || 0, profileEditForm.emails?.length || 0, profileEditForm.phones?.length || 0) }, (_, i) => (
                      <div key={i} className="relative grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-4 pr-8">
                        <div>
                          <Label className="text-xs text-muted-foreground">Name</Label>
                          <Input value={profileEditForm.contactNames?.[i] || ''} onChange={(e) => {
                            const updated = [...(profileEditForm.contactNames || [])];
                            updated[i] = e.target.value;
                            setProfileEditForm({...profileEditForm, contactNames: updated});
                          }} autoComplete="name" data-testid={`input-edit-additional-name-${i}`} />
                        </div>
                        <div>
                          <Label className="text-xs text-muted-foreground">Email</Label>
                          <Input value={profileEditForm.emails?.[i] || ''} onChange={(e) => {
                            const updated = [...(profileEditForm.emails || [])];
                            updated[i] = e.target.value;
                            setProfileEditForm({...profileEditForm, emails: updated});
                          }} autoComplete="email" data-testid={`input-edit-additional-email-${i}`} />
                        </div>
                        <div>
                          <Label className="text-xs text-muted-foreground">Phone</Label>
                          <Input value={profileEditForm.phones?.[i] || ''} onChange={(e) => {
                            const updated = [...(profileEditForm.phones || [])];
                            updated[i] = e.target.value;
                            setProfileEditForm({...profileEditForm, phones: updated});
                          }} autoComplete="tel" data-testid={`input-edit-additional-phone-${i}`} />
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-0 top-5 h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => {
                            const names = [...(profileEditForm.contactNames || [])];
                            const emails = [...(profileEditForm.emails || [])];
                            const phones = [...(profileEditForm.phones || [])];
                            names.splice(i, 1);
                            emails.splice(i, 1);
                            phones.splice(i, 1);
                            setProfileEditForm({...profileEditForm, contactNames: names, emails, phones});
                          }}
                          data-testid={`button-remove-contact-${i}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Separator />

              <div>
                <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">Online Presence</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-4">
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
                <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">Food & Menu</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Food Specialization</Label>
                    <Input value={profileEditForm.foodSpecialization || ''} onChange={(e) => setProfileEditForm({...profileEditForm, foodSpecialization: e.target.value})} autoComplete="off" data-testid="input-edit-food-specialization" />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Dietary Options</Label>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {['vegan', 'vegetarian', 'gluten-free', 'halal', 'kosher', 'dairy-free', 'nut-free'].map(opt => (
                        <label key={opt} className="flex items-center gap-1.5 text-sm">
                          <Checkbox checked={(profileEditForm.dietaryOptions || []).includes(opt)} onCheckedChange={(checked) => {
                            const current = profileEditForm.dietaryOptions || [];
                            setProfileEditForm({...profileEditForm, dietaryOptions: checked ? [...current, opt] : current.filter((o: string) => o !== opt)});
                          }} />
                          <span className="capitalize">{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              <div>
                <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">Operational Requirements</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Stall Size</Label>
                    <Select value={profileEditForm.stallSize || ''} onValueChange={(v) => setProfileEditForm({...profileEditForm, stallSize: v})}>
                      <SelectTrigger data-testid="select-edit-stall-size">
                        <SelectValue placeholder="Select size" />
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
                        <SelectValue placeholder="Select power" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No power needed</SelectItem>
                        <SelectItem value="0-500w">0-500W</SelectItem>
                        <SelectItem value="500-1000w">500W-1kW</SelectItem>
                        <SelectItem value="1000-2000w">1kW-2kW</SelectItem>
                        <SelectItem value="2000w+">2kW+</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Vehicle Dimensions</Label>
                    <Input value={profileEditForm.vehicleDimensions || ''} onChange={(e) => setProfileEditForm({...profileEditForm, vehicleDimensions: e.target.value})} autoComplete="off" data-testid="input-edit-vehicle-dimensions" />
                  </div>
                </div>
                <div className="flex items-center gap-6 mt-4">
                  <label className="flex items-center gap-2 text-sm">
                    <Switch checked={profileEditForm.waterRequired || false} onCheckedChange={(c) => setProfileEditForm({...profileEditForm, waterRequired: c})} />
                    Water Required
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <Switch checked={profileEditForm.gasUsage || false} onCheckedChange={(c) => setProfileEditForm({...profileEditForm, gasUsage: c})} />
                    Gas Usage
                  </label>
                </div>
              </div>

              <Separator />

              <div>
                <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">Experience & Standards</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Experience</Label>
                    <Textarea value={profileEditForm.experience || ''} onChange={(e) => setProfileEditForm({...profileEditForm, experience: e.target.value})} className="min-h-[60px]" autoComplete="off" data-testid="input-edit-experience" />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Preferred Trading Dates</Label>
                    <Select value={profileEditForm.tradingDates || ''} onValueChange={(v) => setProfileEditForm({...profileEditForm, tradingDates: v})}>
                      <SelectTrigger data-testid="select-edit-trading-dates">
                        <SelectValue placeholder="Select preference" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="regular">Regular weekly trading</SelectItem>
                        <SelectItem value="one-off">One-off dates only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="mt-4">
                  <Label className="text-xs text-muted-foreground">Quality Standards</Label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {['Organic or Biodynamic', 'Free-range', 'RSPCA Freedom Food Certified', 'Sustainable/MSC Fish', 'Fair Trade Certified'].map(std => (
                      <label key={std} className="flex items-center gap-1.5 text-sm">
                        <Checkbox checked={(profileEditForm.qualityStandards || []).includes(std)} onCheckedChange={(checked) => {
                          const current = profileEditForm.qualityStandards || [];
                          setProfileEditForm({...profileEditForm, qualityStandards: checked ? [...current, std] : current.filter((s: string) => s !== std)});
                        }} />
                        {std}
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <Separator />

              <div>
                <Label className="text-xs text-muted-foreground">Trader Notes</Label>
                <Textarea value={profileEditForm.notes || ''} onChange={(e) => setProfileEditForm({...profileEditForm, notes: e.target.value})} className="min-h-[60px]" autoComplete="off" data-testid="input-edit-notes" />
              </div>

              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setIsEditingProfile(false)} data-testid="button-cancel-edit-profile">
                  <X className="h-4 w-4 mr-1" />
                  Cancel
                </Button>
                <Button onClick={saveProfileEdit} disabled={savingProfile} data-testid="button-save-edit-profile">
                  {savingProfile ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Save className="h-4 w-4 mr-1" />}
                  Save Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
        <>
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
                  data-testid="img-trader-logo"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div data-testid="text-business-name">
                <p className="text-xs text-muted-foreground mb-1">Business Name</p>
                <p className="text-sm font-medium">{trader.businessName}</p>
              </div>
              <div data-testid="text-category">
                <p className="text-xs text-muted-foreground mb-1">Category</p>
                <p className="text-sm font-medium">{trader.category}</p>
              </div>
            </div>

            {trader.primaryTag && (
              <div data-testid="text-trader-tags" className="space-y-2">
                <p className="text-xs text-muted-foreground mb-1">Default Tags</p>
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
                        <Badge key={tag} variant="secondary" className="text-xs" data-testid={`badge-sub-tag-${tag.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`}>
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

            {categoryAccess.some(a => a.primaryTag) && (
              <div data-testid="text-per-market-tags" className="space-y-2">
                <p className="text-xs text-muted-foreground mb-1">Per-Market Categories</p>
                <div className="space-y-1.5">
                  {categoryAccess.filter(a => a.primaryTag).map((access) => {
                    const cat = categories.find(c => c.id === access.categoryId);
                    if (!cat) return null;
                    return (
                      <div key={access.id} className="flex items-center gap-2 text-xs" data-testid={`per-market-tag-${access.categoryId}`}>
                        <span className="text-muted-foreground flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {cat.name}:
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] border",
                            access.primaryTag === 'produce' && "bg-green-50 text-green-800 border-green-300",
                            access.primaryTag === 'food' && "bg-amber-50 text-amber-800 border-amber-300",
                            access.primaryTag === 'crafts' && "bg-purple-50 text-purple-800 border-purple-300",
                          )}
                        >
                          {PRIMARY_TAG_LABELS[access.primaryTag as PrimaryTag] || access.primaryTag}
                        </Badge>
                        {access.subTags && (() => {
                          try {
                            const parsed: Record<string, string[]> = JSON.parse(access.subTags);
                            const allTags = Object.values(parsed).flat();
                            return allTags.slice(0, 3).map((tag) => (
                              <Badge key={tag} variant="secondary" className="text-[10px]">{tag}</Badge>
                            ));
                          } catch {
                            return null;
                          }
                        })()}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {trader.description && (
              <div data-testid="text-description">
                <p className="text-xs text-muted-foreground mb-1">Business Description</p>
                <p className="text-sm">{trader.description}</p>
              </div>
            )}

            <Separator />

            <div>
              <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">Contact Information</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-start gap-2" data-testid="text-contact-name">
                  <Users className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground">Primary Contact</p>
                    <p className="text-sm font-medium">{trader.contactName}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2" data-testid="text-email">
                  <Mail className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground">Email</p>
                    <a href={`mailto:${trader.email}`} className="text-sm font-medium text-primary hover:underline break-all">{trader.email}</a>
                  </div>
                </div>
                <div className="flex items-start gap-2" data-testid="text-phone">
                  <Phone className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground">Phone</p>
                    <p className="text-sm font-medium">{trader.phone || 'Not provided'}</p>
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
                        <div key={`contact-${i}`} className="flex flex-col gap-0.5 text-sm" data-testid={`text-additional-contact-${i}`}>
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
                        href={trader.websiteUrl.startsWith('http') ? trader.websiteUrl : `https://${trader.websiteUrl}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                        data-testid="link-website"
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
                        data-testid="link-instagram"
                      >
                        <Instagram className="h-4 w-4" />
                        {trader.instagram}
                      </a>
                    )}
                    {trader.facebook && (
                      <a 
                        href={trader.facebook.startsWith('http') ? trader.facebook : `https://facebook.com/${trader.facebook}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                        data-testid="link-facebook"
                      >
                        <Facebook className="h-4 w-4" />
                        {trader.facebook}
                      </a>
                    )}
                  </div>
                </div>
              </>
            )}

            {trader.markets && trader.markets.length > 0 && (
              <>
                <Separator />
                <div data-testid="text-markets">
                  <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">Registered Markets</p>
                  <div className="flex flex-wrap gap-1.5">
                    {trader.markets.map((market, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">{market}</Badge>
                    ))}
                  </div>
                </div>
              </>
            )}

            {trader.notes && (
              <>
                <Separator />
                <div data-testid="text-trader-notes">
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
              <div data-testid="text-food-specialization">
                <p className="text-xs text-muted-foreground mb-1">Food Specialization</p>
                <p className="text-sm font-medium">{trader.foodSpecialization || 'Not specified'}</p>
              </div>
              <div data-testid="text-dietary-options">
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
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-4">
              <div className="flex items-start gap-2" data-testid="text-stall-size">
                <Ruler className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Stall Size</p>
                  <p className="text-sm font-medium capitalize">{trader.stallSize || 'Not specified'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2" data-testid="text-power">
                <Zap className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Power</p>
                  <p className="text-sm font-medium">{trader.powerRequirements || 'Not specified'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2" data-testid="text-water">
                <Droplets className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Water Required</p>
                  <p className="text-sm font-medium">{trader.waterRequired ? 'Yes' : 'No'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2" data-testid="text-gas">
                <Flame className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Gas Usage</p>
                  <p className="text-sm font-medium">{trader.gasUsage ? 'Yes' : 'No'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2 col-span-2" data-testid="text-vehicle">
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
              <div data-testid="text-experience">
                <p className="text-xs text-muted-foreground mb-1">Experience</p>
                <p className="text-sm">{trader.experience || 'Not provided'}</p>
              </div>
              <div data-testid="text-trading-dates">
                <p className="text-xs text-muted-foreground mb-1">Preferred Trading Dates</p>
                <p className="text-sm">{trader.tradingDates || 'Not specified'}</p>
              </div>
            </div>
            <div data-testid="text-quality-standards">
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
        </>
        )}
          </>
        );
      case "notes":
        return (
          <>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Internal Notes</CardTitle>
              <CardDescription>Add and review notes about this trader. Only organisers and market managers can see these.</CardDescription>
            </div>
            <Button 
              variant="outline" 
              onClick={() => setNoteDialogOpen(true)}
              data-testid="button-add-note"
            >
              <Plus className="h-4 w-4 mr-2" /> Add Note
            </Button>
          </CardHeader>
          <CardContent>
            {traderNotes.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No notes added for this trader yet.</p>
                <p className="text-xs text-muted-foreground mt-1">Click "Add Note" to create the first one.</p>
              </div>
            ) : (
              <div className="space-y-4" data-testid="notes-timeline">
                {traderNotes.map((note) => (
                  <div key={note.id} className="border-l-2 border-primary/20 pl-4 py-2" data-testid={`note-${note.id}`}>
                    <div className="flex items-center gap-2 mb-1.5">
                      <Badge variant="secondary" className="text-xs px-2 py-0.5">
                        {note.authorRole === 'market_manager' ? 'Market Manager' : 'Organiser'}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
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
          </>
        );
      case "documents":
        return (
          <>
        <Card>
          <CardHeader>
            <CardTitle>Compliance Status</CardTitle>
            <CardDescription>Overview of document compliance</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold">{stats.total}</div>
                <div className="text-xs text-muted-foreground">Total Required</div>
              </div>
              <div className="text-center p-3 bg-emerald-50 rounded-lg">
                <div className="text-2xl font-bold text-emerald-600">{stats.approved}</div>
                <div className="text-xs text-emerald-600">Approved</div>
              </div>
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{stats.pending}</div>
                <div className="text-xs text-blue-600">Pending</div>
              </div>
              <div className="text-center p-3 bg-red-50 rounded-lg">
                <div className="text-2xl font-bold text-red-600">{stats.rejected}</div>
                <div className="text-xs text-red-600">Rejected</div>
              </div>
              <div className="text-center p-3 bg-amber-50 rounded-lg">
                <div className="text-2xl font-bold text-amber-600">{stats.missing}</div>
                <div className="text-xs text-amber-600">Missing</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Required Documents</CardTitle>
            <CardDescription>Review and approve or reject uploaded documents</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {allDocumentTypes.map((docType) => {
              const doc = getDocumentByType(docType);
              const isReviewing = reviewingDocId === doc?.id;

              const getDocExpiryStyle = (expiryDate: string | null | undefined) => {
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
              const expiryStyle = doc ? getDocExpiryStyle(doc.expiryDate) : null;

              return (
                <div 
                  key={docType}
                  className={`flex flex-col p-4 border rounded-lg gap-4 ${expiryStyle ? expiryStyle.bg : ''}`}
                  data-testid={`organiser-document-${docType}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-muted rounded-md mt-1">
                      <FileText className="h-5 w-5 text-foreground/70" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-medium">
                        {DOCUMENT_TYPE_LABELS[docType] || docType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                      </h4>
                        {doc ? (
                          doc.status !== 'expired' && (
                          <Badge 
                            variant="outline" 
                            className={
                              doc.status === 'approved' 
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-200' 
                                : doc.status === 'rejected'
                                ? 'bg-red-50 text-red-600 border-red-200'
                                : 'bg-blue-50 text-blue-600 border-blue-200'
                            }
                          >
                            {doc.status === 'approved' && <CheckCircle2 className="h-3 w-3 mr-1" />}
                            {doc.status === 'rejected' && <XCircle className="h-3 w-3 mr-1" />}
                            {doc.status === 'pending' && <AlertTriangle className="h-3 w-3 mr-1" />}
                            {doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
                          </Badge>
                          )
                        ) : (
                          <Badge variant="outline" className="bg-amber-50 text-amber-600 border-amber-200">
                            Not Uploaded
                          </Badge>
                        )}
                        {expiryStyle && (
                          <Badge variant="outline" className={`${expiryStyle.textClass} border-current`}>
                            <AlertTriangle className="h-3 w-3 mr-1" />
                            {expiryStyle.label}
                          </Badge>
                        )}
                      </div>
                      {doc && (
                        <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                          <p>File: {doc.fileName}</p>
                          {doc.expiryDate && <p className={expiryStyle ? expiryStyle.textClass : ''}>Expires: {doc.expiryDate}</p>}
                          {doc.reviewNotes && (
                            <p className={doc.status === 'rejected' ? 'text-red-600' : ''}>
                              Notes: {doc.reviewNotes}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {doc && doc.status === 'pending' && (
                      <>
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="text-emerald-600 hover:bg-emerald-50"
                          onClick={() => openReviewDialog(doc, 'approved')}
                          disabled={isReviewing}
                          data-testid={`approve-document-${docType}`}
                        >
                          <CheckCircle2 className="h-4 w-4 mr-1" />
                          Approve
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => openReviewDialog(doc, 'rejected')}
                          disabled={isReviewing}
                          data-testid={`reject-document-${docType}`}
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Reject
                        </Button>
                      </>
                    )}
                    {doc && doc.fileUrl && (
                      <>
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => window.open(doc.fileUrl, '_blank')}
                          data-testid={`view-document-${docType}`}
                        >
                          <ExternalLink className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => {
                            const link = document.createElement('a');
                            link.href = doc.fileUrl;
                            link.download = doc.fileName;
                            link.click();
                          }}
                          data-testid={`download-document-${docType}`}
                        >
                          <Download className="h-4 w-4 mr-1" />
                          Download
                        </Button>
                      </>
                    )}
                    <Button
                      size="sm"
                      variant={doc ? "ghost" : "outline"}
                      onClick={() => openUploadDialog(docType, !!doc)}
                      data-testid={`upload-document-${docType}`}
                    >
                      <Upload className="h-4 w-4 mr-1" />
                      {doc ? "Replace" : "Upload"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
          </>
        );
      case "bookings":
        return (
          <>
        <Card>
          <CardHeader>
            <CardTitle>Recent Bookings</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground text-center py-4">No booking history yet.</p>
          </CardContent>
        </Card>
          </>
        );
      case "scorecard":
        return (
          <>
        {scorecardSummary ? (
          <>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`text-3xl font-bold ${getScorecardScoreColor(scorecardSummary.overallScore)}`} data-testid="text-scorecard-overall-score">
                  {scorecardSummary.overallScore > 0 ? scorecardSummary.overallScore.toFixed(1) : "-"}
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-700">Overall Score</p>
                  <p className="text-xs text-slate-500">out of 5.0</p>
                </div>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Button
                  size="sm"
                  className="bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700"
                  onClick={() => setShowScorecardFeedbackDialog(true)}
                  data-testid="button-scorecard-add-feedback"
                >
                  <Star className="h-4 w-4 mr-2" />
                  Add Rating
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowScorecardNoteDialog(true)}
                  data-testid="button-scorecard-add-note"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Note
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-4">
              <Card className="border-0 shadow-lg shadow-slate-200/50 overflow-hidden">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-blue-600 shrink-0" />
                    <span className="truncate">Attendance</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {scorecardSummary.attendance.total > 0 ? (
                    <div className="space-y-3">
                      <div className="flex items-end gap-1 flex-wrap">
                        <p className={`text-2xl sm:text-3xl font-bold ${scorecardSummary.attendance.rate >= 80 ? "text-emerald-600" : scorecardSummary.attendance.rate >= 60 ? "text-amber-600" : "text-red-600"}`} data-testid="text-scorecard-attendance-rate">
                          {scorecardSummary.attendance.rate}%
                        </p>
                        <p className="text-xs sm:text-sm text-slate-500 pb-1">attendance rate</p>
                      </div>
                      <Progress value={scorecardSummary.attendance.rate} className="h-2" />
                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div>
                          <p className="font-semibold text-emerald-600" data-testid="text-scorecard-ontime">{scorecardSummary.attendance.onTime}</p>
                          <p className="text-slate-500">On Time</p>
                        </div>
                        <div>
                          <p className="font-semibold text-amber-600" data-testid="text-scorecard-late">{scorecardSummary.attendance.late}</p>
                          <p className="text-slate-500">Late</p>
                        </div>
                        <div>
                          <p className="font-semibold text-red-600" data-testid="text-scorecard-noshow">{scorecardSummary.attendance.noShow}</p>
                          <p className="text-slate-500">No Show</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400 py-4">No attendance data yet</p>
                  )}
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg shadow-slate-200/50 overflow-hidden">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Shield className="h-4 w-4 text-violet-600 shrink-0" />
                    <span className="truncate">Document Compliance</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {scorecardSummary.compliance.total > 0 ? (
                    <div className="space-y-3">
                      <div className="flex items-end gap-1 flex-wrap">
                        <p className={`text-2xl sm:text-3xl font-bold ${scorecardSummary.compliance.rate >= 80 ? "text-emerald-600" : scorecardSummary.compliance.rate >= 60 ? "text-amber-600" : "text-red-600"}`} data-testid="text-scorecard-compliance-rate">
                          {scorecardSummary.compliance.rate}%
                        </p>
                        <p className="text-xs sm:text-sm text-slate-500 pb-1">approved</p>
                      </div>
                      <Progress value={scorecardSummary.compliance.rate} className="h-2" />
                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div>
                          <p className="font-semibold text-emerald-600">{scorecardSummary.compliance.approved}</p>
                          <p className="text-slate-500">Approved</p>
                        </div>
                        <div>
                          <p className="font-semibold text-red-600">{scorecardSummary.compliance.expired}</p>
                          <p className="text-slate-500">Expired</p>
                        </div>
                        <div>
                          <p className="font-semibold text-slate-600">{scorecardSummary.compliance.total}</p>
                          <p className="text-slate-500">Total</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400 py-4">No documents uploaded</p>
                  )}
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg shadow-slate-200/50 overflow-hidden">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Star className="h-4 w-4 text-amber-500 shrink-0" />
                    <span className="truncate">Feedback Ratings</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {scorecardSummary.feedback.count > 0 ? (
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-slate-500">Attitude</span>
                          <ScorecardDisplayStars rating={scorecardSummary.feedback.avgAttitude} />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-slate-500">Presentation</span>
                          <ScorecardDisplayStars rating={scorecardSummary.feedback.avgPresentation} />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-slate-500">Market Rules</span>
                          <ScorecardDisplayStars rating={scorecardSummary.feedback.avgRules} />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-slate-500">Overall Quality</span>
                          <ScorecardDisplayStars rating={scorecardSummary.feedback.avgOverallQuality} />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-slate-500">Produce</span>
                          <ScorecardDisplayStars rating={scorecardSummary.feedback.avgProduce} />
                        </div>
                      </div>
                      <p className="text-xs text-slate-400">{scorecardSummary.feedback.count} review{scorecardSummary.feedback.count !== 1 ? 's' : ''} total</p>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400 py-4">No feedback yet</p>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-0 shadow-lg shadow-slate-200/50">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <MessageSquarePlus className="h-5 w-5 text-violet-600" />
                    Feedback History
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {scorecardFeedbackList.length === 0 ? (
                    <p className="text-sm text-slate-400 py-4">No feedback has been submitted yet</p>
                  ) : (
                    <div className="space-y-4">
                      {scorecardFeedbackList.map((fb) => (
                        <div key={fb.id} className="border rounded-lg p-3 space-y-2" data-testid={`scorecard-feedback-item-${fb.id}`}>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-xs">
                                {fb.submitterRole === "organiser" ? "Organiser" : "Market Manager"}
                              </Badge>
                              <span className="text-sm font-medium text-slate-700">{fb.submittedBy}</span>
                            </div>
                            <div className="flex items-center gap-1 text-xs text-slate-400">
                              <Clock className="h-3 w-3" />
                              {new Date(fb.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </div>
                          </div>
                          {fb.marketId && (
                            <p className="text-xs text-slate-500">Market: {getScorecardMarketName(fb.marketId)}</p>
                          )}
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            {fb.attitudeRating && (
                              <div>
                                <span className="text-slate-500">Attitude</span>
                                <div className="flex gap-0.5 mt-0.5">
                                  {[1,2,3,4,5].map(s => (
                                    <Star key={s} className={`h-3 w-3 ${s <= fb.attitudeRating! ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
                                  ))}
                                </div>
                              </div>
                            )}
                            {fb.presentationRating && (
                              <div>
                                <span className="text-slate-500">Presentation</span>
                                <div className="flex gap-0.5 mt-0.5">
                                  {[1,2,3,4,5].map(s => (
                                    <Star key={s} className={`h-3 w-3 ${s <= fb.presentationRating! ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
                                  ))}
                                </div>
                              </div>
                            )}
                            {fb.rulesRating && (
                              <div>
                                <span className="text-slate-500">Rules</span>
                                <div className="flex gap-0.5 mt-0.5">
                                  {[1,2,3,4,5].map(s => (
                                    <Star key={s} className={`h-3 w-3 ${s <= fb.rulesRating! ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
                                  ))}
                                </div>
                              </div>
                            )}
                            {fb.overallQualityRating && (
                              <div>
                                <span className="text-slate-500">Overall Quality</span>
                                <div className="flex gap-0.5 mt-0.5">
                                  {[1,2,3,4,5].map(s => (
                                    <Star key={s} className={`h-3 w-3 ${s <= fb.overallQualityRating! ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
                                  ))}
                                </div>
                              </div>
                            )}
                            {fb.produceRating && (
                              <div>
                                <span className="text-slate-500">Produce</span>
                                <div className="flex gap-0.5 mt-0.5">
                                  {[1,2,3,4,5].map(s => (
                                    <Star key={s} className={`h-3 w-3 ${s <= fb.produceRating! ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                          {fb.comment && (
                            <p className="text-sm text-slate-600 italic">"{fb.comment}"</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg shadow-slate-200/50">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Flag className="h-5 w-5 text-blue-600" />
                    Notes & Flags
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {scorecardNotes.length === 0 ? (
                    <p className="text-sm text-slate-400 py-4">No notes have been added yet</p>
                  ) : (
                    <div className="space-y-3">
                      {scorecardNotes.map((note) => (
                        <div key={note.id} className="border rounded-lg p-3 space-y-2" data-testid={`scorecard-note-item-${note.id}`}>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              {getScorecardNoteTypeIcon(note.noteType)}
                              {getScorecardNoteTypeBadge(note.noteType)}
                              <span className="text-sm text-slate-600">by {note.authorName}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-400">
                                {new Date(note.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </span>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 text-slate-400 hover:text-red-600"
                                onClick={() => handleDeleteScorecardNote(note.id)}
                                disabled={deletingScorecardNote === note.id}
                                data-testid={`button-scorecard-delete-note-${note.id}`}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                          <p className="text-sm text-slate-700">{note.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        ) : (
          <Card>
            <CardContent className="py-8">
              <p className="text-sm text-muted-foreground text-center">No scorecard data available yet.</p>
            </CardContent>
          </Card>
        )}
          </>
        );
      case "issue-log":
        return (
          <>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Camera className="h-5 w-5" />
                    Issue Log
                  </CardTitle>
                  <CardDescription>Chronological timeline of all notes, issues, and incidents with photo evidence.</CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIssuePhotoNoteId("");
                    setIssuePhotoScorecardNoteId("");
                    setIssuePhotoFiles([]);
                    setIssuePhotoCaptions([]);
                    setIssuePhotoDialogOpen(true);
                  }}
                  data-testid="button-upload-issue-photos"
                >
                  <Camera className="h-4 w-4 mr-2" /> Attach Photos
                </Button>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 mb-4">
                  <Filter className="h-4 w-4 text-muted-foreground" />
                  <Select value={issueLogFilter} onValueChange={setIssueLogFilter}>
                    <SelectTrigger className="w-[180px]" data-testid="select-issue-log-filter">
                      <SelectValue placeholder="Filter by type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Entries</SelectItem>
                      <SelectItem value="note">Internal Notes</SelectItem>
                      <SelectItem value="warning">Warnings</SelectItem>
                      <SelectItem value="complaint">Complaints</SelectItem>
                      <SelectItem value="positive">Positive</SelectItem>
                      <SelectItem value="scorecard_note">Scorecard Notes</SelectItem>
                      <SelectItem value="incident">Incidents</SelectItem>
                      <SelectItem value="safety">Safety</SelectItem>
                      <SelectItem value="equipment">Equipment</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {issueLogLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : issueLogEntries.length === 0 ? (
                  <div className="text-center py-8">
                    <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">No issue log entries found.</p>
                    <p className="text-xs text-muted-foreground mt-1">Notes, scorecard entries, and incidents with this trader will appear here.</p>
                  </div>
                ) : (
                  <div className="space-y-4" data-testid="issue-log-timeline">
                    {issueLogEntries.map((entry) => (
                      <div key={`${entry.type}-${entry.id}`} className="border-l-2 border-primary/20 pl-4 py-2" data-testid={`issue-log-entry-${entry.id}`}>
                        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                          <Badge className={`text-xs px-2 py-0.5 ${getIssueTypeBadgeColor(entry.type, entry.category)}`}>
                            {getIssueTypeLabel(entry.type, entry.category)}
                          </Badge>
                          {entry.severity && getSeverityBadge(entry.severity)}
                          {entry.resolved !== undefined && (
                            <Badge variant="outline" className={entry.resolved ? "bg-green-50 text-green-700 text-[10px]" : "bg-amber-50 text-amber-700 text-[10px]"}>
                              {entry.resolved ? "Resolved" : "Open"}
                            </Badge>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {entry.authorName} &middot; {new Date(entry.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-sm mb-2">{entry.content}</p>

                        {entry.photos.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {entry.photos.map((photo) => (
                              <div key={photo.id} className="relative group" data-testid={`issue-photo-${photo.id}`}>
                                <img
                                  src={photo.fileUrl}
                                  alt={photo.caption || photo.fileName}
                                  className="h-20 w-20 object-cover rounded-lg border cursor-pointer hover:opacity-80 transition-opacity"
                                  onClick={() => setFullSizePhoto(photo.fileUrl)}
                                  data-testid={`img-issue-photo-${photo.id}`}
                                />
                                <button
                                  onClick={() => handleDeleteIssuePhoto(photo.id)}
                                  className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                                  disabled={deletingPhotoId === photo.id}
                                  data-testid={`button-delete-photo-${photo.id}`}
                                >
                                  {deletingPhotoId === photo.id ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <X className="h-3 w-3" />
                                  )}
                                </button>
                                {photo.caption && (
                                  <p className="text-[10px] text-muted-foreground mt-0.5 max-w-[80px] truncate">{photo.caption}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {(entry.type === 'note' || entry.type === 'scorecard_note') && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="mt-1 h-7 text-xs text-muted-foreground"
                            onClick={() => {
                              if (entry.type === 'note') {
                                setIssuePhotoNoteId(entry.id);
                                setIssuePhotoScorecardNoteId("");
                              } else {
                                setIssuePhotoScorecardNoteId(entry.id);
                                setIssuePhotoNoteId("");
                              }
                              setIssuePhotoFiles([]);
                              setIssuePhotoCaptions([]);
                              setIssuePhotoDialogOpen(true);
                            }}
                            data-testid={`button-attach-photo-${entry.id}`}
                          >
                            <Camera className="h-3 w-3 mr-1" /> Attach Photo
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        );
      case "market-access":
        return (
          <>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Market Access
            </CardTitle>
            <CardDescription>
              Toggle venues on or off to control which events this trader can request spots for.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {categories.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No market venues configured yet.
              </p>
            ) : (
              <div className="space-y-3">
                {categories.map((category) => {
                  const isAssigned = isCategoryAssigned(category.id);
                  const isToggling = togglingCategory === category.id;
                  const tagDisplay = isAssigned ? getAccessTagDisplay(category.id) : null;
                  const isEditing = editingMarketTags === category.id;

                  return (
                    <div 
                      key={category.id} 
                      className={`rounded-lg border transition-colors ${
                        isAssigned ? 'bg-green-50 border-green-200' : 'bg-muted/30'
                      }`}
                      data-testid={`category-row-${category.id}`}
                    >
                      <div className="flex items-center justify-between p-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isAssigned ? 'bg-green-100' : 'bg-muted'
                          }`}>
                            <MapPin className={`h-4 w-4 ${isAssigned ? 'text-green-600' : 'text-muted-foreground'}`} />
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-medium text-sm truncate">{category.name}</h4>
                            {category.location && (
                              <p className="text-xs text-muted-foreground truncate">{category.location}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {isAssigned && tagDisplay && (
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[10px] border",
                                tagDisplay.primaryTag === 'produce' && "bg-green-50 text-green-800 border-green-300",
                                tagDisplay.primaryTag === 'food' && "bg-amber-50 text-amber-800 border-amber-300",
                                tagDisplay.primaryTag === 'crafts' && "bg-purple-50 text-purple-800 border-purple-300",
                              )}
                              data-testid={`badge-market-tag-${category.id}`}
                            >
                              {PRIMARY_TAG_LABELS[tagDisplay.primaryTag] || tagDisplay.primaryTag}
                              {tagDisplay.isOverride && <span className="ml-1 opacity-60">(override)</span>}
                            </Badge>
                          )}
                          {isAssigned && !isEditing && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2"
                              onClick={() => startEditingMarketTags(category.id)}
                              data-testid={`button-edit-market-tags-${category.id}`}
                            >
                              <Pencil className="h-3 w-3" />
                            </Button>
                          )}
                          <Switch
                            checked={isAssigned}
                            onCheckedChange={() => toggleCategoryAccess(category)}
                            disabled={isToggling}
                            data-testid={`toggle-category-${category.id}`}
                          />
                          {isToggling && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          )}
                        </div>
                      </div>
                      {isAssigned && isEditing && (
                        <div className="px-3 pb-3 border-t bg-white/50 space-y-3">
                          <div className="pt-2">
                            <Label className="text-xs font-medium mb-1 block">Category for {category.name}</Label>
                            <Select
                              value={editMarketPrimaryTag}
                              onValueChange={(val) => {
                                setEditMarketPrimaryTag(val as PrimaryTag);
                                if (val !== editMarketPrimaryTag) setEditMarketSubTags({});
                              }}
                              data-testid={`select-edit-market-tag-${category.id}`}
                            >
                              <SelectTrigger className="h-8 text-xs" data-testid={`select-edit-market-tag-trigger-${category.id}`}>
                                <SelectValue placeholder="Select category..." />
                              </SelectTrigger>
                              <SelectContent>
                                {PRIMARY_TAGS.map((tag) => (
                                  <SelectItem key={tag} value={tag}>{PRIMARY_TAG_LABELS[tag]}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          {editMarketPrimaryTag && SUB_CATEGORIES_BY_PRIMARY[editMarketPrimaryTag]?.map((cat) => (
                            <div key={cat.key}>
                              <Label className="text-xs font-medium mb-1 block">{cat.label}</Label>
                              <div className="flex flex-wrap gap-1">
                                {cat.options.map((option) => {
                                  const isSelected = (editMarketSubTags[cat.key] || []).includes(option);
                                  return (
                                    <Badge
                                      key={option}
                                      variant={isSelected ? "default" : "outline"}
                                      className={`cursor-pointer transition-colors text-[10px] py-0.5 px-1.5 ${
                                        isSelected
                                          ? "bg-primary text-primary-foreground hover:bg-primary/90"
                                          : "hover:bg-muted"
                                      }`}
                                      onClick={() => {
                                        setEditMarketSubTags(prev => {
                                          const current = prev[cat.key] || [];
                                          const exists = current.includes(option);
                                          return {
                                            ...prev,
                                            [cat.key]: exists
                                              ? current.filter(t => t !== option)
                                              : [...current, option],
                                          };
                                        });
                                      }}
                                      data-testid={`edit-market-subtag-${category.id}-${cat.key}-${option.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`}
                                    >
                                      {isSelected && <Check className="h-2.5 w-2.5 mr-0.5" />}
                                      {option}
                                    </Badge>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                          <div className="flex gap-2 pt-1">
                            <Button
                              size="sm"
                              className="h-7 text-xs"
                              onClick={() => saveMarketTags(category.id)}
                              disabled={!editMarketPrimaryTag || savingMarketTags}
                              data-testid={`button-save-market-tags-${category.id}`}
                            >
                              {savingMarketTags ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Save className="h-3 w-3 mr-1" />}
                              Save
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs"
                              onClick={() => setEditingMarketTags(null)}
                              data-testid={`button-cancel-market-tags-${category.id}`}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                      {isAssigned && !isEditing && tagDisplay?.subTags && (() => {
                        try {
                          const parsed: Record<string, string[]> = JSON.parse(tagDisplay.subTags!);
                          const allTags = Object.values(parsed).flat();
                          if (allTags.length === 0) return null;
                          return (
                            <div className="px-3 pb-2 flex flex-wrap gap-1">
                              {allTags.slice(0, 5).map((tag) => (
                                <Badge key={tag} variant="secondary" className="text-[10px]">{tag}</Badge>
                              ))}
                              {allTags.length > 5 && (
                                <Badge variant="secondary" className="text-[10px]">+{allTags.length - 5} more</Badge>
                              )}
                            </div>
                          );
                        } catch {
                          return null;
                        }
                      })()}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
          </>
        );
      case "calendar":
        return (
          <>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Market Calendar
            </CardTitle>
            <CardDescription>
              Overview of this trader's market schedule. Green = confirmed, Blue = available (has category access).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {calendarLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (calendarMonth === 0) {
                        setCalendarMonth(11);
                        setCalendarYear(calendarYear - 1);
                      } else {
                        setCalendarMonth(calendarMonth - 1);
                      }
                      setCalendarSelectedDate(null);
                    }}
                    data-testid="button-calendar-prev"
                  >
                    &larr; Prev
                  </Button>
                  <h3 className="text-lg font-semibold" data-testid="text-calendar-month">
                    {new Date(calendarYear, calendarMonth).toLocaleString('default', { month: 'long', year: 'numeric' })}
                  </h3>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (calendarMonth === 11) {
                        setCalendarMonth(0);
                        setCalendarYear(calendarYear + 1);
                      } else {
                        setCalendarMonth(calendarMonth + 1);
                      }
                      setCalendarSelectedDate(null);
                    }}
                    data-testid="button-calendar-next"
                  >
                    Next &rarr;
                  </Button>
                </div>

                <div className="grid grid-cols-7 gap-1 mb-2">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                    <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">
                      {day}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {(() => {
                    const firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
                    const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
                    const cells = [];

                    for (let i = 0; i < firstDay; i++) {
                      cells.push(<div key={`empty-${i}`} className="h-12" />);
                    }

                    for (let day = 1; day <= daysInMonth; day++) {
                      const dateStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

                      const confirmedMarkets = calendarInvitations.filter((inv: any) => {
                        const mDate = inv.date || inv.market?.date;
                        return mDate === dateStr && (inv.invitationStatus === 'accepted' || inv.status === 'accepted');
                      });

                      const availMarkets = calendarAvailable.filter((m: Market) => m.date === dateStr);

                      const hasConfirmed = confirmedMarkets.length > 0;
                      const hasAvailable = availMarkets.length > 0;
                      const isSelected = calendarSelectedDate === dateStr;
                      const isToday = dateStr === new Date().toISOString().split('T')[0];

                      cells.push(
                        <button
                          key={day}
                          onClick={() => setCalendarSelectedDate(isSelected ? null : dateStr)}
                          className={`h-12 rounded-lg text-sm font-medium relative transition-all flex flex-col items-center justify-center gap-0.5
                            ${isSelected ? 'ring-2 ring-primary bg-primary/5' : ''}
                            ${isToday ? 'font-bold' : ''}
                            ${(hasConfirmed || hasAvailable) ? 'hover:bg-muted/60 cursor-pointer' : 'text-muted-foreground'}
                          `}
                          data-testid={`calendar-day-${dateStr}`}
                        >
                          <span>{day}</span>
                          <div className="flex gap-1">
                            {hasConfirmed && (
                              <span className="w-2 h-2 rounded-full bg-green-500" title="Confirmed" />
                            )}
                            {hasAvailable && (
                              <span className="w-2 h-2 rounded-full bg-blue-500" title="Available" />
                            )}
                          </div>
                        </button>
                      );
                    }

                    return cells;
                  })()}
                </div>

                <div className="flex items-center gap-6 mt-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-green-500" />
                    Confirmed (accepted invitation)
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-blue-500" />
                    Available (category access)
                  </div>
                </div>

                {calendarSelectedDate && (
                  <div className="mt-6 border-t pt-4" data-testid="calendar-date-details">
                    <h4 className="font-medium mb-3">
                      Markets on {new Date(calendarSelectedDate + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                    </h4>
                    {(() => {
                      const confirmedForDate = calendarInvitations.filter((inv: any) => {
                        const mDate = inv.date || inv.market?.date;
                        return mDate === calendarSelectedDate && (inv.invitationStatus === 'accepted' || inv.status === 'accepted');
                      });
                      const availForDate = calendarAvailable.filter((m: Market) => m.date === calendarSelectedDate);

                      if (confirmedForDate.length === 0 && availForDate.length === 0) {
                        return <p className="text-sm text-muted-foreground">No markets on this date.</p>;
                      }

                      return (
                        <div className="space-y-2">
                          {confirmedForDate.map((inv: any) => {
                            const market = inv.market || inv;
                            return (
                              <div key={market.id || inv.id} className="flex items-center justify-between p-3 rounded-lg bg-green-50 border border-green-200" data-testid={`calendar-confirmed-${market.id}`}>
                                <div>
                                  <span className="font-medium">{market.name}</span>
                                  <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                                    <MapPin className="h-3 w-3" /> {market.location}
                                    <span className="mx-1">&middot;</span>
                                    <Clock className="h-3 w-3" /> {market.startTime} - {market.endTime}
                                  </div>
                                </div>
                                <Badge className="bg-green-600">Confirmed</Badge>
                              </div>
                            );
                          })}
                          {availForDate.map((market: Market) => (
                            <div key={market.id} className="flex items-center justify-between p-3 rounded-lg bg-blue-50 border border-blue-200" data-testid={`calendar-available-${market.id}`}>
                              <div>
                                <span className="font-medium">{market.name}</span>
                                <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                                  <MapPin className="h-3 w-3" /> {market.location}
                                  <span className="mx-1">&middot;</span>
                                  <Clock className="h-3 w-3" /> {market.startTime} - {market.endTime}
                                </div>
                              </div>
                              <Badge variant="outline" className="border-blue-400 text-blue-600">Available</Badge>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
          </>
        );
      default:
        return null;
    }
  };


  return (
    <OrganiserLayout>
      <div className="overflow-x-hidden">
        <div className="flex flex-col">
          <div className="flex items-center gap-4">
            <Link href="/organiser/traders">
              <Button variant="ghost" size="icon" aria-label="Go back">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-serif font-bold">{trader.businessName}</h1>
                <Badge>{trader.status}</Badge>
                <div className="hidden lg:flex items-center gap-4 ml-4" data-testid="inline-stats-desktop">
                  <div className="flex items-center gap-1.5" data-testid="inline-stat-category">
                    {trader.primaryTag ? (
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-xs border",
                          trader.primaryTag === 'produce' && "bg-green-50 text-green-800 border-green-300",
                          trader.primaryTag === 'food' && "bg-amber-50 text-amber-800 border-amber-300",
                          trader.primaryTag === 'crafts' && "bg-purple-50 text-purple-800 border-purple-300",
                        )}
                      >
                        <Tag className="h-3 w-3 mr-1" />
                        {PRIMARY_TAG_LABELS[trader.primaryTag as PrimaryTag] || trader.primaryTag}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </div>
                  <div className="h-4 w-px bg-border" />
                  <div className="flex items-center gap-1 text-sm" data-testid="inline-stat-joined">
                    <span className="text-muted-foreground">Joined</span>
                    <span className="font-medium">
                      {trader.createdAt ? new Date(trader.createdAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      }) : '—'}
                    </span>
                  </div>
                  <div className="h-4 w-px bg-border" />
                  <div className="flex items-center gap-1 text-sm" data-testid="inline-stat-attended">
                    <span className="font-medium">{marketsAttended}</span>
                    <span className="text-muted-foreground">Attended</span>
                  </div>
                  <div className="h-4 w-px bg-border" />
                  <div className="flex items-center gap-1 text-sm" data-testid="inline-stat-compliance">
                    <span className="text-muted-foreground">Compliance</span>
                    <span className="font-medium">
                      {stats.approved === stats.total ? (
                        <span className="text-green-600">Full</span>
                      ) : stats.approved > 0 || stats.pending > 0 ? (
                        <span className="text-amber-600">{stats.approved}/{stats.total}</span>
                      ) : (
                        <span className="text-red-600">None</span>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 mt-3">
            <Button variant="outline" size="sm" onClick={() => setBookingSummaryDialogOpen(true)} data-testid="button-send-booking-summary">
              <Calendar className="mr-2 h-4 w-4" /> Send Booking Summary
            </Button>
            <Button variant="outline" size="sm" onClick={openMessageDialog} data-testid="button-message-trader">
              <Mail className="mr-2 h-4 w-4" /> Message Trader
            </Button>
            {!isEditingProfile && (
              <Button variant="outline" size="sm" onClick={startEditingProfile} data-testid="button-edit-profile">
                <Pencil className="h-4 w-4 mr-1" />
                Edit Profile
              </Button>
            )}
          </div>
          <Card className="px-4 py-3 lg:hidden">
          <div className="grid grid-cols-4 gap-2 items-center text-center">
            <div data-testid="badge-primary-tag-wrapper">
              {trader.primaryTag ? (
                <Badge
                  variant="outline"
                  className={cn(
                    "text-xs border",
                    trader.primaryTag === 'produce' && "bg-green-50 text-green-800 border-green-300",
                    trader.primaryTag === 'food' && "bg-amber-50 text-amber-800 border-amber-300",
                    trader.primaryTag === 'crafts' && "bg-purple-50 text-purple-800 border-purple-300",
                  )}
                  data-testid="badge-primary-tag"
                >
                  <Tag className="h-3 w-3 mr-1" />
                  {PRIMARY_TAG_LABELS[trader.primaryTag as PrimaryTag] || trader.primaryTag}
                </Badge>
              ) : (
                <span className="text-xs text-muted-foreground">—</span>
              )}
              <p className="text-xs text-muted-foreground mt-1">Category</p>
            </div>
            <div data-testid="stat-date-joined">
              <p className="text-sm font-semibold">
                {trader.createdAt ? new Date(trader.createdAt).toLocaleDateString('en-GB', { 
                  day: 'numeric', 
                  month: 'short', 
                  year: 'numeric' 
                }) : '—'}
              </p>
              <p className="text-xs text-muted-foreground">Joined</p>
            </div>
            <div data-testid="stat-markets-attended">
              <p className="text-sm font-semibold">{marketsAttended}</p>
              <p className="text-xs text-muted-foreground">Attended</p>
            </div>
            <div data-testid="stat-compliance">
              <p className="text-sm font-semibold">
                {stats.approved === stats.total ? (
                  <span className="text-green-600">Full</span>
                ) : stats.approved > 0 || stats.pending > 0 ? (
                  <span className="text-amber-600">{stats.approved}/{stats.total}</span>
                ) : (
                  <span className="text-red-600">None</span>
                )}
              </p>
              <p className="text-xs text-muted-foreground">Compliance</p>
            </div>
          </div>
        </Card>
        </div>

        <div className="lg:hidden">
          <Tabs value={activeDetailTab} onValueChange={setActiveDetailTab}>
            <div className="mb-4">
              <Select value={activeDetailTab} onValueChange={setActiveDetailTab}>
                <SelectTrigger className="w-full" data-testid="select-trader-tab">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {validTabs.map((tab) => (
                    <SelectItem key={tab} value={tab} data-testid={`option-tab-${tab}`}>
                      {sectionLabels[tab]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <TabsContent value="profile" className="space-y-6 mt-6">
              {renderSectionContent("profile")}
            </TabsContent>
            <TabsContent value="notes" className="space-y-6 mt-6">
              {renderSectionContent("notes")}
            </TabsContent>
            <TabsContent value="documents" className="space-y-6 mt-6">
              {renderSectionContent("documents")}
            </TabsContent>
            <TabsContent value="bookings" className="space-y-6 mt-6">
              {renderSectionContent("bookings")}
            </TabsContent>
            <TabsContent value="scorecard" className="space-y-6 mt-6">
              {renderSectionContent("scorecard")}
            </TabsContent>
            <TabsContent value="market-access" className="space-y-6 mt-6">
              {renderSectionContent("market-access")}
            </TabsContent>
            <TabsContent value="issue-log" className="space-y-6 mt-6">
              {renderSectionContent("issue-log")}
            </TabsContent>
            <TabsContent value="calendar" className="space-y-6 mt-6">
              {renderSectionContent("calendar")}
            </TabsContent>
          </Tabs>
        </div>

        <div className="hidden lg:grid lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <Select value={leftSection} onValueChange={setLeftSection}>
              <SelectTrigger className="w-full" data-testid="select-left-panel">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {validTabs.map((tab) => (
                  <SelectItem key={tab} value={tab} data-testid={`option-left-${tab}`}>
                    {sectionLabels[tab]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div>{renderSectionContent(leftSection)}</div>
          </div>
          <div className="space-y-4">
            <Select value={rightSection} onValueChange={setRightSection}>
              <SelectTrigger className="w-full" data-testid="select-right-panel">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {validTabs.map((tab) => (
                  <SelectItem key={tab} value={tab} data-testid={`option-right-${tab}`}>
                    {sectionLabels[tab]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div>{renderSectionContent(rightSection)}</div>
          </div>
        </div>
      </div>

        <Dialog open={messageDialogOpen} onOpenChange={setMessageDialogOpen}>
          <DialogContent className="sm:max-w-[700px] max-h-[85vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>Messages with {trader.businessName}</DialogTitle>
              <DialogDescription>
                View conversation history or start a new subject.
              </DialogDescription>
            </DialogHeader>
            <div className="flex-1 flex flex-col gap-4 overflow-hidden">
              <div className="flex items-center gap-2">
                {!isNewThread ? (
                  <>
                    <div className="flex-1">
                      <Select
                        value={selectedThreadId || ""}
                        onValueChange={(value) => {
                          setSelectedThreadId(value);
                          setIsNewThread(false);
                        }}
                      >
                        <SelectTrigger data-testid="select-thread-subject">
                          <SelectValue placeholder={loadingThreads ? "Loading conversations..." : conversationThreads.length > 0 ? "Select a conversation..." : "No conversations yet"} />
                        </SelectTrigger>
                        <SelectContent>
                          {conversationThreads.map((thread) => (
                            <SelectItem key={thread.id} value={thread.id} data-testid={`thread-option-${thread.id}`}>
                              <div className="flex items-center gap-2">
                                <span>{thread.subject}</span>
                                {thread.organiserUnreadCount > 0 && (
                                  <Badge variant="destructive" className="text-xs px-1.5 py-0">{thread.organiserUnreadCount}</Badge>
                                )}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setIsNewThread(true);
                        setSelectedThreadId(null);
                        setThreadMessages([]);
                      }}
                      data-testid="button-new-thread"
                    >
                      <Plus className="h-4 w-4 mr-1" /> New Subject
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="flex-1">
                      <Input
                        placeholder="Enter new subject..."
                        value={messageSubject}
                        onChange={(e) => setMessageSubject(e.target.value)}
                        data-testid="input-message-subject"
                      />
                    </div>
                    {conversationThreads.length > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setIsNewThread(false);
                          setMessageSubject("");
                          setMessageContent("");
                        }}
                        data-testid="button-back-to-threads"
                      >
                        Back
                      </Button>
                    )}
                  </>
                )}
              </div>

              {isNewThread ? (
                <div className="flex flex-col gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="content">Message</Label>
                    <Textarea
                      id="content"
                      placeholder="Type your message here..."
                      rows={5}
                      value={messageContent}
                      onChange={(e) => setMessageContent(e.target.value)}
                      data-testid="input-message-content"
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button
                      onClick={handleSendNewMessage}
                      disabled={sendingMessage || !messageSubject.trim() || !messageContent.trim()}
                      data-testid="button-send-message"
                    >
                      {sendingMessage ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Send className="h-4 w-4 mr-2" />
                      )}
                      Send Message
                    </Button>
                  </div>
                </div>
              ) : selectedThreadId ? (
                <div className="flex flex-col gap-3 flex-1 overflow-hidden">
                  <ScrollArea className="flex-1 border rounded-lg p-4" style={{ maxHeight: '350px' }}>
                    {loadingMessages ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                      </div>
                    ) : threadMessages.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-8">No messages in this thread yet.</p>
                    ) : (
                      <div className="space-y-3">
                        {threadMessages.map((msg) => (
                          <div
                            key={msg.id}
                            className={cn(
                              "flex flex-col max-w-[80%] rounded-lg px-3 py-2",
                              msg.senderType === 'organiser'
                                ? "ml-auto bg-primary text-primary-foreground"
                                : "mr-auto bg-muted"
                            )}
                            data-testid={`message-bubble-${msg.id}`}
                          >
                            <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                            <span className={cn(
                              "text-xs mt-1",
                              msg.senderType === 'organiser' ? "text-primary-foreground/70" : "text-muted-foreground"
                            )}>
                              {msg.senderType === 'organiser' ? 'You' : trader.businessName} · {new Date(msg.createdAt).toLocaleString("en-GB", { dateStyle: 'short', timeStyle: 'short' })}
                            </span>
                          </div>
                        ))}
                        <div ref={messagesEndRef} />
                      </div>
                    )}
                  </ScrollArea>
                  <div className="flex items-end gap-2">
                    <Textarea
                      placeholder="Type a reply..."
                      rows={2}
                      value={replyContent}
                      onChange={(e) => setReplyContent(e.target.value)}
                      className="flex-1"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendReply();
                        }
                      }}
                      data-testid="input-reply-content"
                    />
                    <Button
                      onClick={handleSendReply}
                      disabled={sendingMessage || !replyContent.trim()}
                      size="icon"
                      data-testid="button-send-reply"
                    >
                      {sendingMessage ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <MessageSquare className="h-10 w-10 mb-3" />
                  {conversationThreads.length > 0 ? (
                    <p className="text-sm">Select a conversation above or start a new subject.</p>
                  ) : (
                    <>
                      <p className="text-sm mb-3">No conversations with this trader yet.</p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsNewThread(true)}
                        data-testid="button-start-first-thread"
                      >
                        <Plus className="h-4 w-4 mr-1" /> Start a Conversation
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={noteDialogOpen} onOpenChange={setNoteDialogOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>Add Note</DialogTitle>
              <DialogDescription>
                Add an internal note about this trader. Only organisers and market managers can see these notes.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="note">Note</Label>
                <Textarea
                  id="note"
                  placeholder="Enter your note..."
                  rows={4}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  data-testid="input-note-content"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setNoteDialogOpen(false)} data-testid="button-cancel-note">
                Cancel
              </Button>
              <Button 
                onClick={handleSaveNote} 
                disabled={savingNote || !noteContent.trim()}
                data-testid="button-save-note"
              >
                {savingNote ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                Save Note
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>
                {reviewStatus === 'approved' ? 'Approve Document' : 'Reject Document'}
              </DialogTitle>
              <DialogDescription>
                {selectedDocForReview && (
                  <>
                    {(() => {
                      const label = DOCUMENT_TYPE_LABELS[selectedDocForReview.documentType] || 
                        selectedDocForReview.documentType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
                      return reviewStatus === 'approved' 
                        ? `Approve the ${label} document.`
                        : `Reject the ${label} document. Please provide a reason.`;
                    })()}
                  </>
                )}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="reviewNotes">
                  {reviewStatus === 'approved' ? 'Notes (optional)' : 'Reason for rejection'}
                </Label>
                <Textarea
                  id="reviewNotes"
                  placeholder={reviewStatus === 'approved' ? 'Optional notes...' : 'Please explain why this document was rejected...'}
                  rows={3}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  data-testid="input-review-notes"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setReviewDialogOpen(false)} data-testid="button-cancel-review">
                Cancel
              </Button>
              <Button 
                onClick={handleReviewSubmit}
                disabled={reviewingDocId !== null || (reviewStatus === 'rejected' && !reviewNotes.trim())}
                variant={reviewStatus === 'approved' ? 'default' : 'destructive'}
                data-testid="button-submit-review"
              >
                {reviewingDocId ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : reviewStatus === 'approved' ? (
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                ) : (
                  <XCircle className="h-4 w-4 mr-2" />
                )}
                {reviewStatus === 'approved' ? 'Approve' : 'Reject'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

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
                {isReplacing ? 'Replace' : 'Upload'} {DOCUMENT_TYPE_LABELS[uploadDocType] || uploadDocType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
              </DialogTitle>
              <DialogDescription>
                {isReplacing
                  ? 'Select a new file to replace the existing document. The document will be automatically approved.'
                  : 'Upload a document on behalf of the trader. The document will be automatically approved.'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <Label htmlFor="upload-file">File</Label>
                <Input
                  id="upload-file"
                  type="file"
                  ref={uploadFileInputRef}
                  accept=".pdf,.jpg,.jpeg,.png,.gif,.webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    setUploadFile(file || null);
                  }}
                  data-testid="organiser-upload-file-input"
                />
              </div>
              <div>
                <Label htmlFor="upload-expiry">Expiry Date (optional)</Label>
                <DatePicker
                  id="upload-expiry"
                  value={uploadExpiryDate}
                  onChange={(e) => setUploadExpiryDate(e.target.value)}
                  data-testid="organiser-upload-expiry-date"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setUploadDialogOpen(false)} data-testid="button-cancel-upload">
                Cancel
              </Button>
              <Button
                onClick={handleDocumentUpload}
                disabled={!uploadFile || isUploading}
                data-testid="button-submit-upload"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    {isReplacing ? 'Replace' : 'Upload'}
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={bookingSummaryDialogOpen} onOpenChange={(open) => {
          setBookingSummaryDialogOpen(open);
          if (!open) {
            setSummaryPreview(null);
            setSummaryStartDate('');
            setSummaryEndDate('');
          }
        }}>
          <DialogContent className="sm:max-w-[550px]">
            <DialogHeader>
              <DialogTitle>Send Booking Summary</DialogTitle>
              <DialogDescription>
                Select a date range to send {trader.businessName} a summary of all their confirmed bookings for that period.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="summaryStartDate">From</Label>
                  <DatePicker
                    id="summaryStartDate"
                    value={summaryStartDate}
                    onChange={(e) => { setSummaryStartDate(e.target.value); setSummaryPreview(null); }}
                    data-testid="input-summary-start-date"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="summaryEndDate">To</Label>
                  <DatePicker
                    id="summaryEndDate"
                    value={summaryEndDate}
                    onChange={(e) => { setSummaryEndDate(e.target.value); setSummaryPreview(null); }}
                    data-testid="input-summary-end-date"
                  />
                </div>
              </div>

              {summaryStartDate && summaryEndDate && summaryStartDate > summaryEndDate && (
                <p className="text-sm text-destructive">The 'From' date must be before the 'To' date.</p>
              )}

              {summaryStartDate && summaryEndDate && summaryStartDate <= summaryEndDate && (
                <Button
                  variant="outline"
                  onClick={handlePreviewBookingSummary}
                  disabled={loadingPreview}
                  className="w-full"
                  data-testid="button-preview-summary"
                >
                  {loadingPreview ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Calendar className="h-4 w-4 mr-2" />
                  )}
                  Preview Bookings
                </Button>
              )}

              {summaryPreview && (
                <div className="border rounded-lg p-4 bg-muted/30 max-h-[300px] overflow-y-auto">
                  <p className="text-sm font-semibold mb-2">
                    {summaryPreview.totalBookings} booking{summaryPreview.totalBookings !== 1 ? 's' : ''} found
                  </p>
                  {summaryPreview.totalBookings === 0 ? (
                    <p className="text-sm text-muted-foreground">No confirmed bookings in this date range.</p>
                  ) : (
                    <div className="space-y-3">
                      {summaryPreview.bookings.map((booking: any, idx: number) => (
                        <div key={idx} className="border-l-2 border-primary/30 pl-3 py-1">
                          <p className="text-sm font-medium">{booking.marketName}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(booking.date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}
                            {booking.endDate && ` - ${new Date(booking.endDate + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}`}
                          </p>
                          <p className="text-xs text-muted-foreground">{booking.location} | {booking.startTime} - {booking.endTime}</p>
                          {booking.stallNumber && (
                            <p className="text-xs text-muted-foreground">Stall: {booking.stallNumber}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setBookingSummaryDialogOpen(false)} data-testid="button-cancel-summary">
                Cancel
              </Button>
              <Button
                onClick={handleSendBookingSummary}
                disabled={sendingSummary || !summaryStartDate || !summaryEndDate || summaryStartDate > summaryEndDate || (summaryPreview !== null && summaryPreview.totalBookings === 0)}
                data-testid="button-send-summary"
              >
                {sendingSummary ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                Send Summary
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Dialog open={showScorecardFeedbackDialog} onOpenChange={setShowScorecardFeedbackDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Rate Trader</DialogTitle>
              <DialogDescription>
                Add your rating for {trader.businessName}. All ratings are optional.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-5 py-2">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Attitude / Professionalism</Label>
                <ScorecardStarRating value={scorecardFeedbackData.attitudeRating} onChange={(v) => setScorecardFeedbackData(d => ({ ...d, attitudeRating: v }))} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Stall Presentation</Label>
                <ScorecardStarRating value={scorecardFeedbackData.presentationRating} onChange={(v) => setScorecardFeedbackData(d => ({ ...d, presentationRating: v }))} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Following Market Rules</Label>
                <ScorecardStarRating value={scorecardFeedbackData.rulesRating} onChange={(v) => setScorecardFeedbackData(d => ({ ...d, rulesRating: v }))} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Overall Quality</Label>
                <ScorecardStarRating value={scorecardFeedbackData.overallQualityRating} onChange={(v) => setScorecardFeedbackData(d => ({ ...d, overallQualityRating: v }))} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Produce</Label>
                <ScorecardStarRating value={scorecardFeedbackData.produceRating} onChange={(v) => setScorecardFeedbackData(d => ({ ...d, produceRating: v }))} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Comment (optional)</Label>
                <Textarea
                  placeholder="Any additional notes..."
                  value={scorecardFeedbackData.comment}
                  onChange={(e) => setScorecardFeedbackData(d => ({ ...d, comment: e.target.value }))}
                  rows={3}
                  data-testid="input-scorecard-feedback-comment"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setShowScorecardFeedbackDialog(false)}>Cancel</Button>
                <Button
                  onClick={handleSubmitScorecardFeedback}
                  disabled={submittingScorecardFeedback}
                  className="bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700"
                  data-testid="button-submit-scorecard-feedback"
                >
                  {submittingScorecardFeedback && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  Submit Rating
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={showScorecardNoteDialog} onOpenChange={setShowScorecardNoteDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Note</DialogTitle>
              <DialogDescription>
                Add a note or flag to {trader.businessName}'s scorecard.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Type</Label>
                <Select value={scorecardNoteData.noteType} onValueChange={(v) => setScorecardNoteData(d => ({ ...d, noteType: v }))}>
                  <SelectTrigger data-testid="select-scorecard-note-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General Note</SelectItem>
                    <SelectItem value="positive">Positive Feedback</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="complaint">Complaint</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Note</Label>
                <Textarea
                  placeholder="Enter your note..."
                  value={scorecardNoteData.content}
                  onChange={(e) => setScorecardNoteData(d => ({ ...d, content: e.target.value }))}
                  rows={4}
                  data-testid="input-scorecard-note-content"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setShowScorecardNoteDialog(false)}>Cancel</Button>
                <Button
                  onClick={handleSubmitScorecardNote}
                  disabled={submittingScorecardNote}
                  data-testid="button-submit-scorecard-note"
                >
                  {submittingScorecardNote && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  Add Note
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={issuePhotoDialogOpen} onOpenChange={setIssuePhotoDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Camera className="h-5 w-5" />
                Attach Issue Photos
              </DialogTitle>
              <DialogDescription>
                Upload photos to document issues for {trader.businessName}'s record.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              {issuePhotoNoteId && (
                <p className="text-xs text-muted-foreground bg-muted p-2 rounded">Attaching to note: {issuePhotoNoteId.slice(0, 8)}...</p>
              )}
              {issuePhotoScorecardNoteId && (
                <p className="text-xs text-muted-foreground bg-muted p-2 rounded">Attaching to scorecard note: {issuePhotoScorecardNoteId.slice(0, 8)}...</p>
              )}
              {!issuePhotoNoteId && !issuePhotoScorecardNoteId && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Link to (optional)</Label>
                  <Select
                    value={issuePhotoNoteId || issuePhotoScorecardNoteId || "standalone"}
                    onValueChange={(v) => {
                      if (v === "standalone") {
                        setIssuePhotoNoteId("");
                        setIssuePhotoScorecardNoteId("");
                      } else if (traderNotes.find(n => n.id === v)) {
                        setIssuePhotoNoteId(v);
                        setIssuePhotoScorecardNoteId("");
                      } else if (scorecardNotes.find(n => n.id === v)) {
                        setIssuePhotoScorecardNoteId(v);
                        setIssuePhotoNoteId("");
                      }
                    }}
                  >
                    <SelectTrigger data-testid="select-photo-link">
                      <SelectValue placeholder="Standalone photo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="standalone">Standalone (no link)</SelectItem>
                      {traderNotes.slice(0, 10).map(n => (
                        <SelectItem key={n.id} value={n.id}>Note: {n.content.slice(0, 40)}...</SelectItem>
                      ))}
                      {scorecardNotes.slice(0, 10).map(n => (
                        <SelectItem key={n.id} value={n.id}>Scorecard: {n.content.slice(0, 40)}...</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Photos (max 3)</Label>
                <input
                  ref={issuePhotoInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length > 3) {
                      toast({ variant: "destructive", title: "Too many photos", description: "You can upload a maximum of 3 photos per request." });
                      e.target.value = "";
                      return;
                    }
                    setIssuePhotoFiles(files);
                    setIssuePhotoCaptions(files.map(() => ""));
                  }}
                  className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                  data-testid="input-issue-photos"
                />
              </div>
              {issuePhotoFiles.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Captions (optional)</Label>
                  {issuePhotoFiles.map((file, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Image className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-xs text-muted-foreground truncate max-w-[100px]">{file.name}</span>
                      <Input
                        placeholder="Caption..."
                        value={issuePhotoCaptions[i] || ""}
                        onChange={(e) => {
                          const updated = [...issuePhotoCaptions];
                          updated[i] = e.target.value;
                          setIssuePhotoCaptions(updated);
                        }}
                        className="flex-1 h-8 text-xs"
                        data-testid={`input-photo-caption-${i}`}
                      />
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setIssuePhotoDialogOpen(false)}>Cancel</Button>
                <Button
                  onClick={handleUploadIssuePhotos}
                  disabled={uploadingIssuePhotos || issuePhotoFiles.length === 0}
                  data-testid="button-submit-issue-photos"
                >
                  {uploadingIssuePhotos && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  Upload {issuePhotoFiles.length > 0 ? `${issuePhotoFiles.length} Photo(s)` : ''}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={!!fullSizePhoto} onOpenChange={() => setFullSizePhoto(null)}>
          <DialogContent className="sm:max-w-3xl p-2">
            {fullSizePhoto && (
              <img
                src={fullSizePhoto}
                alt="Issue photo full size"
                className="w-full h-auto max-h-[80vh] object-contain rounded"
                data-testid="img-fullsize-photo"
              />
            )}
          </DialogContent>
        </Dialog>
    </OrganiserLayout>
  );
}
