"use client";

import { useEffect, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, ApiError, type PaginatedResult } from "@/lib/api-client";

interface NewsletterSubscriber {
  email: string;
  subscribedAt: string;
  unsubscribedAt: string | null;
}

interface CampaignForm {
  subject: string;
  headline: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  code: string;
}

const EMPTY_FORM: CampaignForm = {
  subject: "",
  headline: "",
  body: "",
  ctaLabel: "",
  ctaHref: "",
  code: "",
};

export default function NewsletterPage() {
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<CampaignForm>(EMPTY_FORM);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get<PaginatedResult<NewsletterSubscriber>>("/admin/newsletter/subscribers", {
        page: 1,
        pageSize: 50,
      })
      .then((data) => {
        if (!cancelled) setSubscribers(data.items);
      })
      .catch((err: unknown) => {
        toast.error(err instanceof ApiError ? err.message : "Failed to load subscribers");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeCount = subscribers.filter((s) => !s.unsubscribedAt).length;

  async function sendCampaign() {
    setSending(true);
    try {
      const result = await api.post<{ sent: number; failed: number }>(
        "/admin/newsletter/campaign",
        {
          subject: form.subject,
          headline: form.headline,
          body: form.body,
          ctaLabel: form.ctaLabel,
          ctaHref: form.ctaHref,
          code: form.code.trim() || undefined,
        },
      );
      toast.success(`Sent to ${result.sent} subscribers${result.failed ? `, ${result.failed} failed` : ""}`);
      setForm(EMPTY_FORM);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to send campaign");
    } finally {
      setSending(false);
    }
  }

  const canSend =
    form.subject.trim() && form.headline.trim() && form.body.trim() && form.ctaLabel.trim() && form.ctaHref.trim();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Offer emails</h1>
        <Badge variant="secondary">{activeCount} active subscribers</Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">New campaign</CardTitle>
            <CardDescription>
              Sent as an email to every subscribed, non-unsubscribed address.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="campaign-subject">Subject</Label>
              <Input
                id="campaign-subject"
                value={form.subject}
                onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                placeholder="A little something for you"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="campaign-headline">Headline</Label>
              <Input
                id="campaign-headline"
                value={form.headline}
                onChange={(e) => setForm((f) => ({ ...f, headline: e.target.value }))}
                placeholder="Season sale — up to 30% off"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="campaign-body">Body</Label>
              <Textarea
                id="campaign-body"
                rows={4}
                value={form.body}
                onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
                placeholder="Tell subscribers what's on offer..."
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="campaign-cta-label">Button label</Label>
                <Input
                  id="campaign-cta-label"
                  value={form.ctaLabel}
                  onChange={(e) => setForm((f) => ({ ...f, ctaLabel: e.target.value }))}
                  placeholder="Shop the sale"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="campaign-cta-href">Button link</Label>
                <Input
                  id="campaign-cta-href"
                  value={form.ctaHref}
                  onChange={(e) => setForm((f) => ({ ...f, ctaHref: e.target.value }))}
                  placeholder="/collections/sale"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="campaign-code">Promo code (optional)</Label>
              <Input
                id="campaign-code"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                placeholder="SEASON30"
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button onClick={sendCampaign} disabled={!canSend || sending} className="gap-2">
              {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              Send to {activeCount} subscribers
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Subscribers</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-64 w-full" />
            ) : subscribers.length === 0 ? (
              <p className="text-sm text-muted-foreground">No subscribers yet.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Subscribed</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subscribers.map((s) => (
                    <TableRow key={s.email}>
                      <TableCell>{s.email}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(s.subscribedAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Badge variant={s.unsubscribedAt ? "outline" : "default"}>
                          {s.unsubscribedAt ? "Unsubscribed" : "Active"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
