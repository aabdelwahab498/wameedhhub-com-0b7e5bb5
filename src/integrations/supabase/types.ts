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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ad_campaigns: {
        Row: {
          budget_cents: number
          clicks: number
          conversions: number
          created_at: string
          creative_url: string | null
          currency: string
          end_date: string | null
          id: string
          impressions: number
          manager_id: string | null
          name: string
          notes: string | null
          platform: Database["public"]["Enums"]["ad_platform"]
          platform_url: string
          spend_cents: number
          start_date: string | null
          status: Database["public"]["Enums"]["ad_campaign_status"]
          updated_at: string
          utm_campaign: string | null
        }
        Insert: {
          budget_cents?: number
          clicks?: number
          conversions?: number
          created_at?: string
          creative_url?: string | null
          currency?: string
          end_date?: string | null
          id?: string
          impressions?: number
          manager_id?: string | null
          name: string
          notes?: string | null
          platform?: Database["public"]["Enums"]["ad_platform"]
          platform_url: string
          spend_cents?: number
          start_date?: string | null
          status?: Database["public"]["Enums"]["ad_campaign_status"]
          updated_at?: string
          utm_campaign?: string | null
        }
        Update: {
          budget_cents?: number
          clicks?: number
          conversions?: number
          created_at?: string
          creative_url?: string | null
          currency?: string
          end_date?: string | null
          id?: string
          impressions?: number
          manager_id?: string | null
          name?: string
          notes?: string | null
          platform?: Database["public"]["Enums"]["ad_platform"]
          platform_url?: string
          spend_cents?: number
          start_date?: string | null
          status?: Database["public"]["Enums"]["ad_campaign_status"]
          updated_at?: string
          utm_campaign?: string | null
        }
        Relationships: []
      }
      admin_notifications: {
        Row: {
          created_at: string
          id: string
          message: string | null
          metadata: Json | null
          read: boolean
          severity: string
          title: string
          type: string
        }
        Insert: {
          created_at?: string
          id?: string
          message?: string | null
          metadata?: Json | null
          read?: boolean
          severity?: string
          title: string
          type: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string | null
          metadata?: Json | null
          read?: boolean
          severity?: string
          title?: string
          type?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          contact_email: string | null
          facebook_page_url: string | null
          id: string
          instagram_page_url: string | null
          linkedin_page_url: string | null
          messenger_url: string | null
          notify_on_new_lead: boolean
          notify_on_new_payment: boolean
          renewal_reminder_days: number[]
          renewal_reminder_email_body: string | null
          renewal_reminder_email_subject: string | null
          social_share_message: string | null
          stripe_publishable_key: string | null
          telegram_url: string | null
          updated_at: string
          webhook_url: string | null
          whatsapp_community_url: string | null
          whatsapp_number: string | null
          youtube_url: string | null
        }
        Insert: {
          contact_email?: string | null
          facebook_page_url?: string | null
          id?: string
          instagram_page_url?: string | null
          linkedin_page_url?: string | null
          messenger_url?: string | null
          notify_on_new_lead?: boolean
          notify_on_new_payment?: boolean
          renewal_reminder_days?: number[]
          renewal_reminder_email_body?: string | null
          renewal_reminder_email_subject?: string | null
          social_share_message?: string | null
          stripe_publishable_key?: string | null
          telegram_url?: string | null
          updated_at?: string
          webhook_url?: string | null
          whatsapp_community_url?: string | null
          whatsapp_number?: string | null
          youtube_url?: string | null
        }
        Update: {
          contact_email?: string | null
          facebook_page_url?: string | null
          id?: string
          instagram_page_url?: string | null
          linkedin_page_url?: string | null
          messenger_url?: string | null
          notify_on_new_lead?: boolean
          notify_on_new_payment?: boolean
          renewal_reminder_days?: number[]
          renewal_reminder_email_body?: string | null
          renewal_reminder_email_subject?: string | null
          social_share_message?: string | null
          stripe_publishable_key?: string | null
          telegram_url?: string | null
          updated_at?: string
          webhook_url?: string | null
          whatsapp_community_url?: string | null
          whatsapp_number?: string | null
          youtube_url?: string | null
        }
        Relationships: []
      }
      app_settings_audit_log: {
        Row: {
          action: string
          changed_fields: Json
          created_at: string
          id: string
          new_values: Json | null
          old_values: Json | null
          performed_by: string | null
          performed_email: string | null
          settings_id: string | null
        }
        Insert: {
          action: string
          changed_fields?: Json
          created_at?: string
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          performed_by?: string | null
          performed_email?: string | null
          settings_id?: string | null
        }
        Update: {
          action?: string
          changed_fields?: Json
          created_at?: string
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          performed_by?: string | null
          performed_email?: string | null
          settings_id?: string | null
        }
        Relationships: []
      }
      auth_login_attempts: {
        Row: {
          attempted_at: string
          email_norm: string
          id: number
          ip: string | null
          success: boolean
          user_agent: string | null
        }
        Insert: {
          attempted_at?: string
          email_norm: string
          id?: number
          ip?: string | null
          success?: boolean
          user_agent?: string | null
        }
        Update: {
          attempted_at?: string
          email_norm?: string
          id?: number
          ip?: string | null
          success?: boolean
          user_agent?: string | null
        }
        Relationships: []
      }
      auth_resend_attempts: {
        Row: {
          created_at: string
          email: string
          id: string
          ip: string | null
          ok: boolean
          reason: string | null
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          ip?: string | null
          ok?: boolean
          reason?: string | null
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          ip?: string | null
          ok?: boolean
          reason?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      bundle_market_prices: {
        Row: {
          bundle_id: string
          created_at: string
          id: string
          market_id: string
          max_price_cents: number
          min_price_cents: number
          monthly_price_cents: number
          updated_at: string
        }
        Insert: {
          bundle_id: string
          created_at?: string
          id?: string
          market_id: string
          max_price_cents?: number
          min_price_cents?: number
          monthly_price_cents?: number
          updated_at?: string
        }
        Update: {
          bundle_id?: string
          created_at?: string
          id?: string
          market_id?: string
          max_price_cents?: number
          min_price_cents?: number
          monthly_price_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bundle_market_prices_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bundle_market_prices_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "pricing_markets"
            referencedColumns: ["id"]
          },
        ]
      }
      bundle_service_links: {
        Row: {
          bundle_id: string
          created_at: string
          discount_percent: number
          id: string
          inclusion_type: string
          notes_ar: string | null
          notes_en: string | null
          position: number
          service_id: string
          updated_at: string
        }
        Insert: {
          bundle_id: string
          created_at?: string
          discount_percent?: number
          id?: string
          inclusion_type?: string
          notes_ar?: string | null
          notes_en?: string | null
          position?: number
          service_id: string
          updated_at?: string
        }
        Update: {
          bundle_id?: string
          created_at?: string
          discount_percent?: number
          id?: string
          inclusion_type?: string
          notes_ar?: string | null
          notes_en?: string | null
          position?: number
          service_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bundle_service_links_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bundle_service_links_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "bundle_services"
            referencedColumns: ["id"]
          },
        ]
      }
      bundle_services: {
        Row: {
          active: boolean
          base_price_cents: number
          code: string
          created_at: string
          description_ar: string | null
          description_en: string | null
          icon: string | null
          id: string
          name_ar: string
          name_en: string
          position: number
          updated_at: string
        }
        Insert: {
          active?: boolean
          base_price_cents?: number
          code: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          icon?: string | null
          id?: string
          name_ar: string
          name_en: string
          position?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          base_price_cents?: number
          code?: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          icon?: string | null
          id?: string
          name_ar?: string
          name_en?: string
          position?: number
          updated_at?: string
        }
        Relationships: []
      }
      bundles: {
        Row: {
          active: boolean
          badge_ar: string | null
          badge_en: string | null
          code: string
          created_at: string
          description_ar: string | null
          description_en: string | null
          id: string
          is_recommended: boolean
          name_ar: string
          name_en: string
          position: number
          tagline_ar: string | null
          tagline_en: string | null
          tier_rank: number
          updated_at: string
        }
        Insert: {
          active?: boolean
          badge_ar?: string | null
          badge_en?: string | null
          code: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          id?: string
          is_recommended?: boolean
          name_ar: string
          name_en: string
          position?: number
          tagline_ar?: string | null
          tagline_en?: string | null
          tier_rank?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          badge_ar?: string | null
          badge_en?: string | null
          code?: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          id?: string
          is_recommended?: boolean
          name_ar?: string
          name_en?: string
          position?: number
          tagline_ar?: string | null
          tagline_en?: string | null
          tier_rank?: number
          updated_at?: string
        }
        Relationships: []
      }
      campaign_expenses: {
        Row: {
          amount_cents: number
          campaign_id: string | null
          category: string
          created_at: string
          currency: string
          description: string | null
          expense_date: string
          id: string
          receipt_url: string | null
          recorded_by: string | null
          updated_at: string
        }
        Insert: {
          amount_cents: number
          campaign_id?: string | null
          category?: string
          created_at?: string
          currency?: string
          description?: string | null
          expense_date?: string
          id?: string
          receipt_url?: string | null
          recorded_by?: string | null
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          campaign_id?: string | null
          category?: string
          created_at?: string
          currency?: string
          description?: string | null
          expense_date?: string
          id?: string
          receipt_url?: string | null
          recorded_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_expenses_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "ad_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_audit_log: {
        Row: {
          created_at: string
          id: string
          matched_patterns: string[]
          original_body: string
          reason: string
          sender_role: Database["public"]["Enums"]["chat_sender_role"]
          sender_user_id: string | null
          session_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          matched_patterns?: string[]
          original_body: string
          reason: string
          sender_role: Database["public"]["Enums"]["chat_sender_role"]
          sender_user_id?: string | null
          session_id: string
        }
        Update: {
          created_at?: string
          id?: string
          matched_patterns?: string[]
          original_body?: string
          reason?: string
          sender_role?: Database["public"]["Enums"]["chat_sender_role"]
          sender_user_id?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_audit_log_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          attachment_mime: string | null
          attachment_url: string | null
          body: string
          created_at: string
          id: string
          read_by_other: boolean
          sender_role: Database["public"]["Enums"]["chat_sender_role"]
          sender_user_id: string | null
          session_id: string
          status: Database["public"]["Enums"]["chat_message_status"]
        }
        Insert: {
          attachment_mime?: string | null
          attachment_url?: string | null
          body: string
          created_at?: string
          id?: string
          read_by_other?: boolean
          sender_role: Database["public"]["Enums"]["chat_sender_role"]
          sender_user_id?: string | null
          session_id: string
          status?: Database["public"]["Enums"]["chat_message_status"]
        }
        Update: {
          attachment_mime?: string | null
          attachment_url?: string | null
          body?: string
          created_at?: string
          id?: string
          read_by_other?: boolean
          sender_role?: Database["public"]["Enums"]["chat_sender_role"]
          sender_user_id?: string | null
          session_id?: string
          status?: Database["public"]["Enums"]["chat_message_status"]
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_sessions: {
        Row: {
          blocked_count: number
          course_id: string
          created_at: string
          enrollment_id: string | null
          flagged: boolean
          id: string
          instructor_id: string
          last_message_at: string | null
          status: Database["public"]["Enums"]["chat_session_status"]
          student_user_id: string
          updated_at: string
        }
        Insert: {
          blocked_count?: number
          course_id: string
          created_at?: string
          enrollment_id?: string | null
          flagged?: boolean
          id?: string
          instructor_id: string
          last_message_at?: string | null
          status?: Database["public"]["Enums"]["chat_session_status"]
          student_user_id: string
          updated_at?: string
        }
        Update: {
          blocked_count?: number
          course_id?: string
          created_at?: string
          enrollment_id?: string | null
          flagged?: boolean
          id?: string
          instructor_id?: string
          last_message_at?: string | null
          status?: Database["public"]["Enums"]["chat_session_status"]
          student_user_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_sessions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_sessions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: true
            referencedRelation: "course_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_sessions_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "instructors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_sessions_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "instructors_public"
            referencedColumns: ["id"]
          },
        ]
      }
      client_reviews: {
        Row: {
          client_email: string
          client_user_id: string | null
          comment: string | null
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["client_review_kind"]
          project_id: string
          rating: number | null
        }
        Insert: {
          client_email: string
          client_user_id?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["client_review_kind"]
          project_id: string
          rating?: number | null
        }
        Update: {
          client_email?: string
          client_user_id?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["client_review_kind"]
          project_id?: string
          rating?: number | null
        }
        Relationships: []
      }
      client_social_shares: {
        Row: {
          client_email: string
          client_user_id: string | null
          created_at: string
          id: string
          note: string | null
          platform: Database["public"]["Enums"]["social_share_platform"]
          post_url: string
          project_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["social_share_status"]
          updated_at: string
        }
        Insert: {
          client_email: string
          client_user_id?: string | null
          created_at?: string
          id?: string
          note?: string | null
          platform: Database["public"]["Enums"]["social_share_platform"]
          post_url: string
          project_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["social_share_status"]
          updated_at?: string
        }
        Update: {
          client_email?: string
          client_user_id?: string | null
          created_at?: string
          id?: string
          note?: string | null
          platform?: Database["public"]["Enums"]["social_share_platform"]
          post_url?: string
          project_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["social_share_status"]
          updated_at?: string
        }
        Relationships: []
      }
      coupon_redemptions: {
        Row: {
          client_email: string | null
          client_user_id: string | null
          coupon_id: string
          currency: string
          discount_amount_cents: number
          id: string
          redeemed_at: string
          subscription_order_id: string | null
        }
        Insert: {
          client_email?: string | null
          client_user_id?: string | null
          coupon_id: string
          currency?: string
          discount_amount_cents?: number
          id?: string
          redeemed_at?: string
          subscription_order_id?: string | null
        }
        Update: {
          client_email?: string | null
          client_user_id?: string | null
          coupon_id?: string
          currency?: string
          discount_amount_cents?: number
          id?: string
          redeemed_at?: string
          subscription_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coupon_redemptions_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "discount_coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      course_categories: {
        Row: {
          active: boolean
          code: string
          created_at: string
          description_ar: string | null
          description_en: string | null
          icon: string | null
          id: string
          name_ar: string
          name_en: string
          position: number
          updated_at: string
        }
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          icon?: string | null
          id?: string
          name_ar: string
          name_en: string
          position?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          icon?: string | null
          id?: string
          name_ar?: string
          name_en?: string
          position?: number
          updated_at?: string
        }
        Relationships: []
      }
      course_certificates: {
        Row: {
          certificate_number: string
          course_id: string
          id: string
          issued_at: string
          metadata: Json | null
          pdf_url: string | null
          user_email: string
          user_full_name: string
          user_id: string
          verification_code: string
        }
        Insert: {
          certificate_number: string
          course_id: string
          id?: string
          issued_at?: string
          metadata?: Json | null
          pdf_url?: string | null
          user_email: string
          user_full_name: string
          user_id: string
          verification_code: string
        }
        Update: {
          certificate_number?: string
          course_id?: string
          id?: string
          issued_at?: string
          metadata?: Json | null
          pdf_url?: string | null
          user_email?: string
          user_full_name?: string
          user_id?: string
          verification_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_certificates_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_enrollments: {
        Row: {
          activated_at: string | null
          added_by: string | null
          amount_paid_cents: number
          completed_at: string | null
          course_id: string
          created_at: string
          currency: string
          enrolled_at: string
          enrollment_mode: Database["public"]["Enums"]["enrollment_mode"]
          id: string
          notes: string | null
          payment_method: string | null
          payment_proof_url: string | null
          payment_reference: string | null
          status: Database["public"]["Enums"]["enrollment_status"]
          student_email: string
          student_name: string
          student_phone: string | null
          student_user_id: string | null
          updated_at: string
        }
        Insert: {
          activated_at?: string | null
          added_by?: string | null
          amount_paid_cents?: number
          completed_at?: string | null
          course_id: string
          created_at?: string
          currency?: string
          enrolled_at?: string
          enrollment_mode?: Database["public"]["Enums"]["enrollment_mode"]
          id?: string
          notes?: string | null
          payment_method?: string | null
          payment_proof_url?: string | null
          payment_reference?: string | null
          status?: Database["public"]["Enums"]["enrollment_status"]
          student_email: string
          student_name: string
          student_phone?: string | null
          student_user_id?: string | null
          updated_at?: string
        }
        Update: {
          activated_at?: string | null
          added_by?: string | null
          amount_paid_cents?: number
          completed_at?: string | null
          course_id?: string
          created_at?: string
          currency?: string
          enrolled_at?: string
          enrollment_mode?: Database["public"]["Enums"]["enrollment_mode"]
          id?: string
          notes?: string | null
          payment_method?: string | null
          payment_proof_url?: string | null
          payment_reference?: string | null
          status?: Database["public"]["Enums"]["enrollment_status"]
          student_email?: string
          student_name?: string
          student_phone?: string | null
          student_user_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_lessons: {
        Row: {
          course_id: string
          created_at: string
          description_ar: string | null
          description_en: string | null
          duration_seconds: number | null
          id: string
          is_free_preview: boolean
          is_published: boolean
          position: number
          resources_urls: Json | null
          thumbnail_url: string | null
          title_ar: string
          title_en: string
          updated_at: string
          video_provider: string
          video_url: string
        }
        Insert: {
          course_id: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          duration_seconds?: number | null
          id?: string
          is_free_preview?: boolean
          is_published?: boolean
          position?: number
          resources_urls?: Json | null
          thumbnail_url?: string | null
          title_ar: string
          title_en: string
          updated_at?: string
          video_provider?: string
          video_url: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          duration_seconds?: number | null
          id?: string
          is_free_preview?: boolean
          is_published?: boolean
          position?: number
          resources_urls?: Json | null
          thumbnail_url?: string | null
          title_ar?: string
          title_en?: string
          updated_at?: string
          video_provider?: string
          video_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_reviews: {
        Row: {
          comment: string | null
          course_id: string
          created_at: string
          enrollment_id: string | null
          id: string
          is_featured: boolean
          rating: number
          reviewed_at: string | null
          reviewed_by: string | null
          source: Database["public"]["Enums"]["review_source"]
          source_url: string | null
          status: Database["public"]["Enums"]["review_status"]
          student_avatar_url: string | null
          student_email: string | null
          student_name: string
          student_user_id: string | null
          updated_at: string
        }
        Insert: {
          comment?: string | null
          course_id: string
          created_at?: string
          enrollment_id?: string | null
          id?: string
          is_featured?: boolean
          rating: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: Database["public"]["Enums"]["review_source"]
          source_url?: string | null
          status?: Database["public"]["Enums"]["review_status"]
          student_avatar_url?: string | null
          student_email?: string | null
          student_name: string
          student_user_id?: string | null
          updated_at?: string
        }
        Update: {
          comment?: string | null
          course_id?: string
          created_at?: string
          enrollment_id?: string | null
          id?: string
          is_featured?: boolean
          rating?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: Database["public"]["Enums"]["review_source"]
          source_url?: string | null
          status?: Database["public"]["Enums"]["review_status"]
          student_avatar_url?: string | null
          student_email?: string | null
          student_name?: string
          student_user_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_reviews_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_reviews_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "course_enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
      course_tutors: {
        Row: {
          active: boolean
          avatar_url: string | null
          bio_ar: string | null
          bio_en: string | null
          created_at: string
          email: string | null
          facebook_url: string | null
          full_name: string
          id: string
          instagram_url: string | null
          linkedin_url: string | null
          phone: string | null
          position: number
          title_ar: string | null
          title_en: string | null
          twitter_url: string | null
          updated_at: string
          user_id: string | null
          website_url: string | null
          youtube_url: string | null
        }
        Insert: {
          active?: boolean
          avatar_url?: string | null
          bio_ar?: string | null
          bio_en?: string | null
          created_at?: string
          email?: string | null
          facebook_url?: string | null
          full_name: string
          id?: string
          instagram_url?: string | null
          linkedin_url?: string | null
          phone?: string | null
          position?: number
          title_ar?: string | null
          title_en?: string | null
          twitter_url?: string | null
          updated_at?: string
          user_id?: string | null
          website_url?: string | null
          youtube_url?: string | null
        }
        Update: {
          active?: boolean
          avatar_url?: string | null
          bio_ar?: string | null
          bio_en?: string | null
          created_at?: string
          email?: string | null
          facebook_url?: string | null
          full_name?: string
          id?: string
          instagram_url?: string | null
          linkedin_url?: string | null
          phone?: string | null
          position?: number
          title_ar?: string | null
          title_en?: string | null
          twitter_url?: string | null
          updated_at?: string
          user_id?: string | null
          website_url?: string | null
          youtube_url?: string | null
        }
        Relationships: []
      }
      courses: {
        Row: {
          average_rating: number
          category_id: string | null
          cover_image_url: string | null
          created_at: string
          currency: string
          description_ar: string | null
          description_en: string | null
          duration_hours: number | null
          enrollment_count: number
          external_enroll_url: string | null
          facebook_url: string | null
          id: string
          instagram_url: string | null
          instructor_id: string | null
          is_featured: boolean
          language: string
          level: Database["public"]["Enums"]["course_level"]
          live_currency: string
          live_enabled: boolean
          live_price_cents: number
          live_schedule_notes_ar: string | null
          live_schedule_notes_en: string | null
          live_seats_taken: number
          live_seats_total: number | null
          live_starts_at: string | null
          partnership_type: Database["public"]["Enums"]["course_partnership_type"]
          platform_flat_fee_cents: number
          platform_share_percent: number | null
          position: number
          price_cents: number
          recorded_enabled: boolean
          short_description_ar: string | null
          short_description_en: string | null
          slug: string | null
          status: Database["public"]["Enums"]["course_status"]
          title_ar: string
          title_en: string
          total_lessons: number
          trailer_video_url: string | null
          tutor_id: string | null
          updated_at: string
          whatsapp_group_url: string | null
          youtube_url: string | null
        }
        Insert: {
          average_rating?: number
          category_id?: string | null
          cover_image_url?: string | null
          created_at?: string
          currency?: string
          description_ar?: string | null
          description_en?: string | null
          duration_hours?: number | null
          enrollment_count?: number
          external_enroll_url?: string | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          instructor_id?: string | null
          is_featured?: boolean
          language?: string
          level?: Database["public"]["Enums"]["course_level"]
          live_currency?: string
          live_enabled?: boolean
          live_price_cents?: number
          live_schedule_notes_ar?: string | null
          live_schedule_notes_en?: string | null
          live_seats_taken?: number
          live_seats_total?: number | null
          live_starts_at?: string | null
          partnership_type?: Database["public"]["Enums"]["course_partnership_type"]
          platform_flat_fee_cents?: number
          platform_share_percent?: number | null
          position?: number
          price_cents?: number
          recorded_enabled?: boolean
          short_description_ar?: string | null
          short_description_en?: string | null
          slug?: string | null
          status?: Database["public"]["Enums"]["course_status"]
          title_ar: string
          title_en: string
          total_lessons?: number
          trailer_video_url?: string | null
          tutor_id?: string | null
          updated_at?: string
          whatsapp_group_url?: string | null
          youtube_url?: string | null
        }
        Update: {
          average_rating?: number
          category_id?: string | null
          cover_image_url?: string | null
          created_at?: string
          currency?: string
          description_ar?: string | null
          description_en?: string | null
          duration_hours?: number | null
          enrollment_count?: number
          external_enroll_url?: string | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          instructor_id?: string | null
          is_featured?: boolean
          language?: string
          level?: Database["public"]["Enums"]["course_level"]
          live_currency?: string
          live_enabled?: boolean
          live_price_cents?: number
          live_schedule_notes_ar?: string | null
          live_schedule_notes_en?: string | null
          live_seats_taken?: number
          live_seats_total?: number | null
          live_starts_at?: string | null
          partnership_type?: Database["public"]["Enums"]["course_partnership_type"]
          platform_flat_fee_cents?: number
          platform_share_percent?: number | null
          position?: number
          price_cents?: number
          recorded_enabled?: boolean
          short_description_ar?: string | null
          short_description_en?: string | null
          slug?: string | null
          status?: Database["public"]["Enums"]["course_status"]
          title_ar?: string
          title_en?: string
          total_lessons?: number
          trailer_video_url?: string | null
          tutor_id?: string | null
          updated_at?: string
          whatsapp_group_url?: string | null
          youtube_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "courses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "course_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_instructor_fk"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "instructors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_instructor_fk"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "instructors_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "course_tutors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "course_tutors_public"
            referencedColumns: ["id"]
          },
        ]
      }
      courses_faqs: {
        Row: {
          active: boolean
          answer_ar: string
          answer_en: string
          created_at: string
          id: string
          keywords: string | null
          position: number
          question_ar: string
          question_en: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          answer_ar: string
          answer_en: string
          created_at?: string
          id?: string
          keywords?: string | null
          position?: number
          question_ar: string
          question_en: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          answer_ar?: string
          answer_en?: string
          created_at?: string
          id?: string
          keywords?: string | null
          position?: number
          question_ar?: string
          question_en?: string
          updated_at?: string
        }
        Relationships: []
      }
      courses_page_settings: {
        Row: {
          community_facebook_url: string | null
          community_telegram_url: string | null
          community_whatsapp_url: string | null
          courses_whatsapp_number: string | null
          created_at: string
          hero_badge_ar: string
          hero_badge_en: string
          hero_highlight_ar: string
          hero_highlight_en: string
          hero_subtitle_ar: string
          hero_subtitle_en: string
          hero_title_ar: string
          hero_title_en: string
          id: string
          marquee_badge_ar: string
          marquee_badge_en: string
          marquee_stat_ar: string
          marquee_stat_en: string
          marquee_title_ar: string
          marquee_title_en: string
          updated_at: string
        }
        Insert: {
          community_facebook_url?: string | null
          community_telegram_url?: string | null
          community_whatsapp_url?: string | null
          courses_whatsapp_number?: string | null
          created_at?: string
          hero_badge_ar?: string
          hero_badge_en?: string
          hero_highlight_ar?: string
          hero_highlight_en?: string
          hero_subtitle_ar?: string
          hero_subtitle_en?: string
          hero_title_ar?: string
          hero_title_en?: string
          id?: string
          marquee_badge_ar?: string
          marquee_badge_en?: string
          marquee_stat_ar?: string
          marquee_stat_en?: string
          marquee_title_ar?: string
          marquee_title_en?: string
          updated_at?: string
        }
        Update: {
          community_facebook_url?: string | null
          community_telegram_url?: string | null
          community_whatsapp_url?: string | null
          courses_whatsapp_number?: string | null
          created_at?: string
          hero_badge_ar?: string
          hero_badge_en?: string
          hero_highlight_ar?: string
          hero_highlight_en?: string
          hero_subtitle_ar?: string
          hero_subtitle_en?: string
          hero_title_ar?: string
          hero_title_en?: string
          id?: string
          marquee_badge_ar?: string
          marquee_badge_en?: string
          marquee_stat_ar?: string
          marquee_stat_en?: string
          marquee_title_ar?: string
          marquee_title_en?: string
          updated_at?: string
        }
        Relationships: []
      }
      discount_coupons: {
        Row: {
          active: boolean
          allowed_market_ids: string[] | null
          allowed_plan_ids: string[] | null
          applies_to: Database["public"]["Enums"]["coupon_applies_to"]
          code: string
          coupon_type: Database["public"]["Enums"]["coupon_type"]
          created_at: string
          created_by: string | null
          description: string | null
          expires_at: string | null
          id: string
          max_redemptions: number | null
          per_user_limit: number | null
          redemption_count: number
          starts_at: string | null
          updated_at: string
          value: number
        }
        Insert: {
          active?: boolean
          allowed_market_ids?: string[] | null
          allowed_plan_ids?: string[] | null
          applies_to?: Database["public"]["Enums"]["coupon_applies_to"]
          code: string
          coupon_type?: Database["public"]["Enums"]["coupon_type"]
          created_at?: string
          created_by?: string | null
          description?: string | null
          expires_at?: string | null
          id?: string
          max_redemptions?: number | null
          per_user_limit?: number | null
          redemption_count?: number
          starts_at?: string | null
          updated_at?: string
          value?: number
        }
        Update: {
          active?: boolean
          allowed_market_ids?: string[] | null
          allowed_plan_ids?: string[] | null
          applies_to?: Database["public"]["Enums"]["coupon_applies_to"]
          code?: string
          coupon_type?: Database["public"]["Enums"]["coupon_type"]
          created_at?: string
          created_by?: string | null
          description?: string | null
          expires_at?: string | null
          id?: string
          max_redemptions?: number | null
          per_user_limit?: number | null
          redemption_count?: number
          starts_at?: string | null
          updated_at?: string
          value?: number
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      funnel_services: {
        Row: {
          funnel_id: string
          service_id: string
        }
        Insert: {
          funnel_id: string
          service_id: string
        }
        Update: {
          funnel_id?: string
          service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "funnel_services_funnel_id_fkey"
            columns: ["funnel_id"]
            isOneToOne: false
            referencedRelation: "funnels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funnel_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      funnel_steps: {
        Row: {
          config: Json
          created_at: string
          funnel_id: string
          id: string
          position: number
          step_type: Database["public"]["Enums"]["funnel_step_type"]
          title: string
        }
        Insert: {
          config?: Json
          created_at?: string
          funnel_id: string
          id?: string
          position?: number
          step_type: Database["public"]["Enums"]["funnel_step_type"]
          title: string
        }
        Update: {
          config?: Json
          created_at?: string
          funnel_id?: string
          id?: string
          position?: number
          step_type?: Database["public"]["Enums"]["funnel_step_type"]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "funnel_steps_funnel_id_fkey"
            columns: ["funnel_id"]
            isOneToOne: false
            referencedRelation: "funnels"
            referencedColumns: ["id"]
          },
        ]
      }
      funnels: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          status: Database["public"]["Enums"]["funnel_status"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          status?: Database["public"]["Enums"]["funnel_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          status?: Database["public"]["Enums"]["funnel_status"]
          updated_at?: string
        }
        Relationships: []
      }
      handover_audit_log: {
        Row: {
          action: Database["public"]["Enums"]["handover_audit_action"]
          created_at: string
          handover_id: string
          id: string
          metadata: Json | null
          performed_by: string | null
          performed_email: string | null
          target_id: string | null
          target_label: string | null
        }
        Insert: {
          action: Database["public"]["Enums"]["handover_audit_action"]
          created_at?: string
          handover_id: string
          id?: string
          metadata?: Json | null
          performed_by?: string | null
          performed_email?: string | null
          target_id?: string | null
          target_label?: string | null
        }
        Update: {
          action?: Database["public"]["Enums"]["handover_audit_action"]
          created_at?: string
          handover_id?: string
          id?: string
          metadata?: Json | null
          performed_by?: string | null
          performed_email?: string | null
          target_id?: string | null
          target_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "handover_audit_log_handover_id_fkey"
            columns: ["handover_id"]
            isOneToOne: false
            referencedRelation: "project_handovers"
            referencedColumns: ["id"]
          },
        ]
      }
      handover_credentials: {
        Row: {
          created_at: string
          handover_id: string
          id: string
          label: string
          notes: string | null
          position: number
          secret_encrypted: string
          updated_at: string
          url: string | null
          username: string | null
        }
        Insert: {
          created_at?: string
          handover_id: string
          id?: string
          label: string
          notes?: string | null
          position?: number
          secret_encrypted: string
          updated_at?: string
          url?: string | null
          username?: string | null
        }
        Update: {
          created_at?: string
          handover_id?: string
          id?: string
          label?: string
          notes?: string | null
          position?: number
          secret_encrypted?: string
          updated_at?: string
          url?: string | null
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "handover_credentials_handover_id_fkey"
            columns: ["handover_id"]
            isOneToOne: false
            referencedRelation: "project_handovers"
            referencedColumns: ["id"]
          },
        ]
      }
      handover_files: {
        Row: {
          created_at: string
          description: string | null
          file_size_bytes: number | null
          file_url: string
          handover_id: string
          id: string
          label: string
          mime_type: string | null
          position: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          file_size_bytes?: number | null
          file_url: string
          handover_id: string
          id?: string
          label: string
          mime_type?: string | null
          position?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          file_size_bytes?: number | null
          file_url?: string
          handover_id?: string
          id?: string
          label?: string
          mime_type?: string | null
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "handover_files_handover_id_fkey"
            columns: ["handover_id"]
            isOneToOne: false
            referencedRelation: "project_handovers"
            referencedColumns: ["id"]
          },
        ]
      }
      handover_links: {
        Row: {
          created_at: string
          description: string | null
          handover_id: string
          id: string
          kind: Database["public"]["Enums"]["handover_link_kind"]
          label: string
          position: number
          url: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          handover_id: string
          id?: string
          kind?: Database["public"]["Enums"]["handover_link_kind"]
          label: string
          position?: number
          url: string
        }
        Update: {
          created_at?: string
          description?: string | null
          handover_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["handover_link_kind"]
          label?: string
          position?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "handover_links_handover_id_fkey"
            columns: ["handover_id"]
            isOneToOne: false
            referencedRelation: "project_handovers"
            referencedColumns: ["id"]
          },
        ]
      }
      handover_step_completions: {
        Row: {
          completed_at: string
          id: string
          step_id: string
          user_id: string
        }
        Insert: {
          completed_at?: string
          id?: string
          step_id: string
          user_id: string
        }
        Update: {
          completed_at?: string
          id?: string
          step_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "handover_step_completions_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "handover_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      handover_steps: {
        Row: {
          created_at: string
          description: string | null
          handover_id: string
          id: string
          link_url: string | null
          position: number
          title: string
          video_url: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          handover_id: string
          id?: string
          link_url?: string | null
          position?: number
          title: string
          video_url?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          handover_id?: string
          id?: string
          link_url?: string | null
          position?: number
          title?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "handover_steps_handover_id_fkey"
            columns: ["handover_id"]
            isOneToOne: false
            referencedRelation: "project_handovers"
            referencedColumns: ["id"]
          },
        ]
      }
      handover_support_requests: {
        Row: {
          client_email: string
          client_user_id: string | null
          created_at: string
          handover_id: string
          id: string
          kind: Database["public"]["Enums"]["handover_support_kind"]
          message: string
          status: Database["public"]["Enums"]["handover_support_status"]
          subject: string
          updated_at: string
        }
        Insert: {
          client_email: string
          client_user_id?: string | null
          created_at?: string
          handover_id: string
          id?: string
          kind?: Database["public"]["Enums"]["handover_support_kind"]
          message: string
          status?: Database["public"]["Enums"]["handover_support_status"]
          subject: string
          updated_at?: string
        }
        Update: {
          client_email?: string
          client_user_id?: string | null
          created_at?: string
          handover_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["handover_support_kind"]
          message?: string
          status?: Database["public"]["Enums"]["handover_support_status"]
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "handover_support_requests_handover_id_fkey"
            columns: ["handover_id"]
            isOneToOne: false
            referencedRelation: "project_handovers"
            referencedColumns: ["id"]
          },
        ]
      }
      instructor_payouts: {
        Row: {
          admin_notes: string | null
          amount_cents: number
          created_at: string
          currency: string
          id: string
          instructor_id: string
          method: string | null
          notes: string | null
          payout_reference: string | null
          processed_at: string | null
          processed_by: string | null
          receipt_url: string | null
          requested_at: string
          status: Database["public"]["Enums"]["payout_status"]
          updated_at: string
        }
        Insert: {
          admin_notes?: string | null
          amount_cents: number
          created_at?: string
          currency?: string
          id?: string
          instructor_id: string
          method?: string | null
          notes?: string | null
          payout_reference?: string | null
          processed_at?: string | null
          processed_by?: string | null
          receipt_url?: string | null
          requested_at?: string
          status?: Database["public"]["Enums"]["payout_status"]
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          amount_cents?: number
          created_at?: string
          currency?: string
          id?: string
          instructor_id?: string
          method?: string | null
          notes?: string | null
          payout_reference?: string | null
          processed_at?: string | null
          processed_by?: string | null
          receipt_url?: string | null
          requested_at?: string
          status?: Database["public"]["Enums"]["payout_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "instructor_payouts_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "instructors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "instructor_payouts_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "instructors_public"
            referencedColumns: ["id"]
          },
        ]
      }
      instructor_wallets: {
        Row: {
          balance_cents: number
          created_at: string
          currency: string
          id: string
          instructor_id: string
          pending_cents: number
          total_earned_cents: number
          total_paid_out_cents: number
          updated_at: string
        }
        Insert: {
          balance_cents?: number
          created_at?: string
          currency?: string
          id?: string
          instructor_id: string
          pending_cents?: number
          total_earned_cents?: number
          total_paid_out_cents?: number
          updated_at?: string
        }
        Update: {
          balance_cents?: number
          created_at?: string
          currency?: string
          id?: string
          instructor_id?: string
          pending_cents?: number
          total_earned_cents?: number
          total_paid_out_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "instructor_wallets_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: true
            referencedRelation: "instructors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "instructor_wallets_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: true
            referencedRelation: "instructors_public"
            referencedColumns: ["id"]
          },
        ]
      }
      instructors: {
        Row: {
          active: boolean
          avatar_url: string | null
          bio_ar: string | null
          bio_en: string | null
          created_at: string
          default_platform_flat_fee_cents: number
          default_platform_share_percent: number
          email: string
          full_name: string
          id: string
          notes_admin: string | null
          payout_account_holder: string | null
          payout_account_number: string | null
          payout_bank_name: string | null
          payout_method: string | null
          payout_notes: string | null
          phone: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          active?: boolean
          avatar_url?: string | null
          bio_ar?: string | null
          bio_en?: string | null
          created_at?: string
          default_platform_flat_fee_cents?: number
          default_platform_share_percent?: number
          email: string
          full_name: string
          id?: string
          notes_admin?: string | null
          payout_account_holder?: string | null
          payout_account_number?: string | null
          payout_bank_name?: string | null
          payout_method?: string | null
          payout_notes?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          avatar_url?: string | null
          bio_ar?: string | null
          bio_en?: string | null
          created_at?: string
          default_platform_flat_fee_cents?: number
          default_platform_share_percent?: number
          email?: string
          full_name?: string
          id?: string
          notes_admin?: string | null
          payout_account_holder?: string | null
          payout_account_number?: string | null
          payout_bank_name?: string | null
          payout_method?: string | null
          payout_notes?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      invoices: {
        Row: {
          billing: string | null
          client_email: string
          client_name: string | null
          client_user_id: string | null
          coupon_code: string | null
          created_at: string
          currency: string
          discount_cents: number
          id: string
          invoice_number: string
          issued_at: string
          market_name: string | null
          meta: Json | null
          monthly_cents: number
          pdf_url: string | null
          plan_name: string | null
          setup_cents: number
          status: Database["public"]["Enums"]["invoice_status"]
          subscription_order_id: string | null
          subtotal_cents: number
          total_cents: number
          updated_at: string
        }
        Insert: {
          billing?: string | null
          client_email: string
          client_name?: string | null
          client_user_id?: string | null
          coupon_code?: string | null
          created_at?: string
          currency?: string
          discount_cents?: number
          id?: string
          invoice_number: string
          issued_at?: string
          market_name?: string | null
          meta?: Json | null
          monthly_cents?: number
          pdf_url?: string | null
          plan_name?: string | null
          setup_cents?: number
          status?: Database["public"]["Enums"]["invoice_status"]
          subscription_order_id?: string | null
          subtotal_cents?: number
          total_cents?: number
          updated_at?: string
        }
        Update: {
          billing?: string | null
          client_email?: string
          client_name?: string | null
          client_user_id?: string | null
          coupon_code?: string | null
          created_at?: string
          currency?: string
          discount_cents?: number
          id?: string
          invoice_number?: string
          issued_at?: string
          market_name?: string | null
          meta?: Json | null
          monthly_cents?: number
          pdf_url?: string | null
          plan_name?: string | null
          setup_cents?: number
          status?: Database["public"]["Enums"]["invoice_status"]
          subscription_order_id?: string | null
          subtotal_cents?: number
          total_cents?: number
          updated_at?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string | null
          name: string
          notes: string | null
          phone: string | null
          source: string | null
          status: Database["public"]["Enums"]["lead_status"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          message?: string | null
          name: string
          notes?: string | null
          phone?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
        }
        Relationships: []
      }
      learning_recommendations: {
        Row: {
          author_name: string | null
          category: Database["public"]["Enums"]["learning_category"]
          cover_image_url: string | null
          created_at: string
          description: string | null
          id: string
          resource_type: Database["public"]["Enums"]["learning_resource_type"]
          title: string
          updated_at: string
          url: string | null
          urls: Json
          user_id: string
        }
        Insert: {
          author_name?: string | null
          category?: Database["public"]["Enums"]["learning_category"]
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          resource_type?: Database["public"]["Enums"]["learning_resource_type"]
          title: string
          updated_at?: string
          url?: string | null
          urls?: Json
          user_id: string
        }
        Update: {
          author_name?: string | null
          category?: Database["public"]["Enums"]["learning_category"]
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          resource_type?: Database["public"]["Enums"]["learning_resource_type"]
          title?: string
          updated_at?: string
          url?: string | null
          urls?: Json
          user_id?: string
        }
        Relationships: []
      }
      lesson_access_logs: {
        Row: {
          course_id: string | null
          created_at: string
          device_fingerprint: string | null
          id: string
          ip_address: string | null
          lesson_id: string | null
          metadata: Json | null
          referer: string | null
          result: Database["public"]["Enums"]["lesson_access_result"]
          user_agent: string | null
          user_email: string | null
          user_id: string | null
        }
        Insert: {
          course_id?: string | null
          created_at?: string
          device_fingerprint?: string | null
          id?: string
          ip_address?: string | null
          lesson_id?: string | null
          metadata?: Json | null
          referer?: string | null
          result: Database["public"]["Enums"]["lesson_access_result"]
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          course_id?: string | null
          created_at?: string
          device_fingerprint?: string | null
          id?: string
          ip_address?: string | null
          lesson_id?: string | null
          metadata?: Json | null
          referer?: string | null
          result?: Database["public"]["Enums"]["lesson_access_result"]
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lesson_access_logs_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_access_logs_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_access_logs_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons_public"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_progress: {
        Row: {
          completed_at: string | null
          course_id: string
          first_watched_at: string
          id: string
          last_position_seconds: number
          last_watched_at: string
          lesson_id: string
          user_id: string
          watch_percentage: number
          watched_seconds: number
        }
        Insert: {
          completed_at?: string | null
          course_id: string
          first_watched_at?: string
          id?: string
          last_position_seconds?: number
          last_watched_at?: string
          lesson_id: string
          user_id: string
          watch_percentage?: number
          watched_seconds?: number
        }
        Update: {
          completed_at?: string | null
          course_id?: string
          first_watched_at?: string
          id?: string
          last_position_seconds?: number
          last_watched_at?: string
          lesson_id?: string
          user_id?: string
          watch_percentage?: number
          watched_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons_public"
            referencedColumns: ["id"]
          },
        ]
      }
      manual_payment_methods: {
        Row: {
          account_holder_name: string | null
          account_identifier: string
          bank_name: string | null
          created_at: string
          currency: string
          display_name_ar: string
          display_name_en: string
          icon_url: string | null
          id: string
          instructions_ar: string | null
          instructions_en: string | null
          is_active: boolean
          method_type: Database["public"]["Enums"]["proof_payment_method"]
          position: number
          updated_at: string
        }
        Insert: {
          account_holder_name?: string | null
          account_identifier: string
          bank_name?: string | null
          created_at?: string
          currency?: string
          display_name_ar: string
          display_name_en: string
          icon_url?: string | null
          id?: string
          instructions_ar?: string | null
          instructions_en?: string | null
          is_active?: boolean
          method_type: Database["public"]["Enums"]["proof_payment_method"]
          position?: number
          updated_at?: string
        }
        Update: {
          account_holder_name?: string | null
          account_identifier?: string
          bank_name?: string | null
          created_at?: string
          currency?: string
          display_name_ar?: string
          display_name_en?: string
          icon_url?: string | null
          id?: string
          instructions_ar?: string | null
          instructions_en?: string | null
          is_active?: boolean
          method_type?: Database["public"]["Enums"]["proof_payment_method"]
          position?: number
          updated_at?: string
        }
        Relationships: []
      }
      member_contributions: {
        Row: {
          amount_cents: number
          contribution_type: Database["public"]["Enums"]["contribution_type"]
          created_at: string
          currency: string
          id: string
          notes: string | null
          paid_at: string | null
          period_month: string
          recorded_by: string | null
          status: Database["public"]["Enums"]["contribution_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_cents: number
          contribution_type?: Database["public"]["Enums"]["contribution_type"]
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          period_month: string
          recorded_by?: string | null
          status?: Database["public"]["Enums"]["contribution_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          contribution_type?: Database["public"]["Enums"]["contribution_type"]
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          period_month?: string
          recorded_by?: string | null
          status?: Database["public"]["Enums"]["contribution_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      member_monthly_subscriptions: {
        Row: {
          active: boolean
          created_at: string
          currency: string
          id: string
          monthly_amount_cents: number
          notes: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          currency?: string
          id?: string
          monthly_amount_cents?: number
          notes?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          currency?: string
          id?: string
          monthly_amount_cents?: number
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      monthly_profit_distributions: {
        Row: {
          amount_cents: number
          created_at: string
          currency: string
          id: string
          notes: string | null
          paid_at: string | null
          period_month: string
          share_percentage: number
          status: Database["public"]["Enums"]["payout_status"]
          tasks_completed: number
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_cents?: number
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          period_month: string
          share_percentage?: number
          status?: Database["public"]["Enums"]["payout_status"]
          tasks_completed?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          period_month?: string
          share_percentage?: number
          status?: Database["public"]["Enums"]["payout_status"]
          tasks_completed?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          read: boolean
          target_email: string | null
          target_user_id: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          target_email?: string | null
          target_user_id?: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          target_email?: string | null
          target_user_id?: string | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
        }
        Relationships: []
      }
      paddle_webhook_events: {
        Row: {
          created_at: string
          environment: string
          error_message: string | null
          event_id: string | null
          event_type: string
          id: string
          last_retry_at: string | null
          next_retry_at: string | null
          occurred_at: string | null
          payload: Json | null
          processed_at: string | null
          retry_count: number
          retry_exhausted: boolean
          status: string
        }
        Insert: {
          created_at?: string
          environment?: string
          error_message?: string | null
          event_id?: string | null
          event_type: string
          id?: string
          last_retry_at?: string | null
          next_retry_at?: string | null
          occurred_at?: string | null
          payload?: Json | null
          processed_at?: string | null
          retry_count?: number
          retry_exhausted?: boolean
          status?: string
        }
        Update: {
          created_at?: string
          environment?: string
          error_message?: string | null
          event_id?: string | null
          event_type?: string
          id?: string
          last_retry_at?: string | null
          next_retry_at?: string | null
          occurred_at?: string | null
          payload?: Json | null
          processed_at?: string | null
          retry_count?: number
          retry_exhausted?: boolean
          status?: string
        }
        Relationships: []
      }
      paddle_webhook_retry_attempts: {
        Row: {
          attempt_number: number
          created_at: string
          duration_ms: number | null
          error_message: string | null
          event_row_id: string
          id: string
          status: string
          triggered_by: string
        }
        Insert: {
          attempt_number: number
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          event_row_id: string
          id?: string
          status: string
          triggered_by?: string
        }
        Update: {
          attempt_number?: number
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          event_row_id?: string
          id?: string
          status?: string
          triggered_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "paddle_webhook_retry_attempts_event_row_id_fkey"
            columns: ["event_row_id"]
            isOneToOne: false
            referencedRelation: "paddle_webhook_events"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_proofs: {
        Row: {
          amount_cents: number
          client_email: string
          client_name: string | null
          client_user_id: string | null
          course_enrollment_id: string | null
          created_at: string
          currency: string
          id: string
          notes: string | null
          paid_at: string | null
          payment_method: Database["public"]["Enums"]["proof_payment_method"]
          payment_method_other: string | null
          project_id: string | null
          proof_type: Database["public"]["Enums"]["proof_type"]
          reference_number: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          screenshot_url: string
          status: Database["public"]["Enums"]["proof_review_status"]
          updated_at: string
        }
        Insert: {
          amount_cents?: number
          client_email: string
          client_name?: string | null
          client_user_id?: string | null
          course_enrollment_id?: string | null
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_method: Database["public"]["Enums"]["proof_payment_method"]
          payment_method_other?: string | null
          project_id?: string | null
          proof_type?: Database["public"]["Enums"]["proof_type"]
          reference_number?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          screenshot_url: string
          status?: Database["public"]["Enums"]["proof_review_status"]
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          client_email?: string
          client_name?: string | null
          client_user_id?: string | null
          course_enrollment_id?: string | null
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_method?: Database["public"]["Enums"]["proof_payment_method"]
          payment_method_other?: string | null
          project_id?: string | null
          proof_type?: Database["public"]["Enums"]["proof_type"]
          reference_number?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          screenshot_url?: string
          status?: Database["public"]["Enums"]["proof_review_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_proofs_course_enrollment_id_fkey"
            columns: ["course_enrollment_id"]
            isOneToOne: false
            referencedRelation: "course_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_proofs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          currency: string
          customer_email: string
          customer_name: string | null
          id: string
          lead_id: string | null
          plan_name: string
          status: Database["public"]["Enums"]["payment_status"]
          stripe_session_id: string | null
          updated_at: string
        }
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          customer_email: string
          customer_name?: string | null
          id?: string
          lead_id?: string | null
          plan_name: string
          status?: Database["public"]["Enums"]["payment_status"]
          stripe_session_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          customer_email?: string
          customer_name?: string | null
          id?: string
          lead_id?: string | null
          plan_name?: string
          status?: Database["public"]["Enums"]["payment_status"]
          stripe_session_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      payoneer_accounts: {
        Row: {
          api_base_url: string | null
          created_at: string
          created_by: string | null
          currency: string
          display_name: string
          environment: string
          id: string
          is_active: boolean
          is_default: boolean
          live_api_key_encrypted: string | null
          merchant_id: string
          notes: string | null
          sandbox_api_key_encrypted: string | null
          updated_at: string
          webhook_secret_encrypted: string | null
        }
        Insert: {
          api_base_url?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          display_name: string
          environment?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          live_api_key_encrypted?: string | null
          merchant_id: string
          notes?: string | null
          sandbox_api_key_encrypted?: string | null
          updated_at?: string
          webhook_secret_encrypted?: string | null
        }
        Update: {
          api_base_url?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          display_name?: string
          environment?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          live_api_key_encrypted?: string | null
          merchant_id?: string
          notes?: string | null
          sandbox_api_key_encrypted?: string | null
          updated_at?: string
          webhook_secret_encrypted?: string | null
        }
        Relationships: []
      }
      payoneer_orders: {
        Row: {
          amount_cents: number
          billing_interval: string | null
          checkout_url: string | null
          created_at: string
          currency: string
          description: string | null
          environment: string
          failed_at: string | null
          id: string
          item_code: string | null
          item_ref_id: string | null
          item_type: string
          metadata: Json | null
          mode: string
          paid_at: string | null
          payoneer_customer_id: string | null
          payoneer_customer_token: string | null
          payoneer_payment_id: string | null
          payoneer_session_id: string | null
          payoneer_subscription_id: string | null
          refunded_at: string | null
          related_subscription_order_id: string | null
          status: string
          updated_at: string
          user_email: string
          user_id: string | null
          user_name: string | null
        }
        Insert: {
          amount_cents: number
          billing_interval?: string | null
          checkout_url?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          environment?: string
          failed_at?: string | null
          id?: string
          item_code?: string | null
          item_ref_id?: string | null
          item_type: string
          metadata?: Json | null
          mode?: string
          paid_at?: string | null
          payoneer_customer_id?: string | null
          payoneer_customer_token?: string | null
          payoneer_payment_id?: string | null
          payoneer_session_id?: string | null
          payoneer_subscription_id?: string | null
          refunded_at?: string | null
          related_subscription_order_id?: string | null
          status?: string
          updated_at?: string
          user_email: string
          user_id?: string | null
          user_name?: string | null
        }
        Update: {
          amount_cents?: number
          billing_interval?: string | null
          checkout_url?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          environment?: string
          failed_at?: string | null
          id?: string
          item_code?: string | null
          item_ref_id?: string | null
          item_type?: string
          metadata?: Json | null
          mode?: string
          paid_at?: string | null
          payoneer_customer_id?: string | null
          payoneer_customer_token?: string | null
          payoneer_payment_id?: string | null
          payoneer_session_id?: string | null
          payoneer_subscription_id?: string | null
          refunded_at?: string | null
          related_subscription_order_id?: string | null
          status?: string
          updated_at?: string
          user_email?: string
          user_id?: string | null
          user_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payoneer_orders_related_subscription_order_id_fkey"
            columns: ["related_subscription_order_id"]
            isOneToOne: false
            referencedRelation: "subscription_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      payoneer_webhook_events: {
        Row: {
          created_at: string
          environment: string
          error_message: string | null
          event_id: string | null
          event_type: string
          id: string
          next_retry_at: string | null
          occurred_at: string | null
          payload: Json | null
          payoneer_payment_id: string | null
          payoneer_session_id: string | null
          processed_at: string
          related_order_id: string | null
          retry_count: number
          retry_exhausted: boolean
          signature_valid: boolean | null
          status: string
        }
        Insert: {
          created_at?: string
          environment?: string
          error_message?: string | null
          event_id?: string | null
          event_type: string
          id?: string
          next_retry_at?: string | null
          occurred_at?: string | null
          payload?: Json | null
          payoneer_payment_id?: string | null
          payoneer_session_id?: string | null
          processed_at?: string
          related_order_id?: string | null
          retry_count?: number
          retry_exhausted?: boolean
          signature_valid?: boolean | null
          status?: string
        }
        Update: {
          created_at?: string
          environment?: string
          error_message?: string | null
          event_id?: string | null
          event_type?: string
          id?: string
          next_retry_at?: string | null
          occurred_at?: string | null
          payload?: Json | null
          payoneer_payment_id?: string | null
          payoneer_session_id?: string | null
          processed_at?: string
          related_order_id?: string | null
          retry_count?: number
          retry_exhausted?: boolean
          signature_valid?: boolean | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payoneer_webhook_events_related_order_id_fkey"
            columns: ["related_order_id"]
            isOneToOne: false
            referencedRelation: "payoneer_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_market_prices: {
        Row: {
          created_at: string
          currency: string
          id: string
          market_code: string
          monthly_price_cents: number
          plan_id: string
          updated_at: string
          yearly_discount_percent: number
          yearly_price_cents: number
        }
        Insert: {
          created_at?: string
          currency?: string
          id?: string
          market_code: string
          monthly_price_cents?: number
          plan_id: string
          updated_at?: string
          yearly_discount_percent?: number
          yearly_price_cents?: number
        }
        Update: {
          created_at?: string
          currency?: string
          id?: string
          market_code?: string
          monthly_price_cents?: number
          plan_id?: string
          updated_at?: string
          yearly_discount_percent?: number
          yearly_price_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "plan_market_prices_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolio_projects: {
        Row: {
          active: boolean
          created_at: string
          id: string
          image_url: string | null
          is_client_live: boolean
          live_url: string
          overview_ar: string | null
          overview_en: string
          position: number
          problem_ar: string | null
          problem_en: string
          short_description_ar: string | null
          short_description_en: string
          slug: string
          solution_ar: string | null
          solution_en: string
          technologies: string[]
          title_ar: string | null
          title_en: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          image_url?: string | null
          is_client_live?: boolean
          live_url?: string
          overview_ar?: string | null
          overview_en?: string
          position?: number
          problem_ar?: string | null
          problem_en?: string
          short_description_ar?: string | null
          short_description_en?: string
          slug: string
          solution_ar?: string | null
          solution_en?: string
          technologies?: string[]
          title_ar?: string | null
          title_en: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          image_url?: string | null
          is_client_live?: boolean
          live_url?: string
          overview_ar?: string | null
          overview_en?: string
          position?: number
          problem_ar?: string | null
          problem_en?: string
          short_description_ar?: string | null
          short_description_en?: string
          slug?: string
          solution_ar?: string | null
          solution_en?: string
          technologies?: string[]
          title_ar?: string | null
          title_en?: string
          updated_at?: string
        }
        Relationships: []
      }
      pricing_features: {
        Row: {
          created_at: string
          id: string
          included: boolean
          label_ar: string
          label_en: string
          plan_id: string
          position: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          included?: boolean
          label_ar: string
          label_en: string
          plan_id: string
          position?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          included?: boolean
          label_ar?: string
          label_en?: string
          plan_id?: string
          position?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pricing_features_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "pricing_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_market_prices: {
        Row: {
          created_at: string
          id: string
          market_id: string
          monthly_amount_cents: number
          paddle_price_id_monthly: string | null
          paddle_price_id_yearly: string | null
          plan_id: string
          setup_amount_cents: number
          updated_at: string
          yearly_discount_percent: number
        }
        Insert: {
          created_at?: string
          id?: string
          market_id: string
          monthly_amount_cents?: number
          paddle_price_id_monthly?: string | null
          paddle_price_id_yearly?: string | null
          plan_id: string
          setup_amount_cents?: number
          updated_at?: string
          yearly_discount_percent?: number
        }
        Update: {
          created_at?: string
          id?: string
          market_id?: string
          monthly_amount_cents?: number
          paddle_price_id_monthly?: string | null
          paddle_price_id_yearly?: string | null
          plan_id?: string
          setup_amount_cents?: number
          updated_at?: string
          yearly_discount_percent?: number
        }
        Relationships: [
          {
            foreignKeyName: "pricing_market_prices_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "pricing_markets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_market_prices_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "pricing_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_markets: {
        Row: {
          code: string
          created_at: string
          currency: string
          currency_symbol: string
          enabled: boolean
          id: string
          name_ar: string
          name_en: string
          position: number
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          currency: string
          currency_symbol: string
          enabled?: boolean
          id?: string
          name_ar: string
          name_en: string
          position?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          currency?: string
          currency_symbol?: string
          enabled?: boolean
          id?: string
          name_ar?: string
          name_en?: string
          position?: number
          updated_at?: string
        }
        Relationships: []
      }
      pricing_plans: {
        Row: {
          active: boolean
          code: string
          created_at: string
          cta_label_ar: string | null
          cta_label_en: string | null
          description_ar: string | null
          description_en: string | null
          id: string
          is_custom_pricing: boolean
          is_recommended: boolean
          name_ar: string
          name_en: string
          paddle_product_id: string | null
          position: number
          service_type: string
          tagline_ar: string | null
          tagline_en: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          cta_label_ar?: string | null
          cta_label_en?: string | null
          description_ar?: string | null
          description_en?: string | null
          id?: string
          is_custom_pricing?: boolean
          is_recommended?: boolean
          name_ar: string
          name_en: string
          paddle_product_id?: string | null
          position?: number
          service_type?: string
          tagline_ar?: string | null
          tagline_en?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          cta_label_ar?: string | null
          cta_label_en?: string | null
          description_ar?: string | null
          description_en?: string | null
          id?: string
          is_custom_pricing?: boolean
          is_recommended?: boolean
          name_ar?: string
          name_en?: string
          paddle_product_id?: string | null
          position?: number
          service_type?: string
          tagline_ar?: string | null
          tagline_en?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      project_deliverables: {
        Row: {
          added_by: string | null
          added_by_name: string | null
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["deliverable_kind"]
          notes: string | null
          project_id: string
          title: string
          url: string | null
        }
        Insert: {
          added_by?: string | null
          added_by_name?: string | null
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["deliverable_kind"]
          notes?: string | null
          project_id: string
          title: string
          url?: string | null
        }
        Update: {
          added_by?: string | null
          added_by_name?: string | null
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["deliverable_kind"]
          notes?: string | null
          project_id?: string
          title?: string
          url?: string | null
        }
        Relationships: []
      }
      project_handovers: {
        Row: {
          created_at: string
          delivered_at: string
          delivered_by_name: string | null
          id: string
          is_published: boolean
          project_id: string
          updated_at: string
          version: string | null
          welcome_message: string | null
          welcome_title: string
        }
        Insert: {
          created_at?: string
          delivered_at?: string
          delivered_by_name?: string | null
          id?: string
          is_published?: boolean
          project_id: string
          updated_at?: string
          version?: string | null
          welcome_message?: string | null
          welcome_title?: string
        }
        Update: {
          created_at?: string
          delivered_at?: string
          delivered_by_name?: string | null
          id?: string
          is_published?: boolean
          project_id?: string
          updated_at?: string
          version?: string | null
          welcome_message?: string | null
          welcome_title?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_handovers_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_status_log: {
        Row: {
          changed_by: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["project_status"] | null
          id: string
          note: string | null
          project_id: string
          to_status: Database["public"]["Enums"]["project_status"]
        }
        Insert: {
          changed_by?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["project_status"] | null
          id?: string
          note?: string | null
          project_id: string
          to_status: Database["public"]["Enums"]["project_status"]
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["project_status"] | null
          id?: string
          note?: string | null
          project_id?: string
          to_status?: Database["public"]["Enums"]["project_status"]
        }
        Relationships: [
          {
            foreignKeyName: "project_status_log_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          client_email: string
          client_name: string | null
          client_user_id: string | null
          created_at: string
          deadline: string | null
          delivered_at: string | null
          delivery_confirmed_at: string | null
          delivery_confirmed_by: string | null
          delivery_notes: string | null
          deposit_amount_cents: number
          deposit_paid: boolean
          description: string | null
          final_paid: boolean
          final_rating: number | null
          final_review_at: string | null
          final_review_text: string | null
          id: string
          last_status_change_at: string
          lead_id: string | null
          preview_approved_at: string | null
          preview_approved_by: string | null
          preview_url: string | null
          production_released_at: string | null
          production_released_by: string | null
          production_url: string | null
          project_kind: Database["public"]["Enums"]["project_kind"]
          service_id: string | null
          status: Database["public"]["Enums"]["project_status"]
          team_id: string | null
          title: string
          total_amount_cents: number
          updated_at: string
        }
        Insert: {
          client_email: string
          client_name?: string | null
          client_user_id?: string | null
          created_at?: string
          deadline?: string | null
          delivered_at?: string | null
          delivery_confirmed_at?: string | null
          delivery_confirmed_by?: string | null
          delivery_notes?: string | null
          deposit_amount_cents?: number
          deposit_paid?: boolean
          description?: string | null
          final_paid?: boolean
          final_rating?: number | null
          final_review_at?: string | null
          final_review_text?: string | null
          id?: string
          last_status_change_at?: string
          lead_id?: string | null
          preview_approved_at?: string | null
          preview_approved_by?: string | null
          preview_url?: string | null
          production_released_at?: string | null
          production_released_by?: string | null
          production_url?: string | null
          project_kind?: Database["public"]["Enums"]["project_kind"]
          service_id?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          team_id?: string | null
          title: string
          total_amount_cents?: number
          updated_at?: string
        }
        Update: {
          client_email?: string
          client_name?: string | null
          client_user_id?: string | null
          created_at?: string
          deadline?: string | null
          delivered_at?: string | null
          delivery_confirmed_at?: string | null
          delivery_confirmed_by?: string | null
          delivery_notes?: string | null
          deposit_amount_cents?: number
          deposit_paid?: boolean
          description?: string | null
          final_paid?: boolean
          final_rating?: number | null
          final_review_at?: string | null
          final_review_text?: string | null
          id?: string
          last_status_change_at?: string
          lead_id?: string | null
          preview_approved_at?: string | null
          preview_approved_by?: string | null
          preview_url?: string | null
          production_released_at?: string | null
          production_released_by?: string | null
          production_url?: string | null
          project_kind?: Database["public"]["Enums"]["project_kind"]
          service_id?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          team_id?: string | null
          title?: string
          total_amount_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      renewal_reminder_logs: {
        Row: {
          channel: string
          created_at: string
          days_before: number | null
          error_message: string | null
          id: string
          metadata: Json | null
          order_id: string
          recipient: string | null
          status: string
          trigger_type: string
        }
        Insert: {
          channel: string
          created_at?: string
          days_before?: number | null
          error_message?: string | null
          id?: string
          metadata?: Json | null
          order_id: string
          recipient?: string | null
          status: string
          trigger_type?: string
        }
        Update: {
          channel?: string
          created_at?: string
          days_before?: number | null
          error_message?: string | null
          id?: string
          metadata?: Json | null
          order_id?: string
          recipient?: string | null
          status?: string
          trigger_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "renewal_reminder_logs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "subscription_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      service_categories: {
        Row: {
          color: string | null
          created_at: string
          id: string
          name: string
          slug: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          id?: string
          name: string
          slug: string
        }
        Update: {
          color?: string | null
          created_at?: string
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      services: {
        Row: {
          active: boolean
          category_id: string | null
          created_at: string
          currency: string
          description: string | null
          id: string
          name: string
          price_cents: number
          updated_at: string
        }
        Insert: {
          active?: boolean
          category_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          name: string
          price_cents?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          category_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          name?: string
          price_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "services_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      student_subscriptions: {
        Row: {
          activated_by: string | null
          applied_coupon_code: string | null
          auto_renew: boolean
          billing_period: string
          cancelled_at: string | null
          created_at: string
          discount_amount_cents: number | null
          expires_at: string | null
          id: string
          locked_currency: string
          locked_price_cents: number
          notes: string | null
          payment_method: string | null
          payment_proof_url: string | null
          payment_reference: string | null
          plan_id: string
          started_at: string | null
          status: Database["public"]["Enums"]["student_subscription_status"]
          stripe_subscription_id: string | null
          student_email: string
          student_user_id: string
          updated_at: string
        }
        Insert: {
          activated_by?: string | null
          applied_coupon_code?: string | null
          auto_renew?: boolean
          billing_period?: string
          cancelled_at?: string | null
          created_at?: string
          discount_amount_cents?: number | null
          expires_at?: string | null
          id?: string
          locked_currency?: string
          locked_price_cents: number
          notes?: string | null
          payment_method?: string | null
          payment_proof_url?: string | null
          payment_reference?: string | null
          plan_id: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["student_subscription_status"]
          stripe_subscription_id?: string | null
          student_email: string
          student_user_id: string
          updated_at?: string
        }
        Update: {
          activated_by?: string | null
          applied_coupon_code?: string | null
          auto_renew?: boolean
          billing_period?: string
          cancelled_at?: string | null
          created_at?: string
          discount_amount_cents?: number | null
          expires_at?: string | null
          id?: string
          locked_currency?: string
          locked_price_cents?: number
          notes?: string | null
          payment_method?: string | null
          payment_proof_url?: string | null
          payment_reference?: string | null
          plan_id?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["student_subscription_status"]
          stripe_subscription_id?: string | null
          student_email?: string
          student_user_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_audit_log: {
        Row: {
          action: string
          created_at: string
          details: Json
          id: string
          performed_by: string | null
          performed_by_email: string | null
          subscription_order_id: string
        }
        Insert: {
          action: string
          created_at?: string
          details?: Json
          id?: string
          performed_by?: string | null
          performed_by_email?: string | null
          subscription_order_id: string
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json
          id?: string
          performed_by?: string | null
          performed_by_email?: string | null
          subscription_order_id?: string
        }
        Relationships: []
      }
      subscription_devices: {
        Row: {
          device_fingerprint: string
          device_label: string | null
          first_seen_at: string
          id: string
          is_active: boolean
          last_ip: string | null
          last_seen_at: string
          subscription_id: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          device_fingerprint: string
          device_label?: string | null
          first_seen_at?: string
          id?: string
          is_active?: boolean
          last_ip?: string | null
          last_seen_at?: string
          subscription_id: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          device_fingerprint?: string
          device_label?: string | null
          first_seen_at?: string
          id?: string
          is_active?: boolean
          last_ip?: string | null
          last_seen_at?: string
          subscription_id?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_devices_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "student_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_orders: {
        Row: {
          activated_at: string | null
          auto_renew: boolean
          billing: Database["public"]["Enums"]["subscription_billing"]
          cancelled_at: string | null
          client_email: string
          client_name: string | null
          client_phone: string | null
          client_user_id: string | null
          coupon_code: string | null
          coupon_id: string | null
          created_at: string
          currency: string
          current_period_end: string | null
          current_period_start: string | null
          discount_amount_cents: number
          expires_at: string | null
          id: string
          market_id: string
          monthly_amount_cents: number
          next_renewal_at: string | null
          notes: string | null
          paddle_customer_id: string | null
          paddle_subscription_id: string | null
          payment_environment: string | null
          payment_proof_id: string | null
          payment_provider: string
          payoneer_customer_id: string | null
          payoneer_customer_token: string | null
          payoneer_subscription_id: string | null
          plan_id: string
          renewal_reminder_1_sent_at: string | null
          renewal_reminder_3_sent_at: string | null
          renewal_reminder_7_sent_at: string | null
          setup_amount_cents: number
          status: Database["public"]["Enums"]["subscription_order_status"]
          subtotal_amount_cents: number
          total_amount_cents: number
          updated_at: string
        }
        Insert: {
          activated_at?: string | null
          auto_renew?: boolean
          billing?: Database["public"]["Enums"]["subscription_billing"]
          cancelled_at?: string | null
          client_email: string
          client_name?: string | null
          client_phone?: string | null
          client_user_id?: string | null
          coupon_code?: string | null
          coupon_id?: string | null
          created_at?: string
          currency?: string
          current_period_end?: string | null
          current_period_start?: string | null
          discount_amount_cents?: number
          expires_at?: string | null
          id?: string
          market_id: string
          monthly_amount_cents?: number
          next_renewal_at?: string | null
          notes?: string | null
          paddle_customer_id?: string | null
          paddle_subscription_id?: string | null
          payment_environment?: string | null
          payment_proof_id?: string | null
          payment_provider?: string
          payoneer_customer_id?: string | null
          payoneer_customer_token?: string | null
          payoneer_subscription_id?: string | null
          plan_id: string
          renewal_reminder_1_sent_at?: string | null
          renewal_reminder_3_sent_at?: string | null
          renewal_reminder_7_sent_at?: string | null
          setup_amount_cents?: number
          status?: Database["public"]["Enums"]["subscription_order_status"]
          subtotal_amount_cents?: number
          total_amount_cents?: number
          updated_at?: string
        }
        Update: {
          activated_at?: string | null
          auto_renew?: boolean
          billing?: Database["public"]["Enums"]["subscription_billing"]
          cancelled_at?: string | null
          client_email?: string
          client_name?: string | null
          client_phone?: string | null
          client_user_id?: string | null
          coupon_code?: string | null
          coupon_id?: string | null
          created_at?: string
          currency?: string
          current_period_end?: string | null
          current_period_start?: string | null
          discount_amount_cents?: number
          expires_at?: string | null
          id?: string
          market_id?: string
          monthly_amount_cents?: number
          next_renewal_at?: string | null
          notes?: string | null
          paddle_customer_id?: string | null
          paddle_subscription_id?: string | null
          payment_environment?: string | null
          payment_proof_id?: string | null
          payment_provider?: string
          payoneer_customer_id?: string | null
          payoneer_customer_token?: string | null
          payoneer_subscription_id?: string | null
          plan_id?: string
          renewal_reminder_1_sent_at?: string | null
          renewal_reminder_3_sent_at?: string | null
          renewal_reminder_7_sent_at?: string | null
          setup_amount_cents?: number
          status?: Database["public"]["Enums"]["subscription_order_status"]
          subtotal_amount_cents?: number
          total_amount_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_orders_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "pricing_markets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_orders_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "pricing_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plans: {
        Row: {
          active: boolean
          allowed_course_ids: string[] | null
          badge_ar: string | null
          badge_en: string | null
          certificates_enabled: boolean
          code: string
          created_at: string
          description_ar: string | null
          description_en: string | null
          direct_support_enabled: boolean
          early_access_enabled: boolean
          exclusive_content_enabled: boolean
          features_ar: Json | null
          features_en: Json | null
          id: string
          is_recommended: boolean
          max_courses: number | null
          max_devices: number
          monthly_session_enabled: boolean
          name_ar: string
          name_en: string
          paddle_price_id_monthly: string | null
          paddle_price_id_yearly: string | null
          paddle_product_id: string | null
          position: number
          progress_tracking_enabled: boolean
          tagline_ar: string | null
          tagline_en: string | null
          tier: Database["public"]["Enums"]["subscription_plan_tier"]
          updated_at: string
        }
        Insert: {
          active?: boolean
          allowed_course_ids?: string[] | null
          badge_ar?: string | null
          badge_en?: string | null
          certificates_enabled?: boolean
          code: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          direct_support_enabled?: boolean
          early_access_enabled?: boolean
          exclusive_content_enabled?: boolean
          features_ar?: Json | null
          features_en?: Json | null
          id?: string
          is_recommended?: boolean
          max_courses?: number | null
          max_devices?: number
          monthly_session_enabled?: boolean
          name_ar: string
          name_en: string
          paddle_price_id_monthly?: string | null
          paddle_price_id_yearly?: string | null
          paddle_product_id?: string | null
          position?: number
          progress_tracking_enabled?: boolean
          tagline_ar?: string | null
          tagline_en?: string | null
          tier: Database["public"]["Enums"]["subscription_plan_tier"]
          updated_at?: string
        }
        Update: {
          active?: boolean
          allowed_course_ids?: string[] | null
          badge_ar?: string | null
          badge_en?: string | null
          certificates_enabled?: boolean
          code?: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          direct_support_enabled?: boolean
          early_access_enabled?: boolean
          exclusive_content_enabled?: boolean
          features_ar?: Json | null
          features_en?: Json | null
          id?: string
          is_recommended?: boolean
          max_courses?: number | null
          max_devices?: number
          monthly_session_enabled?: boolean
          name_ar?: string
          name_en?: string
          paddle_price_id_monthly?: string | null
          paddle_price_id_yearly?: string | null
          paddle_product_id?: string | null
          position?: number
          progress_tracking_enabled?: boolean
          tagline_ar?: string | null
          tagline_en?: string | null
          tier?: Database["public"]["Enums"]["subscription_plan_tier"]
          updated_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          created_at: string | null
          current_period_end: string | null
          current_period_start: string | null
          environment: string
          id: string
          paddle_customer_id: string
          paddle_subscription_id: string
          payment_provider: string
          payoneer_customer_id: string | null
          payoneer_customer_token: string | null
          payoneer_subscription_id: string | null
          price_id: string
          product_id: string
          status: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          paddle_customer_id: string
          paddle_subscription_id: string
          payment_provider?: string
          payoneer_customer_id?: string | null
          payoneer_customer_token?: string | null
          payoneer_subscription_id?: string | null
          price_id: string
          product_id: string
          status?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          paddle_customer_id?: string
          paddle_subscription_id?: string
          payment_provider?: string
          payoneer_customer_id?: string | null
          payoneer_customer_token?: string | null
          payoneer_subscription_id?: string | null
          price_id?: string
          product_id?: string
          status?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      success_students: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name_ar: string
          name_en: string
          photo_url: string
          position: number
          role_ar: string
          role_en: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name_ar: string
          name_en: string
          photo_url: string
          position?: number
          role_ar: string
          role_en: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name_ar?: string
          name_en?: string
          photo_url?: string
          position?: number
          role_ar?: string
          role_en?: string
          updated_at?: string
        }
        Relationships: []
      }
      support_handoff_requests: {
        Row: {
          assigned_at: string | null
          assigned_by: string | null
          assigned_channel: string | null
          assigned_to: string | null
          assignment_note: string | null
          business_type: string | null
          contacted_at: string | null
          created_at: string
          email: string | null
          id: string
          lang: string | null
          market: string | null
          message: string | null
          messenger: string | null
          name: string | null
          notes: string | null
          phone: string | null
          preferred_channel: string | null
          source: string | null
          status: Database["public"]["Enums"]["support_handoff_status"]
          updated_at: string
          whatsapp: string | null
        }
        Insert: {
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_channel?: string | null
          assigned_to?: string | null
          assignment_note?: string | null
          business_type?: string | null
          contacted_at?: string | null
          created_at?: string
          email?: string | null
          id?: string
          lang?: string | null
          market?: string | null
          message?: string | null
          messenger?: string | null
          name?: string | null
          notes?: string | null
          phone?: string | null
          preferred_channel?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["support_handoff_status"]
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_channel?: string | null
          assigned_to?: string | null
          assignment_note?: string | null
          business_type?: string | null
          contacted_at?: string | null
          created_at?: string
          email?: string | null
          id?: string
          lang?: string | null
          market?: string | null
          message?: string | null
          messenger?: string | null
          name?: string | null
          notes?: string | null
          phone?: string | null
          preferred_channel?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["support_handoff_status"]
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          assigned_to: string | null
          completed_at: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          position: number
          priority: Database["public"]["Enums"]["task_priority"]
          project_id: string
          status: Database["public"]["Enums"]["task_status"]
          team_id: string | null
          title: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          position?: number
          priority?: Database["public"]["Enums"]["task_priority"]
          project_id: string
          status?: Database["public"]["Enums"]["task_status"]
          team_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          position?: number
          priority?: Database["public"]["Enums"]["task_priority"]
          project_id?: string
          status?: Database["public"]["Enums"]["task_status"]
          team_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_member_audit_log: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          id: string
          performed_by: string | null
          performed_by_email: string | null
          target_email: string | null
          target_user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          id?: string
          performed_by?: string | null
          performed_by_email?: string | null
          target_email?: string | null
          target_user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          id?: string
          performed_by?: string | null
          performed_by_email?: string | null
          target_email?: string | null
          target_user_id?: string | null
        }
        Relationships: []
      }
      team_member_profiles: {
        Row: {
          active: boolean
          created_at: string
          full_name: string | null
          gmail: string
          id: string
          notes: string | null
          phone: string | null
          updated_at: string
          user_id: string
          whatsapp: string | null
        }
        Insert: {
          active?: boolean
          created_at?: string
          full_name?: string | null
          gmail: string
          id?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
          user_id: string
          whatsapp?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          full_name?: string | null
          gmail?: string
          id?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      team_member_wallets: {
        Row: {
          account_number_encrypted: string
          bank_name: string | null
          created_at: string
          holder_name: string | null
          id: string
          instapay_link: string | null
          is_primary: boolean
          label: string | null
          last_four: string | null
          swift_code: string | null
          updated_at: string
          user_id: string
          wallet_type: Database["public"]["Enums"]["wallet_type"]
        }
        Insert: {
          account_number_encrypted: string
          bank_name?: string | null
          created_at?: string
          holder_name?: string | null
          id?: string
          instapay_link?: string | null
          is_primary?: boolean
          label?: string | null
          last_four?: string | null
          swift_code?: string | null
          updated_at?: string
          user_id: string
          wallet_type: Database["public"]["Enums"]["wallet_type"]
        }
        Update: {
          account_number_encrypted?: string
          bank_name?: string | null
          created_at?: string
          holder_name?: string | null
          id?: string
          instapay_link?: string | null
          is_primary?: boolean
          label?: string | null
          last_four?: string | null
          swift_code?: string | null
          updated_at?: string
          user_id?: string
          wallet_type?: Database["public"]["Enums"]["wallet_type"]
        }
        Relationships: []
      }
      team_members: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          is_lead: boolean
          team_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          id?: string
          is_lead?: boolean
          team_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          is_lead?: boolean
          team_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          team_type: Database["public"]["Enums"]["team_type"]
        }
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          team_type: Database["public"]["Enums"]["team_type"]
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          team_type?: Database["public"]["Enums"]["team_type"]
        }
        Relationships: []
      }
      tracking_integrations: {
        Row: {
          config: Json
          created_at: string
          id: string
          is_enabled: boolean
          name: string
          notes: string | null
          placement: Database["public"]["Enums"]["tracking_script_placement"]
          position: number
          type: Database["public"]["Enums"]["tracking_integration_type"]
          updated_at: string
        }
        Insert: {
          config?: Json
          created_at?: string
          id?: string
          is_enabled?: boolean
          name: string
          notes?: string | null
          placement?: Database["public"]["Enums"]["tracking_script_placement"]
          position?: number
          type: Database["public"]["Enums"]["tracking_integration_type"]
          updated_at?: string
        }
        Update: {
          config?: Json
          created_at?: string
          id?: string
          is_enabled?: boolean
          name?: string
          notes?: string | null
          placement?: Database["public"]["Enums"]["tracking_script_placement"]
          position?: number
          type?: Database["public"]["Enums"]["tracking_integration_type"]
          updated_at?: string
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
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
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
      wallet_transactions: {
        Row: {
          course_id: string | null
          created_at: string
          currency: string
          description: string | null
          enrollment_id: string | null
          gross_amount_cents: number
          id: string
          instructor_amount_cents: number
          instructor_id: string
          metadata: Json
          payout_id: string | null
          platform_flat_fee_cents: number
          platform_share_cents: number
          share_percent_snapshot: number | null
          status: Database["public"]["Enums"]["wallet_tx_status"]
          tx_type: Database["public"]["Enums"]["wallet_tx_type"]
          updated_at: string
        }
        Insert: {
          course_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          enrollment_id?: string | null
          gross_amount_cents?: number
          id?: string
          instructor_amount_cents?: number
          instructor_id: string
          metadata?: Json
          payout_id?: string | null
          platform_flat_fee_cents?: number
          platform_share_cents?: number
          share_percent_snapshot?: number | null
          status?: Database["public"]["Enums"]["wallet_tx_status"]
          tx_type: Database["public"]["Enums"]["wallet_tx_type"]
          updated_at?: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          enrollment_id?: string | null
          gross_amount_cents?: number
          id?: string
          instructor_amount_cents?: number
          instructor_id?: string
          metadata?: Json
          payout_id?: string | null
          platform_flat_fee_cents?: number
          platform_share_cents?: number
          share_percent_snapshot?: number | null
          status?: Database["public"]["Enums"]["wallet_tx_status"]
          tx_type?: Database["public"]["Enums"]["wallet_tx_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wallet_transactions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "course_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wallet_transactions_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "instructors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wallet_transactions_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "instructors_public"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_alerts: {
        Row: {
          alert_type: Database["public"]["Enums"]["workflow_alert_type"]
          created_at: string
          id: string
          message: string
          project_id: string | null
          resolved: boolean
          resolved_at: string | null
          severity: Database["public"]["Enums"]["workflow_alert_severity"]
          task_id: string | null
          updated_at: string
        }
        Insert: {
          alert_type: Database["public"]["Enums"]["workflow_alert_type"]
          created_at?: string
          id?: string
          message: string
          project_id?: string | null
          resolved?: boolean
          resolved_at?: string | null
          severity?: Database["public"]["Enums"]["workflow_alert_severity"]
          task_id?: string | null
          updated_at?: string
        }
        Update: {
          alert_type?: Database["public"]["Enums"]["workflow_alert_type"]
          created_at?: string
          id?: string
          message?: string
          project_id?: string | null
          resolved?: boolean
          resolved_at?: string | null
          severity?: Database["public"]["Enums"]["workflow_alert_severity"]
          task_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_alerts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_alerts_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      app_settings_public: {
        Row: {
          contact_email: string | null
          facebook_page_url: string | null
          id: string | null
          instagram_page_url: string | null
          linkedin_page_url: string | null
          messenger_url: string | null
          notify_on_new_lead: boolean | null
          renewal_reminder_days: number[] | null
          social_share_message: string | null
          telegram_url: string | null
          whatsapp_community_url: string | null
          whatsapp_number: string | null
          youtube_url: string | null
        }
        Insert: {
          contact_email?: string | null
          facebook_page_url?: string | null
          id?: string | null
          instagram_page_url?: string | null
          linkedin_page_url?: string | null
          messenger_url?: string | null
          notify_on_new_lead?: boolean | null
          renewal_reminder_days?: number[] | null
          social_share_message?: string | null
          telegram_url?: string | null
          whatsapp_community_url?: string | null
          whatsapp_number?: string | null
          youtube_url?: string | null
        }
        Update: {
          contact_email?: string | null
          facebook_page_url?: string | null
          id?: string | null
          instagram_page_url?: string | null
          linkedin_page_url?: string | null
          messenger_url?: string | null
          notify_on_new_lead?: boolean | null
          renewal_reminder_days?: number[] | null
          social_share_message?: string | null
          telegram_url?: string | null
          whatsapp_community_url?: string | null
          whatsapp_number?: string | null
          youtube_url?: string | null
        }
        Relationships: []
      }
      course_lessons_public: {
        Row: {
          course_id: string | null
          created_at: string | null
          description_ar: string | null
          description_en: string | null
          duration_seconds: number | null
          id: string | null
          is_free_preview: boolean | null
          is_published: boolean | null
          position: number | null
          resources_urls: Json | null
          thumbnail_url: string | null
          title_ar: string | null
          title_en: string | null
          updated_at: string | null
        }
        Insert: {
          course_id?: string | null
          created_at?: string | null
          description_ar?: string | null
          description_en?: string | null
          duration_seconds?: number | null
          id?: string | null
          is_free_preview?: boolean | null
          is_published?: boolean | null
          position?: number | null
          resources_urls?: Json | null
          thumbnail_url?: string | null
          title_ar?: string | null
          title_en?: string | null
          updated_at?: string | null
        }
        Update: {
          course_id?: string | null
          created_at?: string | null
          description_ar?: string | null
          description_en?: string | null
          duration_seconds?: number | null
          id?: string | null
          is_free_preview?: boolean | null
          is_published?: boolean | null
          position?: number | null
          resources_urls?: Json | null
          thumbnail_url?: string | null
          title_ar?: string | null
          title_en?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_reviews_public: {
        Row: {
          comment: string | null
          course_id: string | null
          created_at: string | null
          id: string | null
          is_featured: boolean | null
          rating: number | null
          source: Database["public"]["Enums"]["review_source"] | null
          source_url: string | null
          status: Database["public"]["Enums"]["review_status"] | null
          student_avatar_url: string | null
          student_name: string | null
        }
        Insert: {
          comment?: string | null
          course_id?: string | null
          created_at?: string | null
          id?: string | null
          is_featured?: boolean | null
          rating?: number | null
          source?: Database["public"]["Enums"]["review_source"] | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["review_status"] | null
          student_avatar_url?: string | null
          student_name?: string | null
        }
        Update: {
          comment?: string | null
          course_id?: string | null
          created_at?: string | null
          id?: string | null
          is_featured?: boolean | null
          rating?: number | null
          source?: Database["public"]["Enums"]["review_source"] | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["review_status"] | null
          student_avatar_url?: string | null
          student_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_reviews_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_tutors_public: {
        Row: {
          active: boolean | null
          avatar_url: string | null
          bio_ar: string | null
          bio_en: string | null
          created_at: string | null
          full_name: string | null
          id: string | null
          position: number | null
          title_ar: string | null
          title_en: string | null
        }
        Insert: {
          active?: boolean | null
          avatar_url?: string | null
          bio_ar?: string | null
          bio_en?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string | null
          position?: number | null
          title_ar?: string | null
          title_en?: string | null
        }
        Update: {
          active?: boolean | null
          avatar_url?: string | null
          bio_ar?: string | null
          bio_en?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string | null
          position?: number | null
          title_ar?: string | null
          title_en?: string | null
        }
        Relationships: []
      }
      instructors_public: {
        Row: {
          active: boolean | null
          avatar_url: string | null
          bio_ar: string | null
          bio_en: string | null
          default_platform_share_percent: number | null
          full_name: string | null
          id: string | null
          user_id: string | null
        }
        Insert: {
          active?: boolean | null
          avatar_url?: string | null
          bio_ar?: string | null
          bio_en?: string | null
          default_platform_share_percent?: number | null
          full_name?: string | null
          id?: string | null
          user_id?: string | null
        }
        Update: {
          active?: boolean | null
          avatar_url?: string | null
          bio_ar?: string | null
          bio_en?: string | null
          default_platform_share_percent?: number | null
          full_name?: string | null
          id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      tracking_integrations_public: {
        Row: {
          config: Json | null
          id: string | null
          name: string | null
          placement:
            | Database["public"]["Enums"]["tracking_script_placement"]
            | null
          position: number | null
          type: Database["public"]["Enums"]["tracking_integration_type"] | null
        }
        Insert: {
          config?: Json | null
          id?: string | null
          name?: string | null
          placement?:
            | Database["public"]["Enums"]["tracking_script_placement"]
            | null
          position?: number | null
          type?: Database["public"]["Enums"]["tracking_integration_type"] | null
        }
        Update: {
          config?: Json | null
          id?: string | null
          name?: string | null
          placement?:
            | Database["public"]["Enums"]["tracking_script_placement"]
            | null
          position?: number | null
          type?: Database["public"]["Enums"]["tracking_integration_type"] | null
        }
        Relationships: []
      }
    }
    Functions: {
      _get_handover_encryption_key: { Args: never; Returns: string }
      _get_payoneer_encryption_key: { Args: never; Returns: string }
      _get_wallet_encryption_key: { Args: never; Returns: string }
      admin_cancel_subscription: {
        Args: { _order_id: string; _reason?: string }
        Returns: Json
      }
      admin_change_subscription_plan: {
        Args: { _new_plan_id: string; _note?: string; _order_id: string }
        Returns: Json
      }
      admin_extend_subscription: {
        Args: { _days: number; _note?: string; _order_id: string }
        Returns: Json
      }
      admin_generate_monthly_payouts: {
        Args: { _period_month: string }
        Returns: Json
      }
      admin_list_team_members: {
        Args: never
        Returns: {
          active: boolean
          created_at: string
          email: string
          full_name: string
          gmail: string
          phone: string
          roles: Database["public"]["Enums"]["app_role"][]
          user_id: string
          wallet_count: number
          whatsapp: string
        }[]
      }
      admin_monthly_finance_summary: {
        Args: { _period_month: string }
        Returns: Json
      }
      admin_reactivate_subscription: {
        Args: { _order_id: string }
        Returns: Json
      }
      admin_reveal_payoneer_secret: {
        Args: { _account_id: string; _field: string }
        Returns: string
      }
      admin_revenue_analytics: { Args: never; Returns: Json }
      admin_set_user_role: {
        Args: {
          _grant: boolean
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
      admin_upsert_handover_credential: {
        Args: {
          _handover_id: string
          _id: string
          _label: string
          _notes: string
          _position: number
          _secret: string
          _url: string
          _username: string
        }
        Returns: string
      }
      admin_upsert_payoneer_account: {
        Args: {
          _api_base_url: string
          _currency: string
          _display_name: string
          _environment: string
          _id: string
          _is_active: boolean
          _is_default: boolean
          _live_api_key: string
          _merchant_id: string
          _notes: string
          _sandbox_api_key: string
          _webhook_secret: string
        }
        Returns: string
      }
      alert_overdue_tasks: { Args: never; Returns: undefined }
      can_access_handover: { Args: { _handover_id: string }; Returns: boolean }
      cleanup_old_login_attempts: { Args: never; Returns: undefined }
      current_instructor_id: { Args: never; Returns: string }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      distribute_enrollment_revenue: {
        Args: { _enrollment_id: string }
        Returns: string
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      generate_invoice_number: { Args: never; Returns: string }
      get_active_subscription: {
        Args: { _user_id: string }
        Returns: {
          certificates_enabled: boolean
          expires_at: string
          max_devices: number
          plan_id: string
          plan_tier: Database["public"]["Enums"]["subscription_plan_tier"]
          subscription_id: string
        }[]
      }
      get_wallet_account_number: {
        Args: { _wallet_id: string }
        Returns: string
      }
      has_active_learning_subscription: {
        Args: { _user_id: string }
        Returns: boolean
      }
      has_active_subscription: {
        Args: { check_env?: string; user_uuid: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_any_team_member: { Args: { _user_id: string }; Returns: boolean }
      is_instructor_owner: {
        Args: { _instructor_id: string }
        Returns: boolean
      }
      is_team_member: {
        Args: { _team_id: string; _user_id: string }
        Returns: boolean
      }
      log_handover_action: {
        Args: {
          _action: Database["public"]["Enums"]["handover_audit_action"]
          _handover_id: string
          _metadata: Json
          _target_id: string
          _target_label: string
        }
        Returns: undefined
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      process_subscription_renewals: { Args: never; Returns: Json }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      refresh_course_live_seats: {
        Args: { _course_id: string }
        Returns: undefined
      }
      refresh_course_stats: { Args: { _course_id: string }; Returns: undefined }
      reveal_handover_credential: {
        Args: { _credential_id: string }
        Returns: string
      }
      scan_workflow_issues: { Args: never; Returns: Json }
      upsert_team_wallet:
        | {
            Args: {
              _account_number: string
              _bank_name?: string
              _holder_name?: string
              _is_primary?: boolean
              _label?: string
              _swift_code?: string
              _user_id: string
              _wallet_id: string
              _wallet_type: Database["public"]["Enums"]["wallet_type"]
            }
            Returns: string
          }
        | {
            Args: {
              _account_number: string
              _bank_name?: string
              _holder_name?: string
              _instapay_link?: string
              _is_primary?: boolean
              _label?: string
              _swift_code?: string
              _user_id: string
              _wallet_id: string
              _wallet_type: Database["public"]["Enums"]["wallet_type"]
            }
            Returns: string
          }
      user_can_access_course: {
        Args: { _course_id: string; _user_id: string }
        Returns: boolean
      }
      user_team_ids: {
        Args: { _user_id: string }
        Returns: {
          team_id: string
        }[]
      }
      validate_coupon: {
        Args: {
          _code: string
          _market_id: string
          _monthly_cents: number
          _plan_id: string
          _setup_cents: number
          _user_id?: string
        }
        Returns: Json
      }
      verify_certificate: {
        Args: { _code: string }
        Returns: {
          certificate_number: string
          course_title_ar: string
          course_title_en: string
          issued_at: string
          student_first_name: string
        }[]
      }
    }
    Enums: {
      ad_campaign_status: "draft" | "active" | "paused" | "ended"
      ad_platform:
        | "facebook"
        | "instagram"
        | "meta"
        | "tiktok"
        | "google"
        | "youtube"
        | "snapchat"
        | "twitter"
        | "linkedin"
        | "other"
      app_role: "admin" | "client" | "team_member" | "instructor"
      chat_message_status: "sent" | "blocked" | "masked"
      chat_sender_role: "student" | "instructor" | "admin" | "system"
      chat_session_status: "active" | "closed" | "suspended"
      client_review_kind:
        | "preview_approval"
        | "preview_revision_request"
        | "final_review"
      contribution_status: "pending" | "paid" | "waived"
      contribution_type: "subscription" | "voluntary"
      coupon_applies_to: "setup" | "monthly" | "both"
      coupon_type: "percentage" | "fixed"
      course_level: "beginner" | "intermediate" | "advanced" | "all_levels"
      course_partnership_type: "normal" | "partner" | "private"
      course_status: "draft" | "published" | "archived"
      deliverable_kind:
        | "link"
        | "file"
        | "credentials"
        | "documentation"
        | "training"
        | "other"
      enrollment_mode: "recorded" | "live"
      enrollment_status:
        | "pending_payment"
        | "active"
        | "completed"
        | "cancelled"
        | "refunded"
      funnel_status: "draft" | "active" | "archived"
      funnel_step_type: "landing" | "offer" | "checkout" | "thank_you"
      handover_audit_action:
        | "view_handover"
        | "reveal_credential"
        | "download_file"
        | "open_link"
        | "complete_step"
        | "uncomplete_step"
        | "support_request"
      handover_link_kind:
        | "live_url"
        | "admin_panel"
        | "app_download"
        | "staging"
        | "repo"
        | "other"
      handover_support_kind: "support" | "problem" | "training"
      handover_support_status: "open" | "in_progress" | "resolved" | "closed"
      invoice_status: "draft" | "issued" | "paid" | "void"
      lead_status: "new" | "contacted" | "converted" | "lost"
      learning_category:
        | "design"
        | "development"
        | "marketing"
        | "business"
        | "soft_skills"
        | "other"
      learning_resource_type:
        | "course"
        | "video"
        | "article"
        | "book"
        | "podcast"
        | "other"
      lesson_access_result:
        | "granted"
        | "denied_no_subscription"
        | "denied_expired"
        | "denied_device_limit"
        | "denied_not_enrolled"
        | "denied_plan_restriction"
      notification_type:
        | "new_lead"
        | "new_payment"
        | "system"
        | "client_message"
      payment_status: "pending" | "succeeded" | "failed" | "refunded"
      payout_status:
        | "pending"
        | "paid"
        | "requested"
        | "approved"
        | "processing"
        | "rejected"
        | "cancelled"
      project_kind: "website" | "web_app" | "mobile_app" | "other"
      project_status:
        | "awaiting_deposit"
        | "pending_assignment"
        | "in_progress"
        | "in_review"
        | "awaiting_final_payment"
        | "delivered"
        | "cancelled"
      proof_payment_method:
        | "instapay"
        | "vodafone_cash"
        | "bank_transfer"
        | "wise"
        | "paypal"
        | "payoneer"
        | "fawry"
        | "other"
      proof_review_status: "pending" | "approved" | "rejected"
      proof_type: "deposit" | "final" | "other" | "course_enrollment"
      review_source:
        | "platform"
        | "facebook"
        | "instagram"
        | "google"
        | "youtube"
        | "whatsapp"
        | "other"
      review_status: "pending" | "approved" | "rejected"
      social_share_platform:
        | "facebook"
        | "instagram"
        | "twitter"
        | "linkedin"
        | "tiktok"
        | "other"
      social_share_status: "pending" | "verified" | "rejected"
      student_subscription_status:
        | "pending_payment"
        | "active"
        | "expired"
        | "cancelled"
        | "paused"
      subscription_billing: "monthly" | "yearly"
      subscription_order_status:
        | "pending_payment"
        | "awaiting_review"
        | "active"
        | "cancelled"
        | "expired"
      subscription_plan_tier: "basic" | "pro" | "vip"
      support_handoff_status: "pending" | "contacted" | "in_progress" | "closed"
      task_priority: "low" | "medium" | "high" | "urgent"
      task_status: "todo" | "in_progress" | "in_review" | "done" | "blocked"
      team_type:
        | "design"
        | "development"
        | "marketing"
        | "content"
        | "web"
        | "systems"
      tracking_integration_type:
        | "facebook_pixel"
        | "google_analytics"
        | "google_tag_manager"
        | "tiktok_pixel"
        | "snapchat_pixel"
        | "linkedin_insight"
        | "custom_script"
      tracking_script_placement: "head" | "body_end"
      wallet_tx_status: "pending" | "available" | "paid" | "reversed"
      wallet_tx_type:
        | "earning"
        | "payout"
        | "adjustment"
        | "refund"
        | "hold"
        | "release"
      wallet_type:
        | "instapay"
        | "vodafone_cash"
        | "etisalat_cash"
        | "orange_cash"
        | "we_cash"
        | "bank_account"
        | "wire_transfer"
        | "card"
      workflow_alert_severity: "info" | "warning" | "critical"
      workflow_alert_type:
        | "stuck_in_stage"
        | "overdue_project"
        | "overdue_task"
        | "unassigned_task"
        | "no_team_assigned"
        | "payment_pending_long"
        | "no_tasks_created"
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
      ad_campaign_status: ["draft", "active", "paused", "ended"],
      ad_platform: [
        "facebook",
        "instagram",
        "meta",
        "tiktok",
        "google",
        "youtube",
        "snapchat",
        "twitter",
        "linkedin",
        "other",
      ],
      app_role: ["admin", "client", "team_member", "instructor"],
      chat_message_status: ["sent", "blocked", "masked"],
      chat_sender_role: ["student", "instructor", "admin", "system"],
      chat_session_status: ["active", "closed", "suspended"],
      client_review_kind: [
        "preview_approval",
        "preview_revision_request",
        "final_review",
      ],
      contribution_status: ["pending", "paid", "waived"],
      contribution_type: ["subscription", "voluntary"],
      coupon_applies_to: ["setup", "monthly", "both"],
      coupon_type: ["percentage", "fixed"],
      course_level: ["beginner", "intermediate", "advanced", "all_levels"],
      course_partnership_type: ["normal", "partner", "private"],
      course_status: ["draft", "published", "archived"],
      deliverable_kind: [
        "link",
        "file",
        "credentials",
        "documentation",
        "training",
        "other",
      ],
      enrollment_mode: ["recorded", "live"],
      enrollment_status: [
        "pending_payment",
        "active",
        "completed",
        "cancelled",
        "refunded",
      ],
      funnel_status: ["draft", "active", "archived"],
      funnel_step_type: ["landing", "offer", "checkout", "thank_you"],
      handover_audit_action: [
        "view_handover",
        "reveal_credential",
        "download_file",
        "open_link",
        "complete_step",
        "uncomplete_step",
        "support_request",
      ],
      handover_link_kind: [
        "live_url",
        "admin_panel",
        "app_download",
        "staging",
        "repo",
        "other",
      ],
      handover_support_kind: ["support", "problem", "training"],
      handover_support_status: ["open", "in_progress", "resolved", "closed"],
      invoice_status: ["draft", "issued", "paid", "void"],
      lead_status: ["new", "contacted", "converted", "lost"],
      learning_category: [
        "design",
        "development",
        "marketing",
        "business",
        "soft_skills",
        "other",
      ],
      learning_resource_type: [
        "course",
        "video",
        "article",
        "book",
        "podcast",
        "other",
      ],
      lesson_access_result: [
        "granted",
        "denied_no_subscription",
        "denied_expired",
        "denied_device_limit",
        "denied_not_enrolled",
        "denied_plan_restriction",
      ],
      notification_type: [
        "new_lead",
        "new_payment",
        "system",
        "client_message",
      ],
      payment_status: ["pending", "succeeded", "failed", "refunded"],
      payout_status: [
        "pending",
        "paid",
        "requested",
        "approved",
        "processing",
        "rejected",
        "cancelled",
      ],
      project_kind: ["website", "web_app", "mobile_app", "other"],
      project_status: [
        "awaiting_deposit",
        "pending_assignment",
        "in_progress",
        "in_review",
        "awaiting_final_payment",
        "delivered",
        "cancelled",
      ],
      proof_payment_method: [
        "instapay",
        "vodafone_cash",
        "bank_transfer",
        "wise",
        "paypal",
        "payoneer",
        "fawry",
        "other",
      ],
      proof_review_status: ["pending", "approved", "rejected"],
      proof_type: ["deposit", "final", "other", "course_enrollment"],
      review_source: [
        "platform",
        "facebook",
        "instagram",
        "google",
        "youtube",
        "whatsapp",
        "other",
      ],
      review_status: ["pending", "approved", "rejected"],
      social_share_platform: [
        "facebook",
        "instagram",
        "twitter",
        "linkedin",
        "tiktok",
        "other",
      ],
      social_share_status: ["pending", "verified", "rejected"],
      student_subscription_status: [
        "pending_payment",
        "active",
        "expired",
        "cancelled",
        "paused",
      ],
      subscription_billing: ["monthly", "yearly"],
      subscription_order_status: [
        "pending_payment",
        "awaiting_review",
        "active",
        "cancelled",
        "expired",
      ],
      subscription_plan_tier: ["basic", "pro", "vip"],
      support_handoff_status: ["pending", "contacted", "in_progress", "closed"],
      task_priority: ["low", "medium", "high", "urgent"],
      task_status: ["todo", "in_progress", "in_review", "done", "blocked"],
      team_type: [
        "design",
        "development",
        "marketing",
        "content",
        "web",
        "systems",
      ],
      tracking_integration_type: [
        "facebook_pixel",
        "google_analytics",
        "google_tag_manager",
        "tiktok_pixel",
        "snapchat_pixel",
        "linkedin_insight",
        "custom_script",
      ],
      tracking_script_placement: ["head", "body_end"],
      wallet_tx_status: ["pending", "available", "paid", "reversed"],
      wallet_tx_type: [
        "earning",
        "payout",
        "adjustment",
        "refund",
        "hold",
        "release",
      ],
      wallet_type: [
        "instapay",
        "vodafone_cash",
        "etisalat_cash",
        "orange_cash",
        "we_cash",
        "bank_account",
        "wire_transfer",
        "card",
      ],
      workflow_alert_severity: ["info", "warning", "critical"],
      workflow_alert_type: [
        "stuck_in_stage",
        "overdue_project",
        "overdue_task",
        "unassigned_task",
        "no_team_assigned",
        "payment_pending_long",
        "no_tasks_created",
      ],
    },
  },
} as const
