import React from "react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users } from "lucide-react";
import type { TraderListItem, TraderMarketInvitation } from "@shared/schema";

interface TraderBookingsListProps {
  invitedTraders: TraderListItem[];
  invitations: TraderMarketInvitation[];
}

export function TraderBookingsList({ invitedTraders, invitations }: TraderBookingsListProps) {
  if (invitedTraders.length === 0) {
    return (
      <div className="text-center py-8 bg-muted/20 rounded-lg border border-dashed">
        <Users className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-muted-foreground">No traders invited yet</p>
        <p className="text-sm text-muted-foreground">Click "Invite Traders" to add traders to this market</p>
      </div>
    );
  }

  return (
    <>
      {invitedTraders.map(trader => {
        const invitation = invitations.find(inv => inv.traderId === trader.id);
        return (
          <div key={trader.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-slate-50 transition-colors">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                {trader.businessName.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <Link href={`/organiser/traders/${trader.id}`}>
                  <h4 className="font-semibold text-sm text-primary hover:underline cursor-pointer" data-testid={`link-trader-${trader.id}`}>{trader.businessName}</h4>
                </Link>
                <p className="text-xs text-muted-foreground">{trader.category} • {trader.contactName}</p>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <div className="text-right">
                <Badge
                  variant="outline"
                  className={`mb-1 ${
                    invitation?.status === 'accepted'
                      ? 'bg-green-50 text-green-700 border-green-200'
                      : invitation?.status === 'declined'
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {invitation?.status === 'accepted' ? 'Accepted' : invitation?.status === 'declined' ? 'Declined' : 'Pending'}
                </Badge>
                {invitation?.stallNumber && (
                  <p className="text-xs text-muted-foreground">Stall {invitation.stallNumber}</p>
                )}
              </div>
              <Button variant="ghost" size="icon">
                <div className="flex gap-1">
                  <div className="w-1 h-1 bg-slate-400 rounded-full" />
                  <div className="w-1 h-1 bg-slate-400 rounded-full" />
                  <div className="w-1 h-1 bg-slate-400 rounded-full" />
                </div>
              </Button>
            </div>
          </div>
        );
      })}
    </>
  );
}
