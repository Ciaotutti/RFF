import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, MapPin, Clock, Loader2 } from "lucide-react";
import type { Market } from "@shared/schema";
import { useTraderDetail } from "./TraderDetailContext";

export default function CalendarSection() {
  const {
    calendarMonth, setCalendarMonth,
    calendarYear, setCalendarYear,
    calendarInvitations, calendarAvailable,
    calendarLoading, calendarSelectedDate, setCalendarSelectedDate,
  } = useTraderDetail();

  return (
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
  );
}
