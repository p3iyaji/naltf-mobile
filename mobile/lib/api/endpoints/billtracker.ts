import { api } from "../client";
import type { Bill, Member, Assembly } from "@/types/api";

export const billTrackerApi = {
  bills: (params?: { status?: string; source?: string; number?: string; sponsorName?: string; limit?: number; page?: number }) =>
    api.get<{ success: boolean; data: any; count?: number; filters_applied?: unknown }>("/billtracker/bills", {
      ...(params
        ? { params: params as Record<string, string | number | undefined> }
        : {}),
      // Public endpoint; avoid auth-related 401/refresh issues.
      skipAuth: true,
    } as any),

  bill: (id: string) =>
    api.get<{ success: boolean; data: any }>(`/billtracker/bills/${id}`, { skipAuth: true } as any),

  billsByStatus: (status: string) =>
    api.get<{ success: boolean; data: any }>(
      `/billtracker/bills/status/${encodeURIComponent(status)}`,
      { skipAuth: true } as any
    ),

  members: (params?: { party?: string; state?: string; chamber?: string; limit?: number; page?: number }) =>
    api.get<{ success: boolean; data: any; count?: number }>(
      "/billtracker/members",
      {
        ...(params
          ? { params: params as Record<string, string | number | undefined> }
          : {}),
        skipAuth: true,
      } as any
    ),

  member: (id: string) =>
    api.get<{ success: boolean; data: any }>(
      `/billtracker/members/${encodeURIComponent(id)}`,
      { skipAuth: true } as any
    ),

  assemblies: (params?: { status?: string; limit?: number; page?: number }) =>
    api.get<{ success: boolean; data: any; count?: number }>(
      "/billtracker/assemblies",
      {
        ...(params ? { params: params as Record<string, string | number | undefined> } : {}),
        skipAuth: true,
      } as any
    ),

  assembly: (id: string) =>
    api.get<{ success: boolean; data: any }>(`/billtracker/assemblies/${id}`, { skipAuth: true } as any),

  activeAssemblies: () =>
    api.get<{ success: boolean; data: any; count?: number }>("/billtracker/assemblies/active", { skipAuth: true } as any),
};
