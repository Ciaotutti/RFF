import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useState, useEffect } from "react";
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
  CalendarDays,
  TrendingUp,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Send,
  Plus
} from "lucide-react";
import { Link, useRoute } from "wouter";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Trader, MarketCategory, TraderCategoryAccess, ComplianceDocument, TraderNote } from "@shared/schema";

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

export default function OrganiserTraderDetail() {
  const [match, params] = useRoute("/organiser/traders/:id");
  const { toast } = useToast();
  const [trader, setTrader] = useState<Trader | null>(null);
  const [categories, setCategories] = useState<MarketCategory[]>([]);
  const [categoryAccess, setCategoryAccess] = useState<TraderCategoryAccess[]>([]);
  const [marketsAttended, setMarketsAttended] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [togglingCategory, setTogglingCategory] = useState<string | null>(null);
  
  const [messageDialogOpen, setMessageDialogOpen] = useState(false);
  const [messageSubject, setMessageSubject] = useState("");
  const [messageContent, setMessageContent] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  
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
  
  const [bookingSummaryDialogOpen, setBookingSummaryDialogOpen] = useState(false);
  const [summaryStartDate, setSummaryStartDate] = useState('');
  const [summaryEndDate, setSummaryEndDate] = useState('');
  const [summaryPreview, setSummaryPreview] = useState<{ bookings: any[]; totalBookings: number } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [sendingSummary, setSendingSummary] = useState(false);
  
  const traderId = params?.id;

  useEffect(() => {
    if (traderId) {
      fetchData();
    }
  }, [traderId]);

  const fetchData = async () => {
    try {
      const [traderRes, categoriesRes, accessRes, checkInsRes, documentsRes, notesRes] = await Promise.all([
        fetch(`/api/traders/${traderId}`),
        fetch('/api/market-categories'),
        fetch(`/api/category-access/trader/${traderId}`),
        fetch(`/api/traders/${traderId}/check-ins`),
        fetch(`/api/documents/trader/${traderId}`),
        fetch(`/api/traders/${traderId}/notes`)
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
        const attended = checkInsData.filter((c: { status: string }) => c.status === 'checked-in').length;
        setMarketsAttended(attended);
      }
      if (documentsRes.ok) {
        const documentsData = await documentsRes.json();
        setComplianceDocuments(documentsData);
      }
      if (notesRes.ok) {
        const notesData = await notesRes.json();
        setTraderNotes(notesData);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setIsLoading(false);
    }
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
        throw new Error('Failed to review document');
      }
    } catch (error) {
      console.error('Failed to review document:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update document status. Please try again.",
      });
    } finally {
      setReviewingDocId(null);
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

  const handleSendMessage = async () => {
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
        toast({
          title: "Message Sent",
          description: `Your message has been sent to ${trader?.businessName}.`,
        });
        setMessageDialogOpen(false);
        setMessageSubject("");
        setMessageContent("");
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

  const handleSaveNote = async () => {
    if (!traderId || !noteContent.trim()) return;
    
    setSavingNote(true);
    try {
      const res = await fetch(`/api/traders/${traderId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          authorName: 'Organiser',
          authorRole: 'organiser',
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

  const assignedCount = categoryAccess.length;

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/organiser/traders">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-serif font-bold">{trader.businessName}</h1>
              <Badge>{trader.status}</Badge>
            </div>
          </div>
          <Button variant="outline" onClick={() => setBookingSummaryDialogOpen(true)} data-testid="button-send-booking-summary">
            <Calendar className="mr-2 h-4 w-4" /> Send Booking Summary
          </Button>
          <Button variant="outline" onClick={() => setMessageDialogOpen(true)} data-testid="button-message-trader">
            <Mail className="mr-2 h-4 w-4" /> Message Trader
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Contact Details & Stats</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="shrink-0 bg-muted p-1.5 rounded">
                      <Users className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">Contact Person</p>
                      <p className="text-sm font-medium truncate">{trader.contactName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="shrink-0 bg-muted p-1.5 rounded">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">Email</p>
                      <a href={`mailto:${trader.email}`} className="text-sm font-medium text-primary hover:underline break-all">{trader.email}</a>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="shrink-0 bg-muted p-1.5 rounded">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">Phone</p>
                      <p className="text-sm font-medium">{trader.phone || 'Not provided'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="shrink-0 bg-muted p-1.5 rounded">
                      <Badge variant="secondary" className="h-6 w-6 flex items-center justify-center p-0 text-xs">{trader.category.charAt(0)}</Badge>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">Category</p>
                      <p className="text-sm font-medium">{trader.category}</p>
                    </div>
                  </div>
                </div>

                <Separator className="my-4" />

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div data-testid="stat-date-joined" className="space-y-1">
                    <div className="mx-auto bg-muted p-1.5 rounded w-fit">
                      <CalendarDays className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <p className="text-sm font-semibold">
                      {trader.createdAt ? new Date(trader.createdAt).toLocaleDateString('en-GB', { 
                        day: 'numeric', 
                        month: 'short', 
                        year: 'numeric' 
                      }) : '—'}
                    </p>
                    <p className="text-xs text-muted-foreground">Joined</p>
                  </div>
                  <div data-testid="stat-markets-attended" className="space-y-1">
                    <div className="mx-auto bg-muted p-1.5 rounded w-fit">
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <p className="text-sm font-semibold">{marketsAttended}</p>
                    <p className="text-xs text-muted-foreground">Markets Attended</p>
                  </div>
                  <div data-testid="stat-compliance" className="space-y-1">
                    <div className="mx-auto p-1.5 rounded w-fit bg-muted">
                      {stats.approved === stats.total ? (
                        <ShieldCheck className="h-4 w-4 text-green-600" />
                      ) : stats.approved > 0 || stats.pending > 0 ? (
                        <ShieldAlert className="h-4 w-4 text-amber-600" />
                      ) : (
                        <ShieldX className="h-4 w-4 text-red-600" />
                      )}
                    </div>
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
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle>Notes</CardTitle>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setNoteDialogOpen(true)}
                  data-testid="button-add-note"
                >
                  <Plus className="h-3 w-3 mr-1" /> Add Note
                </Button>
              </CardHeader>
              <CardContent>
                {traderNotes.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">
                    No notes added for this trader.
                  </p>
                ) : (
                  <div className="max-h-[400px] overflow-y-auto space-y-3 pr-1" data-testid="notes-timeline">
                    {traderNotes.map((note) => (
                      <div key={note.id} className="border-l-2 border-primary/20 pl-3 py-1" data-testid={`note-${note.id}`}>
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
          </div>

          <div className="lg:col-span-2">
            <Tabs defaultValue="markets">
              <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent">
                <TabsTrigger 
                  value="markets" 
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3"
                  data-testid="tab-markets"
                >
                  Market Access
                  {assignedCount > 0 && (
                    <Badge variant="secondary" className="ml-2">{assignedCount}</Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger 
                  value="documents" 
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3"
                  data-testid="tab-documents"
                >
                  Documents & Compliance
                </TabsTrigger>
                <TabsTrigger 
                  value="bookings" 
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3"
                  data-testid="tab-bookings"
                >
                  Booking History
                </TabsTrigger>
              </TabsList>

              <TabsContent value="markets" className="space-y-4 mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <MapPin className="h-5 w-5" />
                      Manage Market Access
                    </CardTitle>
                    <CardDescription>
                      Toggle market venues on or off to control which events this trader can request spots for. 
                      When enabled, the trader will see all upcoming events at that venue and can submit booking requests.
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
                          
                          return (
                            <div 
                              key={category.id} 
                              className={`flex items-center justify-between p-4 rounded-lg border transition-colors ${
                                isAssigned ? 'bg-green-50 border-green-200' : 'bg-muted/30'
                              }`}
                              data-testid={`category-row-${category.id}`}
                            >
                              <div className="flex items-center gap-4">
                                <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                                  isAssigned ? 'bg-green-100' : 'bg-muted'
                                }`}>
                                  <MapPin className={`h-5 w-5 ${isAssigned ? 'text-green-600' : 'text-muted-foreground'}`} />
                                </div>
                                <div>
                                  <h4 className="font-medium">{category.name}</h4>
                                  {category.location && (
                                    <p className="text-sm text-muted-foreground">{category.location}</p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                {isAssigned && (
                                  <Badge className="bg-green-100 text-green-700 border-green-200">
                                    <CheckCircle2 className="h-3 w-3 mr-1" />
                                    Access Granted
                                  </Badge>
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
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="documents" className="space-y-6 mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Compliance Status</CardTitle>
                    <CardDescription>Overview of document compliance</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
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
                      
                      return (
                        <div 
                          key={docType}
                          className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg gap-4"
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
                                ) : (
                                  <Badge variant="outline" className="bg-amber-50 text-amber-600 border-amber-200">
                                    Not Uploaded
                                  </Badge>
                                )}
                              </div>
                              {doc && (
                                <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                                  <p>File: {doc.fileName}</p>
                                  {doc.expiryDate && <p>Expires: {doc.expiryDate}</p>}
                                  {doc.reviewNotes && (
                                    <p className={doc.status === 'rejected' ? 'text-red-600' : ''}>
                                      Notes: {doc.reviewNotes}
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2">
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
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="bookings" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Bookings</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground text-center py-4">No booking history yet.</p>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>

        <Dialog open={messageDialogOpen} onOpenChange={setMessageDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Message {trader.businessName}</DialogTitle>
              <DialogDescription>
                Send a message to this trader. They will receive it in their inbox.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  placeholder="Enter message subject..."
                  value={messageSubject}
                  onChange={(e) => setMessageSubject(e.target.value)}
                  data-testid="input-message-subject"
                />
              </div>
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
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setMessageDialogOpen(false)} data-testid="button-cancel-message">
                Cancel
              </Button>
              <Button 
                onClick={handleSendMessage} 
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
            </DialogFooter>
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
                  <Input
                    id="summaryStartDate"
                    type="date"
                    value={summaryStartDate}
                    onChange={(e) => { setSummaryStartDate(e.target.value); setSummaryPreview(null); }}
                    data-testid="input-summary-start-date"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="summaryEndDate">To</Label>
                  <Input
                    id="summaryEndDate"
                    type="date"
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
    </OrganiserLayout>
  );
}
