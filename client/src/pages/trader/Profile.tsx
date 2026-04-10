import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { useState, useEffect } from "react";
import { Plus, Trash2, Loader2, Save, User, Mail, Phone, Globe, Instagram, Facebook, Utensils, Zap, Droplets, Flame, Truck, ChevronLeft, ChevronRight, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import type { Trader, Market } from "@shared/schema";

interface Contact {
  name: string;
  email: string;
  phone: string;
}

const DIETARY_OPTIONS = [
  { value: "vegan", label: "Vegan" },
  { value: "vegetarian", label: "Vegetarian" },
  { value: "gluten-free", label: "Gluten-Free" },
  { value: "halal", label: "Halal" },
  { value: "kosher", label: "Kosher" },
  { value: "dairy-free", label: "Dairy-Free" },
  { value: "nut-free", label: "Nut-Free" },
];

const QUALITY_STANDARDS_OPTIONS = [
  { value: "Organic or Biodynamic", label: "Organic or Biodynamic" },
  { value: "Free-range", label: "Free-range" },
  { value: "RSPCA Freedom Food Certified", label: "RSPCA Freedom Food Certified" },
  { value: "Sustainable/MSC Fish", label: "Sustainable/MSC Fish" },
  { value: "Fair Trade Certified", label: "Fair Trade Certified" },
];

const TRADING_DATES_OPTIONS = [
  { value: "regular", label: "Regular weekly trading" },
  { value: "one-off", label: "One-off dates only" },
];

const STALL_SIZES = [
  { value: "small", label: "Small (2m x 2m)" },
  { value: "medium", label: "Medium (3m x 3m)" },
  { value: "large", label: "Large (4m x 3m)" },
  { value: "extra-large", label: "Extra Large (6m x 3m)" },
];

const POWER_OPTIONS = [
  { value: "none", label: "No power needed" },
  { value: "0-500w", label: "0-500W (Light use)" },
  { value: "500-1000w", label: "500W-1kW (Standard)" },
  { value: "1000-2000w", label: "1kW-2kW (Heavy use)" },
  { value: "2000w+", label: "2kW+ (Industrial)" },
];

export default function Profile() {
  const [trader, setTrader] = useState<Trader | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);
  
  const [businessName, setBusinessName] = useState("");
  const [description, setDescription] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [instagram, setInstagram] = useState("");
  const [facebook, setFacebook] = useState("");
  const [foodSpecialization, setFoodSpecialization] = useState("");
  const [dietaryOptions, setDietaryOptions] = useState<string[]>([]);
  
  const [stallSize, setStallSize] = useState("");
  const [powerRequirements, setPowerRequirements] = useState("");
  const [waterRequired, setWaterRequired] = useState(false);
  const [gasUsage, setGasUsage] = useState(false);
  const [vehicleDimensions, setVehicleDimensions] = useState("");
  const [experience, setExperience] = useState("");
  const [tradingDates, setTradingDates] = useState("");
  const [qualityStandards, setQualityStandards] = useState<string[]>([]);

  const [allMarkets, setAllMarkets] = useState<Market[]>([]);
  const [traderMarkets, setTraderMarkets] = useState<Market[]>([]);
  const [calendarView, setCalendarView] = useState<'week' | 'month'>('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showOnlyMyMarkets, setShowOnlyMyMarkets] = useState(false);
  
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    const fetchTrader = async () => {
      if (!user?.entityId || user?.role !== 'trader') {
        setIsLoading(false);
        return;
      }
      try {
        const res = await fetch(`/api/traders/${user.entityId}`);
        if (res.ok) {
          const t = await res.json();
          if (t) {
            setTrader(t);
            setBusinessName(t.businessName || "");
            setDescription(t.description || "");
            setLogoUrl(t.logoUrl || "");
            setWebsiteUrl(t.websiteUrl || "");
            setInstagram(t.instagram || "");
            setFacebook(t.facebook || "");
            setFoodSpecialization(t.foodSpecialization || "");
            setDietaryOptions(t.dietaryOptions || []);
            setStallSize(t.stallSize || "");
            setPowerRequirements(t.powerRequirements || "");
            setWaterRequired(t.waterRequired || false);
            setGasUsage(t.gasUsage || false);
            setVehicleDimensions(t.vehicleDimensions || "");
            setExperience(t.experience || "");
            setTradingDates(t.tradingDates || "");
            setQualityStandards(t.qualityStandards || []);
            
            const names = t.contactNames && t.contactNames.length > 0 ? t.contactNames : [t.contactName];
            const emails = t.emails && t.emails.length > 0 ? t.emails : [t.email];
            const phones = t.phones && t.phones.length > 0 ? t.phones : [t.phone];
            
            const maxLength = Math.max(names.length, emails.length, phones.length);
            const contactsList: Contact[] = [];
            for (let i = 0; i < maxLength; i++) {
              contactsList.push({
                name: names[i] || "",
                email: emails[i] || "",
                phone: phones[i] || ""
              });
            }
            setContacts(contactsList);
          }
        }
      } catch (error) {
        console.error("Error fetching trader:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchTrader();
  }, [user]);

  useEffect(() => {
    const fetchMarkets = async () => {
      try {
        const allRes = await fetch('/api/markets');
        if (allRes.ok) {
          const data = await allRes.json();
          setAllMarkets(data);
        }
      } catch (error) {
        console.error("Error fetching all markets:", error);
      }
    };
    fetchMarkets();
  }, []);

  useEffect(() => {
    const fetchTraderMarkets = async () => {
      if (!trader) return;
      try {
        const res = await fetch(`/api/markets/trader/${trader.id}`);
        if (res.ok) {
          const data = await res.json();
          setTraderMarkets(data);
        }
      } catch (error) {
        console.error("Error fetching trader markets:", error);
      }
    };
    fetchTraderMarkets();
  }, [trader]);

  const traderMarketIds = new Set(traderMarkets.map(m => m.id));

  const generateWeekCalendar = () => {
    const days = [];
    const today = new Date();
    const marketsToShow = showOnlyMyMarkets ? traderMarkets : allMarkets;
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(currentDate);
      date.setDate(currentDate.getDate() + i);
      const dayMarkets = marketsToShow.filter(m => {
        const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        const marketStart = m.date;
        const marketEnd = m.endDate || m.date;
        return dateStr >= marketStart && dateStr <= marketEnd;
      });
      const myDayMarkets = traderMarkets.filter(m => {
        const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        const marketStart = m.date;
        const marketEnd = m.endDate || m.date;
        return dateStr >= marketStart && dateStr <= marketEnd;
      });
      days.push({
        date,
        dayName: date.toLocaleDateString('en-GB', { weekday: 'short' }),
        dayNumber: date.getDate(),
        isToday: date.toDateString() === today.toDateString(),
        markets: dayMarkets,
        myMarkets: myDayMarkets,
        hasMyMarket: myDayMarkets.length > 0,
        hasOtherMarket: dayMarkets.some(m => !traderMarketIds.has(m.id))
      });
    }
    return days;
  };

  const generateMonthCalendar = () => {
    const today = new Date();
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const marketsToShow = showOnlyMyMarkets ? traderMarkets : allMarkets;
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDayOfWeek = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
    
    const days: (null | {
      date: Date;
      dayNumber: number;
      isToday: boolean;
      markets: Market[];
      myMarkets: Market[];
      hasMyMarket: boolean;
      hasOtherMarket: boolean;
    })[] = [];
    
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }
    
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const date = new Date(year, month, day);
      const dayMarkets = marketsToShow.filter(m => {
        const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        const marketStart = m.date;
        const marketEnd = m.endDate || m.date;
        return dateStr >= marketStart && dateStr <= marketEnd;
      });
      const myDayMarkets = traderMarkets.filter(m => {
        const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        const marketStart = m.date;
        const marketEnd = m.endDate || m.date;
        return dateStr >= marketStart && dateStr <= marketEnd;
      });
      days.push({
        date,
        dayNumber: day,
        isToday: date.toDateString() === today.toDateString(),
        markets: dayMarkets,
        myMarkets: myDayMarkets,
        hasMyMarket: myDayMarkets.length > 0,
        hasOtherMarket: dayMarkets.some(m => !traderMarketIds.has(m.id))
      });
    }
    
    return days;
  };

  const navigatePrevious = () => {
    const newDate = new Date(currentDate);
    if (calendarView === 'week') {
      newDate.setDate(newDate.getDate() - 7);
    } else {
      newDate.setMonth(newDate.getMonth() - 1);
    }
    setCurrentDate(newDate);
  };

  const navigateNext = () => {
    const newDate = new Date(currentDate);
    if (calendarView === 'week') {
      newDate.setDate(newDate.getDate() + 7);
    } else {
      newDate.setMonth(newDate.getMonth() + 1);
    }
    setCurrentDate(newDate);
  };

  const weekDays = generateWeekCalendar();
  const monthDays = generateMonthCalendar();
  const weekdayHeaders = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const addContact = () => {
    setContacts([...contacts, { name: "", email: "", phone: "" }]);
  };

  const removeContact = (index: number) => {
    if (contacts.length > 1) {
      setContacts(contacts.filter((_, i) => i !== index));
    }
  };

  const updateContact = (index: number, field: keyof Contact, value: string) => {
    const updated = [...contacts];
    updated[index][field] = value;
    setContacts(updated);
  };

  const toggleDietaryOption = (option: string) => {
    if (dietaryOptions.includes(option)) {
      setDietaryOptions(dietaryOptions.filter(o => o !== option));
    } else {
      setDietaryOptions([...dietaryOptions, option]);
    }
  };

  const handleSave = async () => {
    if (!trader) return;
    
    const validContacts = contacts.filter(c => c.name.trim() !== "");
    if (validContacts.length === 0) {
      toast({
        title: "Error",
        description: "At least one contact name is required",
        variant: "destructive"
      });
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(`/api/traders/${trader.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName,
          contactName: validContacts[0].name,
          email: validContacts[0].email,
          phone: validContacts[0].phone,
          contactNames: validContacts.map(c => c.name),
          emails: validContacts.map(c => c.email),
          phones: validContacts.map(c => c.phone),
          description: description.trim() || null,
          logoUrl: logoUrl.trim() || null,
          websiteUrl: websiteUrl.trim() || null,
          instagram: instagram.trim() || null,
          facebook: facebook.trim() || null,
          foodSpecialization: foodSpecialization.trim() || null,
          dietaryOptions,
          stallSize: stallSize || null,
          powerRequirements: (powerRequirements && powerRequirements !== 'none') ? powerRequirements : null,
          waterRequired,
          gasUsage,
          vehicleDimensions: vehicleDimensions.trim() || null,
          experience: experience.trim() || null,
          tradingDates: tradingDates.trim() || null,
          qualityStandards
        })
      });

      if (res.ok) {
        toast({
          title: "Profile Updated",
          description: "Your business profile has been saved"
        });
      } else {
        throw new Error("Failed to save");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save profile",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 max-w-3xl">
        <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4 mb-6">
          <h1 className="text-3xl font-serif font-bold text-foreground">Business Profile</h1>
          <p className="text-muted-foreground mt-1">Manage your business details, contact information, and operational requirements</p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Contact Information</CardTitle>
                <CardDescription>Add multiple contacts for your business</CardDescription>
              </div>
              <Button onClick={addContact} variant="outline" size="sm" data-testid="button-add-contact">
                <Plus className="h-4 w-4 mr-1" /> Add Contact
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {contacts.map((contact, index) => (
                <div key={index} className="p-4 border rounded-lg bg-slate-50 relative">
                  {contacts.length > 1 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
                      onClick={() => removeContact(index)}
                      data-testid={`button-remove-contact-${index}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                  
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
                    Contact {index + 1}
                  </div>
                  
                  <div className="grid gap-4 md:grid-cols-3">
                    <div>
                      <Label className="flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5" /> Name
                      </Label>
                      <Input
                        value={contact.name}
                        onChange={(e) => updateContact(index, 'name', e.target.value)}
                        placeholder="Contact name"
                        autoComplete="name"
                        data-testid={`input-contact-name-${index}`}
                      />
                    </div>
                    <div>
                      <Label className="flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5" /> Email
                      </Label>
                      <Input
                        type="email"
                        value={contact.email}
                        onChange={(e) => updateContact(index, 'email', e.target.value)}
                        placeholder="email@example.com"
                        autoComplete="email"
                        data-testid={`input-contact-email-${index}`}
                      />
                    </div>
                    <div>
                      <Label className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5" /> Phone
                      </Label>
                      <Input
                        type="tel"
                        value={contact.phone}
                        onChange={(e) => updateContact(index, 'phone', e.target.value)}
                        placeholder="Phone number"
                        autoComplete="tel"
                        data-testid={`input-contact-phone-${index}`}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Operational Requirements</CardTitle>
            <CardDescription>What do you need to set up at a market?</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="stallSize" className="flex items-center gap-1.5">
                  Stall Size Preference
                </Label>
                <Select value={stallSize} onValueChange={setStallSize}>
                  <SelectTrigger data-testid="select-stall-size">
                    <SelectValue placeholder="Select stall size" />
                  </SelectTrigger>
                  <SelectContent>
                    {STALL_SIZES.map((size) => (
                      <SelectItem key={size.value} value={size.value}>
                        {size.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="powerRequirements" className="flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5" /> Power Requirements
                </Label>
                <Select value={powerRequirements} onValueChange={setPowerRequirements}>
                  <SelectTrigger data-testid="select-power-requirements">
                    <SelectValue placeholder="Select power needs" />
                  </SelectTrigger>
                  <SelectContent>
                    {POWER_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-6">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="waterRequired"
                  checked={waterRequired}
                  onCheckedChange={(checked) => setWaterRequired(checked === true)}
                  data-testid="checkbox-water-required"
                />
                <Label htmlFor="waterRequired" className="flex items-center gap-1.5 cursor-pointer">
                  <Droplets className="h-4 w-4 text-blue-500" /> Water/Sink Required
                </Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="gasUsage"
                  checked={gasUsage}
                  onCheckedChange={(checked) => setGasUsage(checked === true)}
                  data-testid="checkbox-gas-usage"
                />
                <Label htmlFor="gasUsage" className="flex items-center gap-1.5 cursor-pointer">
                  <Flame className="h-4 w-4 text-orange-500" /> Uses Gas (LPG)
                </Label>
              </div>
            </div>
            
            <div>
              <Label htmlFor="vehicleDimensions" className="flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5" /> Vehicle Dimensions
              </Label>
              <Input
                id="vehicleDimensions"
                value={vehicleDimensions}
                onChange={(e) => setVehicleDimensions(e.target.value)}
                placeholder="e.g., 4m x 2.5m van, or food truck 6m x 2.2m"
                autoComplete="off"
                data-testid="input-vehicle-dimensions"
              />
              <p className="text-xs text-muted-foreground mt-1">Only required if you use a vehicle for trading</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Business Information</CardTitle>
            <CardDescription>Tell customers about your business</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="businessName">Business Name</Label>
              <Input
                id="businessName"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Your business name"
                autoComplete="organization"
                data-testid="input-business-name"
              />
            </div>
            
            <div>
              <Label htmlFor="description">About Your Business</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your food offering, your story, what makes you unique..."
                rows={4}
                autoComplete="off"
                data-testid="input-description"
              />
            </div>
            
            <div>
              <Label htmlFor="logoUrl" className="flex items-center gap-1.5">
                Logo/Profile Photo URL
              </Label>
              <Input
                id="logoUrl"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://example.com/your-logo.jpg"
                autoComplete="off"
                data-testid="input-logo-url"
              />
              {logoUrl && (
                <div className="mt-2">
                  <img src={logoUrl} alt="Logo preview" className="h-20 w-20 rounded-lg object-cover border" data-testid="img-logo-preview" />
                </div>
              )}
            </div>
            
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <Label htmlFor="websiteUrl" className="flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5" /> Website
                </Label>
                <Input
                  id="websiteUrl"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://yourwebsite.com"
                  autoComplete="url"
                  data-testid="input-website-url"
                />
              </div>
              <div>
                <Label htmlFor="instagram" className="flex items-center gap-1.5">
                  <Instagram className="h-3.5 w-3.5" /> Instagram
                </Label>
                <Input
                  id="instagram"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  placeholder="@yourbusiness"
                  autoComplete="off"
                  data-testid="input-instagram"
                />
              </div>
              <div>
                <Label htmlFor="facebook" className="flex items-center gap-1.5">
                  <Facebook className="h-3.5 w-3.5" /> Facebook
                </Label>
                <Input
                  id="facebook"
                  value={facebook}
                  onChange={(e) => setFacebook(e.target.value)}
                  placeholder="facebook.com/yourbusiness"
                  autoComplete="off"
                  data-testid="input-facebook"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Utensils className="h-5 w-5" /> Food Details
            </CardTitle>
            <CardDescription>What type of food do you offer?</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="foodSpecialization">Food Category / Specialization</Label>
              <Input
                id="foodSpecialization"
                value={foodSpecialization}
                onChange={(e) => setFoodSpecialization(e.target.value)}
                placeholder="e.g., Mexican Street Food, Artisan Bakery, Korean BBQ..."
                autoComplete="off"
                data-testid="input-food-specialization"
              />
            </div>
            
            <div>
              <Label>Dietary Options Available</Label>
              <p className="text-sm text-muted-foreground mb-2">Select all that apply to your menu</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {DIETARY_OPTIONS.map((option) => (
                  <div 
                    key={option.value}
                    className="flex items-center space-x-2"
                  >
                    <Checkbox
                      id={`dietary-${option.value}`}
                      checked={dietaryOptions.includes(option.value)}
                      onCheckedChange={() => toggleDietaryOption(option.value)}
                      data-testid={`checkbox-dietary-${option.value}`}
                    />
                    <Label 
                      htmlFor={`dietary-${option.value}`}
                      className="text-sm font-normal cursor-pointer"
                    >
                      {option.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Experience & Trading Preferences</CardTitle>
            <CardDescription>Your market experience and trading schedule preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="experience">Market Experience</Label>
              <Textarea
                id="experience"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                placeholder="List any festivals or markets you have recently traded at..."
                rows={3}
                autoComplete="off"
                data-testid="input-experience"
              />
            </div>

            <div>
              <Label htmlFor="tradingDates">Trading Dates Preference</Label>
              <Select value={tradingDates} onValueChange={setTradingDates}>
                <SelectTrigger data-testid="select-trading-dates">
                  <SelectValue placeholder="Select trading preference" />
                </SelectTrigger>
                <SelectContent>
                  {TRADING_DATES_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Quality & Welfare Standards</Label>
              <p className="text-sm text-muted-foreground mb-2">Select all that apply to your ingredients</p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {QUALITY_STANDARDS_OPTIONS.map((option) => (
                  <div key={option.value} className="flex items-center space-x-2">
                    <Checkbox
                      id={`quality-${option.value}`}
                      checked={qualityStandards.includes(option.value)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setQualityStandards([...qualityStandards, option.value]);
                        } else {
                          setQualityStandards(qualityStandards.filter(q => q !== option.value));
                        }
                      }}
                      data-testid={`checkbox-quality-${option.value}`}
                    />
                    <Label
                      htmlFor={`quality-${option.value}`}
                      className="text-sm font-normal cursor-pointer"
                    >
                      {option.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" /> Market Calendar
                </CardTitle>
                <CardDescription>
                  {calendarView === 'week' 
                    ? `Week of ${currentDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
                    : currentDate.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
                  }
                </CardDescription>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Label htmlFor="show-my-markets" className="text-sm font-normal">
                    My markets only
                  </Label>
                  <Switch
                    id="show-my-markets"
                    checked={showOnlyMyMarkets}
                    onCheckedChange={setShowOnlyMyMarkets}
                    data-testid="switch-my-markets"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button 
                    variant="outline" 
                    size="icon" 
                    aria-label="Previous"
                    onClick={navigatePrevious}
                    data-testid="button-calendar-prev"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Select value={calendarView} onValueChange={(value: 'week' | 'month') => setCalendarView(value)}>
                    <SelectTrigger className="w-[100px]" data-testid="select-calendar-view">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="week">Week</SelectItem>
                      <SelectItem value="month">Month</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button 
                    variant="outline" 
                    size="icon" 
                    aria-label="Next"
                    onClick={navigateNext}
                    data-testid="button-calendar-next"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="mb-4 flex flex-wrap items-center gap-4 sm:gap-6 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-primary"></div>
                <span className="text-muted-foreground">Your markets</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-gray-300"></div>
                <span className="text-muted-foreground">Other markets</span>
              </div>
            </div>
            
            {calendarView === 'week' ? (
              <div className="overflow-x-auto">
              <div className="grid grid-cols-7 gap-2 min-w-[500px]">
                {weekDays.map((day, index) => (
                  <div 
                    key={index}
                    data-testid={`calendar-day-${index}`}
                    className={`relative flex flex-col items-center p-3 rounded-lg transition-all ${
                      day.isToday 
                        ? 'ring-2 ring-primary ring-offset-2' 
                        : ''
                    } ${
                      day.hasMyMarket
                        ? 'bg-primary/10 border-2 border-primary'
                        : day.markets.length > 0
                          ? 'bg-gray-100 border border-gray-200'
                          : 'bg-muted/30 hover:bg-muted/50'
                    }`}
                  >
                    <span className="text-xs font-medium text-muted-foreground">
                      {day.dayName}
                    </span>
                    <span className="text-xl font-bold mt-1">
                      {day.dayNumber}
                    </span>
                    {day.markets.length > 0 && (
                      <div className="flex gap-1 mt-1">
                        {day.hasMyMarket && (
                          <div className="w-2 h-2 rounded-full bg-primary"></div>
                        )}
                        {day.hasOtherMarket && (
                          <div className="w-2 h-2 rounded-full bg-gray-400"></div>
                        )}
                      </div>
                    )}
                    {day.markets.length > 0 && (
                      <span className={`text-[10px] mt-1 text-center truncate w-full ${
                        day.hasMyMarket ? 'text-primary font-medium' : 'text-muted-foreground'
                      }`}>
                        {day.markets[0]?.name}
                      </span>
                    )}
                  </div>
                ))}
              </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
              <div className="min-w-[500px]">
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {weekdayHeaders.map((day) => (
                    <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">
                      {day}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {monthDays.map((day, index) => (
                    <div 
                      key={index}
                      data-testid={`calendar-month-day-${index}`}
                      className={`relative flex flex-col items-center justify-center p-2 min-h-[60px] rounded-lg transition-all ${
                        day === null 
                          ? '' 
                          : day.isToday 
                            ? 'ring-2 ring-primary ring-offset-1' 
                            : ''
                      } ${
                        day === null
                          ? ''
                          : day.hasMyMarket
                            ? 'bg-primary/10 border border-primary'
                            : day.markets.length > 0
                              ? 'bg-gray-100 border border-gray-200'
                              : 'bg-muted/20 hover:bg-muted/40'
                      }`}
                    >
                      {day !== null && (
                        <>
                          <span className="text-sm font-medium">
                            {day.dayNumber}
                          </span>
                          {day.markets.length > 0 && (
                            <div className="flex gap-1 mt-1">
                              {day.hasMyMarket && (
                                <div className="w-1.5 h-1.5 rounded-full bg-primary"></div>
                              )}
                              {day.hasOtherMarket && (
                                <div className="w-1.5 h-1.5 rounded-full bg-gray-400"></div>
                              )}
                            </div>
                          )}
                          {day.markets.length > 0 && (
                            <span className={`text-[8px] mt-1 text-center truncate w-full ${
                              day.hasMyMarket ? 'text-primary font-medium' : 'text-muted-foreground'
                            }`}>
                              {day.markets[0]?.name}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end pb-8">
          <Button onClick={handleSave} disabled={isSaving} size="lg" data-testid="button-save-profile">
            {isSaving ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save All Changes
          </Button>
        </div>
      </div>
    </Layout>
  );
}
