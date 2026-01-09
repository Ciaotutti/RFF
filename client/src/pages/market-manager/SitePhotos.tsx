import { useState, useRef } from "react";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { 
  Camera,
  Upload,
  Image,
  Clock,
  MapPin,
  Trash2,
  Download,
  Plus,
  X,
  Grid,
  List
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

interface Photo {
  id: string;
  url: string;
  caption: string;
  category: string;
  timestamp: string;
  location?: string;
}

const mockPhotos: Photo[] = [
  { id: "1", url: "https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=800&h=600&fit=crop", caption: "Main entrance setup complete", category: "Setup", timestamp: "09:30", location: "Main Gate" },
  { id: "2", url: "https://images.unsplash.com/photo-1533900298318-6b8da08a523e?w=800&h=600&fit=crop", caption: "Food stall row A", category: "Stalls", timestamp: "09:45", location: "Row A" },
  { id: "3", url: "https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=800&h=600&fit=crop", caption: "Busy market crowd", category: "General", timestamp: "11:00", location: "Central Area" },
  { id: "4", url: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&h=600&fit=crop", caption: "Fresh produce display", category: "Traders", timestamp: "10:15", location: "Row B" },
  { id: "5", url: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&h=600&fit=crop", caption: "Artisan crafts stall", category: "Traders", timestamp: "10:30", location: "Row C" },
  { id: "6", url: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=800&h=600&fit=crop", caption: "Weather conditions - overcast", category: "Weather", timestamp: "08:00", location: "Overview" },
];

const categories = ["All", "Setup", "Stalls", "Traders", "General", "Issues", "Weather", "Closing"];

export default function SitePhotos() {
  const { toast } = useToast();
  const [photos, setPhotos] = useState<Photo[]>(mockPhotos);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [newCaption, setNewCaption] = useState("");
  const [newCategory, setNewCategory] = useState("General");
  const [newLocation, setNewLocation] = useState("");
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredPhotos = selectedCategory === "All" 
    ? photos 
    : photos.filter(p => p.category === selectedCategory);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = () => {
    if (previewImage) {
      const newPhoto: Photo = {
        id: Date.now().toString(),
        url: previewImage,
        caption: newCaption || "Untitled photo",
        category: newCategory,
        timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        location: newLocation || undefined,
      };
      setPhotos([newPhoto, ...photos]);
      toast({
        title: "Photo Uploaded",
        description: "Your photo has been added to the gallery",
      });
      setUploadDialogOpen(false);
      setPreviewImage(null);
      setNewCaption("");
      setNewLocation("");
    }
  };

  const handleDelete = (photoId: string) => {
    setPhotos(photos.filter(p => p.id !== photoId));
    toast({
      title: "Photo Deleted",
      description: "The photo has been removed from the gallery",
    });
  };

  return (
    <MarketManagerLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight" data-testid="text-page-title">
              Site Photos
            </h1>
            <p className="text-slate-500 mt-1">Document the market day with photos</p>
          </div>
          <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700" data-testid="button-upload-photo">
                <Plus className="h-4 w-4" />
                Upload Photo
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Upload Photo</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                {previewImage ? (
                  <div className="relative">
                    <img 
                      src={previewImage} 
                      alt="Preview" 
                      className="w-full h-48 object-cover rounded-xl"
                    />
                    <Button 
                      variant="destructive" 
                      size="icon" 
                      className="absolute top-2 right-2"
                      onClick={() => setPreviewImage(null)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div 
                    className="border-2 border-dashed border-slate-200 rounded-xl p-8 text-center cursor-pointer hover:border-violet-400 hover:bg-violet-50/50 transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                    data-testid="dropzone-upload"
                  >
                    <Camera className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                    <p className="font-medium text-slate-700">Click to upload a photo</p>
                    <p className="text-sm text-slate-500 mt-1">or drag and drop</p>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileSelect}
                />
                <div className="space-y-3">
                  <Input
                    placeholder="Caption"
                    value={newCaption}
                    onChange={(e) => setNewCaption(e.target.value)}
                    data-testid="input-caption"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Select value={newCategory} onValueChange={setNewCategory}>
                      <SelectTrigger data-testid="select-category">
                        <SelectValue placeholder="Category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.filter(c => c !== "All").map(cat => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      placeholder="Location (optional)"
                      value={newLocation}
                      onChange={(e) => setNewLocation(e.target.value)}
                      data-testid="input-location"
                    />
                  </div>
                </div>
                <Button 
                  className="w-full bg-gradient-to-r from-violet-500 to-purple-600"
                  onClick={handleUpload}
                  disabled={!previewImage}
                  data-testid="button-confirm-upload"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Photo
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-violet-600">{photos.length}</p>
              <p className="text-sm text-slate-500">Total Photos</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-emerald-600">{photos.filter(p => p.category === "Setup").length}</p>
              <p className="text-sm text-slate-500">Setup Photos</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-blue-600">{photos.filter(p => p.category === "Traders").length}</p>
              <p className="text-sm text-slate-500">Trader Photos</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-amber-600">{photos.filter(p => p.category === "Issues").length}</p>
              <p className="text-sm text-slate-500">Issue Photos</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <div className="flex flex-wrap gap-2">
            {categories.map(cat => (
              <Button
                key={cat}
                variant={selectedCategory === cat ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(cat)}
                className={selectedCategory === cat ? "bg-gradient-to-r from-violet-500 to-purple-600" : ""}
                data-testid={`filter-${cat.toLowerCase()}`}
              >
                {cat}
              </Button>
            ))}
          </div>
          <div className="flex gap-1">
            <Button
              variant={viewMode === "grid" ? "default" : "ghost"}
              size="icon"
              onClick={() => setViewMode("grid")}
              data-testid="button-view-grid"
            >
              <Grid className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "default" : "ghost"}
              size="icon"
              onClick={() => setViewMode("list")}
              data-testid="button-view-list"
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Photo Grid/List */}
        {filteredPhotos.length === 0 ? (
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
            <CardContent className="p-12 text-center">
              <Image className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No photos in this category yet</p>
              <Button 
                variant="outline" 
                className="mt-4"
                onClick={() => setUploadDialogOpen(true)}
              >
                Upload First Photo
              </Button>
            </CardContent>
          </Card>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPhotos.map((photo) => (
              <Card 
                key={photo.id} 
                className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur overflow-hidden group"
                data-testid={`card-photo-${photo.id}`}
              >
                <div className="relative aspect-[4/3]">
                  <img 
                    src={photo.url} 
                    alt={photo.caption}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                      <div className="flex justify-between items-end">
                        <div>
                          <Badge variant="secondary" className="bg-white/20 text-white border-0 mb-2">
                            {photo.category}
                          </Badge>
                          <p className="text-white font-medium">{photo.caption}</p>
                        </div>
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" className="text-white hover:bg-white/20">
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            className="text-white hover:bg-red-500"
                            onClick={() => handleDelete(photo.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <CardContent className="p-3">
                  <div className="flex items-center justify-between text-sm text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {photo.timestamp}
                    </span>
                    {photo.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {photo.location}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPhotos.map((photo) => (
              <Card 
                key={photo.id} 
                className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur"
                data-testid={`card-photo-${photo.id}`}
              >
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <img 
                      src={photo.url} 
                      alt={photo.caption}
                      className="w-24 h-24 object-cover rounded-lg"
                    />
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <Badge variant="secondary" className="mb-2">{photo.category}</Badge>
                          <p className="font-medium text-slate-900">{photo.caption}</p>
                          <div className="flex items-center gap-4 mt-2 text-sm text-slate-500">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {photo.timestamp}
                            </span>
                            {photo.location && (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" /> {photo.location}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost">
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            className="text-red-500 hover:text-red-600 hover:bg-red-50"
                            onClick={() => handleDelete(photo.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </MarketManagerLayout>
  );
}
