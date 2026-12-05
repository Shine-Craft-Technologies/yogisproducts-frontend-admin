"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, ShieldCheck } from "lucide-react";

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
    <div className="flex min-h-svh items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Yogis Products Admin</CardTitle>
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
                          placeholder="admin@yogisproducts.example"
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
  );
}
