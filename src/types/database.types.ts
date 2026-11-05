export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "customer" | "admin" | "restaurant_partner";
export type AddressLabel = "Home" | "Work" | "Other";
export type OrderStatus =
  | "placed"
  | "confirmed"
  | "preparing"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";
export type PaymentMethod = "upi" | "card" | "net_banking" | "cod" | "wallet";
export type PaymentStatus = "pending" | "processing" | "completed" | "failed" | "refund_pending" | "refunded";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          email: string;
          phone: string | null;
          avatar_url: string | null;
          role: UserRole;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          email: string;
          phone?: string | null;
          avatar_url?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          email?: string;
          phone?: string | null;
          avatar_url?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
      };
      addresses: {
        Row: {
          id: string;
          user_id: string;
          label: AddressLabel;
          recipient_name: string;
          recipient_phone: string;
          street_address: string;
          landmark: string | null;
          city: string;
          state: string;
          postal_code: string;
          is_default: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          label?: AddressLabel;
          recipient_name: string;
          recipient_phone: string;
          street_address: string;
          landmark?: string | null;
          city: string;
          state?: string;
          postal_code: string;
          is_default?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          label?: AddressLabel;
          recipient_name?: string;
          recipient_phone?: string;
          street_address?: string;
          landmark?: string | null;
          city?: string;
          state?: string;
          postal_code?: string;
          is_default?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      categories: {
        Row: {
          id: string;
          name: string;
          emoji: string;
          image_url: string;
          color: string;
          display_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          emoji: string;
          image_url: string;
          color?: string;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          emoji?: string;
          image_url?: string;
          color?: string;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      restaurants: {
        Row: {
          id: string;
          name: string;
          slug: string;
          cuisine: string;
          rating: number;
          review_count: number;
          delivery_time_display: string;
          delivery_fee: number;
          price_indicator: string;
          image_url: string;
          tags: string[];
          offer: string | null;
          is_new: boolean;
          is_trending: boolean;
          is_active: boolean;
          primary_category_id: string | null;
          owner_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          slug: string;
          cuisine: string;
          rating?: number;
          review_count?: number;
          delivery_time_display?: string;
          delivery_fee?: number;
          price_indicator?: string;
          image_url: string;
          tags?: string[];
          offer?: string | null;
          is_new?: boolean;
          is_trending?: boolean;
          is_active?: boolean;
          primary_category_id?: string | null;
          owner_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          cuisine?: string;
          rating?: number;
          review_count?: number;
          delivery_time_display?: string;
          delivery_fee?: number;
          price_indicator?: string;
          image_url?: string;
          tags?: string[];
          offer?: string | null;
          is_new?: boolean;
          is_trending?: boolean;
          is_active?: boolean;
          primary_category_id?: string | null;
          owner_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      menu_items: {
        Row: {
          id: string;
          restaurant_id: string;
          category_id: string;
          name: string;
          description: string;
          price: number;
          rating: number;
          review_count: number;
          image_url: string;
          is_veg: boolean;
          is_bestseller: boolean;
          is_spicy: boolean;
          is_available: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          restaurant_id: string;
          category_id: string;
          name: string;
          description: string;
          price: number;
          rating?: number;
          review_count?: number;
          image_url: string;
          is_veg?: boolean;
          is_bestseller?: boolean;
          is_spicy?: boolean;
          is_available?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          restaurant_id?: string;
          category_id?: string;
          name?: string;
          description?: string;
          price?: number;
          rating?: number;
          review_count?: number;
          image_url?: string;
          is_veg?: boolean;
          is_bestseller?: boolean;
          is_spicy?: boolean;
          is_available?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      carts: {
        Row: {
          id: string;
          user_id: string;
          restaurant_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          restaurant_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          restaurant_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      cart_items: {
        Row: {
          id: string;
          cart_id: string;
          menu_item_id: string;
          quantity: number;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          cart_id: string;
          menu_item_id: string;
          quantity?: number;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          cart_id?: string;
          menu_item_id?: string;
          quantity?: number;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          user_id: string;
          restaurant_id: string;
          delivery_address_id: string | null;
          delivery_address_snapshot: Json;
          status: OrderStatus;
          subtotal: number;
          delivery_fee: number;
          discount_amount: number;
          promo_code: string | null;
          tax_amount: number;
          total_amount: number;
          special_instructions: string | null;
          estimated_delivery_time: string | null;
          delivered_at: string | null;
          cancelled_at: string | null;
          cancellation_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_number: string;
          user_id: string;
          restaurant_id: string;
          delivery_address_id?: string | null;
          delivery_address_snapshot: Json;
          status?: OrderStatus;
          subtotal: number;
          delivery_fee?: number;
          discount_amount?: number;
          promo_code?: string | null;
          tax_amount?: number;
          total_amount: number;
          special_instructions?: string | null;
          estimated_delivery_time?: string | null;
          delivered_at?: string | null;
          cancelled_at?: string | null;
          cancellation_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_number?: string;
          user_id?: string;
          restaurant_id?: string;
          delivery_address_id?: string | null;
          delivery_address_snapshot?: Json;
          status?: OrderStatus;
          subtotal?: number;
          delivery_fee?: number;
          discount_amount?: number;
          promo_code?: string | null;
          tax_amount?: number;
          total_amount?: number;
          special_instructions?: string | null;
          estimated_delivery_time?: string | null;
          delivered_at?: string | null;
          cancelled_at?: string | null;
          cancellation_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          menu_item_id: string | null;
          name: string;
          price: number;
          quantity: number;
          total_price: number;
          is_veg: boolean;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          menu_item_id?: string | null;
          name: string;
          price: number;
          quantity: number;
          total_price: number;
          is_veg?: boolean;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          menu_item_id?: string | null;
          name?: string;
          price?: number;
          quantity?: number;
          total_price?: number;
          is_veg?: boolean;
          notes?: string | null;
          created_at?: string;
        };
      };
      payments: {
        Row: {
          id: string;
          order_id: string;
          user_id: string;
          payment_method: PaymentMethod;
          provider: string;
          transaction_id: string | null;
          refund_transaction_id: string | null;
          amount: number;
          currency: string;
          status: PaymentStatus;
          attempt_number: number;
          error_message: string | null;
          metadata: Json;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          user_id: string;
          payment_method: PaymentMethod;
          provider?: string;
          transaction_id?: string | null;
          refund_transaction_id?: string | null;
          amount: number;
          currency?: string;
          status?: PaymentStatus;
          attempt_number?: number;
          error_message?: string | null;
          metadata?: Json;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          user_id?: string;
          payment_method?: PaymentMethod;
          provider?: string;
          transaction_id?: string | null;
          refund_transaction_id?: string | null;
          amount?: number;
          currency?: string;
          status?: PaymentStatus;
          attempt_number?: number;
          error_message?: string | null;
          metadata?: Json;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      developer_owners: {
        Row: {
          user_id: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          created_at?: string;
        };
      };
      admin_access_requests: {
        Row: {
          id: string;
          user_id: string;
          full_name: string;
          email: string;
          reason: string | null;
          status: "pending" | "approved" | "rejected";
          created_at: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          rejection_reason: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          full_name: string;
          email: string;
          reason?: string | null;
          status?: "pending" | "approved" | "rejected";
          created_at?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          rejection_reason?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          full_name?: string;
          email?: string;
          reason?: string | null;
          status?: "pending" | "approved" | "rejected";
          created_at?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          rejection_reason?: string | null;
        };
      };
      restaurant_reviews: {
        Row: {
          id: string;
          user_id: string;
          restaurant_id: string;
          order_id: string;
          rating: number;
          review_text: string | null;
          customer_name: string | null;
          customer_avatar_url: string | null;
          is_hidden: boolean;
          moderation_reason: string | null;
          moderated_by: string | null;
          moderated_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          restaurant_id: string;
          order_id: string;
          rating: number;
          review_text?: string | null;
          customer_name?: string | null;
          customer_avatar_url?: string | null;
          is_hidden?: boolean;
          moderation_reason?: string | null;
          moderated_by?: string | null;
          moderated_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          restaurant_id?: string;
          order_id?: string;
          rating?: number;
          review_text?: string | null;
          customer_name?: string | null;
          customer_avatar_url?: string | null;
          is_hidden?: boolean;
          moderation_reason?: string | null;
          moderated_by?: string | null;
          moderated_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      menu_item_reviews: {
        Row: {
          id: string;
          user_id: string;
          order_id: string;
          menu_item_id: string;
          rating: number;
          review_text: string | null;
          customer_name: string | null;
          customer_avatar_url: string | null;
          is_hidden: boolean;
          moderation_reason: string | null;
          moderated_by: string | null;
          moderated_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          order_id: string;
          menu_item_id: string;
          rating: number;
          review_text?: string | null;
          customer_name?: string | null;
          customer_avatar_url?: string | null;
          is_hidden?: boolean;
          moderation_reason?: string | null;
          moderated_by?: string | null;
          moderated_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          order_id?: string;
          menu_item_id?: string;
          rating?: number;
          review_text?: string | null;
          customer_name?: string | null;
          customer_avatar_url?: string | null;
          is_hidden?: boolean;
          moderation_reason?: string | null;
          moderated_by?: string | null;
          moderated_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Functions: {
      submit_restaurant_review: {
        Args: {
          p_order_id: string;
          p_rating: number;
          p_review_text?: string | null;
        };
        Returns: Json;
      };
      delete_restaurant_review: {
        Args: {
          p_review_id: string;
        };
        Returns: Json;
      };
      submit_menu_item_review: {
        Args: {
          p_order_id: string;
          p_menu_item_id: string;
          p_rating: number;
          p_review_text?: string | null;
        };
        Returns: Json;
      };
      delete_menu_item_review: {
        Args: {
          p_review_id: string;
        };
        Returns: Json;
      };
      moderate_review: {
        Args: {
          p_review_type: string;
          p_review_id: string;
          p_is_hidden: boolean;
          p_moderation_reason?: string | null;
        };
        Returns: Json;
      };
      is_developer_owner: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      approve_admin_access_request: {
        Args: {
          p_request_id: string;
        };
        Returns: Json;
      };
      reject_admin_access_request: {
        Args: {
          p_request_id: string;
          p_rejection_reason?: string | null;
        };
        Returns: Json;
      };
      revoke_admin_access: {
        Args: {
          p_target_user_id: string;
          p_reason?: string | null;
        };
        Returns: Json;
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_restaurant_owner: {
        Args: {
          p_restaurant_id: string;
        };
        Returns: boolean;
      };
      create_order_checkout: {
        Args: {
          p_delivery_address_id: string;
          p_special_instructions?: string | null;
          p_promo_code?: string | null;
          p_payment_method?: string;
        };
        Returns: Json;
      };
      update_partner_order_status: {
        Args: {
          p_order_id: string;
          p_next_status: string;
        };
        Returns: Json;
      };
      retry_order_payment: {
        Args: {
          p_order_id: string;
          p_payment_method?: string;
          p_provider?: string;
        };
        Returns: Json;
      };
      complete_order_payment: {
        Args: {
          p_payment_id: string;
          p_transaction_id: string;
          p_provider: string;
          p_verified_amount: number;
          p_verified_currency: string;
          p_metadata?: Json;
        };
        Returns: Json;
      };
      cancel_order: {
        Args: {
          p_order_id: string;
          p_reason?: string;
        };
        Returns: Json;
      };
      confirm_order_refund: {
        Args: {
          p_payment_id: string;
          p_refund_transaction_id: string;
          p_refunded_amount: number;
          p_metadata?: Json;
        };
        Returns: Json;
      };
    };
  };
}
