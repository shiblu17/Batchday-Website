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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      batch52_students: {
        Row: {
          created_at: string
          department: string
          hall: string
          id: string
          is_batch52: boolean
          name: string
          reg_no: string
          roll_no: string
          session: string
          sl_no: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          department: string
          hall: string
          id: string
          is_batch52?: boolean
          name: string
          reg_no: string
          roll_no: string
          session?: string
          sl_no?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          department?: string
          hall?: string
          id?: string
          is_batch52?: boolean
          name?: string
          reg_no?: string
          roll_no?: string
          session?: string
          sl_no?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      gallery_photos: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          uploaded_by: string | null
          url: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          uploaded_by?: string | null
          url: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          uploaded_by?: string | null
          url?: string
        }
        Relationships: []
      }
      registrations: {
        Row: {
          attended: boolean
          created_at: string
          department: string
          food_claimed: boolean
          hall: string
          id: string
          name: string
          payment_method: string
          phone: string
          photo_url: string | null
          roll: string
          sender_number: string
          status: string
          tshirt_claimed: boolean
          tshirt_size: string
          tx_id: string
          updated_at: string
        }
        Insert: {
          attended?: boolean
          created_at?: string
          department: string
          food_claimed?: boolean
          hall: string
          id?: string
          name: string
          payment_method: string
          phone: string
          photo_url?: string | null
          roll: string
          sender_number: string
          status?: string
          tshirt_claimed?: boolean
          tshirt_size: string
          tx_id: string
          updated_at?: string
        }
        Update: {
          attended?: boolean
          created_at?: string
          department?: string
          food_claimed?: boolean
          hall?: string
          id?: string
          name?: string
          payment_method?: string
          phone?: string
          photo_url?: string | null
          roll?: string
          sender_number?: string
          status?: string
          tshirt_claimed?: boolean
          tshirt_size?: string
          tx_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          id: number
          event_date: string
          registration_open: boolean
          timeline_locked?: boolean | null
          bkash_number: string
          nagad_number: string
        }
        Insert: {
          id?: number
          event_date: string
          registration_open?: boolean
          timeline_locked?: boolean | null
          bkash_number: string
          nagad_number: string
        }
        Update: {
          id?: number
          event_date?: string
          registration_open?: boolean
          timeline_locked?: boolean | null
          bkash_number?: string
          nagad_number?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      confessions: {
        Row: {
          approved: boolean
          content: string
          created_at: string
          id: string
        }
        Insert: {
          approved?: boolean
          content: string
          created_at?: string
          id?: string
        }
        Update: {
          approved?: boolean
          content: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      departments: {
        Row: {
          id: string
          name: string
          capacity: number
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          capacity?: number
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          capacity?: number
          created_at?: string
        }
        Relationships: []
      }
      halls: {
        Row: {
          id: string
          name?: string
          capacity: number
          created_at: string
        }
        Insert: {
          id?: string
          name?: string
          capacity?: number
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          capacity?: number
          created_at?: string
        }
        Relationships: []
      }
      event_timeline: {
        Row: {
          id: string
          time: string
          title: string
          location: string
          description: string
          icon_name: string
          color_class: string
          sort_order: number
          created_at?: string
        }
        Insert: {
          id?: string
          time?: string
          title?: string
          location?: string
          description?: string
          icon_name?: string
          color_class?: string
          sort_order: number
          created_at?: string
        }
        Update: {
          id?: string
          time?: string
          title?: string
          location?: string
          description?: string
          icon_name?: string
          color_class?: string
          sort_order?: number
          created_at?: string
        }
        Relationships: []
      }
      game_scores: {
        Row: {
          id: string
          nickname: string
          game_name: string
          score: number
          created_at: string
        }
        Insert: {
          id?: string
          nickname: string
          game_name: string
          score: number
          created_at?: string
        }
        Update: {
          id?: string
          nickname?: string
          game_name?: string
          score?: number
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_roll_registered: {
        Args: {
          p_roll: string
        }
        Returns: {
          existing_name: string | null
          is_registered: boolean
          status: string | null
        }[]
      }
      get_public_leaderboard_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          department: string
          hall: string
          status: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      lookup_registration_status: {
        Args: {
          p_phone_last4: string
          p_roll: string
        }
        Returns: {
          attended: boolean
          department: string
          hall: string
          id: string
          name: string
          status: string
          tshirt_size: string
        }[]
      }
      lookup_time_capsule: {
        Args: {
          p_capsule_code: string
          p_email?: string
        }
        Returns: {
          capsule_code: string
          dept: string | null
          is_unlocked: boolean
          message: string | null
          name: string
          unlock_year: number
        }[]
      }
      verify_bkash_trx: {
        Args: {
          p_trx_id: string
        }
        Returns: {
          already_matched: boolean
          amount: number | null
          found: boolean
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user"],
    },
  },
} as const
