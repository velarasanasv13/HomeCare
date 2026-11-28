export type UserRole = 'CUSTOMER' | 'PROVIDER' | 'ADMIN';

export interface UserSummary {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  mobileNumber: string;
  profileImageUrl?: string;
  role: UserRole;
  providerVerificationStatus?: string;
}

export interface ServiceCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  iconName?: string;
  imageUrl?: string;
}

export interface HomeServiceItem {
  id: number;
  category: ServiceCategory;
  name: string;
  description: string;
  imageUrl?: string;
  basePrice: number;
  minPrice: number;
  maxPrice: number;
  estimatedDurationMinutes: number;
  inclusions?: string;
  additionalChargesInfo?: string;
  emergencyEligible: boolean;
  averageRating: number;
  totalReviews: number;
}

export interface ProviderCard {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  mobileNumber: string;
  specialization: string;
  bio?: string;
  experienceYears: number;
  serviceArea?: string;
  verificationStatus: string;
  averageRating: number;
  totalReviews: number;
  completedJobs: number;
  availableForEmergency: boolean;
  online: boolean;
  distanceKm?: number;
}

export interface AddressItem {
  id: number;
  label: string;
  streetAddress: string;
  landmark?: string;
  city: string;
  state: string;
  postalCode: string;
  latitude?: number;
  longitude?: number;
  defaultAddress: boolean;
}

export interface BookingItem {
  id: number;
  bookingCode: string;
  status: string;
  appointmentDate: string;
  timeSlot: string;
  problemDescription?: string;
  emergency: boolean;
  estimatedPrice: number;
  additionalCharges: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  serviceId: number;
  serviceName: string;
  categoryName: string;
  customerId: number;
  customerName: string;
  customerMobile: string;
  providerId?: number;
  providerName: string;
  providerMobile?: string;
  addressSummary: string;
  addressLat?: number;
  addressLng?: number;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: string;
  referenceId?: number;
  read: boolean;
  createdAt: string;
}
