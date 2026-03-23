import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Link } from "wouter";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

const CRAFT_MARKETS = [
  { id: "canopy-kings-cross", label: "Canopy Market, King's Cross" },
  { id: "elephant-park", label: "Elephant Park Market" },
];

const CRAFT_CATEGORIES = [
  "Fashion",
  "Ceramics",
  "Self-care and beauty",
  "Jewellery",
  "Sculpture",
  "Fine art, print and illustration",
  "Homewares",
  "Stationery and greetings cards",
  "Childrenswear",
  "Glass",
  "Candles and room scents",
  "Pet accessories",
  "Vintage",
  "Bags and accessories",
  "Leatherware",
];

interface CraftFormData {
  selectedMarkets: string[];
  otherMarket: string;
  tradingCommitmentConfirmed: boolean;
  tradingDates: string;
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  website: string;
  instagram: string;
  twitter: string;
  facebook: string;
  proposedOffer: string;
  marketingDescription: string;
  handmadeStatus: string;
  handmadeByYou: string;
  designedByYou: string;
  manufacturedParts: string;
  manufacturerDetails: string;
  ethicalSourcing: string;
  ethicalSourcingDetails: string;
  craftCategories: string[];
  craftCategoryOther: string;
  regulatoryCompliance: string;
  insuranceCommitment: boolean;
  invoiceName: string;
  invoiceAddress: string;
  invoiceCity: string;
  invoiceCounty: string;
  invoicePostcode: string;
  otherQuestions: string;
}

export default function CraftRegister() {
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);

  const [formData, setFormData] = useState<CraftFormData>({
    selectedMarkets: [],
    otherMarket: "",
    tradingCommitmentConfirmed: false,
    tradingDates: "",
    companyName: "",
    contactName: "",
    phone: "",
    email: "",
    website: "",
    instagram: "",
    twitter: "",
    facebook: "",
    proposedOffer: "",
    marketingDescription: "",
    handmadeStatus: "",
    handmadeByYou: "",
    designedByYou: "",
    manufacturedParts: "",
    manufacturerDetails: "",
    ethicalSourcing: "",
    ethicalSourcingDetails: "",
    craftCategories: [],
    craftCategoryOther: "",
    regulatoryCompliance: "",
    insuranceCommitment: false,
    invoiceName: "",
    invoiceAddress: "",
    invoiceCity: "",
    invoiceCounty: "",
    invoicePostcode: "",
    otherQuestions: "",
  });

  const submitMutation = useMutation({
    mutationFn: async (data: CraftFormData) => {
      const markets = [...data.selectedMarkets];
      if (data.otherMarket) markets.push(`Other: ${data.otherMarket}`);

      const payload: Record<string, unknown> = {
        applicationType: "craft",
        selectedMarkets: markets,
        tradingCommitmentConfirmed: data.tradingCommitmentConfirmed,
        tradingDates: data.tradingDates,
        companyName: data.companyName,
        contactName: data.contactName,
        phone: data.phone,
        email: data.email,
        website: data.website,
        instagram: data.instagram || undefined,
        twitter: data.twitter || undefined,
        facebook: data.facebook || undefined,
        proposedOffer: data.proposedOffer,
        uniqueDescription: data.proposedOffer,
        socialMedia: [data.instagram, data.twitter, data.facebook].filter(Boolean).join(", ") || "-",
        marketingDescription: data.marketingDescription,
        handmadeStatus: data.handmadeStatus || undefined,
        handmadeByYou: data.handmadeByYou || undefined,
        designedByYou: data.designedByYou || undefined,
        manufacturedParts: data.manufacturedParts || undefined,
        manufacturerDetails: data.manufacturerDetails || undefined,
        ethicalSourcing: data.ethicalSourcing || undefined,
        ethicalSourcingDetails: data.ethicalSourcingDetails || undefined,
        craftCategories: data.craftCategories,
        craftCategoryOther: data.craftCategoryOther || undefined,
        regulatoryCompliance: data.regulatoryCompliance || undefined,
        insuranceCommitment: data.insuranceCommitment,
        invoiceName: data.invoiceName || undefined,
        invoiceAddress: data.invoiceAddress || undefined,
        invoiceCity: data.invoiceCity || undefined,
        invoiceCounty: data.invoiceCounty || undefined,
        invoicePostcode: data.invoicePostcode || undefined,
        otherQuestions: data.otherQuestions || undefined,
      };
      const response = await apiRequest("POST", "/api/trader-applications", payload);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Application Submitted",
        description: "Thank you for your interest. We will review your application and get back to you.",
      });
      setSubmitted(true);
    },
    onError: (error: Error) => {
      toast({
        title: "Submission Failed",
        description: error.message || "There was an error submitting your application. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleMarketChange = (market: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      selectedMarkets: checked
        ? [...prev.selectedMarkets, market]
        : prev.selectedMarkets.filter(m => m !== market),
    }));
  };

  const handleCategoryChange = (category: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      craftCategories: checked
        ? [...prev.craftCategories, category]
        : prev.craftCategories.filter(c => c !== category),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMutation.mutate(formData);
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-muted/20 py-12 px-4 sm:px-6 lg:px-8 flex justify-center items-start">
        <Card className="w-full max-w-xl mt-16 animate-in slide-in-from-bottom-4 duration-500">
          <CardHeader className="text-center pb-2">
            <div className="flex justify-center mb-4">
              <CheckCircle2 className="h-16 w-16 text-green-600" />
            </div>
            <CardTitle className="text-3xl font-serif" data-testid="text-craft-application-submitted">Application Submitted</CardTitle>
            <CardDescription className="text-base mt-2">
              Thank you for your interest in trading at Canopy Market. Your application has been received and our team will review it shortly. No booking is confirmed until you have received a confirmation email.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center pt-4">
            <Link href="/login">
              <Button variant="outline" size="lg" className="font-serif" data-testid="button-back-to-login">
                <ArrowLeft className="h-4 w-4 mr-2" /> Back to Login
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/20 py-12 px-4 sm:px-6 lg:px-8 flex justify-center">
      <Card className="w-full max-w-3xl animate-in slide-in-from-bottom-4 duration-500">
        <CardHeader>
          <Link href="/login">
            <Button variant="ghost" size="sm" className="w-fit mb-4 -ml-2 text-muted-foreground">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back to Login
            </Button>
          </Link>
          <CardTitle className="text-3xl font-serif">Artist and Designer-maker Application Form</CardTitle>
          <CardDescription className="text-base mt-2 space-y-4">
            <p>
              Real Food Markets run several markets across London creating a platform for great quality, independent food producers and designer-makers. Canopy Market's craft is underpinned by independent curator, Dan Goode, a recognised talent scout, a speaker and mentor; Consultant Director of Handmade in Britain; judge for the annual Global Design Graduate Showcase and Founder of Making Goode.
            </p>
            <p>
              For all festivals and markets organised by Real Food Markets Ltd, traders are selected on the basis of quality and integrity of product. Quality is understood in terms of design, make and authenticity, and integrity extends to environmental and social responsibility. We look to promote the best in art, craft and design.
            </p>
            <p>
              A Canopy Market trader is an independent trader who produces a small range of affordable unique products fitting seamlessly into what we already have represented, while also suiting our customer base. We look for handmade work undertaken by the designer or maker themselves (as far as possible). Any production outside of a designer or maker's studio must be small-scale, preferably with a handmade element, and/or designed by them.
            </p>
            <p>
              We aim to make trading with us as simple as possible and provide market structures, provision of power and overnight security.
            </p>
            <p>
              We are accepting applications from independent designer-makers, artists and designers. Traders are selected on a basis of quality of product and stand presentation. Every weekend is curated and represents a balanced mixture of disciplines. No booking is confirmed until you have received a confirmation email.
            </p>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-8">

            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Market Selection</h3>

              <div className="space-y-3">
                <Label>Please select which market you are interested in applying to: *</Label>
                <div className="space-y-2">
                  {CRAFT_MARKETS.map(market => (
                    <div key={market.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`craft-${market.id}`}
                        checked={formData.selectedMarkets.includes(market.label)}
                        onCheckedChange={(checked) => handleMarketChange(market.label, checked as boolean)}
                        data-testid={`checkbox-craft-market-${market.id}`}
                      />
                      <Label htmlFor={`craft-${market.id}`} className="font-normal">{market.label}</Label>
                    </div>
                  ))}
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="craft-other-market"
                      checked={formData.otherMarket.length > 0}
                      onCheckedChange={() => {}}
                      data-testid="checkbox-craft-market-other"
                      className="opacity-50"
                      disabled
                    />
                    <Label htmlFor="craft-other-market" className="font-normal">Other:</Label>
                    <Input
                      placeholder="Please specify..."
                      value={formData.otherMarket}
                      onChange={(e) => setFormData(prev => ({ ...prev, otherMarket: e.target.value }))}
                      className="max-w-xs h-8"
                      data-testid="input-other-market"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-3">
                  <p className="text-sm font-medium text-amber-900">
                    Canopy Market runs from Friday-Sunday every week (and Mondays on Bank Holidays). To trade at Canopy Market, traders must commit to all trading days, we do not book smaller blocks of time.
                  </p>
                  <div className="flex items-start space-x-2">
                    <Checkbox
                      id="tradingCommitment"
                      checked={formData.tradingCommitmentConfirmed}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, tradingCommitmentConfirmed: checked as boolean }))}
                      required
                      data-testid="checkbox-trading-commitment"
                    />
                    <Label htmlFor="tradingCommitment" className="font-normal text-sm leading-relaxed">
                      Please confirm that you are aware that this is a requirement to trade *
                    </Label>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="tradingDates">When are you interested in trading? *</Label>
                <Input
                  id="tradingDates"
                  required
                  value={formData.tradingDates}
                  onChange={(e) => setFormData(prev => ({ ...prev, tradingDates: e.target.value }))}
                  data-testid="input-craft-trading-dates"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Company & Contact Information</h3>

              <div className="space-y-2">
                <Label htmlFor="craftCompanyName">Company name *</Label>
                <Input
                  id="craftCompanyName"
                  required
                  value={formData.companyName}
                  onChange={(e) => setFormData(prev => ({ ...prev, companyName: e.target.value }))}
                  data-testid="input-craft-company-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="craftContactName">Contact name *</Label>
                <Input
                  id="craftContactName"
                  required
                  value={formData.contactName}
                  onChange={(e) => setFormData(prev => ({ ...prev, contactName: e.target.value }))}
                  data-testid="input-craft-contact-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="craftPhone">Telephone number *</Label>
                <Input
                  id="craftPhone"
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  data-testid="input-craft-phone"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="craftEmail">Email address *</Label>
                <Input
                  id="craftEmail"
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  data-testid="input-craft-email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="craftWebsite">Website *</Label>
                <Input
                  id="craftWebsite"
                  placeholder="https://..."
                  required
                  value={formData.website}
                  onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value }))}
                  data-testid="input-craft-website"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="craftInstagram">Instagram</Label>
                <Input
                  id="craftInstagram"
                  placeholder="@yourhandle"
                  value={formData.instagram}
                  onChange={(e) => setFormData(prev => ({ ...prev, instagram: e.target.value }))}
                  data-testid="input-craft-instagram"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="craftTwitter">Twitter</Label>
                <Input
                  id="craftTwitter"
                  placeholder="@yourhandle"
                  value={formData.twitter}
                  onChange={(e) => setFormData(prev => ({ ...prev, twitter: e.target.value }))}
                  data-testid="input-craft-twitter"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="craftFacebook">Facebook</Label>
                <Input
                  id="craftFacebook"
                  placeholder="facebook.com/yourpage"
                  value={formData.facebook}
                  onChange={(e) => setFormData(prev => ({ ...prev, facebook: e.target.value }))}
                  data-testid="input-craft-facebook"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Work Description</h3>

              <div className="space-y-2">
                <Label htmlFor="craftProposedOffer">Please provide a description of the work you propose to bring, including the price range. *</Label>
                <Textarea
                  id="craftProposedOffer"
                  className="min-h-[100px]"
                  required
                  value={formData.proposedOffer}
                  onChange={(e) => setFormData(prev => ({ ...prev, proposedOffer: e.target.value }))}
                  data-testid="input-craft-proposed-offer"
                />
              </div>

              <div className="space-y-3">
                <Label>Is the work wholly handmade? *</Label>
                <RadioGroup
                  value={formData.handmadeStatus}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, handmadeStatus: value }))}
                  required
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="yes" id="handmade-yes" />
                    <Label htmlFor="handmade-yes" className="font-normal">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="no" id="handmade-no" />
                    <Label htmlFor="handmade-no" className="font-normal">No</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-3">
                <Label>Is the work wholly handmade by you? *</Label>
                <RadioGroup
                  value={formData.handmadeByYou}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, handmadeByYou: value }))}
                  required
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="yes" id="handmadeByYou-yes" />
                    <Label htmlFor="handmadeByYou-yes" className="font-normal">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="no" id="handmadeByYou-no" />
                    <Label htmlFor="handmadeByYou-no" className="font-normal">No</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-3">
                <Label>If the work is not handmade, do you design the products yourself?</Label>
                <RadioGroup
                  value={formData.designedByYou}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, designedByYou: value }))}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="yes" id="designedByYou-yes" />
                    <Label htmlFor="designedByYou-yes" className="font-normal">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="no" id="designedByYou-no" />
                    <Label htmlFor="designedByYou-no" className="font-normal">No</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label htmlFor="craftManufacturedParts">If your work is not entirely handmade, what part of your product range is manufactured/outsourced?</Label>
                <Textarea
                  id="craftManufacturedParts"
                  className="min-h-[80px]"
                  value={formData.manufacturedParts}
                  onChange={(e) => setFormData(prev => ({ ...prev, manufacturedParts: e.target.value }))}
                  data-testid="input-craft-manufactured-parts"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="craftManufacturerDetails">Please supply details about the manufacturers/factories/organisations you work with.</Label>
                <Textarea
                  id="craftManufacturerDetails"
                  className="min-h-[80px]"
                  value={formData.manufacturerDetails}
                  onChange={(e) => setFormData(prev => ({ ...prev, manufacturerDetails: e.target.value }))}
                  data-testid="input-craft-manufacturer-details"
                />
              </div>

              <div className="space-y-3">
                <Label>Do you actively and consciously source and procure materials – wool, metal, leather, gems etc. – products and services in an ethical, sustainable and socially conscious way?</Label>
                <RadioGroup
                  value={formData.ethicalSourcing}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, ethicalSourcing: value }))}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="yes" id="ethical-yes" />
                    <Label htmlFor="ethical-yes" className="font-normal">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="no" id="ethical-no" />
                    <Label htmlFor="ethical-no" className="font-normal">No</Label>
                  </div>
                </RadioGroup>
                {formData.ethicalSourcing === "yes" && (
                  <div className="space-y-2 ml-6">
                    <Label htmlFor="craftEthicalDetails">If yes, please supply any details you have.</Label>
                    <Textarea
                      id="craftEthicalDetails"
                      className="min-h-[80px]"
                      value={formData.ethicalSourcingDetails}
                      onChange={(e) => setFormData(prev => ({ ...prev, ethicalSourcingDetails: e.target.value }))}
                      data-testid="input-craft-ethical-details"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="craftMarketingDesc">Please provide a brief description which can be used for marketing (if application successful) *</Label>
                <Textarea
                  id="craftMarketingDesc"
                  className="min-h-[80px]"
                  required
                  value={formData.marketingDescription}
                  onChange={(e) => setFormData(prev => ({ ...prev, marketingDescription: e.target.value }))}
                  data-testid="input-craft-marketing-description"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Category</h3>
              <Label>Please click all that apply: *</Label>
              <div className="grid sm:grid-cols-2 gap-2">
                {CRAFT_CATEGORIES.map(category => (
                  <div key={category} className="flex items-center space-x-2">
                    <Checkbox
                      id={`cat-${category}`}
                      checked={formData.craftCategories.includes(category)}
                      onCheckedChange={(checked) => handleCategoryChange(category, checked as boolean)}
                      data-testid={`checkbox-craft-category-${category.toLowerCase().replace(/[^a-z]/g, '-')}`}
                    />
                    <Label htmlFor={`cat-${category}`} className="font-normal">{category}</Label>
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <Label htmlFor="craftCategoryOther">Other (please detail)</Label>
                <Input
                  id="craftCategoryOther"
                  value={formData.craftCategoryOther}
                  onChange={(e) => setFormData(prev => ({ ...prev, craftCategoryOther: e.target.value }))}
                  data-testid="input-craft-category-other"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Compliance</h3>

              <div className="space-y-3">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Our traders must adhere to all laws, policies and regulations applicable to the goods and services they plan to sell, including ensuring they have obtained all necessary licenses, permits, and official approvals required to participate and sell their goods at our markets. The various laws, regulations, licences, policies, permits and approvals may particularly apply in reference to beauty and children's products.
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Please note: Real Food Markets, and all its events, are not responsible for any failure to comply with the law with regard to your products.
                </p>
                <Label>If this applies to you, please confirm you have all the necessary certifications under law *</Label>
                <RadioGroup
                  value={formData.regulatoryCompliance}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, regulatoryCompliance: value }))}
                  required
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="yes" id="compliance-yes" />
                    <Label htmlFor="compliance-yes" className="font-normal">Y</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="no" id="compliance-no" />
                    <Label htmlFor="compliance-no" className="font-normal">N</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="n/a" id="compliance-na" />
                    <Label htmlFor="compliance-na" className="font-normal">N/A</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-3">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  All traders are required to confirm that you have Market Traders Insurance, including Public Liability Insurance of £5,000,000. You will need this to trade at the market. If you can't provide evidence of this your booking may be cancelled. (If needed you can purchase from here:{" "}
                  <a href="http://www.cmtia.co.uk/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">http://www.cmtia.co.uk/</a>
                  {" "}- Public and Product Liability Cover)
                </p>
                <div className="flex items-start space-x-2 bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <Checkbox
                    id="insuranceCommitment"
                    checked={formData.insuranceCommitment}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, insuranceCommitment: checked as boolean }))}
                    data-testid="checkbox-insurance-commitment"
                  />
                  <Label htmlFor="insuranceCommitment" className="font-normal text-sm leading-relaxed">
                    I don't currently have market traders insurance but will arrange this if my application is successful
                  </Label>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Invoicing Details</h3>

              <div className="space-y-2">
                <Label htmlFor="craftInvoiceName">Please provide the invoicing name *</Label>
                <Input
                  id="craftInvoiceName"
                  required
                  value={formData.invoiceName}
                  onChange={(e) => setFormData(prev => ({ ...prev, invoiceName: e.target.value }))}
                  data-testid="input-craft-invoice-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="craftInvoiceAddress">Please supply invoicing address including post code *</Label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="craftInvoiceAddressLine" className="text-sm text-muted-foreground">Street Address *</Label>
                <Input
                  id="craftInvoiceAddressLine"
                  required
                  value={formData.invoiceAddress}
                  onChange={(e) => setFormData(prev => ({ ...prev, invoiceAddress: e.target.value }))}
                  data-testid="input-craft-invoice-address"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="craftInvoiceCity" className="text-sm text-muted-foreground">City *</Label>
                  <Input
                    id="craftInvoiceCity"
                    required
                    value={formData.invoiceCity}
                    onChange={(e) => setFormData(prev => ({ ...prev, invoiceCity: e.target.value }))}
                    data-testid="input-craft-invoice-city"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="craftInvoiceCounty" className="text-sm text-muted-foreground">County</Label>
                  <Input
                    id="craftInvoiceCounty"
                    value={formData.invoiceCounty}
                    onChange={(e) => setFormData(prev => ({ ...prev, invoiceCounty: e.target.value }))}
                    data-testid="input-craft-invoice-county"
                  />
                </div>
              </div>

              <div className="space-y-2 max-w-xs">
                <Label htmlFor="craftInvoicePostcode" className="text-sm text-muted-foreground">Postcode *</Label>
                <Input
                  id="craftInvoicePostcode"
                  required
                  value={formData.invoicePostcode}
                  onChange={(e) => setFormData(prev => ({ ...prev, invoicePostcode: e.target.value }))}
                  data-testid="input-craft-invoice-postcode"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Other</h3>
              <div className="space-y-2">
                <Label htmlFor="craftOtherQuestions">Do you have any other questions?</Label>
                <Textarea
                  id="craftOtherQuestions"
                  className="min-h-[80px]"
                  value={formData.otherQuestions}
                  onChange={(e) => setFormData(prev => ({ ...prev, otherQuestions: e.target.value }))}
                  data-testid="input-craft-other-questions"
                />
              </div>
            </div>

            <Button type="submit" className="w-full h-12 text-lg font-serif" disabled={submitMutation.isPending} data-testid="button-submit-craft-application">
              {submitMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting Application...
                </>
              ) : "Submit Application"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
