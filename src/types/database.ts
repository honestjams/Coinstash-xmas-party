// Generated from the Supabase schema (public). Regenerate after migrations:
//   npx supabase gen types typescript --project-id yfcoczniutsvfntehwqj > src/types/database.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      app_settings: {
        Row: {
          id: boolean;
          party_starts_at: string;
          santa_budget: string;
          santa_drawn_at: string | null;
          santa_note: string;
          updated_at: string;
        };
        Insert: {
          id?: boolean;
          party_starts_at?: string;
          santa_budget?: string;
          santa_drawn_at?: string | null;
          santa_note?: string;
          updated_at?: string;
        };
        Update: {
          id?: boolean;
          party_starts_at?: string;
          santa_budget?: string;
          santa_drawn_at?: string | null;
          santa_note?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          display_name: string;
          email: string;
          id: string;
          role: Database["public"]["Enums"]["user_role"];
          santa_opt_in: boolean;
          updated_at: string;
          wishlist: string;
        };
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          display_name: string;
          email: string;
          id: string;
          role?: Database["public"]["Enums"]["user_role"];
          santa_opt_in?: boolean;
          updated_at?: string;
          wishlist?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string;
          email?: string;
          id?: string;
          role?: Database["public"]["Enums"]["user_role"];
          santa_opt_in?: boolean;
          updated_at?: string;
          wishlist?: string;
        };
        Relationships: [];
      };
      santa_pairs: {
        Row: {
          created_at: string;
          gift_ready: boolean;
          giver_id: string;
          receiver_id: string;
        };
        Insert: {
          created_at?: string;
          gift_ready?: boolean;
          giver_id: string;
          receiver_id: string;
        };
        Update: {
          created_at?: string;
          gift_ready?: boolean;
          giver_id?: string;
          receiver_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "santa_pairs_giver_id_fkey";
            columns: ["giver_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "santa_pairs_receiver_id_fkey";
            columns: ["receiver_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_set_password: {
        Args: { p_user_id: string; p_password: string };
        Returns: undefined;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      run_santa_draw: { Args: { p_force?: boolean }; Returns: number };
      santa_summary: { Args: Record<PropertyKey, never>; Returns: Json };
    };
    Enums: {
      user_role: "player" | "admin";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type Profile = Tables<"profiles">;
export type AppSettings = Tables<"app_settings">;

export type SantaSummary = {
  drawn_at: string | null;
  opted_in: number;
  paired: number;
  gifts_ready: number;
  missing_from_draw: string[];
};
