import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { mockTraders, Trader, VENUES } from "@/lib/mockData";
import { Search, Filter, MoreHorizontal, FileText, CheckCircle2, AlertTriangle, XCircle, Clock, BarChart3, Store } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function OrganiserTraders() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [marketFilter, setMarketFilter] = useState<string>("all");

  const uniqueCategories = Array.from(new Set(mockTraders.map(t => t.category)));

  const filteredTraders = mockTraders.filter(t => {
    const matchesSearch = t.businessName.toLowerCase().includes(search.toLowerCase()) || 
                          t.contactName.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || t.status === statusFilter;
    const matchesCategory = categoryFilter === "all" || t.category === categoryFilter;
    const matchesMarket = marketFilter === "all" || (t.markets && (t.markets.includes("all") || t.markets.includes(marketFilter)));
    
    return matchesSearch && matchesStatus && matchesCategory && matchesMarket;
  });

  const getStatusBadge = (status: Trader['status']) => {
    switch(status) {
      case 'active': return <Badge className="bg-emerald-600 hover:bg-emerald-700">Active</Badge>;
      case 'pending': return <Badge variant="secondary" className="bg-blue-100 text-blue-700 hover:bg-blue-200">Pending</Badge>;
      case 'incomplete': return <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50">Incomplete</Badge>;
      case 'suspended': return <Badge variant="destructive">Suspended</Badge>;
      default: return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getComplianceIcon = (t: Trader) => {
    if (t.documents.pliStatus === 'expired' || t.documents.ramsStatus === 'rejected') {
      return <XCircle className="h-5 w-5 text-destructive" />;
    }
    if (t.documents.pliStatus === 'pending' || t.documents.ramsStatus === 'pending') {
      return <Clock className="h-5 w-5 text-amber-500" />;
    }
    if (t.status === 'incomplete') {
      return <AlertTriangle className="h-5 w-5 text-amber-500" />;
    }
    return <CheckCircle2 className="h-5 w-5 text-emerald-500" />;
  };

  // Mock function to generate random market counts for the matrix
  const getMarketCount = (id: string) => {
    const counts: {[key: string]: number} = {
      't-123': 45, 't-124': 12, 't-125': 0, 't-126': 8, 't-127': 22, 't-128': 15, 't-129': 0, 't-130': 30, 't-131': 5
    };
    return counts[id] || 0;
  };

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Trader Matrix</h1>
            <p className="text-muted-foreground mt-1">Comprehensive database of all traders, compliance, and history.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline">
              <BarChart3 className="mr-2 h-4 w-4" /> Reports
            </Button>
            <Button>
              Export Matrix CSV
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white p-4 rounded-lg border shadow-sm">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search traders..." 
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div>
            <Select value={marketFilter} onValueChange={setMarketFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by Market" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Markets</SelectItem>
                {VENUES.map(venue => (
                  <SelectItem key={venue} value={venue}>{venue}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {uniqueCategories.map(cat => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="incomplete">Incomplete</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="border rounded-lg bg-white shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Business Name</TableHead>
                <TableHead>Market Access</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead className="text-center">Markets Attended</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-center">Compliance</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTraders.map((trader) => (
                <TableRow key={trader.id} className="hover:bg-muted/50">
                  <TableCell className="font-medium">
                    <Link href={`/organiser/traders/${trader.id}`} className="hover:underline text-primary">
                      {trader.businessName}
                    </Link>
                  </TableCell>
                  <TableCell>
                     {trader.markets && trader.markets.includes("all") ? (
                       <Badge variant="secondary" className="bg-purple-50 text-purple-700 border-purple-200">All Markets</Badge>
                     ) : (
                       <div className="flex flex-wrap gap-1">
                         {trader.markets?.map(m => (
                           <Badge key={m} variant="outline" className="text-[10px] px-1 py-0 h-5">{m}</Badge>
                         ))}
                       </div>
                     )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="bg-slate-50">{trader.category}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-sm">{trader.contactName}</span>
                      <span className="text-xs text-muted-foreground">{trader.email}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="font-mono font-medium">{getMarketCount(trader.id)}</span>
                  </TableCell>
                  <TableCell>{getStatusBadge(trader.status)}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex justify-center" title="Compliance Status">
                      {getComplianceIcon(trader)}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <Link href={`/organiser/traders/${trader.id}`}>
                           <DropdownMenuItem>View Full Profile</DropdownMenuItem>
                        </Link>
                        <DropdownMenuItem>View Documents</DropdownMenuItem>
                        <DropdownMenuItem>History Log</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive">Suspend Trader</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {filteredTraders.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <Search className="h-8 w-8 text-slate-300" />
                      <p>No traders found matching your criteria.</p>
                      <Button variant="link" onClick={() => {setSearch(""); setStatusFilter("all"); setCategoryFilter("all");}}>
                        Clear all filters
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </OrganiserLayout>
  );
}
