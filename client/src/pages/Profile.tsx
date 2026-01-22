import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, useEffect } from "react";
import { Plus, Trash2, Loader2, Save, User, Mail, Phone } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Trader } from "@shared/schema";

interface Contact {
  name: string;
  email: string;
  phone: string;
}

export default function Profile() {
  const [trader, setTrader] = useState<Trader | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [businessName, setBusinessName] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    const fetchTrader = async () => {
      try {
        const res = await fetch('/api/traders');
        if (res.ok) {
          const traders = await res.json();
          if (traders.length > 0) {
            const t = traders[0];
            setTrader(t);
            setBusinessName(t.businessName);
            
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
  }, []);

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
          phones: validContacts.map(c => c.phone)
        })
      });

      if (res.ok) {
        toast({
          title: "Profile Updated",
          description: "Your contact information has been saved"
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
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Business Profile</h1>
          <p className="text-muted-foreground mt-1">Manage your business and contact information</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Business Information</CardTitle>
            <CardDescription>Your trading business details</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label htmlFor="businessName">Business Name</Label>
                <Input
                  id="businessName"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Your business name"
                  data-testid="input-business-name"
                />
              </div>
            </div>
          </CardContent>
        </Card>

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
                        data-testid={`input-contact-phone-${index}`}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={isSaving} data-testid="button-save-profile">
            {isSaving ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Changes
          </Button>
        </div>
      </div>
    </Layout>
  );
}
