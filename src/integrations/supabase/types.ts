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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      device_apps: {
        Row: {
          captured_at: string
          device_id: string
          id: string
          installed_at: string | null
          label: string
          owner_id: string
          package_name: string
          system: boolean
          version: string | null
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          device_id: string
          id?: string
          installed_at?: string | null
          label?: string
          owner_id: string
          package_name: string
          system?: boolean
          version?: string | null
        }
        Update: {
          captured_at?: string
          device_id?: string
          id?: string
          installed_at?: string | null
          label?: string
          owner_id?: string
          package_name?: string
          system?: boolean
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "device_apps_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
      device_commands: {
        Row: {
          command: string
          completed_at: string | null
          created_at: string
          delivered_at: string | null
          device_id: string
          id: string
          owner_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          command: string
          completed_at?: string | null
          created_at?: string
          delivered_at?: string | null
          device_id: string
          id?: string
          owner_id?: string
          status?: string
        }
        Update: {
          command?: string
          completed_at?: string | null
          created_at?: string
          delivered_at?: string | null
          device_id?: string
          id?: string
          owner_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_commands_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
      device_data_usage: {
        Row: {
          captured_at: string
          device_id: string
          id: string
          label: string
          owner_id: string
          package_name: string
          period_end: string
          period_start: string
          rx_bytes: number
          tx_bytes: number
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          device_id: string
          id?: string
          label?: string
          owner_id: string
          package_name: string
          period_end: string
          period_start: string
          rx_bytes?: number
          tx_bytes?: number
        }
        Update: {
          captured_at?: string
          device_id?: string
          id?: string
          label?: string
          owner_id?: string
          package_name?: string
          period_end?: string
          period_start?: string
          rx_bytes?: number
          tx_bytes?: number
        }
        Relationships: [
          {
            foreignKeyName: "device_data_usage_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
      device_status: {
        Row: {
          battery_percent: number | null
          connectivity: string | null
          device_id: string
          id: number
          is_charging: boolean | null
          owner_id: string
          reported_at: string
          signal_strength: number | null
        }
        ComputedFields: never
        Insert: {
          battery_percent?: number | null
          connectivity?: string | null
          device_id: string
          id?: never
          is_charging?: boolean | null
          owner_id: string
          reported_at?: string
          signal_strength?: number | null
        }
        Update: {
          battery_percent?: number | null
          connectivity?: string | null
          device_id?: string
          id?: never
          is_charging?: boolean | null
          owner_id?: string
          reported_at?: string
          signal_strength?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "device_status_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
      device_web_activity: {
        Row: {
          category: string | null
          device_id: string
          host: string
          id: string
          occurred_at: string
          owner_id: string
          seconds: number
          title: string | null
          visits: number
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          device_id: string
          host: string
          id?: string
          occurred_at?: string
          owner_id: string
          seconds?: number
          title?: string | null
          visits?: number
        }
        Update: {
          category?: string | null
          device_id?: string
          host?: string
          id?: string
          occurred_at?: string
          owner_id?: string
          seconds?: number
          title?: string | null
          visits?: number
        }
        Relationships: [
          {
            foreignKeyName: "device_web_activity_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
      devices: {
        Row: {
          android_version: string
          app_version: string
          battery_percent: number | null
          connectivity: string | null
          created_at: string
          id: string
          is_charging: boolean | null
          last_sync_at: string | null
          lost_mode: boolean
          model: string
          name: string
          owner_id: string
          report_interval_s: number
          signal_strength: number | null
          sim_fingerprint: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          android_version?: string
          app_version?: string
          battery_percent?: number | null
          connectivity?: string | null
          created_at?: string
          id?: string
          is_charging?: boolean | null
          last_sync_at?: string | null
          lost_mode?: boolean
          model?: string
          name: string
          owner_id?: string
          report_interval_s?: number
          signal_strength?: number | null
          sim_fingerprint?: string | null
          token_hash: string
        }
        Update: {
          android_version?: string
          app_version?: string
          battery_percent?: number | null
          connectivity?: string | null
          created_at?: string
          id?: string
          is_charging?: boolean | null
          last_sync_at?: string | null
          lost_mode?: boolean
          model?: string
          name?: string
          owner_id?: string
          report_interval_s?: number
          signal_strength?: number | null
          sim_fingerprint?: string | null
          token_hash?: string
        }
        Relationships: []
      }
      geofence_devices: {
        Row: {
          device_id: string
          geofence_id: string
          inside: boolean | null
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          device_id: string
          geofence_id: string
          inside?: boolean | null
          owner_id?: string
        }
        Update: {
          device_id?: string
          geofence_id?: string
          inside?: boolean | null
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "geofence_devices_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "geofence_devices_geofence_id_fkey"
            columns: ["geofence_id"]
            isOneToOne: false
            referencedRelation: "geofences"
            referencedColumns: ["id"]
          },
        ]
      }
      geofences: {
        Row: {
          active: boolean
          alert_on_enter: boolean
          alert_on_exit: boolean
          created_at: string
          id: string
          lat: number
          lng: number
          name: string
          owner_id: string
          radius_m: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          alert_on_enter?: boolean
          alert_on_exit?: boolean
          created_at?: string
          id?: string
          lat: number
          lng: number
          name: string
          owner_id?: string
          radius_m: number
        }
        Update: {
          active?: boolean
          alert_on_enter?: boolean
          alert_on_exit?: boolean
          created_at?: string
          id?: string
          lat?: number
          lng?: number
          name?: string
          owner_id?: string
          radius_m?: number
        }
        Relationships: []
      }
      health_snapshots: {
        Row: {
          battery_health: string | null
          cpu_pct: number | null
          device_id: string
          id: number
          memory_used_pct: number | null
          owner_id: string
          recorded_at: string
          storage_total_gb: number | null
          storage_used_gb: number | null
          temperature_c: number | null
          uptime_hours: number | null
        }
        ComputedFields: never
        Insert: {
          battery_health?: string | null
          cpu_pct?: number | null
          device_id: string
          id?: never
          memory_used_pct?: number | null
          owner_id: string
          recorded_at?: string
          storage_total_gb?: number | null
          storage_used_gb?: number | null
          temperature_c?: number | null
          uptime_hours?: number | null
        }
        Update: {
          battery_health?: string | null
          cpu_pct?: number | null
          device_id?: string
          id?: never
          memory_used_pct?: number | null
          owner_id?: string
          recorded_at?: string
          storage_total_gb?: number | null
          storage_used_gb?: number | null
          temperature_c?: number | null
          uptime_hours?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "health_snapshots_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
      location_points: {
        Row: {
          accuracy_m: number | null
          device_id: string
          id: string
          label: string | null
          lat: number
          lng: number
          owner_id: string
          recorded_at: string
          speed_kmh: number
        }
        ComputedFields: never
        Insert: {
          accuracy_m?: number | null
          device_id: string
          id?: string
          label?: string | null
          lat: number
          lng: number
          owner_id: string
          recorded_at: string
          speed_kmh?: number
        }
        Update: {
          accuracy_m?: number | null
          device_id?: string
          id?: string
          label?: string | null
          lat?: number
          lng?: number
          owner_id?: string
          recorded_at?: string
          speed_kmh?: number
        }
        Relationships: [
          {
            foreignKeyName: "location_points_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          device_id: string | null
          id: string
          owner_id: string
          read_at: string | null
          severity: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          device_id?: string | null
          id?: string
          owner_id: string
          read_at?: string | null
          severity: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          device_id?: string | null
          id?: string
          owner_id?: string
          read_at?: string | null
          severity?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
      owner_plans: {
        Row: {
          owner_id: string
          plan: string
          trial_ends_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          owner_id?: string
          plan?: string
          trial_ends_at?: string | null
          updated_at?: string
        }
        Update: {
          owner_id?: string
          plan?: string
          trial_ends_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      security_events: {
        Row: {
          description: string
          device_id: string
          id: string
          occurred_at: string
          owner_id: string
          resolved: boolean
          severity: string
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          description?: string
          device_id: string
          id?: string
          occurred_at?: string
          owner_id: string
          resolved?: boolean
          severity: string
          title: string
          type: string
        }
        Update: {
          description?: string
          device_id?: string
          id?: string
          occurred_at?: string
          owner_id?: string
          resolved?: boolean
          severity?: string
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "security_events_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      device_checkin: {
        Args: { p_payload: Json; p_token: string }
        Returns: Json
      }
      register_device: {
        Args: { p_name: string }
        Returns: {
          device_token: string
          new_device_id: string
        }[]
      }
      rotate_device_token: { Args: { p_device: string }; Returns: string }
      tp_arr: { Args: { p: Json }; Returns: Json }
      tp_distance_m: {
        Args: { lat1: number; lat2: number; lng1: number; lng2: number }
        Returns: number
      }
      tp_event: {
        Args: {
          p_at?: string
          p_body: string
          p_device: string
          p_owner: string
          p_severity: string
          p_title: string
          p_type: string
        }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
