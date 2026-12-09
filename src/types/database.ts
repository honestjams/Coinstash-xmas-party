// Generated from the Supabase schema (public). Regenerate after migrations:
//   npx supabase gen types typescript --project-id yfcoczniutsvfntehwqj > src/types/database.ts
// (then re-add the app-level helper types at the bottom of this file)

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Rel = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      app_settings: {
        Row: {
          awards_voting_open: boolean;
          id: boolean;
          party_starts_at: string;
          santa_budget: string;
          santa_drawn_at: string | null;
          santa_note: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["app_settings"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["app_settings"]["Row"]>;
        Relationships: [];
      };
      award_votes: {
        Row: {
          award_id: number;
          created_at: string;
          nominee_id: string;
          voter_id: string;
        };
        Insert: {
          award_id: number;
          created_at?: string;
          nominee_id: string;
          voter_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["award_votes"]["Row"]>;
        Relationships: Rel[];
      };
      awards: {
        Row: {
          description: string;
          emoji: string;
          id: number;
          revealed_at: string | null;
          sort_order: number;
          title: string;
        };
        Insert: {
          description: string;
          emoji: string;
          revealed_at?: string | null;
          sort_order?: number;
          title: string;
        };
        Update: {
          description?: string;
          emoji?: string;
          revealed_at?: string | null;
          sort_order?: number;
          title?: string;
        };
        Relationships: [];
      };
      blocked_emails: {
        Row: {
          blocked_at: string;
          blocked_by: string | null;
          email: string;
        };
        Insert: {
          blocked_at?: string;
          blocked_by?: string | null;
          email: string;
        };
        Update: Partial<Database["public"]["Tables"]["blocked_emails"]["Row"]>;
        Relationships: Rel[];
      };
      profiles: {
        Row: {
          approved_at: string | null;
          approved_by: string | null;
          avatar_url: string | null;
          created_at: string;
          display_name: string;
          email: string;
          id: string;
          role: Database["public"]["Enums"]["user_role"];
          santa_opt_in: boolean;
          status: Database["public"]["Enums"]["member_status"];
          updated_at: string;
          wishlist: string;
        };
        Insert: Partial<Database["public"]["Tables"]["profiles"]["Row"]> & {
          display_name: string;
          email: string;
          id: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Row"]>;
        Relationships: Rel[];
      };
      quiz_answers: {
        Row: {
          answered_at: string;
          choice: number;
          is_correct: boolean;
          points: number;
          question_id: number;
          user_id: string;
        };
        Insert: {
          answered_at?: string;
          choice: number;
          is_correct: boolean;
          points?: number;
          question_id: number;
          user_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["quiz_answers"]["Row"]>;
        Relationships: Rel[];
      };
      quiz_questions: {
        Row: {
          correct_index: number;
          created_at: string;
          id: number;
          options: string[];
          position: number;
          prompt: string;
          round: number;
          round_title: string;
          time_limit_s: number;
        };
        Insert: {
          correct_index: number;
          created_at?: string;
          options: string[];
          position?: number;
          prompt: string;
          round?: number;
          round_title?: string;
          time_limit_s?: number;
        };
        Update: {
          correct_index?: number;
          options?: string[];
          position?: number;
          prompt?: string;
          round?: number;
          round_title?: string;
          time_limit_s?: number;
        };
        Relationships: [];
      };
      quiz_state: {
        Row: {
          id: boolean;
          phase: Database["public"]["Enums"]["quiz_phase"];
          question_ends_at: string | null;
          question_id: number | null;
          question_started_at: string | null;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["quiz_state"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["quiz_state"]["Row"]>;
        Relationships: Rel[];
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
      admin_approve_user: { Args: { p_user_id: string }; Returns: undefined };
      admin_delete_user: {
        Args: { p_block?: boolean; p_user_id: string };
        Returns: undefined;
      };
      admin_set_password: {
        Args: { p_password: string; p_user_id: string };
        Returns: undefined;
      };
      award_turnout: {
        Args: Record<PropertyKey, never>;
        Returns: { award_id: number; votes: number }[];
      };
      award_winners: {
        Args: Record<PropertyKey, never>;
        Returns: { award_id: number; votes: number; winner_names: string[] }[];
      };
      cast_award_vote: {
        Args: { p_award_id: number; p_nominee_id: string };
        Returns: undefined;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_approved: { Args: Record<PropertyKey, never>; Returns: boolean };
      quiz_current: { Args: Record<PropertyKey, never>; Returns: Json };
      quiz_host: {
        Args: { p_action: string; p_question_id?: number };
        Returns: Json;
      };
      quiz_leaderboard: {
        Args: { p_limit?: number };
        Returns: {
          correct: number;
          display_name: string;
          points: number;
          user_id: string;
        }[];
      };
      quiz_submit: {
        Args: { p_choice: number; p_question_id: number };
        Returns: undefined;
      };
      reset_award_reveals: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      reveal_next_award: { Args: Record<PropertyKey, never>; Returns: number };
      run_santa_draw: { Args: { p_force?: boolean }; Returns: number };
      santa_summary: { Args: Record<PropertyKey, never>; Returns: Json };
    };
    Enums: {
      member_status: "pending" | "approved";
      quiz_phase: "lobby" | "question" | "reveal" | "finished";
      user_role: "player" | "admin";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

// ---------- App-level helper types ------------------------------------------

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type Profile = Tables<"profiles">;
export type AppSettings = Tables<"app_settings">;
export type Award = Tables<"awards">;
export type QuizQuestion = Tables<"quiz_questions">;
export type QuizPhase = Database["public"]["Enums"]["quiz_phase"];

export type SantaSummary = {
  drawn_at: string | null;
  opted_in: number;
  paired: number;
  gifts_ready: number;
  missing_from_draw: string[];
  broken_links: number;
};

/** Shape returned by the quiz_current() RPC. */
export type QuizCurrent = {
  server_now: string;
  phase: QuizPhase;
  total_questions: number;
  question: null | {
    id: number;
    number: number;
    round: number;
    round_title: string;
    prompt: string;
    options: string[];
    time_limit_s: number;
    started_at: string;
    ends_at: string;
    answers_in: number;
    correct_index: number | null;
    breakdown: number[] | null;
  };
  my_answer: null | {
    choice: number;
    is_correct: boolean | null;
    points: number | null;
  };
  my_total: number;
};
