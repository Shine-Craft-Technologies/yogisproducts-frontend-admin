"use client";

import { useEffect, useState } from "react";
import { CreditCard, KeyRound, Loader2, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { api, ApiError } from "@/lib/api-client";

interface MaskedCredentials {
  smtp: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    from: string;
    hasPassword: boolean;
    source: "database" | "env";
    updatedAt: string | null;
  };
  razorpay: {
    keyId: string;
    hasKeySecret: boolean;
    hasWebhookSecret: boolean;
    source: "database" | "env";
    updatedAt: string | null;
  };
}

export default function CredentialsPage() {
  const [data, setData] = useState<MaskedCredentials | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingSmtp, setSavingSmtp] = useState(false);
  const [savingRazorpay, setSavingRazorpay] = useState(false);

  // SMTP form state
  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState("465");
  const [smtpSecure, setSmtpSecure] = useState(true);
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPass, setSmtpPass] = useState("");
  const [smtpFrom, setSmtpFrom] = useState("");

  // Razorpay form state
  const [rzpKeyId, setRzpKeyId] = useState("");
  const [rzpKeySecret, setRzpKeySecret] = useState("");
  const [rzpWebhookSecret, setRzpWebhookSecret] = useState("");

  function hydrate(view: MaskedCredentials) {
    setData(view);
    setSmtpHost(view.smtp.host);
    setSmtpPort(String(view.smtp.port));
    setSmtpSecure(view.smtp.secure);
    setSmtpUser(view.smtp.user);
    setSmtpPass("");
    setSmtpFrom(view.smtp.from);

    setRzpKeyId(view.razorpay.keyId);
    setRzpKeySecret("");
    setRzpWebhookSecret("");
  }

  useEffect(() => {
    setLoading(true);
    api
      .get<MaskedCredentials>("/admin/credentials")
      .then(hydrate)
      .catch((err: unknown) => {
        toast.error(
          err instanceof ApiError ? err.message : "Failed to load credentials",
        );
      })
      .finally(() => setLoading(false));
  }, []);

  async function saveSmtp(e: React.FormEvent) {
    e.preventDefault();
    setSavingSmtp(true);
    try {
      const updated = await api.patch<MaskedCredentials>("/admin/credentials/smtp", {
        host: smtpHost,
        port: Number(smtpPort),
        secure: smtpSecure,
        user: smtpUser,
        ...(smtpPass.trim() ? { pass: smtpPass } : {}),
        from: smtpFrom,
      });
      hydrate(updated);
      toast.success("SMTP credentials encrypted & saved");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to save SMTP credentials",
      );
    } finally {
      setSavingSmtp(false);
    }
  }

  async function saveRazorpay(e: React.FormEvent) {
    e.preventDefault();
    setSavingRazorpay(true);
    try {
      const updated = await api.patch<MaskedCredentials>(
        "/admin/credentials/razorpay",
        {
          keyId: rzpKeyId,
          ...(rzpKeySecret.trim() ? { keySecret: rzpKeySecret.trim() } : {}),
          ...(rzpWebhookSecret.trim()
            ? { webhookSecret: rzpWebhookSecret.trim() }
            : {}),
        },
      );
      hydrate(updated);
      toast.success("Razorpay credentials encrypted & saved");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Failed to save Razorpay credentials",
      );
    } finally {
      setSavingRazorpay(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <KeyRound className="size-5 text-primary" />
            Integration Credentials
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage SMTP and Razorpay credentials. Values are encrypted at rest with
            AES-256-GCM in Postgres and reloaded live by backend services.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-96 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Mail className="size-4 text-primary" />
                  SMTP Email (Nodemailer)
                </CardTitle>
                <Badge
                  variant={data?.smtp.source === "database" ? "secondary" : "outline"}
                >
                  <ShieldCheck className="mr-1 size-3" />
                  {data?.smtp.source === "database"
                    ? "Database (Encrypted)"
                    : "Env fallback"}
                </Badge>
              </div>
              <CardDescription>
                Used by content-service for transactional and offer emails.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveSmtp} className="flex flex-col gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="smtp-host">SMTP Host</Label>
                    <Input
                      id="smtp-host"
                      value={smtpHost}
                      onChange={(e) => setSmtpHost(e.target.value)}
                      placeholder="smtp.example.com"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="smtp-port">Port</Label>
                    <Input
                      id="smtp-port"
                      type="number"
                      min={1}
                      max={65535}
                      value={smtpPort}
                      onChange={(e) => setSmtpPort(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border px-3 py-2.5">
                  <div>
                    <p className="text-sm font-medium">Use SSL / TLS (Port 465)</p>
                    <p className="text-xs text-muted-foreground">
                      Turn off for STARTTLS (Port 587).
                    </p>
                  </div>
                  <Switch
                    checked={smtpSecure}
                    onCheckedChange={setSmtpSecure}
                    aria-label="SMTP SSL/TLS"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="smtp-user">Username</Label>
                    <Input
                      id="smtp-user"
                      value={smtpUser}
                      onChange={(e) => setSmtpUser(e.target.value)}
                      placeholder="no-reply@example.com"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="smtp-pass">Password</Label>
                    <Input
                      id="smtp-pass"
                      type="password"
                      value={smtpPass}
                      onChange={(e) => setSmtpPass(e.target.value)}
                      placeholder={
                        data?.smtp.hasPassword
                          ? "•••••••• (leave blank to keep)"
                          : "Enter SMTP password"
                      }
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="smtp-from">From Address</Label>
                  <Input
                    id="smtp-from"
                    value={smtpFrom}
                    onChange={(e) => setSmtpFrom(e.target.value)}
                    placeholder="no-reply@example.com"
                    required
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="submit" disabled={savingSmtp}>
                    {savingSmtp && (
                      <Loader2 className="mr-2 size-4 animate-spin" />
                    )}
                    Save SMTP credentials
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <CreditCard className="size-4 text-primary" />
                  Razorpay Payment Gateway
                </CardTitle>
                <Badge
                  variant={
                    data?.razorpay.source === "database" ? "secondary" : "outline"
                  }
                >
                  <ShieldCheck className="mr-1 size-3" />
                  {data?.razorpay.source === "database"
                    ? "Database (Encrypted)"
                    : "Env fallback"}
                </Badge>
              </div>
              <CardDescription>
                Used by order-service for checkout order creation and webhook
                signature verification.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveRazorpay} className="flex flex-col gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="rzp-key-id">Key ID</Label>
                  <Input
                    id="rzp-key-id"
                    value={rzpKeyId}
                    onChange={(e) => setRzpKeyId(e.target.value)}
                    placeholder="rzp_live_... or rzp_test_..."
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="rzp-key-secret">Key Secret</Label>
                  <Input
                    id="rzp-key-secret"
                    type="password"
                    value={rzpKeySecret}
                    onChange={(e) => setRzpKeySecret(e.target.value)}
                    placeholder={
                      data?.razorpay.hasKeySecret
                        ? "•••••••• (leave blank to keep)"
                        : "Enter Razorpay key secret"
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="rzp-webhook-secret">Webhook Secret</Label>
                  <Input
                    id="rzp-webhook-secret"
                    type="password"
                    value={rzpWebhookSecret}
                    onChange={(e) => setRzpWebhookSecret(e.target.value)}
                    placeholder={
                      data?.razorpay.hasWebhookSecret
                        ? "•••••••• (leave blank to keep)"
                        : "Enter Razorpay webhook secret (optional)"
                    }
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="submit" disabled={savingRazorpay}>
                    {savingRazorpay && (
                      <Loader2 className="mr-2 size-4 animate-spin" />
                    )}
                    Save Razorpay credentials
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
