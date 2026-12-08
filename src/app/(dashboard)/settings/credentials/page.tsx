"use client";

import { useEffect, useState } from "react";
import { Building2, CreditCard, KeyRound, Loader2, Mail, ShieldCheck, Trash2, Upload } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { api, ApiError, uploadMedia } from "@/lib/api-client";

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

interface SellerConfig {
  legalName: string;
  tradeName: string;
  address: string;
  city: string;
  state: string;
  stateCode: string;
  pincode: string;
  gstin: string;
  pan: string;
  email: string;
  phone: string;
  logoUrl?: string | null;
  sealUrl?: string | null;
  signatureUrl?: string | null;
  declarationText?: string | null;
  termsAndConditions?: string | null;
  source?: "database" | "default";
  updatedAt?: string | null;
}

const EMPTY_SELLER: SellerConfig = {
  legalName: "",
  tradeName: "",
  address: "",
  city: "",
  state: "",
  stateCode: "",
  pincode: "",
  gstin: "",
  pan: "",
  email: "",
  phone: "",
  logoUrl: null,
  sealUrl: null,
  signatureUrl: null,
  declarationText: "",
  termsAndConditions: "",
};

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
  const [testEmailTo, setTestEmailTo] = useState("");
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [smtpTestResult, setSmtpTestResult] = useState<string | null>(null);
  const [logs, setLogs] = useState<
    Array<{
      id: string;
      channel: string;
      templateKey: string;
      recipient: string;
      status: string;
      error?: string | null;
      createdAt: string;
    }>
  >([]);

  // Razorpay form state
  const [rzpKeyId, setRzpKeyId] = useState("");
  const [rzpKeySecret, setRzpKeySecret] = useState("");
  const [rzpWebhookSecret, setRzpWebhookSecret] = useState("");

  // Seller / Tax Invoice config state
  const [seller, setSeller] = useState<SellerConfig>(EMPTY_SELLER);
  const [savingSeller, setSavingSeller] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState<"logoUrl" | "sealUrl" | "signatureUrl" | null>(null);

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
    Promise.all([
      api.get<MaskedCredentials>("/admin/credentials").then(hydrate),
      api
        .get<SellerConfig>("/admin/orders/seller-config")
        .then(setSeller)
        .catch(() => undefined),
      api
        .get<
          Array<{
            id: string;
            channel: string;
            templateKey: string;
            recipient: string;
            status: string;
            error?: string | null;
            createdAt: string;
          }>
        >("/admin/credentials/logs")
        .then(setLogs)
        .catch(() => undefined),
    ])
      .catch((err: unknown) => {
        toast.error(
          err instanceof ApiError ? err.message : "Failed to load credentials",
        );
      })
      .finally(() => setLoading(false));
  }, []);

  async function saveSeller(e: React.FormEvent) {
    e.preventDefault();
    setSavingSeller(true);
    try {
      const updated = await api.patch<SellerConfig>("/admin/orders/seller-config", {
        legalName: seller.legalName,
        tradeName: seller.tradeName,
        address: seller.address,
        city: seller.city,
        state: seller.state,
        stateCode: seller.stateCode,
        pincode: seller.pincode,
        gstin: seller.gstin,
        pan: seller.pan,
        email: seller.email,
        phone: seller.phone,
        logoUrl: seller.logoUrl ?? null,
        sealUrl: seller.sealUrl ?? null,
        signatureUrl: seller.signatureUrl ?? null,
        declarationText: seller.declarationText ?? null,
        termsAndConditions: seller.termsAndConditions ?? null,
      });
      setSeller(updated);
      toast.success("Seller invoice details saved to database");
    } catch (err: unknown) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to save seller details",
      );
    } finally {
      setSavingSeller(false);
    }
  }

  async function handleBrandImageUpload(
    field: "logoUrl" | "sealUrl" | "signatureUrl",
    file: File | undefined,
  ) {
    if (!file) return;
    setUploadingAsset(field);
    try {
      const url = await uploadMedia(file, "invoice");
      setSeller((prev) => ({ ...prev, [field]: url }));
      toast.success("Image uploaded — click Save Seller Details to apply");
    } catch (err: unknown) {
      toast.error(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setUploadingAsset(null);
    }
  }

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

              <div className="mt-4 border-t pt-4">
                <Label htmlFor="smtp-test-to" className="text-xs text-muted-foreground">
                  Send a test email using saved SMTP settings
                </Label>
                <div className="mt-1.5 flex gap-2">
                  <Input
                    id="smtp-test-to"
                    type="email"
                    placeholder="recipient@example.com"
                    value={testEmailTo}
                    onChange={(e) => setTestEmailTo(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={testingSmtp || !testEmailTo.trim()}
                    onClick={async () => {
                      setTestingSmtp(true);
                      setSmtpTestResult(null);
                      try {
                        const res = await api.post<{
                          ok: boolean;
                          source: string;
                          host: string;
                          port: number;
                          from?: string;
                          messageId?: string;
                          accepted?: string[];
                          rejected?: string[];
                          response?: string;
                          error?: string;
                        }>("/admin/credentials/test-smtp", {
                          to: testEmailTo.trim(),
                        });
                        if (res.ok) {
                          setSmtpTestResult(
                            `Accepted: ${(res.accepted ?? []).join(", ") || "none"} · Rejected: ${(res.rejected ?? []).join(", ") || "none"} · Response: ${res.response ?? "OK"}`,
                          );
                          toast.success(
                            `Test email sent via ${res.source} (${res.host}:${res.port})`,
                          );
                        } else {
                          setSmtpTestResult(`Error: ${res.error}`);
                          toast.error(`SMTP error (${res.host}:${res.port}): ${res.error}`);
                        }
                      } catch (err) {
                        toast.error(
                          err instanceof ApiError ? err.message : "Test email failed",
                        );
                      } finally {
                        setTestingSmtp(false);
                      }
                    }}
                  >
                    {testingSmtp && <Loader2 className="mr-2 size-4 animate-spin" />}
                    Send Test Email
                  </Button>
                </div>
                {smtpTestResult && (
                  <p className="mt-2 rounded bg-muted px-2.5 py-1.5 font-mono text-xs text-muted-foreground">
                    {smtpTestResult}
                  </p>
                )}
              </div>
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

          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Building2 className="size-4 text-muted-foreground" />
                  <CardTitle>Seller &amp; Tax Invoice Details</CardTitle>
                </div>
                <Badge
                  variant={seller.source === "database" ? "secondary" : "outline"}
                >
                  {seller.source === "database" ? "Database" : "Default"}
                </Badge>
              </div>
              <CardDescription>
                Printed on customer and B2B GST tax invoices generated by order-service.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveSeller} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="seller-legal">Legal Name</Label>
                  <Input
                    id="seller-legal"
                    value={seller.legalName}
                    onChange={(e) => setSeller({ ...seller, legalName: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="seller-trade">Trade Name</Label>
                  <Input
                    id="seller-trade"
                    value={seller.tradeName}
                    onChange={(e) => setSeller({ ...seller, tradeName: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="seller-gstin">GSTIN</Label>
                  <Input
                    id="seller-gstin"
                    value={seller.gstin}
                    onChange={(e) => setSeller({ ...seller, gstin: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="seller-pan">PAN</Label>
                  <Input
                    id="seller-pan"
                    value={seller.pan}
                    onChange={(e) => setSeller({ ...seller, pan: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="seller-address">Registered Address</Label>
                  <Input
                    id="seller-address"
                    value={seller.address}
                    onChange={(e) => setSeller({ ...seller, address: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="seller-city">City</Label>
                  <Input
                    id="seller-city"
                    value={seller.city}
                    onChange={(e) => setSeller({ ...seller, city: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="seller-state">State</Label>
                  <Input
                    id="seller-state"
                    value={seller.state}
                    onChange={(e) => setSeller({ ...seller, state: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="seller-state-code">GST State Code</Label>
                  <Input
                    id="seller-state-code"
                    value={seller.stateCode}
                    onChange={(e) => setSeller({ ...seller, stateCode: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="seller-pincode">Pincode</Label>
                  <Input
                    id="seller-pincode"
                    value={seller.pincode}
                    onChange={(e) => setSeller({ ...seller, pincode: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="seller-email">Support Email</Label>
                  <Input
                    id="seller-email"
                    type="email"
                    value={seller.email}
                    onChange={(e) => setSeller({ ...seller, email: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="seller-phone">Support Phone</Label>
                  <Input
                    id="seller-phone"
                    value={seller.phone}
                    onChange={(e) => setSeller({ ...seller, phone: e.target.value })}
                    required
                  />
                </div>

                {(
                  [
                    { field: "logoUrl", label: "Company Logo" },
                    { field: "sealUrl", label: "Company Seal" },
                    { field: "signatureUrl", label: "Authorised Signature" },
                  ] as const
                ).map(({ field, label }) => {
                  const currentUrl = seller[field];
                  const isBusy = uploadingAsset === field;
                  return (
                    <div key={field} className="space-y-1.5">
                      <Label>{label}</Label>
                      <div className="flex items-center gap-3 rounded-lg border p-2.5">
                        {currentUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={currentUrl}
                            alt={label}
                            className="h-12 w-20 rounded border bg-white object-contain p-1"
                          />
                        ) : (
                          <div className="flex h-12 w-20 items-center justify-center rounded border bg-muted/50 text-[11px] text-muted-foreground">
                            Default
                          </div>
                        )}
                        <div className="flex flex-1 flex-wrap items-center gap-2">
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-muted">
                            {isBusy ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Upload className="size-3.5" />
                            )}
                            <span>{isBusy ? "Uploading…" : "Upload"}</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/svg+xml"
                              className="sr-only"
                              disabled={isBusy}
                              onChange={(e) => {
                                void handleBrandImageUpload(field, e.target.files?.[0]);
                                e.target.value = "";
                              }}
                            />
                          </label>
                          {currentUrl && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setSeller((prev) => ({ ...prev, [field]: null }))
                              }
                            >
                              <Trash2 className="mr-1 size-3.5" />
                              Clear
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                  <Label htmlFor="seller-declaration">Invoice Declaration</Label>
                  <Input
                    id="seller-declaration"
                    value={seller.declarationText ?? ""}
                    onChange={(e) =>
                      setSeller({ ...seller, declarationText: e.target.value })
                    }
                    placeholder="Certified that the Particulars given above are true and correct..."
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                  <Label htmlFor="seller-tc">
                    Terms &amp; Conditions (one line per item)
                  </Label>
                  <Textarea
                    id="seller-tc"
                    rows={3}
                    value={seller.termsAndConditions ?? ""}
                    onChange={(e) =>
                      setSeller({ ...seller, termsAndConditions: e.target.value })
                    }
                    placeholder={"1. Interest @ 3% per month will be charged after due date\n2. All disputes are subjected to Puducherry Jurisdiction"}
                  />
                </div>

                <div className="flex justify-end pt-2 sm:col-span-2 lg:col-span-3">
                  <Button type="submit" disabled={savingSeller}>
                    {savingSeller && (
                      <Loader2 className="mr-2 size-4 animate-spin" />
                    )}
                    Save Seller Details
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Recent Notification Logs</CardTitle>
              <CardDescription>
                Latest 20 email/SMS dispatches recorded by content-service.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {logs.length === 0 ? (
                <p className="text-sm text-muted-foreground">No notification logs recorded yet.</p>
              ) : (
                <div className="max-h-64 overflow-y-auto rounded-md border">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b bg-muted/50 text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2">Template</th>
                        <th className="px-3 py-2">Recipient</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2">Error / Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {logs.map((log) => (
                        <tr key={log.id}>
                          <td className="px-3 py-2 font-mono">{log.templateKey}</td>
                          <td className="px-3 py-2">{log.recipient}</td>
                          <td className="px-3 py-2">
                            <Badge variant={log.status === "sent" ? "secondary" : "destructive"}>
                              {log.status}
                            </Badge>
                          </td>
                          <td className="px-3 py-2 text-muted-foreground">{log.error ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
