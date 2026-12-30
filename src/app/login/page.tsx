"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, ShieldCheck, Leaf } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { ApiError, api } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth";
import type { LoginResponse } from "@/types/auth";

const credentialsSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type CredentialsValues = z.infer<typeof credentialsSchema>;

export default function LoginPage() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);

  const [tempToken, setTempToken] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<CredentialsValues>({
    resolver: zodResolver(credentialsSchema),
    defaultValues: { email: "", password: "" },
  });

  function handleSuccess(res: Extract<LoginResponse, { twoFactorRequired?: false }>) {
    if (res.user.role !== "admin" && res.user.role !== "staff") {
      toast.error("This account doesn't have admin panel access.");
      return;
    }
    setSession(res);
    toast.success(`Welcome back, ${res.user.name}`);
    router.push("/dashboard");
  }

  async function onSubmitCredentials(values: CredentialsValues) {
    setSubmitting(true);
    try {
      const res = await api.post<LoginResponse>("/auth/login", values, {
        skipAuth: true,
      });
      if (res.twoFactorRequired) {
        setTempToken(res.tempToken);
      } else {
        handleSuccess(res);
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function onSubmitCode() {
    if (!tempToken || code.length !== 6) return;
    setSubmitting(true);
    try {
      const res = await api.post<Extract<LoginResponse, { twoFactorRequired?: false }>>(
        "/auth/2fa/login-verify",
        { tempToken, code },
        { skipAuth: true },
      );
      handleSuccess(res);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Invalid code");
      setCode("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-svh lg:grid-cols-2 bg-background">
      {/* Brand Cover Panel (desktop) */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-amber-950 via-stone-900 to-emerald-950 p-12 text-amber-50">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/20 ring-1 ring-amber-400/40">
            <Leaf className="h-6 w-6 text-amber-300" />
          </div>
          <div>
            <p className="font-serif text-xl font-semibold tracking-tight text-white">Bothivanam</p>
            <p className="text-xs uppercase tracking-[0.2em] text-amber-200/80">Admin Console</p>
          </div>
        </div>

        <div className="max-w-md space-y-4">
          <h1 className="font-serif text-4xl font-semibold leading-tight text-white">
            Sound, stillness &amp; sacred commerce.
          </h1>
          <p className="text-sm leading-relaxed text-amber-100/80">
            Manage catalog products, shoppable scenes, curated kits, GST invoicing, orders, and storefront campaigns from one calm workspace.
          </p>
        </div>

        <p className="text-xs text-amber-200/60">
          © {new Date().getFullYear()} Bothivanam · Restricted admin access
        </p>
      </div>

      {/* Login Form Panel */}
      <div className="flex items-center justify-center p-6 sm:p-10 bg-muted/30">
        <div className="w-full max-w-sm space-y-6">
          <div className="flex flex-col items-center gap-2 lg:hidden">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 ring-1 ring-primary/30">
              <Leaf className="h-6 w-6 text-primary" />
            </div>
            <p className="font-serif text-xl font-semibold tracking-tight">Bothivanam</p>
          </div>

          <Card className="w-full shadow-sm">
            <CardHeader className="text-center">
              <CardTitle className="text-xl">Bothivanam Admin</CardTitle>
              <CardDescription>
                {tempToken
                  ? "Enter the 6-digit code from your authenticator app"
                  : "Sign in with your admin or staff account"}
              </CardDescription>
            </CardHeader>
        <CardContent>
          {tempToken ? (
            <div className="flex flex-col items-center gap-4">
              <ShieldCheck className="size-8 text-primary" />
              <InputOTP
                maxLength={6}
                value={code}
                onChange={setCode}
                onComplete={onSubmitCode}
              >
                <InputOTPGroup>
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <InputOTPSlot key={i} index={i} />
                  ))}
                </InputOTPGroup>
              </InputOTP>
              <Button
                className="w-full"
                disabled={submitting || code.length !== 6}
                onClick={onSubmitCode}
              >
                {submitting && <Loader2 className="animate-spin" />}
                Verify
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setTempToken(null);
                  setCode("");
                }}
              >
                Back to login
              </Button>
            </div>
          ) : (
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmitCredentials)}
                className="flex flex-col gap-4"
              >
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="admin@bothivanam.com"
                          autoComplete="username"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          autoComplete="current-password"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting && <Loader2 className="animate-spin" />}
                  Sign in
                </Button>
              </form>
            </Form>
          )}
        </CardContent>
      </Card>
        </div>
      </div>
    </div>
  );
}
