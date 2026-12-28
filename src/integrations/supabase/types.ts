export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      api_keys: {
        Row: {
          created_at: string;
          id: string;
          key_hash: string;
          key_prefix: string;
          last_used_at: string | null;
          name: string;
          revoked_at: string | null;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          key_hash: string;
          key_prefix: string;
          last_used_at?: string | null;
          name: string;
          revoked_at?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          key_hash?: string;
          key_prefix?: string;
          last_used_at?: string | null;
          name?: string;
          revoked_at?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      embed_projects: {
        Row: {
          allowed_domains: string[];
          created_at: string;
          id: string;
          name: string;
          plan: string;
          public_embed_id: string;
          secret_key_hash: string;
          status: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          allowed_domains?: string[];
          created_at?: string;
          id?: string;
          name?: string;
          plan?: string;
          public_embed_id: string;
          secret_key_hash: string;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          allowed_domains?: string[];
          created_at?: string;
          id?: string;
          name?: string;
          plan?: string;
          public_embed_id?: string;
          secret_key_hash?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      job_events: {
        Row: {
          at: string;
          event: string;
          id: number;
          job_id: string;
          meta: Json;
        };
        Insert: {
          at?: string;
          event: string;
          id?: number;
          job_id: string;
          meta?: Json;
        };
        Update: {
          at?: string;
          event?: string;
          id?: number;
          job_id?: string;
          meta?: Json;
        };
        Relationships: [
          {
            foreignKeyName: "job_events_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      jobs: {
        Row: {
          attempts: number;
          created_at: string;
          dedupe_key: string | null;
          embed_project_id: string | null;
          error: string | null;
          id: string;
          locked_at: string | null;
          locked_by: string | null;
          max_attempts: number;
          payload: Json;
          priority: number;
          result: Json | null;
          run_after: string;
          status: string;
          type: string;
          updated_at: string;
          user_id: string | null;
          video_fingerprint: string | null;
        };
        Insert: {
          attempts?: number;
          created_at?: string;
          dedupe_key?: string | null;
          embed_project_id?: string | null;
          error?: string | null;
          id?: string;
          locked_at?: string | null;
          locked_by?: string | null;
          max_attempts?: number;
          payload?: Json;
          priority?: number;
          result?: Json | null;
          run_after?: string;
          status?: string;
          type: string;
          updated_at?: string;
          user_id?: string | null;
          video_fingerprint?: string | null;
        };
        Update: {
          attempts?: number;
          created_at?: string;
          dedupe_key?: string | null;
          embed_project_id?: string | null;
          error?: string | null;
          id?: string;
          locked_at?: string | null;
          locked_by?: string | null;
          max_attempts?: number;
          payload?: Json;
          priority?: number;
          result?: Json | null;
          run_after?: string;
          status?: string;
          type?: string;
          updated_at?: string;
          user_id?: string | null;
          video_fingerprint?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "jobs_embed_project_id_fkey";
            columns: ["embed_project_id"];
            isOneToOne: false;
            referencedRelation: "embed_projects";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string | null;
          email: string | null;
          id: string;
          plan: Database["public"]["Enums"]["app_plan"];
          trial_expires_at: string;
          trial_started_at: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          display_name?: string | null;
          email?: string | null;
          id: string;
          plan?: Database["public"]["Enums"]["app_plan"];
          trial_expires_at?: string;
          trial_started_at?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_name?: string | null;
          email?: string | null;
          id?: string;
          plan?: Database["public"]["Enums"]["app_plan"];
          trial_expires_at?: string;
          trial_started_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      usage_events: {
        Row: {
          created_at: string;
          embed_project_id: string | null;
          event_type: string;
          id: number;
          metadata: Json;
          origin: string | null;
          quantity: number;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          embed_project_id?: string | null;
          event_type: string;
          id?: number;
          metadata?: Json;
          origin?: string | null;
          quantity?: number;
          user_id: string;
        };
        Update: {
          created_at?: string;
          embed_project_id?: string | null;
          event_type?: string;
          id?: number;
          metadata?: Json;
          origin?: string | null;
          quantity?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "usage_events_embed_project_id_fkey";
            columns: ["embed_project_id"];
            isOneToOne: false;
            referencedRelation: "embed_projects";
            referencedColumns: ["id"];
          },
        ];
      };
      usage_quotas: {
        Row: {
          ai_chat_requests: number;
          created_at: string;
          embed_loads: number;
          id: string;
          period_start: string;
          stt_minutes: number;
          translation_requests: number;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          ai_chat_requests?: number;
          created_at?: string;
          embed_loads?: number;
          id?: string;
          period_start: string;
          stt_minutes?: number;
          translation_requests?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          ai_chat_requests?: number;
          created_at?: string;
          embed_loads?: number;
          id?: string;
          period_start?: string;
          stt_minutes?: number;
          translation_requests?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_ai_settings: {
        Row: {
          api_key_encrypted: string | null;
          backup_models: Json;
          base_url: string;
          default_model: string;
          enabled: boolean;
          models: Json;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          api_key_encrypted?: string | null;
          backup_models?: Json;
          base_url?: string;
          default_model?: string;
          enabled?: boolean;
          models?: Json;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          api_key_encrypted?: string | null;
          backup_models?: Json;
          base_url?: string;
          default_model?: string;
          enabled?: boolean;
          models?: Json;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_embed_tracks: {
        Row: {
          bitmap_tracks: Json;
          byte_size: number;
          created_at: string;
          id: string;
          source_key: string;
          tracks: Json;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          bitmap_tracks?: Json;
          byte_size?: number;
          created_at?: string;
          id?: string;
          source_key: string;
          tracks?: Json;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          bitmap_tracks?: Json;
          byte_size?: number;
          created_at?: string;
          id?: string;
          source_key?: string;
          tracks?: Json;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      claim_jobs: {
        Args: { _limit?: number; _worker_id: string };
        Returns: {
          attempts: number;
          created_at: string;
          dedupe_key: string | null;
          embed_project_id: string | null;
          error: string | null;
          id: string;
          locked_at: string | null;
          locked_by: string | null;
          max_attempts: number;
          payload: Json;
          priority: number;
          result: Json | null;
          run_after: string;
          status: string;
          type: string;
          updated_at: string;
          user_id: string | null;
          video_fingerprint: string | null;
        }[];
        SetofOptions: {
          from: "*";
          to: "jobs";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      increment_quota: {
        Args: {
          _ai_chat_requests?: number;
          _embed_loads?: number;
          _stt_minutes?: number;
          _translation_requests?: number;
          _user_id: string;
        };
        Returns: undefined;
      };
    };
    Enums: {
      app_plan: "free" | "pro" | "enterprise";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_plan: ["free", "pro", "enterprise"],
    },
  },
} as const;
