import { createContext, useContext } from "react";
import type { Trader, MarketCategory, TraderCategoryAccess, ComplianceDocument, TraderNote, ConversationThread, ConversationMessage, ScorecardFeedback, ScorecardNote, Market, TraderIssuePhoto } from "@shared/schema";
import type { PrimaryTag, TraderSubTags } from "@shared/tagConstants";

export type IssueLogEntry = {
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

export type ScorecardSummaryData = {
  attendance: { total: number; onTime: number; late: number; noShow: number; rate: number; punctualityRate: number };
  compliance: { total: number; approved: number; expired: number; rate: number };
  feedback: { count: number; avgAttitude: number; avgPresentation: number; avgOverallQuality: number; avgProduce: number; avgRules: number };
  overallScore: number;
};

export interface TraderDetailContextType {
  trader: Trader;
  traderId: string;
  categories: MarketCategory[];
  categoryAccess: TraderCategoryAccess[];
  marketsAttended: number;
  complianceDocuments: ComplianceDocument[];
  traderNotes: TraderNote[];
  scorecardSummary: ScorecardSummaryData | null;
  scorecardFeedbackList: ScorecardFeedback[];
  scorecardNotes: ScorecardNote[];
  scorecardMarkets: Market[];

  isEditingProfile: boolean;
  setIsEditingProfile: (v: boolean) => void;
  profileEditForm: Record<string, any>;
  setProfileEditForm: (v: Record<string, any>) => void;
  savingProfile: boolean;
  startEditingProfile: () => void;
  saveProfileEdit: () => Promise<void>;

  togglingCategory: string | null;
  editingMarketTags: string | null;
  setEditingMarketTags: (v: string | null) => void;
  editMarketPrimaryTag: PrimaryTag | "";
  setEditMarketPrimaryTag: (v: PrimaryTag | "") => void;
  editMarketSubTags: TraderSubTags;
  setEditMarketSubTags: React.Dispatch<React.SetStateAction<TraderSubTags>>;
  savingMarketTags: boolean;
  isCategoryAssigned: (categoryId: string) => boolean;
  toggleCategoryAccess: (category: MarketCategory) => Promise<void>;
  startEditingMarketTags: (categoryId: string) => void;
  saveMarketTags: (categoryId: string) => Promise<void>;
  getAccessTagDisplay: (categoryId: string) => { primaryTag: string; isOverride: boolean; subTags?: string | null } | null;

  reviewingDocId: string | null;
  reviewDialogOpen: boolean;
  setReviewDialogOpen: (v: boolean) => void;
  reviewStatus: 'approved' | 'rejected';
  reviewNotes: string;
  setReviewNotes: (v: string) => void;
  selectedDocForReview: ComplianceDocument | null;
  openReviewDialog: (doc: ComplianceDocument, status: 'approved' | 'rejected') => void;
  handleReviewSubmit: () => Promise<void>;

  uploadDialogOpen: boolean;
  setUploadDialogOpen: (v: boolean) => void;
  uploadDocType: string;
  uploadFile: File | null;
  setUploadFile: (v: File | null) => void;
  uploadExpiryDate: string;
  setUploadExpiryDate: (v: string) => void;
  isUploading: boolean;
  isReplacing: boolean;
  uploadFileInputRef: React.RefObject<HTMLInputElement | null>;
  openUploadDialog: (docType: string, replacing: boolean) => void;
  handleDocumentUpload: () => Promise<void>;

  getDocumentByType: (docType: string) => ComplianceDocument | null;
  stats: { total: number; approved: number; pending: number; rejected: number; missing: number };

  noteDialogOpen: boolean;
  setNoteDialogOpen: (v: boolean) => void;
  noteContent: string;
  setNoteContent: (v: string) => void;
  savingNote: boolean;
  handleSaveNote: () => Promise<void>;

  showScorecardFeedbackDialog: boolean;
  setShowScorecardFeedbackDialog: (v: boolean) => void;
  showScorecardNoteDialog: boolean;
  setShowScorecardNoteDialog: (v: boolean) => void;
  scorecardFeedbackData: { attitudeRating: number; presentationRating: number; rulesRating: number; overallQualityRating: number; produceRating: number; comment: string };
  setScorecardFeedbackData: React.Dispatch<React.SetStateAction<{ attitudeRating: number; presentationRating: number; rulesRating: number; overallQualityRating: number; produceRating: number; comment: string }>>;
  scorecardNoteData: { noteType: string; content: string };
  setScorecardNoteData: React.Dispatch<React.SetStateAction<{ noteType: string; content: string }>>;
  submittingScorecardFeedback: boolean;
  submittingScorecardNote: boolean;
  deletingScorecardNote: string | null;
  handleSubmitScorecardFeedback: () => Promise<void>;
  handleSubmitScorecardNote: () => Promise<void>;
  handleDeleteScorecardNote: (noteId: string) => Promise<void>;
  getScorecardMarketName: (marketId: string | null) => string;

  issueLogEntries: IssueLogEntry[];
  issueLogLoading: boolean;
  issueLogFilter: string;
  setIssueLogFilter: (v: string) => void;
  issuePhotoDialogOpen: boolean;
  setIssuePhotoDialogOpen: (v: boolean) => void;
  issuePhotoFiles: File[];
  setIssuePhotoFiles: (v: File[]) => void;
  issuePhotoCaptions: string[];
  setIssuePhotoCaptions: (v: string[]) => void;
  issuePhotoNoteId: string;
  setIssuePhotoNoteId: (v: string) => void;
  issuePhotoScorecardNoteId: string;
  setIssuePhotoScorecardNoteId: (v: string) => void;
  uploadingIssuePhotos: boolean;
  fullSizePhoto: string | null;
  setFullSizePhoto: (v: string | null) => void;
  deletingPhotoId: string | null;
  issuePhotoInputRef: React.RefObject<HTMLInputElement | null>;
  handleUploadIssuePhotos: () => Promise<void>;
  handleDeleteIssuePhoto: (photoId: string) => Promise<void>;
  getIssueTypeLabel: (type: string, category: string) => string;
  getIssueTypeBadgeColor: (type: string, category: string) => string;
  getSeverityBadge: (severity?: string) => React.ReactNode;

  calendarMonth: number;
  setCalendarMonth: (v: number) => void;
  calendarYear: number;
  setCalendarYear: (v: number) => void;
  calendarInvitations: any[];
  calendarAvailable: Market[];
  calendarLoading: boolean;
  calendarSelectedDate: string | null;
  setCalendarSelectedDate: (v: string | null) => void;

  messageDialogOpen: boolean;
  setMessageDialogOpen: (v: boolean) => void;
  messageSubject: string;
  setMessageSubject: (v: string) => void;
  messageContent: string;
  setMessageContent: (v: string) => void;
  sendingMessage: boolean;
  conversationThreads: ConversationThread[];
  selectedThreadId: string | null;
  setSelectedThreadId: (v: string | null) => void;
  threadMessages: ConversationMessage[];
  loadingThreads: boolean;
  loadingMessages: boolean;
  replyContent: string;
  setReplyContent: (v: string) => void;
  isNewThread: boolean;
  setIsNewThread: (v: boolean) => void;
  setThreadMessages: (v: ConversationMessage[]) => void;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  openMessageDialog: () => void;
  handleSendNewMessage: () => Promise<void>;
  handleSendReply: () => Promise<void>;

  bookingSummaryDialogOpen: boolean;
  setBookingSummaryDialogOpen: (v: boolean) => void;
  summaryStartDate: string;
  setSummaryStartDate: (v: string) => void;
  summaryEndDate: string;
  setSummaryEndDate: (v: string) => void;
  summaryPreview: { bookings: any[]; totalBookings: number } | null;
  setSummaryPreview: (v: { bookings: any[]; totalBookings: number } | null) => void;
  loadingPreview: boolean;
  sendingSummary: boolean;
  handlePreviewBookingSummary: () => Promise<void>;
  handleSendBookingSummary: () => Promise<void>;
}

const TraderDetailContext = createContext<TraderDetailContextType | null>(null);

export function useTraderDetail() {
  const ctx = useContext(TraderDetailContext);
  if (!ctx) throw new Error("useTraderDetail must be used within TraderDetailProvider");
  return ctx;
}

export default TraderDetailContext;
