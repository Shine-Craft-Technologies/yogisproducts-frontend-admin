"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { format } from "date-fns";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError, api, type PaginatedResult } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth";
import { USER_ROLE_VALUES, type UserProfileDto, type UserRole } from "@/types/users";
import { RoleChangeDialog } from "./role-change-dialog";

const PAGE_SIZE = 20;
const ROLE_FILTER_ALL = "all";

function roleBadgeVariant(role: UserRole) {
  switch (role) {
    case "admin":
      return "default" as const;
    case "staff":
      return "secondary" as const;
    case "b2b":
      return "outline" as const;
    default:
      return "ghost" as const;
  }
}

export default function UsersPage() {
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.user);

  const [result, setResult] = useState<PaginatedResult<UserProfileDto> | null>(null);
  const [isLoading, startTransition] = useTransition();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>(ROLE_FILTER_ALL);
  const [reloadToken, setReloadToken] = useState(0);

  const [target, setTarget] = useState<UserProfileDto | null>(null);

  // Reset to page 1 whenever filters change, computed during render
  // (React's recommended alternative to a dedicated reset effect).
  const [appliedFilters, setAppliedFilters] = useState({ q, roleFilter });
  if (appliedFilters.q !== q || appliedFilters.roleFilter !== roleFilter) {
    setAppliedFilters({ q, roleFilter });
    setPage(1);
  }

  // Debounce the search box before it drives a fetch.
  useEffect(() => {
    const t = setTimeout(() => setQ(searchInput.trim()), 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    startTransition(async () => {
      try {
        const data = await api.get<PaginatedResult<UserProfileDto>>("/admin/users", {
          page,
          pageSize,
          q: q || undefined,
          role: roleFilter === ROLE_FILTER_ALL ? undefined : roleFilter,
        });
        if (!controller.signal.aborted) setResult(data);
      } catch (err) {
        if (!controller.signal.aborted) {
          toast.error(err instanceof ApiError ? err.message : "Failed to load users");
        }
      }
    });
    return () => controller.abort();
  }, [page, pageSize, q, roleFilter, reloadToken]);

  const users = result?.items ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Input
          placeholder="Search by name or email…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="max-w-xs"
        />
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All roles" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ROLE_FILTER_ALL}>All roles</SelectItem>
            {USER_ROLE_VALUES.map((role) => (
              <SelectItem key={role} value={role}>
                {role}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent>
          {isLoading && !result && <Skeleton className="h-64 w-full" />}

          {!isLoading && result && users.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No users match these filters.
            </p>
          )}

          {result && users.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow
                    key={user.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() =>
                      router.push(
                        `/users/${user.id}?email=${encodeURIComponent(user.email)}&name=${encodeURIComponent(user.name)}&role=${user.role}&phone=${encodeURIComponent(user.phone ?? "")}&joined=${encodeURIComponent(user.createdAt)}`,
                      )
                    }
                  >
                    <TableCell className="font-medium text-primary underline-offset-2 hover:underline">
                      {user.email}
                    </TableCell>
                    <TableCell>{user.name}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant={roleBadgeVariant(user.role)}>{user.role}</Badge>
                        {user.role === "b2b" && (
                          <Badge variant={user.b2bApproved ? "secondary" : "destructive"}>
                            {user.b2bApproved ? "B2B approved" : "B2B pending"}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(user.createdAt), "PP")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setTarget(user);
                        }}
                      >
                        Change role
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {result && result.total > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
              <p className="text-sm text-muted-foreground">
                Page {result.page} of {Math.max(1, Math.ceil(result.total / result.pageSize))} ·{" "}
                {result.total} users
              </p>
              <div className="flex items-center gap-2">
                <Select
                  value={String(pageSize)}
                  onValueChange={(v) => {
                    setPageSize(Number(v));
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-8 w-[110px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10 / page</SelectItem>
                    <SelectItem value="20">20 / page</SelectItem>
                    <SelectItem value="50">50 / page</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!result.hasMore}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <RoleChangeDialog
        user={target}
        currentUserId={currentUser?.id ?? null}
        onOpenChange={(open) => {
          if (!open) setTarget(null);
        }}
        onChanged={() => setReloadToken((t) => t + 1)}
      />
    </div>
  );
}
