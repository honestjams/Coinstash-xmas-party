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
      bingo_cards: {
        Row: {
          created_at: string;
          prompt_ids: number[];
          user_id: string;
        };
        Insert: Partial<Database["public"]["Tables"]["bingo_cards"]["Row"]> & { user_id: string; prompt_ids: number[] };
        Update: Partial<Database["public"]["Tables"]["bingo_cards"]["Row"]>;
        Relationships: Rel[];
      };
      bingo_prompts: {
        Row: {
          active: boolean;
          emoji: string;
          id: number;
          prompt: string;
        };
        Insert: Partial<Database["public"]["Tables"]["bingo_prompts"]["Row"]> & { emoji: string; prompt: string };
        Update: Partial<Database["public"]["Tables"]["bingo_prompts"]["Row"]>;
        Relationships: [];
      };
      bingo_squares: {
        Row: {
          created_at: string;
          photo_path: string;
          prompt_id: number;
          user_id: string;
        };
        Insert: Partial<Database["public"]["Tables"]["bingo_squares"]["Row"]> & { user_id: string; prompt_id: number; photo_path: string };
        Update: Partial<Database["public"]["Tables"]["bingo_squares"]["Row"]>;
        Relationships: Rel[];
      };
      drop_entries: {
        Row: {
          created_at: string;
          drop_id: number;
          guess: number | null;
          payload: Json;
          score: number | null;
          updated_at: string;
          user_id: string;
        };
        Insert: Partial<Database["public"]["Tables"]["drop_entries"]["Row"]> & { drop_id: number; user_id: string };
        Update: Partial<Database["public"]["Tables"]["drop_entries"]["Row"]>;
        Relationships: Rel[];
      };
      drops: {
        Row: {
          answer: number | null;
          blurb: string;
          closes_at: string | null;
          emoji: string;
          id: number;
          kind: Database["public"]["Enums"]["drop_kind"];
          opens_at: string;
          sats: number;
          settled_at: string | null;
          slug: string;
          sort_order: number;
          title: string;
          unit: string;
        };
        Insert: Partial<Database["public"]["Tables"]["drops"]["Row"]> & { slug: string; kind: Database["public"]["Enums"]["drop_kind"]; emoji: string; title: string; opens_at: string };
        Update: Partial<Database["public"]["Tables"]["drops"]["Row"]>;
        Relationships: [];
      };
      mission_assignments: {
        Row: {
          claimed_at: string | null;
          mission_id: number;
          resolved_at: string | null;
          status: Database["public"]["Enums"]["mission_status"];
          user_id: string;
          witness_id: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["mission_assignments"]["Row"]> & { user_id: string; mission_id: number };
        Update: Partial<Database["public"]["Tables"]["mission_assignments"]["Row"]>;
        Relationships: Rel[];
      };
      missions: {
        Row: {
          active: boolean;
          id: number;
          sats: number;
          text: string;
        };
        Insert: Partial<Database["public"]["Tables"]["missions"]["Row"]> & { text: string };
        Update: Partial<Database["public"]["Tables"]["missions"]["Row"]>;
        Relationships: [];
      };
      sats_ledger: {
        Row: {
          amount: number;
          created_at: string;
          created_by: string | null;
          id: number;
          reason: string;
          ref: string | null;
          source: string;
          user_id: string;
        };
        Insert: Partial<Database["public"]["Tables"]["sats_ledger"]["Row"]> & { user_id: string; amount: number; reason: string; source: string };
        Update: Partial<Database["public"]["Tables"]["sats_ledger"]["Row"]>;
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
      admin_delete_sats: { Args: { p_id: number }; Returns: undefined };
      admin_give_sats: { Args: { p_amount: number; p_reason: string; p_user_id: string }; Returns: undefined };
      admin_remove_bingo_photo: { Args: { p_prompt_id: number; p_user_id: string }; Returns: string };
      auto_awards: { Args: Record<PropertyKey, never>; Returns: Json };
      bingo_my_card: { Args: Record<PropertyKey, never>; Returns: Json };
      bingo_standings: {
        Args: { p_limit?: number };
        Returns: { display_name: string; last_at: string; squares: number; user_id: string }[];
      };
      bingo_submit: { Args: { p_path: string; p_prompt_id: number }; Returns: Json };
      bingo_wall: {
        Args: { p_before?: string; p_limit?: number };
        Returns: {
          created_at: string;
          display_name: string;
          emoji: string;
          photo_path: string;
          prompt: string;
          prompt_id: number;
          user_id: string;
        }[];
      };
      drop_claim: { Args: { p_drop_id: number }; Returns: Json };
      drop_results: { Args: { p_drop_id: number }; Returns: Json };
      drop_seed_start: { Args: { p_drop_id: number }; Returns: Json };
      drop_seed_submit: { Args: { p_drop_id: number; p_words: string[] }; Returns: Json };
      drop_settle: { Args: { p_answer: number; p_drop_id: number }; Returns: number };
      drop_submit_guess: { Args: { p_drop_id: number; p_guess: number }; Returns: undefined };
      drop_unsettle: { Args: { p_drop_id: number }; Returns: undefined };
      mission_claim: { Args: { p_mission_id: number; p_witness_id: string }; Returns: undefined };
      mission_confirm: { Args: { p_mission_id: number; p_ok: boolean; p_user_id: string }; Returns: undefined };
      mission_standings: {
        Args: { p_limit?: number };
        Returns: { claimed: number; confirmed: number; display_name: string; user_id: string }[];
      };
      missions_mine: { Args: Record<PropertyKey, never>; Returns: Json };
      missions_open: { Args: Record<PropertyKey, never>; Returns: boolean };
      sats_leaderboard: {
        Args: { p_limit?: number };
        Returns: { avatar_url: string | null; display_name: string; quiz_sats: number; sats: number; user_id: string }[];
      };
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
      drop_kind: "checkin" | "guess" | "seed" | "airdrop" | "manual" | "bingo" | "missions";
      mission_status: "assigned" | "claimed" | "confirmed" | "rejected";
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

// ---------- Game day ---------------------------------------------------------

export type Drop = Tables<"drops">;
export type DropKind = Database["public"]["Enums"]["drop_kind"];
export type LedgerRow = Tables<"sats_ledger">;
export type LeaderRow = Database["public"]["Functions"]["sats_leaderboard"]["Returns"][number];
export type WallPhoto = Database["public"]["Functions"]["bingo_wall"]["Returns"][number];

/** Shape returned by bingo_my_card(). */
export type BingoCard = {
  open: boolean;
  opens_at: string | null;
  closes_at: string | null;
  sats: number;
  cells: {
    pos: number;
    prompt_id: number | null;
    emoji: string;
    prompt: string;
    photo_path: string | null;
    done: boolean;
  }[];
};

/** Shape returned by bingo_submit(). */
export type BingoSubmitResult = {
  awarded: number;
  new_lines: number;
  lines: number;
  blackout: boolean;
  first_line: boolean;
  first_blackout: boolean;
  old_path: string | null;
};

export type MissionStatus = Database["public"]["Enums"]["mission_status"];

/** Shape returned by missions_mine(). */
export type MyMissions = {
  open: boolean;
  opens_at: string | null;
  closes_at: string | null;
  missions: {
    mission_id: number;
    text: string;
    sats: number;
    status: MissionStatus;
    witness_id: string | null;
    witness_name: string | null;
  }[];
  to_confirm: {
    user_id: string;
    mission_id: number;
    display_name: string;
    text: string;
    claimed_at: string;
  }[];
};

/** Shape returned by drop_results(). */
export type DropResults = {
  entries: number;
  answer?: number | null;
  top?: { rank?: number; display_name: string; value: number; is_me: boolean }[];
  tally?: Record<string, number>;
};

type AutoAward = { name: string; value: number } | null;
export type AutoAwards = {
  top_stasher: AutoAward;
  quiz_master: AutoAward;
  bingo_champion: AutoAward;
  mission_impossible: AutoAward;
  oracle: AutoAward;
};
