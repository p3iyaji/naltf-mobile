import { api } from "../client";
import type { ApiResponse, AppPromoAd, AppUpcomingEvent, MyEventRegistrationsPayload } from "@/types/api";

export type EventRegistrationGuestPayload = {
  name: string;
  email: string;
  phone?: string;
};

export const contentApi = {
  ads: () => api.get<ApiResponse<AppPromoAd[]>>("/ads"),
  upcomingEvents: () => api.get<ApiResponse<AppUpcomingEvent[]>>("/upcoming-events"),
  myEventRegistrations: () =>
    api.get<ApiResponse<MyEventRegistrationsPayload>>("/upcoming-events/my-registrations"),
  registerForEvent: (eventId: number, guest?: EventRegistrationGuestPayload) =>
    api.post<ApiResponse<{ registration: { id: number; upcoming_event_id: number } }>>(
      `/upcoming-events/${eventId}/register`,
      guest ?? {},
      { skipAuth: Boolean(guest) }
    ),
};
