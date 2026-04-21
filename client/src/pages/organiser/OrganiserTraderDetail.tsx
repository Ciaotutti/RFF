import OrganiserLayout from "@/components/OrganiserLayout";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft, Mail, FileText, Loader2, Calendar, Plus,
  Tag, Pencil, AlertTriangle
} from "lucide-react";
import { Link, useRoute } from "wouter";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Trader, MarketCategory, TraderCategoryAccess, ComplianceDocument, TraderNote, ConversationThread, ConversationMessage, ScorecardFeedback, ScorecardNote, Market } from "@shared/schema";
import { PRIMARY_TAGS, PRIMARY_TAG_LABELS, SUB_CATEGORIES_BY_PRIMARY, type PrimaryTag, type TraderSubTags } from "@shared/tagConstants";

import TraderDetailContext from "./trader-detail/TraderDetailContext";
import type { IssueLogEntry, ScorecardSummaryData } from "./trader-detail/TraderDetailContext";
import { DOCUMENT_TYPE_LABELS } from "./trader-detail/constants";
import type { DocumentTypeDefinition } from "@shared/schema";
import ProfileSection from "./trader-detail/ProfileSection";
import ScorecardSection from "./trader-detail/ScorecardSection";
import DocumentsSection from "./trader-detail/DocumentsSection";
import MarketAccessSection from "./trader-detail/MarketAccessSection";
import IssueLogSection from "./trader-detail/IssueLogSection";
import CalendarSection from "./trader-detail/CalendarSection";
import TraderDialogs from "./trader-detail/TraderDialogs";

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
  
  const [scorecardSummary, setScorecardSummary] = useState<ScorecardSummaryData | null>(null);
  const [scorecardFeedbackList, setScorecardFeedbackList] = useState<ScorecardFeedback[]>([]);
  const [scorecardNotes, setScorecardNotes] = useState<ScorecardNote[]>([]);
  const [scorecardMarkets, setScorecardMarkets] = useState<Market[]>([]);
  const [showScorecardFeedbackDialog, setShowScorecardFeedbackDialog] = useState(false);
  const [showScorecardNoteDialog, setShowScorecardNoteDialog] = useState(false);
  const [scorecardFeedbackData, setScorecardFeedbackData] = useState({
    attitudeRating: 0, presentationRating: 0, rulesRating: 0,
    overallQualityRating: 0, produceRating: 0, comment: "",
  });
  const [scorecardNoteData, setScorecardNoteData] = useState({ noteType: "general", content: "" });
  const [submittingScorecardFeedback, setSubmittingScorecardFeedback] = useState(false);
  const [submittingScorecardNote, setSubmittingScorecardNote] = useState(false);
  const [deletingScorecardNote, setDeletingScorecardNote] = useState<string | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileEditForm, setProfileEditForm] = useState<Record<string, any>>({});
  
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
    if (traderId) { fetchData(); }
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
      if (traderRes.ok) setTrader(await traderRes.json());
      if (categoriesRes.ok) setCategories(await categoriesRes.json());
      if (accessRes.ok) setCategoryAccess(await accessRes.json());
      if (checkInsRes.ok) {
        const checkInsData = await checkInsRes.json();
        const attendedCategoryIds = new Set(
          checkInsData
            .filter((c: { status: string; categoryId?: string | null; marketId: string }) => c.status === 'checked-in')
            .map((c: { categoryId?: string | null; marketId: string }) => c.categoryId || c.marketId)
        );
        setMarketsAttended(attendedCategoryIds.size);
      }
      if (documentsRes.ok) setComplianceDocuments(await documentsRes.json());
      if (notesRes.ok) setTraderNotes(await notesRes.json());
      if (scorecardSummaryRes.ok) setScorecardSummary(await scorecardSummaryRes.json());
      if (scorecardFeedbackRes.ok) setScorecardFeedbackList(await scorecardFeedbackRes.json());
      if (scorecardNotesRes.ok) setScorecardNotes(await scorecardNotesRes.json());
      if (marketsRes.ok) setScorecardMarkets(await marketsRes.json());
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
      businessName: trader.businessName || '', description: trader.description || '',
      logoUrl: trader.logoUrl || '', primaryTag: trader.primaryTag || '',
      subTagsObj: parsedSubTags, contactName: trader.contactName || '',
      email: trader.email || '', phone: trader.phone || '',
      contactNames: (trader.contactNames && trader.contactNames.length > 0) ? trader.contactNames : [trader.contactName || ''],
      emails: (trader.emails && trader.emails.length > 0) ? trader.emails : [trader.email || ''],
      phones: (trader.phones && trader.phones.length > 0) ? trader.phones : [trader.phone || ''],
      websiteUrl: trader.websiteUrl || '',
      instagram: trader.instagram || '', facebook: trader.facebook || '',
      foodSpecialization: trader.foodSpecialization || '',
      dietaryOptions: trader.dietaryOptions || [], stallSize: trader.stallSize || null,
      powerRequirements: trader.powerRequirements || null,
      waterRequired: trader.waterRequired || false, gasUsage: trader.gasUsage || false,
      vehicleDimensions: trader.vehicleDimensions || '', experience: trader.experience || '',
      tradingDates: trader.tradingDates || '', qualityStandards: trader.qualityStandards || [],
      category: trader.category || '', notes: trader.notes || '',
    });
    setIsEditingProfile(true);
  };

  const saveProfileEdit = async () => {
    if (!trader) return;
    const rawNames: string[] = profileEditForm.contactNames || [];
    const rawEmails: string[] = profileEditForm.emails || [];
    const rawPhones: string[] = profileEditForm.phones || [];
    const maxLen = Math.max(rawNames.length, rawEmails.length, rawPhones.length, 1);
    const validIndices: number[] = [];
    for (let i = 0; i < maxLen; i++) {
      if (i === 0 || (rawNames[i] || '').trim()) {
        validIndices.push(i);
      }
    }
    const contactNames = validIndices.map(i => (rawNames[i] || '').trim());
    const emails = validIndices.map(i => (rawEmails[i] || '').trim());
    const phones = validIndices.map(i => (rawPhones[i] || '').trim());
    const primaryName = contactNames[0] || '';
    const primaryEmail = emails[0] || '';
    if (!profileEditForm.businessName?.trim() || !primaryName || !primaryEmail) {
      toast({ title: "Validation Error", description: "Business name, contact name, and email are required.", variant: "destructive" });
      return;
    }
    setSavingProfile(true);
    try {
      const { subTagsObj, ...rest } = profileEditForm;
      const payload = {
        ...rest,
        contactName: primaryName,
        email: primaryEmail,
        phone: phones[0] || '',
        contactNames,
        emails,
        phones,
        subTags: Object.keys(subTagsObj || {}).length > 0 ? JSON.stringify(subTagsObj) : null,
        primaryTag: profileEditForm.primaryTag || null,
        logoUrl: profileEditForm.logoUrl?.trim() || null,
        websiteUrl: profileEditForm.websiteUrl?.trim() || null,
        stallSize: profileEditForm.stallSize || null,
        powerRequirements: (profileEditForm.powerRequirements && profileEditForm.powerRequirements !== 'none') ? profileEditForm.powerRequirements : null,
        category: profileEditForm.category?.trim() || undefined,
        foodSpecialization: profileEditForm.foodSpecialization?.trim() || null,
        instagram: profileEditForm.instagram?.trim() || null,
        facebook: profileEditForm.facebook?.trim() || null,
        vehicleDimensions: profileEditForm.vehicleDimensions?.trim() || null,
        experience: profileEditForm.experience?.trim() || null,
        tradingDates: profileEditForm.tradingDates?.trim() || null,
        description: profileEditForm.description?.trim() || null,
        notes: profileEditForm.notes?.trim() || null,
      };
      const res = await fetch(`/api/traders/${trader.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setTrader(await res.json());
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
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          traderId, submittedBy: "Organiser", submitterRole: "organiser",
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
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          traderId, authorName: user?.name || "Organiser",
          noteType: scorecardNoteData.noteType, content: scorecardNoteData.content.trim(),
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
      if (res.ok) setIssueLogEntries(await res.json());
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
      const res = await fetch(`/api/traders/${traderId}/issue-photos`, { method: 'POST', body: formData });
      if (res.ok) {
        toast({ title: "Photos Uploaded", description: `${issuePhotoFiles.length} photo(s) attached successfully.` });
        setIssuePhotoDialogOpen(false);
        setIssuePhotoFiles([]); setIssuePhotoCaptions([]);
        setIssuePhotoNoteId(""); setIssuePhotoScorecardNoteId("");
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
      if (res.ok) { toast({ title: "Photo Deleted" }); fetchIssueLog(); }
      else throw new Error('Failed to delete');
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
    if (type === 'incident') return category.charAt(0).toUpperCase() + category.slice(1) + ' Incident';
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
      critical: 'bg-red-600 text-white', high: 'bg-orange-100 text-orange-700',
      medium: 'bg-yellow-100 text-yellow-700', low: 'bg-green-100 text-green-700',
    };
    return <Badge className={`text-[10px] ${colors[severity] || 'bg-slate-100 text-slate-700'}`}>{severity.toUpperCase()}</Badge>;
  };

  const isCategoryAssigned = (categoryId: string) => categoryAccess.some(access => access.categoryId === categoryId);

  const toggleCategoryAccess = async (category: MarketCategory) => {
    if (!traderId) return;
    setTogglingCategory(category.id);
    const isCurrentlyAssigned = isCategoryAssigned(category.id);
    try {
      if (isCurrentlyAssigned) {
        const res = await fetch(`/api/category-access/trader/${traderId}/category/${category.id}`, { method: 'DELETE' });
        if (res.ok) {
          setCategoryAccess(prev => prev.filter(access => access.categoryId !== category.id));
          toast({ title: "Market Access Removed", description: `${trader?.businessName} can no longer request spots at ${category.name}.` });
        } else {
          const error = await res.json();
          throw new Error(error.error || 'Failed to remove access');
        }
      } else {
        const res = await fetch('/api/category-access', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ traderId, categoryId: category.id })
        });
        if (res.ok) {
          const newAccess = await res.json();
          setCategoryAccess(prev => [...prev, newAccess]);
          toast({ title: "Market Access Granted", description: `${trader?.businessName} can now request spots at ${category.name} events.` });
        } else {
          const error = await res.json();
          throw new Error(error.error || 'Failed to grant access');
        }
      }
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to update market access. Please try again." });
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
      try { setEditMarketSubTags(JSON.parse(access.subTags)); } catch { setEditMarketSubTags({}); }
    } else if (trader?.subTags) {
      try { setEditMarketSubTags(JSON.parse(trader.subTags)); } catch { setEditMarketSubTags({}); }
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
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ primaryTag: editMarketPrimaryTag, subTags: JSON.stringify(editMarketSubTags) }),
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
      return { primaryTag: access.primaryTag as PrimaryTag, subTags: access.subTags, isOverride: access.primaryTag !== trader?.primaryTag };
    }
    if (trader?.primaryTag) {
      return { primaryTag: trader.primaryTag as PrimaryTag, subTags: trader.subTags, isOverride: false };
    }
    return null;
  };

  const openReviewDialog = (doc: ComplianceDocument, status: 'approved' | 'rejected') => {
    setSelectedDocForReview(doc); setReviewStatus(status);
    setReviewNotes(""); setReviewDialogOpen(true);
  };

  const handleReviewSubmit = async () => {
    if (!selectedDocForReview) return;
    setReviewingDocId(selectedDocForReview.id);
    try {
      const res = await fetch(`/api/documents/${selectedDocForReview.id}/review`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: reviewStatus, reviewNotes: reviewNotes || null })
      });
      if (res.ok) {
        const updatedDoc = await res.json();
        setComplianceDocuments(prev => prev.map(d => d.id === updatedDoc.id ? updatedDoc : d));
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
      toast({ variant: "destructive", title: "Error", description: error instanceof Error ? error.message : "Failed to update document status." });
    } finally {
      setReviewingDocId(null);
    }
  };

  const openUploadDialog = (docType: string, replacing: boolean) => {
    setUploadDocType(docType); setIsReplacing(replacing);
    setUploadFile(null); setUploadExpiryDate(""); setUploadDialogOpen(true);
  };

  const handleDocumentUpload = async () => {
    if (!uploadFile || !uploadDocType || !trader) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", uploadFile);
      formData.append("documentType", uploadDocType);
      formData.append("traderId", trader.id);
      if (uploadExpiryDate) formData.append("expiryDate", uploadExpiryDate);
      const res = await fetch("/api/documents/upload", { method: "POST", body: formData });
      if (res.ok) {
        const uploadedDoc = await res.json();
        setComplianceDocuments(prev => [...prev, uploadedDoc]);
        toast({
          title: "Document Uploaded",
          description: `${DOCUMENT_TYPE_LABELS[uploadDocType] || uploadDocType.replace(/_/g, ' ')} uploaded — awaiting organiser review.`,
        });
        setUploadDialogOpen(false);
      } else {
        const errorData = await res.json().catch(() => null);
        throw new Error(errorData?.error || "Upload failed");
      }
    } catch (error) {
      toast({ variant: "destructive", title: "Upload Failed", description: error instanceof Error ? error.message : "Failed to upload document." });
    } finally {
      setIsUploading(false);
    }
  };

  const getDocumentsByType = (docType: string): ComplianceDocument[] => {
    return complianceDocuments.filter(d => d.documentType === docType);
  };

  const { data: documentTypeDefs = [] } = useQuery<DocumentTypeDefinition[]>({
    queryKey: ['/api/document-types'],
    queryFn: async () => {
      const res = await fetch('/api/document-types');
      if (!res.ok) throw new Error('Failed to fetch document types');
      return res.json();
    },
  });
  const activeCatalogueKeys = documentTypeDefs.filter(d => d.active).map(d => d.key);
  const catalogueKeySet = new Set(documentTypeDefs.map(d => d.key));
  const customDocumentTypes = complianceDocuments
    .filter(doc => !catalogueKeySet.has(doc.documentType))
    .map(doc => doc.documentType)
    .filter((type, index, self) => self.indexOf(type) === index);
  const allDocumentTypes = [...activeCatalogueKeys, ...customDocumentTypes];

  const getHeadingStatus = (docs: ComplianceDocument[]): 'approved' | 'pending' | 'rejected' | 'missing' => {
    if (docs.length === 0) return 'missing';
    if (docs.some(d => d.status === 'approved')) return 'approved';
    if (docs.some(d => d.status === 'pending')) return 'pending';
    if (docs.some(d => d.status === 'rejected' || (d.status as string) === 'expired')) return 'rejected';
    return 'rejected';
  };

  const getComplianceStats = () => {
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
  const stats = getComplianceStats();

  const fetchConversationThreads = async () => {
    if (!traderId) return;
    setLoadingThreads(true);
    try {
      const res = await fetch(`/api/conversations/trader/${traderId}`);
      if (res.ok) setConversationThreads(await res.json());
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
        setThreadMessages(await res.json());
        await fetch(`/api/conversations/${threadId}/read`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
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
    if (selectedThreadId) fetchThreadMessages(selectedThreadId);
    else setThreadMessages([]);
  }, [selectedThreadId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [threadMessages]);

  const openMessageDialog = () => {
    setMessageDialogOpen(true); setIsNewThread(false);
    setSelectedThreadId(null); setThreadMessages([]);
    setReplyContent(""); setMessageSubject(""); setMessageContent("");
    fetchConversationThreads();
  };

  const handleSendNewMessage = async () => {
    if (!traderId || !messageSubject.trim() || !messageContent.trim()) return;
    setSendingMessage(true);
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ traderId, subject: messageSubject, message: messageContent, senderType: 'organiser' })
      });
      if (res.ok) {
        const data = await res.json();
        toast({ title: "Message Sent", description: `Your message has been sent to ${trader?.businessName}.` });
        setIsNewThread(false); setMessageSubject(""); setMessageContent("");
        await fetchConversationThreads();
        setSelectedThreadId(data.thread.id);
      } else throw new Error('Failed to send message');
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to send message. Please try again." });
    } finally {
      setSendingMessage(false);
    }
  };

  const handleSendReply = async () => {
    if (!selectedThreadId || !replyContent.trim()) return;
    setSendingMessage(true);
    try {
      const res = await fetch(`/api/conversations/${selectedThreadId}/messages`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: replyContent, senderType: 'organiser' })
      });
      if (res.ok) {
        setReplyContent("");
        await fetchThreadMessages(selectedThreadId);
        await fetchConversationThreads();
      } else throw new Error('Failed to send reply');
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to send reply. Please try again." });
    } finally {
      setSendingMessage(false);
    }
  };

  const handleSaveNote = async () => {
    if (!traderId || !noteContent.trim()) return;
    setSavingNote(true);
    try {
      const res = await fetch(`/api/traders/${traderId}/notes`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ authorName: user?.name || 'Organiser', authorRole: user?.role || 'organiser', content: noteContent.trim() })
      });
      if (res.ok) {
        const newNote = await res.json();
        setTraderNotes(prev => [newNote, ...prev]);
        toast({ title: "Note Added", description: "Your note has been saved." });
        setNoteDialogOpen(false); setNoteContent("");
      } else throw new Error('Failed to save note');
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to save note. Please try again." });
    } finally {
      setSavingNote(false);
    }
  };

  const handlePreviewBookingSummary = async () => {
    if (!traderId || !summaryStartDate || !summaryEndDate) return;
    setLoadingPreview(true); setSummaryPreview(null);
    try {
      const res = await fetch(`/api/booking-summary/preview/${traderId}?startDate=${summaryStartDate}&endDate=${summaryEndDate}`);
      if (res.ok) setSummaryPreview(await res.json());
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
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ traderIds: [traderId], startDate: summaryStartDate, endDate: summaryEndDate }),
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
        setBookingSummaryDialogOpen(false); setSummaryPreview(null);
        setSummaryStartDate(''); setSummaryEndDate('');
      } else throw new Error('Failed to send booking summary');
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to send booking summary. Please try again." });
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
        return <ProfileSection />;
      case "notes":
        return (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Internal Notes</CardTitle>
                <CardDescription>Add and review notes about this trader. Only organisers and market managers can see these.</CardDescription>
              </div>
              <Button variant="outline" onClick={() => setNoteDialogOpen(true)} data-testid="button-add-note">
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
        );
      case "documents":
        return <DocumentsSection />;
      case "bookings":
        return (
          <Card>
            <CardHeader><CardTitle>Recent Bookings</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground text-center py-4">No booking history yet.</p>
            </CardContent>
          </Card>
        );
      case "scorecard":
        return <ScorecardSection />;
      case "issue-log":
        return <IssueLogSection />;
      case "market-access":
        return <MarketAccessSection />;
      case "calendar":
        return <CalendarSection />;
      default:
        return null;
    }
  };

  const contextValue = {
    trader, traderId: traderId!, categories, categoryAccess, marketsAttended,
    complianceDocuments, traderNotes, scorecardSummary, scorecardFeedbackList,
    scorecardNotes, scorecardMarkets,
    isEditingProfile, setIsEditingProfile, profileEditForm, setProfileEditForm,
    savingProfile, startEditingProfile, saveProfileEdit,
    togglingCategory, editingMarketTags, setEditingMarketTags,
    editMarketPrimaryTag, setEditMarketPrimaryTag,
    editMarketSubTags, setEditMarketSubTags,
    savingMarketTags, isCategoryAssigned, toggleCategoryAccess,
    startEditingMarketTags, saveMarketTags, getAccessTagDisplay,
    reviewingDocId, reviewDialogOpen, setReviewDialogOpen,
    reviewStatus, reviewNotes, setReviewNotes,
    selectedDocForReview, openReviewDialog, handleReviewSubmit,
    uploadDialogOpen, setUploadDialogOpen, uploadDocType,
    uploadFile, setUploadFile, uploadExpiryDate, setUploadExpiryDate,
    isUploading, isReplacing, uploadFileInputRef,
    openUploadDialog, handleDocumentUpload,
    getDocumentsByType, stats,
    noteDialogOpen, setNoteDialogOpen, noteContent, setNoteContent,
    savingNote, handleSaveNote,
    showScorecardFeedbackDialog, setShowScorecardFeedbackDialog,
    showScorecardNoteDialog, setShowScorecardNoteDialog,
    scorecardFeedbackData, setScorecardFeedbackData,
    scorecardNoteData, setScorecardNoteData,
    submittingScorecardFeedback, submittingScorecardNote,
    deletingScorecardNote, handleSubmitScorecardFeedback,
    handleSubmitScorecardNote, handleDeleteScorecardNote,
    getScorecardMarketName,
    issueLogEntries, issueLogLoading, issueLogFilter, setIssueLogFilter,
    issuePhotoDialogOpen, setIssuePhotoDialogOpen,
    issuePhotoFiles, setIssuePhotoFiles,
    issuePhotoCaptions, setIssuePhotoCaptions,
    issuePhotoNoteId, setIssuePhotoNoteId,
    issuePhotoScorecardNoteId, setIssuePhotoScorecardNoteId,
    uploadingIssuePhotos, fullSizePhoto, setFullSizePhoto,
    deletingPhotoId, issuePhotoInputRef,
    handleUploadIssuePhotos, handleDeleteIssuePhoto,
    getIssueTypeLabel, getIssueTypeBadgeColor, getSeverityBadge,
    calendarMonth, setCalendarMonth, calendarYear, setCalendarYear,
    calendarInvitations, calendarAvailable, calendarLoading,
    calendarSelectedDate, setCalendarSelectedDate,
    messageDialogOpen, setMessageDialogOpen,
    messageSubject, setMessageSubject, messageContent, setMessageContent,
    sendingMessage, conversationThreads, selectedThreadId, setSelectedThreadId,
    threadMessages, loadingThreads, loadingMessages,
    replyContent, setReplyContent, isNewThread, setIsNewThread,
    setThreadMessages, messagesEndRef,
    openMessageDialog, handleSendNewMessage, handleSendReply,
    bookingSummaryDialogOpen, setBookingSummaryDialogOpen,
    summaryStartDate, setSummaryStartDate,
    summaryEndDate, setSummaryEndDate,
    summaryPreview, setSummaryPreview,
    loadingPreview, sendingSummary,
    handlePreviewBookingSummary, handleSendBookingSummary,
  };

  return (
    <TraderDetailContext.Provider value={contextValue}>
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
                  {trader.needsReviewFields && Object.keys(trader.needsReviewFields).length > 0 && (
                    <Badge
                      variant="outline"
                      className="bg-amber-50 text-amber-800 border-amber-300"
                      title={`Imported with issues: ${Object.entries(trader.needsReviewFields).map(([k, v]) => `${k} = "${v}"`).join("; ")}`}
                      data-testid="badge-needs-review"
                    >
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      Needs review
                    </Badge>
                  )}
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
                        {trader.createdAt ? new Date(trader.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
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
                    {trader.createdAt ? new Date(trader.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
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
              <TabsContent value={activeDetailTab}>
                {renderSectionContent(activeDetailTab)}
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

        <TraderDialogs />
      </OrganiserLayout>
    </TraderDetailContext.Provider>
  );
}
