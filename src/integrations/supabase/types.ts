export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      administrative_audit: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          member_id: string | null
          new_values: Json | null
          old_values: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          member_id?: string | null
          new_values?: Json | null
          old_values?: Json | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          member_id?: string | null
          new_values?: Json | null
          old_values?: Json | null
        }
        Relationships: []
      }
      berlin_events: {
        Row: {
          created_at: string
          created_by: string
          description: string
          ends_at: string | null
          id: string
          location: string
          starts_at: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string
          ends_at?: string | null
          id?: string
          location?: string
          starts_at: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string
          ends_at?: string | null
          id?: string
          location?: string
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      berlin_fm_djs: {
        Row: {
          authorized_at: string | null
          authorized_by: string | null
          created_at: string
          created_by: string
          discord_user_id: string
          discord_username: string
          discord_verified_at: string | null
          id: string
          member_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          authorized_at?: string | null
          authorized_by?: string | null
          created_at?: string
          created_by: string
          discord_user_id: string
          discord_username: string
          discord_verified_at?: string | null
          id?: string
          member_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          authorized_at?: string | null
          authorized_by?: string | null
          created_at?: string
          created_by?: string
          discord_user_id?: string
          discord_username?: string
          discord_verified_at?: string | null
          id?: string
          member_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "berlin_fm_djs_authorized_by_fkey"
            columns: ["authorized_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "berlin_fm_djs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "berlin_fm_djs_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      berlin_fm_link_codes: {
        Row: {
          code_hash: string
          created_at: string
          discord_user_id: string
          discord_username: string
          expires_at: string
          id: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          discord_user_id: string
          discord_username: string
          expires_at: string
          id?: string
          used_at?: string | null
        }
        Update: {
          code_hash?: string
          created_at?: string
          discord_user_id?: string
          discord_username?: string
          expires_at?: string
          id?: string
          used_at?: string | null
        }
        Relationships: []
      }
      berlin_fm_transmissions: {
        Row: {
          created_at: string
          discord_guild_id: string | null
          dj_id: string
          ended_at: string | null
          id: string
          started_at: string
          status: string
          voice_channel_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discord_guild_id?: string | null
          dj_id: string
          ended_at?: string | null
          id?: string
          started_at?: string
          status?: string
          voice_channel_id?: string | null
        }
        Update: {
          created_at?: string
          discord_guild_id?: string | null
          dj_id?: string
          ended_at?: string | null
          id?: string
          started_at?: string
          status?: string
          voice_channel_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "berlin_fm_transmissions_dj_id_fkey"
            columns: ["dj_id"]
            isOneToOne: false
            referencedRelation: "berlin_fm_djs"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          edited_at: string | null
          id: string
          recipient_user_id: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          edited_at?: string | null
          id?: string
          recipient_user_id?: string | null
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          recipient_user_id?: string | null
          sender_id?: string
        }
        Relationships: []
      }
      consultation_requests: {
        Row: {
          created_at: string
          description: string
          id: string
          response: string
          reviewed_by: string | null
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          id?: string
          response?: string
          reviewed_by?: string | null
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          response?: string
          reviewed_by?: string | null
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      forum_attachments: {
        Row: {
          created_at: string
          file_name: string
          file_size: number
          id: string
          mime_type: string
          post_id: string | null
          storage_path: string
          topic_id: string | null
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_size: number
          id?: string
          mime_type: string
          post_id?: string | null
          storage_path: string
          topic_id?: string | null
          uploaded_by: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_size?: number
          id?: string
          mime_type?: string
          post_id?: string | null
          storage_path?: string
          topic_id?: string | null
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_attachments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "forum_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "forum_attachments_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "forum_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_posts: {
        Row: {
          content: string
          created_at: string
          id: string
          topic_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          topic_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          topic_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_posts_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "forum_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_topics: {
        Row: {
          category: string
          content: string
          created_at: string
          id: string
          locked: boolean
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          content: string
          created_at?: string
          id?: string
          locked?: boolean
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string
          id?: string
          locked?: boolean
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      member_goals: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          current_value: number
          id: string
          member_id: string
          metric_key: string | null
          required: boolean
          target_value: number
          title: string
          updated_at: string
          validated_at: string | null
          validated_by: string | null
          week_start: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          created_by?: string | null
          current_value?: number
          id?: string
          member_id: string
          metric_key?: string | null
          required?: boolean
          target_value?: number
          title: string
          updated_at?: string
          validated_at?: string | null
          validated_by?: string | null
          week_start: string
          weight?: number
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          current_value?: number
          id?: string
          member_id?: string
          metric_key?: string | null
          required?: boolean
          target_value?: number
          title?: string
          updated_at?: string
          validated_at?: string | null
          validated_by?: string | null
          week_start?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "member_goals_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      member_link_claim_codes: {
        Row: {
          code_hash: string
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          member_id: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          member_id: string
          used_at?: string | null
        }
        Update: {
          code_hash?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          member_id?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "member_link_claim_codes_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      member_link_requests: {
        Row: {
          created_at: string
          id: string
          member_id: string | null
          requested_nick: string
          review_note: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          member_id?: string | null
          requested_nick: string
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          member_id?: string | null
          requested_nick?: string
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_link_requests_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_link_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      member_links: {
        Row: {
          approved_by: string
          created_at: string
          member_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_by: string
          created_at?: string
          member_id: string
          user_id: string
        }
        Update: {
          approved_by?: string
          created_at?: string
          member_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_links_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_links_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      member_profile_photos: {
        Row: {
          member_id: string
          storage_path: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          member_id: string
          storage_path: string
          updated_at?: string
          user_id: string
        }
        Update: {
          member_id?: string
          storage_path?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_profile_photos_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          created_at: string
          game_id: string | null
          id: string
          joined_on: string
          name: string
          rank: string
          recruited_by: string | null
          recruitment_application_id: string | null
          recruitment_source: string
          responsible_user_id: string | null
          sector: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_id?: string | null
          id?: string
          joined_on?: string
          name: string
          rank?: string
          recruited_by?: string | null
          recruitment_application_id?: string | null
          recruitment_source?: string
          responsible_user_id?: string | null
          sector?: string
        }
        Update: {
          created_at?: string
          game_id?: string | null
          id?: string
          joined_on?: string
          name?: string
          rank?: string
          recruited_by?: string | null
          recruitment_application_id?: string | null
          recruitment_source?: string
          responsible_user_id?: string | null
          sector?: string
        }
        Relationships: [
          {
            foreignKeyName: "members_recruited_by_fkey"
            columns: ["recruited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "members_recruitment_application_id_fkey"
            columns: ["recruitment_application_id"]
            isOneToOne: false
            referencedRelation: "recruitment_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "members_responsible_user_id_fkey"
            columns: ["responsible_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          link: string | null
          notification_type: string
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          link?: string | null
          notification_type?: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          link?: string | null
          notification_type?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string
          id: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
      promotion_requests: {
        Row: {
          created_at: string
          current_rank: string
          id: string
          justification: string
          member_id: string
          requested_rank: string
          review_note: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_rank: string
          id?: string
          justification?: string
          member_id: string
          requested_rank: string
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_rank?: string
          id?: string
          justification?: string
          member_id?: string
          requested_rank?: string
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "promotion_requests_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      recruitment_application_claim_codes: {
        Row: {
          application_id: string
          code_hash: string
          created_at: string
          id: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          application_id: string
          code_hash: string
          created_at?: string
          id?: string
          used_at?: string | null
        }
        Update: {
          application_id?: string
          code_hash?: string
          created_at?: string
          id?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recruitment_application_claim_codes_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: true
            referencedRelation: "recruitment_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      recruitment_applications: {
        Row: {
          created_at: string
          game_id: string
          id: string
          nickname: string
          previous_member: boolean
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_id: string
          id?: string
          nickname: string
          previous_member: boolean
          status?: string
        }
        Update: {
          created_at?: string
          game_id?: string
          id?: string
          nickname?: string
          previous_member?: boolean
          status?: string
        }
        Relationships: []
      }
      recruitment_manager_access: {
        Row: {
          created_at: string
          granted_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      weekly_records: {
        Row: {
          bucks: number
          deliveries: number
          gp: number
          id: string
          member_id: string
          services: number
          status: string
          updated_at: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          bucks?: number
          deliveries?: number
          gp?: number
          id?: string
          member_id: string
          services?: number
          status?: string
          updated_at?: string
          week_start: string
        }
        Update: {
          bucks?: number
          deliveries?: number
          gp?: number
          id?: string
          member_id?: string
          services?: number
          status?: string
          updated_at?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_records_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_edit_member: { Args: { _member_id: string }; Returns: boolean }
      can_manage_recruitment: { Args: { _user_id: string }; Returns: boolean }
      can_view_book: { Args: { _user_id: string }; Returns: boolean }
      check_recruitment_approval: {
        Args: { p_game_id: string; p_nickname: string }
        Returns: string
      }
      check_recruitment_protocol: {
        Args: { p_game_id: string; p_nickname: string; p_protocol: string }
        Returns: string
      }
      claim_berlin_fm_link_code: { Args: { p_code: string }; Returns: string }
      claim_recruitment_application_member: {
        Args: { p_game_id: string; p_nickname: string; p_protocol: string }
        Returns: string
      }
      claim_recruitment_member: {
        Args: { p_code: string; p_game_id: string; p_nickname: string }
        Returns: string
      }
      current_book_access: { Args: Record<PropertyKey, never>; Returns: Json }
      current_member_id: { Args: Record<PropertyKey, never>; Returns: string }
      generate_member_link_claim_code: {
        Args: { p_member_id: string }
        Returns: string
      }
      generate_recruitment_claim_code: {
        Args: { p_application_id: string }
        Returns: string
      }
      get_recruitment_managers: {
        Args: Record<PropertyKey, never>
        Returns: {
          authorized: boolean
          email: string
          user_id: string
        }[]
      }
      grant_recruitment_access: {
        Args: { _user_id: string }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_berlin_admin: { Args: { _user_id: string }; Returns: boolean }
      is_manager: { Args: { _user_id: string }; Returns: boolean }
      list_recruitment_managers: {
        Args: Record<PropertyKey, never>
        Returns: {
          authorized: boolean
          email: string
          user_id: string
        }[]
      }
      register_game_recruitment: {
        Args: { p_game_id: string; p_nickname: string }
        Returns: string
      }
      request_member_link: { Args: { _nick: string }; Returns: string }
      review_member_link: {
        Args: {
          _approve: boolean
          _member_id: string
          _note?: string
          _request_id: string
        }
        Returns: undefined
      }
      review_promotion_request: {
        Args: { _approve: boolean; _note?: string; _request_id: string }
        Returns: undefined
      }
      revoke_member_link: { Args: { _user_id: string }; Returns: undefined }
      revoke_recruitment_access: {
        Args: { _user_id: string }
        Returns: undefined
      }
      save_book_member: {
        Args: {
          _joined: string
          _member_id: string
          _values: Json
          _week: string
        }
        Returns: string
      }
      set_book_status: {
        Args: { _member_id: string; _status: string; _week: string }
        Returns: undefined
      }
      set_recruitment_manager_access: {
        Args: { _enabled: boolean; _user_id: string }
        Returns: undefined
      }
      submit_recruitment_application: {
        Args: {
          p_game_id: string
          p_nickname: string
          p_previous_member: boolean
        }
        Returns: string
      }
      submit_recruitment_with_protocol: {
        Args: {
          p_game_id: string
          p_nickname: string
          p_previous_member: boolean
        }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "gerente" | "bigode" | "raul" | "laranja" | "novato"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "gerente", "bigode", "raul", "laranja", "novato"],
    },
  },
} as const
