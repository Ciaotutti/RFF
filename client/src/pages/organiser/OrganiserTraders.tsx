import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { mockTraders, Trader } from "@/lib/mockData";
import { Search, Filter, MoreHorizontal, FileText, CheckCircle2, AlertTriangle, XCircle, Clock } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function OrganiserTraders() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string>("all");

  const filteredTraders = mockTraders.filter(t => {
    const matchesSearch = t.businessName.toLowerCase().includes(search.toLowerCase()) || 
                          t.contactName.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "all" || t.status === filter;
    return matchesSearch && matchesFilter;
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

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Traders</h1>
            <p className="text-muted-foreground mt-1">Manage all registered traders and their compliance.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline">
              <Filter className="mr-2 h-4 w-4" /> Filter
            </Button>
            <Button>
              Export CSV
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-4 bg-white p-4 rounded-lg border shadow-sm">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by business name or contact..." 
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button 
              variant={filter === "all" ? "default" : "ghost"} 
              size="sm" 
              onClick={() => setFilter("all")}
            >
              All
            </Button>
            <Button 
              variant={filter === "active" ? "default" : "ghost"} 
              size="sm" 
              onClick={() => setFilter("active")}
            >
              Active
            </Button>
            <Button 
              variant={filter === "pending" ? "default" : "ghost"} 
              size="sm" 
              onClick={() => setFilter("pending")}
            >
              Pending
            </Button>
            <Button 
              variant={filter === "incomplete" ? "default" : "ghost"} 
              size="sm" 
              onClick={() => setFilter("incomplete")}
            >
              Incomplete
            </Button>
          </div>
        </div>

        <div className="border rounded-lg bg-white shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Business Name</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-center">Compliance</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTraders.map((trader) => (
                <TableRow key={trader.id} className="hover:bg-muted/50">
                  <TableCell className="font-medium">
                    <Link href={`/organiser/traders/${trader.id}`}>
                      <a className="hover:underline text-primary">{trader.businessName}</a>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span>{trader.contactName}</span>
                      <span className="text-xs text-muted-foreground">{trader.email}</span>
                    </div>
                  </TableCell>
                  <TableCell>{trader.category}</TableCell>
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
                           <DropdownMenuItem>View Profile</DropdownMenuItem>
                        </Link>
                        <DropdownMenuItem>View Documents</DropdownMenuItem>
                        <DropdownMenuItem>Send Message</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive">Suspend Trader</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {filteredTraders.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No traders found matching your search.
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
