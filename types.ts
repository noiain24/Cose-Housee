
export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image: string; // Base64 or URL
  isPopular?: boolean;
  isAvailable?: boolean; // New field for toggling menu availability
  options?: MenuOption[];
}

export interface MenuOption {
  id: string;
  name: string;
  price: number;
}

export interface CartItem extends MenuItem {
  cartId: string;
  quantity: number;
  selectedOptions: MenuOption[];
  originalPrice: number; // Store original price to track markup logic if needed
}

export type OrderStatus = 'pending' | 'cooking' | 'ready' | 'completed' | 'cancelled';

export interface Order {
  id: string;
  items: CartItem[];
  totalPrice: number;
  status: OrderStatus;
  customerLocation?: { lat: number; lng: number };
  shippingAddress?: string; // Manual address input
  customerPhone?: string;   // Customer phone
  deliveryFee: number;
  paymentMethod: 'cash' | 'transfer';
  slipImage?: string; // Base64
  createdAt: number;
  customerName: string;
  
  // CRM Fields
  referralCode?: string;     // Code used for discount/affiliate
  customerId?: string;       // Link to member
  discountAmount?: number;   // Amount deducted from total
}

export interface StoreSettings {
  name: string;
  baseDeliveryFee: number;
  feePerKm: number;
  freeDeliveryDistance: number; // km
  roundTripFee: boolean;
  webhookUrl: string;
  isOpen: boolean;
  notificationSound?: string; // Base64 audio string
  logo?: string; // Base64 logo image
  
  // New Fields requested
  storeLat?: number;
  storeLng?: number;
  qrCode?: string; // Base64 QR Image (Legacy/Static)
  promptPayNumber?: string; // New: For Dynamic QR Generation

  // Chatbot Customization
  chatBotName?: string;
  chatBotAvatar?: string;
  chatBotPersonality?: string;
}

export enum ImageSize {
  SIZE_1K = "1K",
  SIZE_2K = "2K",
  SIZE_4K = "4K"
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

// --- CRM Interfaces ---

export interface Affiliate {
  id: string;
  code: string;           // e.g. "AUNTIE01"
  name: string;           // e.g. "ป้าแจ่ม หอ A"
  commissionRate: number; // e.g. 0.05 (5%)
  totalEarnings: number;  // Accumulated money
  paidEarnings: number;   // Money already paid out
  markupPerItem?: number; // New: Markup price per item for this partner
}

export interface Customer {
  id: string;
  phone: string;
  name: string;
  totalSpending: number;  // Lifetime spending
  referralCode?: string;  // Their own unique code to share
  referredBy?: string;    // The code of the person who referred them
  referralCount?: number; // How many people they have referred
  markupPerItem?: number; // New: Markup price per item for this user/partner
}

export interface MonthlyReward {
  found: boolean;
  referral: number; // Column F: Referral Discount
  personal: number; // Column G: Personal Discount
  total: number;    // Column H: Net Total Discount (Used in Checkout)
  income?: number | null;  // Column J: Maid Income (null = User, Number = Maid)
}
