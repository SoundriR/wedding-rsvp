export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Relationship = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

type Table<Row, Insert, Update = Partial<Insert>, Relationships extends Relationship[] = []> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: Relationships;
};

type GroupRow = {
  group_id: string; email: string | null; affiliation: string | null;
  address1: string | null; address2: string | null; city: string | null;
  state: string | null; postal: string | null; country: string | null;
  phone: string | null; table: string | null; invited: boolean;
  inviteSent: boolean; saveTheDateSent: boolean; message: string | null;
  dietaryRestrictions: string | null; created_at: string; edited_at: string | null;
};
type GuestRow = {
  greeting: string | null; delegate: boolean; overnight_stay: boolean;
  guest_id: string; groupId: string; title: string | null; firstName: string | null;
  lastName: string | null; nameUnknown: boolean; relationshipType: string | null;
  createdAt: string | null; organization_group: string | null; dietary_restrictions: string | null; is_active: boolean;
};
type EventRow = {
  event_id: string; title: string | null; date: string | null; time: string | null;
  address1: string | null; address2: string | null; city: string | null;
  state: string | null; postal: string | null; location: string | null;
  order: number | null; auto_invite: boolean; emoji: string | null;
  imageUrl: string | null; attire: string | null; created_at: string;
};
type EventResponseRow = {
  revision: number; review: boolean; delegated_note: string | null;
  response_id: string; eventId: string; guestId: string; rsvp: string; created_at: string;
};
type FaqRow = { faq_id: string; question: string; answer: string | null; position: number; element: string | null };
type GalleryRow = { gallery_id: string; caption: string | null; imagePath: string; isVisible: boolean; created_at: string };
type GuestbookRow = { id: string; name: string | null; email: string; message: string | null; isVisible: boolean; createdAt: string; editedAt: string | null };
type UploadedImageRow = {
  file_id: string; first_name: string; last_name: string; file_name: string;
  mime_type: string; downloads: number; likes: number; created_at: string | null;
  image_tag: string | null;
};
type GuestImageCommentRow = {
  comment_id: string; file_id: string; first_name: string; last_name: string;
  message: string; likes: number; created_at: string;
};
type RsvpAccessTokenRow = { token_hash: string; group_id: string; guest_id: string | null; token_ciphertext: string | null; token_iv: string | null; token_tag: string | null; created_at: string; expires_at: string | null; revoked_at: string | null };
type RsvpRateLimitRow = { key_hash: string; window_started_at: string; request_count: number };

type Insert<Row, Required extends keyof Row = never> =
  Pick<Row, Required> & Partial<Omit<Row, Required>>;

export type Database = {
  public: {
    Tables: {
      group: Table<GroupRow, Insert<GroupRow, never>>;
      guests: Table<GuestRow, Insert<GuestRow, "groupId">, Partial<Insert<GuestRow, "groupId">>, [
        { foreignKeyName: "guests_groupId_fkey"; columns: ["groupId"]; isOneToOne: false; referencedRelation: "group"; referencedColumns: ["group_id"] }
      ]>;
      event: Table<EventRow, Insert<EventRow, never>>;
      event_responses: Table<EventResponseRow, Insert<EventResponseRow, "eventId" | "guestId">, Partial<Insert<EventResponseRow, "eventId" | "guestId">>, [
        { foreignKeyName: "event_responses_eventId_fkey"; columns: ["eventId"]; isOneToOne: false; referencedRelation: "event"; referencedColumns: ["event_id"] },
        { foreignKeyName: "event_responses_guestId_fkey"; columns: ["guestId"]; isOneToOne: false; referencedRelation: "guests"; referencedColumns: ["guest_id"] }
      ]>;
      faq: Table<FaqRow, Insert<FaqRow, "question">>;
      gallery: Table<GalleryRow, Insert<GalleryRow, "imagePath">>;
      guestbook: Table<GuestbookRow, Insert<GuestbookRow, "email">>;
      guest_uploaded_images: Table<UploadedImageRow, Insert<UploadedImageRow, "first_name" | "last_name" | "file_name" | "mime_type">>;
      guest_image_comments: Table<GuestImageCommentRow, Insert<GuestImageCommentRow, "file_id" | "first_name" | "last_name" | "message">, Partial<Insert<GuestImageCommentRow, "file_id" | "first_name" | "last_name" | "message">>, [
        { foreignKeyName: "guest_image_comments_file_id_fkey"; columns: ["file_id"]; isOneToOne: false; referencedRelation: "guest_uploaded_images"; referencedColumns: ["file_id"] }
      ]>;
      rsvp_access_tokens: Table<RsvpAccessTokenRow, Insert<RsvpAccessTokenRow, "token_hash" | "group_id">>;
      rsvp_rate_limits: Table<RsvpRateLimitRow, Insert<RsvpRateLimitRow, "key_hash" | "window_started_at" | "request_count">>;
    };
    Views: Record<string, never>;
    Functions: {
      manage_wedding: {Args:{p_rows:Json}; Returns:boolean};
      import_wedding_guests: { Args: { p_rows: Json }; Returns: "imported" | "already_imported" };
      consume_rsvp_rate_limit: { Args: { p_token: string; p_ip: string; p_action: string }; Returns: boolean };
      get_rsvp_group: { Args: { p_token: string }; Returns: Json };
      issue_rsvp_token: { Args: { p_group_id: string; p_expires_at?: string | null }; Returns: string };
      issue_guest_rsvp_token: { Args: { p_guest_id: string; p_expires_at?: string | null }; Returns: string };
      get_rsvp_guest: { Args: { p_token: string }; Returns: Json };
      submit_guest_rsvp: { Args: { p_token: string; p_payload: Json }; Returns: boolean };
      list_guest_rsvp_statuses: { Args: Record<string, never>; Returns: Json };
      admin_import_guests: { Args: { p_rows: Json }; Returns: Json };
      admin_deactivate_guest: { Args: { p_guest_id: string }; Returns: boolean };
      admin_update_guest: { Args: { p_guest_id: string; p_first_name: string; p_last_name: string; p_group: string }; Returns: boolean };
      list_rsvp_token_statuses: { Args: Record<string, never>; Returns: { group_id: string; expires_at: string | null; revoked_at: string | null }[] };
      submit_group_rsvp: { Args: { p_token: string; p_payload: Json }; Returns: boolean };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

type PublicSchema = Database["public"];

export type Tables<Name extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][Name]["Row"];
export type TablesInsert<Name extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][Name]["Insert"];
export type TablesUpdate<Name extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][Name]["Update"];
export type Functions<Name extends keyof PublicSchema["Functions"]> = PublicSchema["Functions"][Name];
