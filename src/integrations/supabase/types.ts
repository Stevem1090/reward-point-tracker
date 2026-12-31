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
    PostgrestVersion: "12.2.3"
  }
  public: {
    Tables: {
      annual_events: {
        Row: {
          created_at: string
          day: number
          details: string
          family_id: string
          id: string
          kind: string
          month: number
          name: string
          send_card: boolean
          updated_at: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: number
          details?: string
          family_id?: string
          id?: string
          kind: string
          month: number
          name: string
          send_card?: boolean
          updated_at?: string
          year?: number | null
        }
        Update: {
          created_at?: string
          day?: number
          details?: string
          family_id?: string
          id?: string
          kind?: string
          month?: number
          name?: string
          send_card?: boolean
          updated_at?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "annual_events_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      annual_reminder_batches: {
        Row: {
          body: string
          created_at: string
          event_date: string
          family_id: string
          id: string
          kind: string
          task_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          event_date: string
          family_id: string
          id?: string
          kind: string
          task_id?: string | null
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          event_date?: string
          family_id?: string
          id?: string
          kind?: string
          task_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "annual_reminder_batches_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "annual_reminder_batches_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      annual_reminder_deliveries: {
        Row: {
          batch_id: string
          created_at: string
          lease_until: string | null
          sent_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          created_at?: string
          lease_until?: string | null
          sent_at?: string | null
          user_id: string
        }
        Update: {
          batch_id?: string
          created_at?: string
          lease_until?: string | null
          sent_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "annual_reminder_deliveries_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "annual_reminder_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      auto_email_settings: {
        Row: {
          auto_send_enabled: boolean
          auto_send_time: string
          email: string
          id: string
          last_sent_date: string | null
        }
        ComputedFields: never
        Insert: {
          auto_send_enabled?: boolean
          auto_send_time?: string
          email: string
          id?: string
          last_sent_date?: string | null
        }
        Update: {
          auto_send_enabled?: boolean
          auto_send_time?: string
          email?: string
          id?: string
          last_sent_date?: string | null
        }
        Relationships: []
      }
      bill_accounts: {
        Row: {
          account_kind: string
          apr: number | null
          color: string | null
          created_at: string
          credit_limit: number | null
          current_balance: number
          family_id: string
          id: string
          name: string
          promo_end_date: string | null
          show_on_dashboard: boolean
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          account_kind?: string
          apr?: number | null
          color?: string | null
          created_at?: string
          credit_limit?: number | null
          current_balance?: number
          family_id?: string
          id?: string
          name: string
          promo_end_date?: string | null
          show_on_dashboard?: boolean
          sort_order?: number
        }
        Update: {
          account_kind?: string
          apr?: number | null
          color?: string | null
          created_at?: string
          credit_limit?: number | null
          current_balance?: number
          family_id?: string
          id?: string
          name?: string
          promo_end_date?: string | null
          show_on_dashboard?: boolean
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "bill_accounts_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      bill_overrides: {
        Row: {
          amount: number
          bill_id: string
          created_at: string
          id: string
          note: string | null
          pay_period: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          bill_id: string
          created_at?: string
          id?: string
          note?: string | null
          pay_period: string
          updated_at?: string
        }
        Update: {
          amount?: number
          bill_id?: string
          created_at?: string
          id?: string
          note?: string | null
          pay_period?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bill_overrides_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
        ]
      }
      bill_types: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          family_id: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          family_id?: string
          id?: string
          name: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          family_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "bill_types_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      bills: {
        Row: {
          account_id: string | null
          active: boolean
          amount: number
          bill_type_id: string | null
          created_at: string
          custom_count: number | null
          expiry_date: string | null
          family_id: string
          frequency: string
          id: string
          name: string
          payment_date: string | null
          payment_day: number | null
          updated_at: string
          weekly_days: string[] | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          active?: boolean
          amount: number
          bill_type_id?: string | null
          created_at?: string
          custom_count?: number | null
          expiry_date?: string | null
          family_id?: string
          frequency: string
          id?: string
          name: string
          payment_date?: string | null
          payment_day?: number | null
          updated_at?: string
          weekly_days?: string[] | null
        }
        Update: {
          account_id?: string | null
          active?: boolean
          amount?: number
          bill_type_id?: string | null
          created_at?: string
          custom_count?: number | null
          expiry_date?: string | null
          family_id?: string
          frequency?: string
          id?: string
          name?: string
          payment_date?: string | null
          payment_day?: number | null
          updated_at?: string
          weekly_days?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "bills_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "bill_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bills_bill_type_id_fkey"
            columns: ["bill_type_id"]
            isOneToOne: false
            referencedRelation: "bill_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bills_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      chore_categories: {
        Row: {
          color: string
          created_at: string
          family_id: string
          id: string
          name: string
          sort_order: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          family_id?: string
          id?: string
          name: string
          sort_order?: number
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          family_id?: string
          id?: string
          name?: string
          sort_order?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chore_categories_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      chore_completions: {
        Row: {
          chore_id: string
          completed_at: string
          family_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chore_id: string
          completed_at?: string
          family_id?: string
          id?: string
          user_id: string
        }
        Update: {
          chore_id?: string
          completed_at?: string
          family_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chore_completions_chore_id_fkey"
            columns: ["chore_id"]
            isOneToOne: false
            referencedRelation: "chores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chore_completions_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      chores: {
        Row: {
          archived: boolean
          category_id: string
          completed_at: string | null
          created_at: string
          family_id: string
          frequency: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          category_id: string
          completed_at?: string | null
          created_at?: string
          family_id?: string
          frequency: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          archived?: boolean
          category_id?: string
          completed_at?: string | null
          created_at?: string
          family_id?: string
          frequency?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chores_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "chore_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chores_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      committed_spending_items: {
        Row: {
          account_id: string | null
          actual_amount: number | null
          created_at: string
          estimate_max: number | null
          estimate_min: number | null
          family_id: string
          id: string
          is_complete: boolean
          is_range: boolean
          name: string
          parent_id: string | null
          pay_period: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          actual_amount?: number | null
          created_at?: string
          estimate_max?: number | null
          estimate_min?: number | null
          family_id?: string
          id?: string
          is_complete?: boolean
          is_range?: boolean
          name: string
          parent_id?: string | null
          pay_period: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          actual_amount?: number | null
          created_at?: string
          estimate_max?: number | null
          estimate_min?: number | null
          family_id?: string
          id?: string
          is_complete?: boolean
          is_range?: boolean
          name?: string
          parent_id?: string | null
          pay_period?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "committed_spending_items_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "bill_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "committed_spending_items_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "committed_spending_items_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "committed_spending_items"
            referencedColumns: ["id"]
          },
        ]
      }
      cron_job_log: {
        Row: {
          id: number
          job_name: string
          run_at: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          job_name: string
          run_at?: string
        }
        Update: {
          id?: number
          job_name?: string
          run_at?: string
        }
        Relationships: []
      }
      daily_email_digests: {
        Row: {
          action_items: NonNullable<Json>
          created_at: string
          digest_date: string
          family_id: string
          id: string
          notified_at: string | null
          sections: Json | null
          source_count: number
          summary_text: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_items?: NonNullable<Json>
          created_at?: string
          digest_date: string
          family_id: string
          id?: string
          notified_at?: string | null
          sections?: Json | null
          source_count?: number
          summary_text: string
          updated_at?: string
        }
        Update: {
          action_items?: NonNullable<Json>
          created_at?: string
          digest_date?: string
          family_id?: string
          id?: string
          notified_at?: string | null
          sections?: Json | null
          source_count?: number
          summary_text?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_email_digests_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          created_at: string
          description: string | null
          end_time: string
          family_id: string
          id: string
          is_recurring: boolean
          owner_ids: string[] | null
          recurrence_pattern: string | null
          start_time: string
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          end_time: string
          family_id?: string
          id?: string
          is_recurring?: boolean
          owner_ids?: string[] | null
          recurrence_pattern?: string | null
          start_time: string
          title: string
          type: string
        }
        Update: {
          created_at?: string
          description?: string | null
          end_time?: string
          family_id?: string
          id?: string
          is_recurring?: boolean
          owner_ids?: string[] | null
          recurrence_pattern?: string | null
          start_time?: string
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      families: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name?: string
          owner_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      family_captured_events: {
        Row: {
          category: string | null
          created_at: string
          deleted_at: string | null
          description: string | null
          end_at: string | null
          end_date: string | null
          event_date: string
          family_id: string
          fingerprint: string
          id: string
          integration_id: string | null
          source: string
          source_external_id: string | null
          source_web_link: string | null
          start_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          end_at?: string | null
          end_date?: string | null
          event_date: string
          family_id: string
          fingerprint: string
          id?: string
          integration_id?: string | null
          source: string
          source_external_id?: string | null
          source_web_link?: string | null
          start_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          end_at?: string | null
          end_date?: string | null
          event_date?: string
          family_id?: string
          fingerprint?: string
          id?: string
          integration_id?: string | null
          source?: string
          source_external_id?: string | null
          source_web_link?: string | null
          start_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_captured_events_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "family_captured_events_integration_id_fkey"
            columns: ["integration_id"]
            isOneToOne: false
            referencedRelation: "family_integrations"
            referencedColumns: ["id"]
          },
        ]
      }
      family_email_messages: {
        Row: {
          created_at: string
          family_id: string
          id: string
          integration_id: string
          provider_message_id: string
          received_at: string
          relevant: boolean
          sender: string
          subject: string
          summary: string
          web_link: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          family_id: string
          id?: string
          integration_id: string
          provider_message_id: string
          received_at: string
          relevant?: boolean
          sender: string
          subject: string
          summary?: string
          web_link?: string | null
        }
        Update: {
          created_at?: string
          family_id?: string
          id?: string
          integration_id?: string
          provider_message_id?: string
          received_at?: string
          relevant?: boolean
          sender?: string
          subject?: string
          summary?: string
          web_link?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "family_email_messages_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "family_email_messages_integration_id_fkey"
            columns: ["integration_id"]
            isOneToOne: false
            referencedRelation: "family_integrations"
            referencedColumns: ["id"]
          },
        ]
      }
      family_event_actions: {
        Row: {
          created_at: string
          deleted_at: string | null
          description: string
          due_date: string | null
          event_id: string
          family_id: string
          id: string
          task_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          description: string
          due_date?: string | null
          event_id: string
          family_id: string
          id?: string
          task_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          description?: string
          due_date?: string | null
          event_id?: string
          family_id?: string
          id?: string
          task_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_event_actions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "family_captured_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "family_event_actions_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "family_event_actions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      family_integrations: {
        Row: {
          account_email: string | null
          ai_context_notes: string
          created_at: string
          enabled: boolean
          family_id: string
          id: string
          last_error: string | null
          last_scanned_at: string | null
          lease_expires_at: string | null
          monitored_senders: string[]
          paused_reason: string | null
          provider: string
          rate_limit_count: number
          scan_calendar: boolean
          scan_emails: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_email?: string | null
          ai_context_notes?: string
          created_at?: string
          enabled?: boolean
          family_id?: string
          id?: string
          last_error?: string | null
          last_scanned_at?: string | null
          lease_expires_at?: string | null
          monitored_senders?: string[]
          paused_reason?: string | null
          provider: string
          rate_limit_count?: number
          scan_calendar?: boolean
          scan_emails?: boolean
          updated_at?: string
        }
        Update: {
          account_email?: string | null
          ai_context_notes?: string
          created_at?: string
          enabled?: boolean
          family_id?: string
          id?: string
          last_error?: string | null
          last_scanned_at?: string | null
          lease_expires_at?: string | null
          monitored_senders?: string[]
          paused_reason?: string | null
          provider?: string
          rate_limit_count?: number
          scan_calendar?: boolean
          scan_emails?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_integrations_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      family_invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          family_id: string
          id: string
          invited_by: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          family_id: string
          id?: string
          invited_by: string
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          family_id?: string
          id?: string
          invited_by?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_invites_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      family_members: {
        Row: {
          created_at: string
          family_id: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          family_id: string
          id?: string
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          family_id?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_members_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      family_preferences: {
        Row: {
          confidence: number | null
          created_at: string | null
          evidence_count: number | null
          family_id: string
          id: string
          last_updated: string | null
          preference_type: string
          user_id: string
          value: string
        }
        ComputedFields: never
        Insert: {
          confidence?: number | null
          created_at?: string | null
          evidence_count?: number | null
          family_id?: string
          id?: string
          last_updated?: string | null
          preference_type: string
          user_id: string
          value: string
        }
        Update: {
          confidence?: number | null
          created_at?: string | null
          evidence_count?: number | null
          family_id?: string
          id?: string
          last_updated?: string | null
          preference_type?: string
          user_id?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_preferences_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      family_school_settings: {
        Row: {
          ai_context_notes: string
          created_at: string
          family_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_context_notes?: string
          created_at?: string
          family_id?: string
          updated_at?: string
        }
        Update: {
          ai_context_notes?: string
          created_at?: string
          family_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_school_settings_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: true
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_advice_runs: {
        Row: {
          advice_markdown: string | null
          context_note: string | null
          created_at: string
          family_id: string
          id: string
          period_label: string
          summary_snapshot: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advice_markdown?: string | null
          context_note?: string | null
          created_at?: string
          family_id?: string
          id?: string
          period_label: string
          summary_snapshot?: Json | null
          updated_at?: string
        }
        Update: {
          advice_markdown?: string | null
          context_note?: string | null
          created_at?: string
          family_id?: string
          id?: string
          period_label?: string
          summary_snapshot?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_advice_runs_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      freezer_flags: {
        Row: {
          created_at: string
          family_id: string
          id: string
          meal_id: string
          reminder_sent: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          family_id?: string
          id?: string
          meal_id: string
          reminder_sent?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          family_id?: string
          id?: string
          meal_id?: string
          reminder_sent?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "freezer_flags_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "freezer_flags_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "meals"
            referencedColumns: ["id"]
          },
        ]
      }
      household_members: {
        Row: {
          age: number | null
          allergies: string | null
          cooking_notes: string | null
          created_at: string
          dislikes: string | null
          family_id: string
          id: string
          loves: string | null
          name: string
          relationship: string | null
          sort_order: number
          spice_preference: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          allergies?: string | null
          cooking_notes?: string | null
          created_at?: string
          dislikes?: string | null
          family_id?: string
          id?: string
          loves?: string | null
          name: string
          relationship?: string | null
          sort_order?: number
          spice_preference?: string | null
          updated_at?: string
        }
        Update: {
          age?: number | null
          allergies?: string | null
          cooking_notes?: string | null
          created_at?: string
          dislikes?: string | null
          family_id?: string
          id?: string
          loves?: string | null
          name?: string
          relationship?: string | null
          sort_order?: number
          spice_preference?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_members_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      incomes: {
        Row: {
          active: boolean
          amount: number
          created_at: string
          expiry_date: string | null
          family_id: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          amount?: number
          created_at?: string
          expiry_date?: string | null
          family_id?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          amount?: number
          created_at?: string
          expiry_date?: string | null
          family_id?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "incomes_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      internal_settings: {
        Row: {
          created_at: string
          key: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
          value: string
        }
        Update: {
          created_at?: string
          key?: string
          value?: string
        }
        Relationships: []
      }
      meal_day_guidelines: {
        Row: {
          created_at: string
          day_of_week: string
          default_member_ids: string[]
          family_id: string
          guideline: string
          id: string
          skip: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_of_week: string
          default_member_ids?: string[]
          family_id?: string
          guideline?: string
          id?: string
          skip?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_of_week?: string
          default_member_ids?: string[]
          family_id?: string
          guideline?: string
          id?: string
          skip?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_day_guidelines_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_household_settings: {
        Row: {
          created_at: string
          family_id: string
          summary: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          family_id?: string
          summary?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          family_id?: string
          summary?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_household_settings_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: true
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_plans: {
        Row: {
          approved_at: string | null
          created_at: string
          day_plan: Json | null
          family_id: string
          id: string
          status: string
          user_id: string
          week_start_date: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          created_at?: string
          day_plan?: Json | null
          family_id?: string
          id?: string
          status?: string
          user_id: string
          week_start_date: string
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          day_plan?: Json | null
          family_id?: string
          id?: string
          status?: string
          user_id?: string
          week_start_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_plans_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_ratings: {
        Row: {
          created_at: string
          family_id: string
          id: string
          meal_id: string
          notes: string | null
          rating: number
          recipe_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          family_id?: string
          id?: string
          meal_id: string
          notes?: string | null
          rating: number
          recipe_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          family_id?: string
          id?: string
          meal_id?: string
          notes?: string | null
          rating?: number
          recipe_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_ratings_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_ratings_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "meals"
            referencedColumns: ["id"]
          },
        ]
      }
      meals: {
        Row: {
          created_at: string
          day_of_week: string
          description: string | null
          estimated_cook_minutes: number | null
          family_id: string
          id: string
          meal_name: string
          meal_plan_id: string
          meal_type: string
          recipe_id: string | null
          recipe_url: string | null
          rejection_reason: string | null
          servings: number
          sort_order: number
          source_type: string
          status: string
          sw_healthy_extra_amount: number | null
          sw_healthy_extra_type:
            | Database["public"]["Enums"]["sw_healthy_extra_type"]
            | null
          sw_is_speed: boolean | null
          sw_swips: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_of_week: string
          description?: string | null
          estimated_cook_minutes?: number | null
          family_id?: string
          id?: string
          meal_name: string
          meal_plan_id: string
          meal_type?: string
          recipe_id?: string | null
          recipe_url?: string | null
          rejection_reason?: string | null
          servings?: number
          sort_order?: number
          source_type?: string
          status?: string
          sw_healthy_extra_amount?: number | null
          sw_healthy_extra_type?:
            | Database["public"]["Enums"]["sw_healthy_extra_type"]
            | null
          sw_is_speed?: boolean | null
          sw_swips?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_of_week?: string
          description?: string | null
          estimated_cook_minutes?: number | null
          family_id?: string
          id?: string
          meal_name?: string
          meal_plan_id?: string
          meal_type?: string
          recipe_id?: string | null
          recipe_url?: string | null
          rejection_reason?: string | null
          servings?: number
          sort_order?: number
          source_type?: string
          status?: string
          sw_healthy_extra_amount?: number | null
          sw_healthy_extra_type?:
            | Database["public"]["Enums"]["sw_healthy_extra_type"]
            | null
          sw_is_speed?: boolean | null
          sw_swips?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meals_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meals_meal_plan_id_fkey"
            columns: ["meal_plan_id"]
            isOneToOne: false
            referencedRelation: "meal_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meals_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      personal_dashboard_settings: {
        Row: {
          annual_notifications: boolean
          created_at: string
          full_width_tiles: NonNullable<Json>
          hidden_tiles: NonNullable<Json>
          image_tiles: NonNullable<Json>
          tile_order: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          annual_notifications?: boolean
          created_at?: string
          full_width_tiles?: NonNullable<Json>
          hidden_tiles?: NonNullable<Json>
          image_tiles?: NonNullable<Json>
          tile_order?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          annual_notifications?: boolean
          created_at?: string
          full_width_tiles?: NonNullable<Json>
          hidden_tiles?: NonNullable<Json>
          image_tiles?: NonNullable<Json>
          tile_order?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      point_entries: {
        Row: {
          category_id: string
          created_at: string
          description: string | null
          family_id: string
          id: string
          points: number
          timestamp: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          description?: string | null
          family_id?: string
          id?: string
          points: number
          timestamp?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          description?: string | null
          family_id?: string
          id?: string
          points?: number
          timestamp?: string
        }
        Relationships: [
          {
            foreignKeyName: "point_entries_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "reward_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "point_entries_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          channels: string[] | null
          created_at: string
          id: string
          last_seen_at: string
          platform: string
          token: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channels?: string[] | null
          created_at?: string
          id?: string
          last_seen_at?: string
          platform?: string
          token: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          channels?: string[] | null
          created_at?: string
          id?: string
          last_seen_at?: string
          platform?: string
          token?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      recipe_cards: {
        Row: {
          base_servings: number
          created_at: string
          estimated_calories_per_serving: number | null
          family_id: string
          html_content: string | null
          id: string
          image_url: string | null
          ingredients: NonNullable<Json>
          meal_id: string
          meal_name: string
          steps: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          base_servings?: number
          created_at?: string
          estimated_calories_per_serving?: number | null
          family_id?: string
          html_content?: string | null
          id?: string
          image_url?: string | null
          ingredients?: NonNullable<Json>
          meal_id: string
          meal_name: string
          steps?: NonNullable<Json>
        }
        Update: {
          base_servings?: number
          created_at?: string
          estimated_calories_per_serving?: number | null
          family_id?: string
          html_content?: string | null
          id?: string
          image_url?: string | null
          ingredients?: NonNullable<Json>
          meal_id?: string
          meal_name?: string
          steps?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "recipe_cards_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_cards_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: true
            referencedRelation: "meals"
            referencedColumns: ["id"]
          },
        ]
      }
      recipes: {
        Row: {
          cookbook_title: string | null
          created_at: string
          description: string | null
          estimated_cook_minutes: number | null
          family_id: string
          id: string
          image_url: string | null
          ingredients: NonNullable<Json>
          name: string
          recipe_url: string | null
          servings: number
          source_type: string
          steps: NonNullable<Json>
          sw_healthy_extra_amount: number | null
          sw_healthy_extra_type:
            | Database["public"]["Enums"]["sw_healthy_extra_type"]
            | null
          sw_is_speed: boolean | null
          sw_swips: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cookbook_title?: string | null
          created_at?: string
          description?: string | null
          estimated_cook_minutes?: number | null
          family_id?: string
          id?: string
          image_url?: string | null
          ingredients?: NonNullable<Json>
          name: string
          recipe_url?: string | null
          servings?: number
          source_type: string
          steps?: NonNullable<Json>
          sw_healthy_extra_amount?: number | null
          sw_healthy_extra_type?:
            | Database["public"]["Enums"]["sw_healthy_extra_type"]
            | null
          sw_is_speed?: boolean | null
          sw_swips?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cookbook_title?: string | null
          created_at?: string
          description?: string | null
          estimated_cook_minutes?: number | null
          family_id?: string
          id?: string
          image_url?: string | null
          ingredients?: NonNullable<Json>
          name?: string
          recipe_url?: string | null
          servings?: number
          source_type?: string
          steps?: NonNullable<Json>
          sw_healthy_extra_amount?: number | null
          sw_healthy_extra_type?:
            | Database["public"]["Enums"]["sw_healthy_extra_type"]
            | null
          sw_is_speed?: boolean | null
          sw_swips?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipes_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      reminder_logs: {
        Row: {
          created_at: string | null
          id: string
          level: string
          message: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          level: string
          message: string
        }
        Update: {
          created_at?: string | null
          id?: string
          level?: string
          message?: string
        }
        Relationships: []
      }
      reminder_notifications: {
        Row: {
          body: string | null
          id: string
          reminder_id: string
          sent_at: string
          sent_to: string[]
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          id?: string
          reminder_id: string
          sent_at?: string
          sent_to?: string[]
          title: string
        }
        Update: {
          body?: string | null
          id?: string
          reminder_id?: string
          sent_at?: string
          sent_to?: string[]
          title?: string
        }
        Relationships: []
      }
      reminder_owners: {
        Row: {
          created_at: string | null
          family_id: string
          id: string
          owner_id: string
          reminder_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          family_id?: string
          id?: string
          owner_id: string
          reminder_id: string
        }
        Update: {
          created_at?: string | null
          family_id?: string
          id?: string
          owner_id?: string
          reminder_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminder_owners_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reminder_owners_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reminder_owners_reminder_id_fkey"
            columns: ["reminder_id"]
            isOneToOne: false
            referencedRelation: "reminders"
            referencedColumns: ["id"]
          },
        ]
      }
      reminders: {
        Row: {
          active: boolean
          created_at: string | null
          days: string[]
          family_id: string
          id: string
          time: string
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string | null
          days: string[]
          family_id?: string
          id?: string
          time: string
          title: string
        }
        Update: {
          active?: boolean
          created_at?: string | null
          days?: string[]
          family_id?: string
          id?: string
          time?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminders_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_categories: {
        Row: {
          created_at: string
          description: string | null
          family_id: string
          id: string
          name: string
          point_value: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          family_id?: string
          id?: string
          name: string
          point_value: number
        }
        Update: {
          created_at?: string
          description?: string | null
          family_id?: string
          id?: string
          name?: string
          point_value?: number
        }
        Relationships: [
          {
            foreignKeyName: "reward_categories_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      shopping_lists: {
        Row: {
          created_at: string
          family_id: string
          id: string
          items: NonNullable<Json>
          meal_plan_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          family_id?: string
          id?: string
          items?: NonNullable<Json>
          meal_plan_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          family_id?: string
          id?: string
          items?: NonNullable<Json>
          meal_plan_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopping_lists_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shopping_lists_meal_plan_id_fkey"
            columns: ["meal_plan_id"]
            isOneToOne: true
            referencedRelation: "meal_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      sw_foods: {
        Row: {
          created_at: string
          family_id: string
          healthy_extra_amount: number
          healthy_extra_type:
            | Database["public"]["Enums"]["sw_healthy_extra_type"]
            | null
          id: string
          is_free: boolean
          is_speed: boolean
          name: string
          swips: number
          updated_at: string
          user_id: string
          weight: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          family_id?: string
          healthy_extra_amount?: number
          healthy_extra_type?:
            | Database["public"]["Enums"]["sw_healthy_extra_type"]
            | null
          id?: string
          is_free?: boolean
          is_speed?: boolean
          name: string
          swips?: number
          updated_at?: string
          user_id: string
          weight?: string | null
        }
        Update: {
          created_at?: string
          family_id?: string
          healthy_extra_amount?: number
          healthy_extra_type?:
            | Database["public"]["Enums"]["sw_healthy_extra_type"]
            | null
          id?: string
          is_free?: boolean
          is_speed?: boolean
          name?: string
          swips?: number
          updated_at?: string
          user_id?: string
          weight?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sw_foods_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      sw_log_entries: {
        Row: {
          created_at: string
          entry_type: string
          food_id: string | null
          healthy_extra_amount_snapshot: number
          healthy_extra_type_snapshot:
            | Database["public"]["Enums"]["sw_healthy_extra_type"]
            | null
          id: string
          is_speed_snapshot: boolean
          log_date: string
          meal_id: string | null
          name_snapshot: string
          quantity: number
          recipe_id: string | null
          swips_snapshot: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entry_type: string
          food_id?: string | null
          healthy_extra_amount_snapshot?: number
          healthy_extra_type_snapshot?:
            | Database["public"]["Enums"]["sw_healthy_extra_type"]
            | null
          id?: string
          is_speed_snapshot?: boolean
          log_date?: string
          meal_id?: string | null
          name_snapshot: string
          quantity?: number
          recipe_id?: string | null
          swips_snapshot?: number
          user_id: string
        }
        Update: {
          created_at?: string
          entry_type?: string
          food_id?: string | null
          healthy_extra_amount_snapshot?: number
          healthy_extra_type_snapshot?:
            | Database["public"]["Enums"]["sw_healthy_extra_type"]
            | null
          id?: string
          is_speed_snapshot?: boolean
          log_date?: string
          meal_id?: string | null
          name_snapshot?: string
          quantity?: number
          recipe_id?: string | null
          swips_snapshot?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sw_log_entries_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "sw_foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sw_log_entries_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "sw_meals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sw_log_entries_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      sw_meal_items: {
        Row: {
          created_at: string
          family_id: string
          food_id: string
          id: string
          meal_id: string
          quantity: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          family_id?: string
          food_id: string
          id?: string
          meal_id: string
          quantity?: number
        }
        Update: {
          created_at?: string
          family_id?: string
          food_id?: string
          id?: string
          meal_id?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "sw_meal_items_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sw_meal_items_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "sw_foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sw_meal_items_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "sw_meals"
            referencedColumns: ["id"]
          },
        ]
      }
      sw_meals: {
        Row: {
          created_at: string
          family_id: string
          id: string
          name: string
          notes: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          family_id?: string
          id?: string
          name: string
          notes?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          family_id?: string
          id?: string
          name?: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sw_meals_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      task_sections: {
        Row: {
          created_at: string
          created_by: string | null
          family_id: string
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          family_id?: string
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          family_id?: string
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "task_sections_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assigned_to: string | null
          created_at: string
          done: boolean
          done_at: string | null
          due_at: string | null
          family_id: string
          id: string
          is_private: boolean
          notes: string | null
          notified_at: string | null
          owner_id: string
          repeat: string
          repeat_day: number | null
          repeat_days: number[] | null
          repeat_interval: number
          repeat_month_days: number[] | null
          repeat_weekday: number | null
          section_id: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string
          done?: boolean
          done_at?: string | null
          due_at?: string | null
          family_id?: string
          id?: string
          is_private?: boolean
          notes?: string | null
          notified_at?: string | null
          owner_id?: string
          repeat?: string
          repeat_day?: number | null
          repeat_days?: number[] | null
          repeat_interval?: number
          repeat_month_days?: number[] | null
          repeat_weekday?: number | null
          section_id: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          done?: boolean
          done_at?: string | null
          due_at?: string | null
          family_id?: string
          id?: string
          is_private?: boolean
          notes?: string | null
          notified_at?: string | null
          owner_id?: string
          repeat?: string
          repeat_day?: number | null
          repeat_days?: number[] | null
          repeat_interval?: number
          repeat_month_days?: number[] | null
          repeat_weekday?: number | null
          section_id?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "task_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles: {
        Row: {
          color: string | null
          created_at: string
          email_notifications: boolean | null
          id: string
          name: string | null
          push_notifications: boolean | null
          school_digest_notifications: boolean
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          email_notifications?: boolean | null
          id: string
          name?: string | null
          push_notifications?: boolean | null
          school_digest_notifications?: boolean
        }
        Update: {
          color?: string | null
          created_at?: string
          email_notifications?: boolean | null
          id?: string
          name?: string | null
          push_notifications?: boolean | null
          school_digest_notifications?: boolean
        }
        Relationships: []
      }
      user_push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      vapid_keys: {
        Row: {
          created_at: string
          id: string
          private_key: string
          public_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          private_key: string
          public_key: string
        }
        Update: {
          created_at?: string
          id?: string
          private_key?: string
          public_key?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_family_invite: { Args: { _token: string }; Returns: string }
      acquire_family_integration_lease: {
        Args: { _integration: string }
        Returns: {
          account_email: string | null
          ai_context_notes: string
          created_at: string
          enabled: boolean
          family_id: string
          id: string
          last_error: string | null
          last_scanned_at: string | null
          lease_expires_at: string | null
          monitored_senders: string[]
          paused_reason: string | null
          provider: string
          rate_limit_count: number
          scan_calendar: boolean
          scan_emails: boolean
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "family_integrations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      check_and_send_reminders: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      check_freezer_reminders: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      check_task_reminders: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      convert_event_action_to_task: {
        Args: { _action: string }
        Returns: string
      }
      create_annual_reminder_batch: {
        Args: {
          _body: string
          _date: string
          _family: string
          _kind: string
          _title: string
        }
        Returns: {
          body: string
          created_at: string
          event_date: string
          family_id: string
          id: string
          kind: string
          task_id: string | null
          title: string
        }
        SetofOptions: {
          from: "*"
          to: "annual_reminder_batches"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_family_invite: { Args: { _email: string }; Returns: string }
      current_family_id: { Args: Record<PropertyKey, never>; Returns: string }
      debug_test_push_notification: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      delete_captured_event: { Args: { _event: string }; Returns: undefined }
      delete_event_action: { Args: { _action: string }; Returns: undefined }
      ensure_family: { Args: Record<PropertyKey, never>; Returns: string }
      get_invite_info: {
        Args: { _token: string }
        Returns: {
          email: string
          expired: boolean
          family_name: string
        }[]
      }
      get_points_summary_html: {
        Args: { summary_date: string }
        Returns: string
      }
      is_family_master: { Args: { _family: string }; Returns: boolean }
      leave_family: { Args: Record<PropertyKey, never>; Returns: undefined }
      remove_family_member: { Args: { _user: string }; Returns: undefined }
      roll_recurring_tasks: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      run_annual_reminders: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      run_connected_email_scan: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      run_daily_school_digest: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      send_scheduled_emails: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      task_next_occurrence: {
        Args: {
          _after: string
          _day: number
          _due: string
          _repeat: string
          _weekday: number
        }
        Returns: string
      }
      task_next_occurrence_v2: {
        Args: {
          _after: string
          _days: number[]
          _due: string
          _interval: number
          _month_days: number[]
          _repeat: string
        }
        Returns: string
      }
    }
    Enums: {
      sw_healthy_extra_type: "calcium" | "fibre" | "healthy_fats"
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
      sw_healthy_extra_type: ["calcium", "fibre", "healthy_fats"],
    },
  },
} as const
