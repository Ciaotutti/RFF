import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  User, 
  Phone, 
  Mail, 
  FileText,
  Search,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  Eye,
  XCircle
} from "lucide-react";
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Plus } from "lucide-react";
import type { Trader, ComplianceDocument, TraderNote } from "@shared/schema";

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

export default function TraderProfiles() {
  const [searchTerm, setSearchTerm] = useState("");
  const [traders, setTraders] = useState<Trader[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTrader, setSelectedTrader] = useState<Trader | null>(null);
  const [traderDocuments, setTraderDocuments] = useState<ComplianceDocument[]>([]);
  const [loadingDocuments, setLoadingDocuments] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [traderNotesList, setTraderNotesList] = useState<TraderNote[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [newNoteContent, setNewNoteContent] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchTraders();
  }, []);

  const fetchTraders = async () => {
    try {
      const res = await fetch('/api/traders');
      if (res.ok) {
        const data = await res.json();
        setTraders(data);
      }
    } catch (error) {
      console.error('Failed to fetch traders:', error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load traders. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTraderDocuments = async (traderId: string) => {
    setLoadingDocuments(true);
    try {
      const res = await fetch(`/api/documents/trader/${traderId}`);
      if (res.ok) {
        const data = await res.json();
        setTraderDocuments(data);
      }
    } catch (error) {
      console.error('Failed to fetch documents:', error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load documents. Please try again." });
    } finally {
      setLoadingDocuments(false);
    }
  };

  const filteredTraders = traders.filter(trader => {
    return searchTerm === "" ||
      trader.contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      trader.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      trader.category.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const fetchTraderNotes = async (traderId: string) => {
    setLoadingNotes(true);
    try {
      const res = await fetch(`/api/traders/${traderId}/notes`);
      if (res.ok) {
        const data = await res.json();
        setTraderNotesList(data);
      }
    } catch (error) {
      console.error('Failed to fetch notes:', error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load notes. Please try again." });
    } finally {
      setLoadingNotes(false);
    }
  };

  const handleAddNote = async () => {
    if (!selectedTrader || !newNoteContent.trim()) return;
    setSavingNote(true);
    try {
      const res = await fetch(`/api/traders/${selectedTrader.id}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: 'Market Manager',
          authorRole: 'market_manager',
          content: newNoteContent.trim()
        })
      });
      if (res.ok) {
        const note = await res.json();
        setTraderNotesList(prev => [note, ...prev]);
        setNewNoteContent("");
        toast({ title: "Note Added", description: "Your note has been saved." });
      } else {
        throw new Error('Failed to save note');
      }
    } catch (error) {
      console.error('Failed to save note:', error);
      toast({ variant: "destructive", title: "Error", description: "Failed to save note." });
    } finally {
      setSavingNote(false);
    }
  };

  const openTraderProfile = (trader: Trader) => {
    setSelectedTrader(trader);
    setDialogOpen(true);
    setNewNoteContent("");
    fetchTraderDocuments(trader.id);
    fetchTraderNotes(trader.id);
  };

  const getDocumentStats = () => {
    const approved = traderDocuments.filter(d => d.status === 'approved').length;
    const pending = traderDocuments.filter(d => d.status === 'pending').length;
    const rejected = traderDocuments.filter(d => d.status === 'rejected').length;
    return { approved, pending, rejected, total: traderDocuments.length };
  };

  if (isLoading) {
    return (
      <MarketManagerLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </MarketManagerLayout>
    );
  }

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
              Trader Profiles
            </h1>
            <p className="text-muted-foreground mt-1">Quick access to trader documents, certifications, and contacts</p>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search traders..." 
              className="pl-9 w-[250px]"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              data-testid="input-search"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                  <User className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{traders.length}</p>
                  <p className="text-sm text-muted-foreground">Total Traders</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{traders.filter(t => t.status === 'active').length}</p>
                  <p className="text-sm text-muted-foreground">Active</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                  <Clock className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{traders.filter(t => t.status === 'pending').length}</p>
                  <p className="text-sm text-muted-foreground">Pending</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{traders.filter(t => t.status === 'incomplete' || t.status === 'suspended').length}</p>
                  <p className="text-sm text-muted-foreground">Issues</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle>All Traders</CardTitle>
          </CardHeader>
          <CardContent>
            {filteredTraders.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No traders found.</p>
            ) : (
              <div className="space-y-3">
                {filteredTraders.map((trader) => (
                  <div 
                    key={trader.id}
                    onClick={() => openTraderProfile(trader)}
                    className="p-4 rounded-lg border bg-card hover:shadow-md transition-all cursor-pointer"
                    data-testid={`trader-${trader.id}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <span className="text-lg font-bold text-primary">
                            {trader.businessName.split(' ').slice(0, 2).map(n => n[0]).join('')}
                          </span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-medium">{trader.businessName}</h3>
                            <Badge variant="outline" className={
                              trader.status === 'active' 
                                ? 'bg-green-100 text-green-700 border-green-200' 
                                : trader.status === 'pending'
                                ? 'bg-amber-100 text-amber-700 border-amber-200'
                                : 'bg-red-100 text-red-700 border-red-200'
                            }>
                              {trader.status.charAt(0).toUpperCase() + trader.status.slice(1)}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{trader.contactName} - {trader.category}</p>
                          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {trader.phone}
                            </span>
                            <span className="flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              {trader.email}
                            </span>
                          </div>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        View Profile
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            {selectedTrader && (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-2xl font-bold text-primary">
                        {selectedTrader.businessName.split(' ').slice(0, 2).map(n => n[0]).join('')}
                      </span>
                    </div>
                    <div>
                      <DialogTitle className="text-xl font-serif">{selectedTrader.businessName}</DialogTitle>
                      <p className="text-muted-foreground">{selectedTrader.contactName}</p>
                    </div>
                  </div>
                </DialogHeader>

                <Tabs defaultValue="details" className="mt-4">
                  <TabsList className="w-full">
                    <TabsTrigger value="details" className="flex-1">Details</TabsTrigger>
                    <TabsTrigger value="documents" className="flex-1">Documents</TabsTrigger>
                    <TabsTrigger value="notes" className="flex-1">Notes</TabsTrigger>
                  </TabsList>

                  <TabsContent value="details" className="mt-4 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 rounded-lg bg-muted/50">
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Category</p>
                        <p className="font-medium mt-1">{selectedTrader.category}</p>
                      </div>
                      <div className="p-4 rounded-lg bg-muted/50">
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Status</p>
                        <p className="font-medium mt-1 capitalize">{selectedTrader.status}</p>
                      </div>
                      <div className="p-4 rounded-lg bg-muted/50">
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Member Since</p>
                        <p className="font-medium mt-1">
                          {selectedTrader.createdAt 
                            ? new Date(selectedTrader.createdAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
                            : 'Unknown'}
                        </p>
                      </div>
                      <div className="p-4 rounded-lg bg-muted/50">
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Documents</p>
                        <p className="font-medium mt-1">{traderDocuments.length} uploaded</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="font-medium">Contact Information</h4>
                      <div className="space-y-2">
                        <a href={`tel:${selectedTrader.phone}`} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                          <Phone className="h-4 w-4 text-muted-foreground" />
                          <span>{selectedTrader.phone}</span>
                        </a>
                        <a href={`mailto:${selectedTrader.email}`} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                          <Mail className="h-4 w-4 text-muted-foreground" />
                          <span>{selectedTrader.email}</span>
                        </a>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="documents" className="mt-4 space-y-3">
                    {loadingDocuments ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      </div>
                    ) : traderDocuments.length === 0 ? (
                      <p className="text-center text-muted-foreground py-8">No documents uploaded yet.</p>
                    ) : (
                      <>
                        <div className="grid grid-cols-3 gap-2 mb-4">
                          <div className="text-center p-2 bg-green-50 rounded-lg">
                            <p className="text-lg font-bold text-green-600">{getDocumentStats().approved}</p>
                            <p className="text-xs text-green-600">Approved</p>
                          </div>
                          <div className="text-center p-2 bg-blue-50 rounded-lg">
                            <p className="text-lg font-bold text-blue-600">{getDocumentStats().pending}</p>
                            <p className="text-xs text-blue-600">Pending</p>
                          </div>
                          <div className="text-center p-2 bg-red-50 rounded-lg">
                            <p className="text-lg font-bold text-red-600">{getDocumentStats().rejected}</p>
                            <p className="text-xs text-red-600">Rejected</p>
                          </div>
                        </div>
                        {traderDocuments.map((doc) => {
                          const statusInfo = docStatusConfig[doc.status as keyof typeof docStatusConfig];
                          const StatusIcon = statusInfo?.icon || Clock;
                          const getDocExpiryBg = (expiryDate: string | null | undefined) => {
                            if (!expiryDate) return { bg: '', textClass: '', label: '' };
                            const expiry = new Date(expiryDate);
                            const now = new Date();
                            expiry.setHours(0, 0, 0, 0);
                            now.setHours(0, 0, 0, 0);
                            const daysLeft = Math.floor((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                            if (daysLeft <= 0) return { bg: 'bg-red-50 border-red-200', textClass: 'text-red-600', label: 'Expired' };
                            if (daysLeft <= 30) return { bg: 'bg-orange-50 border-orange-200', textClass: 'text-orange-600', label: `Expires in ${daysLeft}d` };
                            return { bg: '', textClass: '', label: '' };
                          };
                          const expiryInfo = getDocExpiryBg(doc.expiryDate);
                          return (
                            <div key={doc.id} className={`flex items-center justify-between p-4 rounded-lg border ${expiryInfo.bg}`}>
                              <div className="flex items-center gap-3">
                                <FileText className="h-5 w-5 text-muted-foreground" />
                                <div>
                                  <p className="font-medium">
                                  {DOCUMENT_TYPE_LABELS[doc.documentType] || 
                                    doc.documentType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                                </p>
                                  <p className="text-sm text-muted-foreground">{doc.fileName}</p>
                                  {doc.expiryDate && <p className={`text-xs ${expiryInfo.textClass || 'text-muted-foreground'}`}>Expires: {doc.expiryDate}{expiryInfo.label ? ` (${expiryInfo.label})` : ''}</p>}
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge className={statusInfo?.color || 'bg-gray-100 text-gray-700'}>
                                  <StatusIcon className="h-3 w-3 mr-1" />
                                  {statusInfo?.label || doc.status}
                                </Badge>
                                {doc.fileUrl && (
                                  <>
                                    <Button 
                                      variant="ghost" 
                                      size="icon"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        window.open(doc.fileUrl, '_blank');
                                      }}
                                      title="View document"
                                      data-testid={`view-document-${doc.id}`}
                                    >
                                      <Eye className="h-4 w-4" />
                                    </Button>
                                    <Button 
                                      variant="ghost" 
                                      size="icon"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const link = document.createElement('a');
                                        link.href = doc.fileUrl;
                                        link.download = doc.fileName;
                                        link.click();
                                      }}
                                      title="Download document"
                                      data-testid={`download-document-${doc.id}`}
                                    >
                                      <Download className="h-4 w-4" />
                                    </Button>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </>
                    )}
                  </TabsContent>

                  <TabsContent value="notes" className="mt-4 space-y-3">
                    <div className="flex gap-2">
                      <Textarea
                        placeholder="Add a note..."
                        rows={2}
                        value={newNoteContent}
                        onChange={(e) => setNewNoteContent(e.target.value)}
                        className="text-sm"
                        data-testid="input-mm-note"
                      />
                      <Button 
                        size="sm" 
                        className="shrink-0 self-end"
                        onClick={handleAddNote}
                        disabled={savingNote || !newNoteContent.trim()}
                        data-testid="button-mm-add-note"
                      >
                        {savingNote ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                      </Button>
                    </div>
                    {loadingNotes ? (
                      <div className="flex items-center justify-center py-6">
                        <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      </div>
                    ) : traderNotesList.length === 0 ? (
                      <p className="text-center text-muted-foreground py-6">No notes for this trader.</p>
                    ) : (
                      <div className="max-h-[300px] overflow-y-auto space-y-3 pr-1" data-testid="mm-notes-timeline">
                        {traderNotesList.map((note) => (
                          <div key={note.id} className="border-l-2 border-primary/20 pl-3 py-1" data-testid={`mm-note-${note.id}`}>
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
                  </TabsContent>
                </Tabs>

                <div className="flex gap-2 mt-4 pt-4 border-t">
                  <Button variant="outline" className="flex-1 gap-2" asChild>
                    <a href={`tel:${selectedTrader.phone}`}>
                      <Phone className="h-4 w-4" />
                      Call
                    </a>
                  </Button>
                  <Button variant="outline" className="flex-1 gap-2" asChild>
                    <a href={`mailto:${selectedTrader.email}`}>
                      <Mail className="h-4 w-4" />
                      Email
                    </a>
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </MarketManagerLayout>
  );
}
