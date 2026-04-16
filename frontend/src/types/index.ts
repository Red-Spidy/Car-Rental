export interface User {
  id: string | number;
  email: string;
  full_name: string;
  phone: string;
  role: 'renter' | 'owner' | 'admin';
  profile_picture_url: string | null;
  address: string;
  is_staff: boolean;
  created_at?: string;
  createdAt?: string;
}

export interface CarImage {
  id: string | number;
  image_url: string;
  caption: string;
  order: number;
  uploaded_at?: string;
}

export interface Car {
  id: string | number;
  make_model: string;
  car_type: string;
  location: string;
  price_per_day: number;
  is_available?: boolean;
  _is_available?: boolean;
  image_url: string | null;
  description: string;
  specs: {
    seats: number;
    transmission: string;
    fuel: string;
    mileage?: string;
    year?: number;
  };
  seats?: number;
  transmission?: string;
  fuel?: string;
  mileage?: string;
  year?: number;
  rating: number;
  total_bookings?: number;
  _total_bookings?: number;
  condition: string;
  approval_status: 'approved' | 'pending' | 'rejected';
  owner: string | number | null;
  owner_name: string;
  images: CarImage[];
  coordinates?: { lat: number; lng: number };
  created_at?: string;
  createdAt?: string;
}

export interface Booking {
  id: string | number;
  booking_id: string;
  car: string | number;
  car_detail?: Car;
  car_details?: Car;
  start_date: string;
  end_date: string;
  total_price: number;
  status: 'pending' | 'confirmed' | 'cancelled';
  num_days?: number;
  can_cancel?: boolean;
  renter_name?: string;
  renter_email?: string;
  created_at?: string;
  createdAt?: string;
}

export interface Payment {
  id: string | number;
  booking: string | number;
  amount: number;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  method: string;
  transaction_id: string;
  card_last_four?: string;
  created_at?: string;
  createdAt?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface AdminUser {
  id: string | number;
  email: string;
  full_name: string;
  phone: string;
  role: 'renter' | 'owner' | 'admin';
  profile_picture_url: string | null;
  address: string;
  is_active: boolean;
  is_staff: boolean;
  created_at?: string;
  createdAt?: string;
  total_bookings: number;
  total_cars: number;
}
