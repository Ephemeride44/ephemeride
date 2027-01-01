export interface Organization {
  id: string;
  name: string;
  location_city: string | null;
  location_department: string | null;
  logo_url: string | null;
}

export interface OrganizationDetails extends Organization {
  description: string | null;
  website_url: string | null;
}

export interface AgendaEvent {
  id: string;
  name: string;
  start_at: string | null;
  end_at: string | null;
  location_place: string | null;
  location_city: string | null;
  location_department: string | null;
  price: string | null;
  audience: string | null;
  url: string | null;
  ticketing_url: string | null;
  cover_url: string | null;
  is_full: boolean;
  is_cancelled: boolean;
  category_ids: string[];
  recurrence?: { interval: number; weekdays: number[] } | null;
  organization?: Organization | null;
}

export interface Category {
  id: string;
  name: string;
}
