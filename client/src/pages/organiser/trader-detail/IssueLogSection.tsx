import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Camera, Filter, FileText, Loader2, X } from "lucide-react";
import { useTraderDetail } from "./TraderDetailContext";

export default function IssueLogSection() {
  const {
    issueLogEntries, issueLogLoading, issueLogFilter, setIssueLogFilter,
    setIssuePhotoNoteId, setIssuePhotoScorecardNoteId,
    setIssuePhotoFiles, setIssuePhotoCaptions, setIssuePhotoDialogOpen,
    setFullSizePhoto, handleDeleteIssuePhoto, deletingPhotoId,
    getIssueTypeLabel, getIssueTypeBadgeColor, getSeverityBadge,
  } = useTraderDetail();

  return (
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
  );
}
