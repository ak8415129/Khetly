// =============================================================================
// @khetly/types — shared type definitions for web + api
// =============================================================================

// ─── Enums ────────────────────────────────────────────────────────────────────

export type UserRole = 'RENTER' | 'FARMER' | 'ADMIN'

export type VerificationStatus = 'PENDING' | 'IN_REVIEW' | 'VERIFIED' | 'REJECTED'

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH'

export type ListingStatus = 'DRAFT' | 'PENDING_REVIEW' | 'ACTIVE' | 'PAUSED' | 'ARCHIVED'

export type BookingStatus =
  | 'ENQUIRY'
  | 'CONFIRMED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'DISPUTED'

export type HarvestSeason = 'RABI' | 'KHARIF' | 'ZAID' | 'YEAR_ROUND'

export type LandType = 'IRRIGATED_CANAL' | 'IRRIGATED_BOREWELL' | 'RAINFED' | 'ORCHARD'

export type SoilType =
  | 'SANDY_LOAM'
  | 'CLAY_LOAM'
  | 'BLACK_COTTON'
  | 'RED_LATERITE'
  | 'ALLUVIAL'
  | 'UNKNOWN'

export type LogisticsOption = 'DOORSTEP_DELIVERY' | 'FARM_PICKUP' | 'MANDI_DROP' | 'COURIER'

export type AddonType =
  | 'FARM_VIDEO'
  | 'FARM_VISIT'
  | 'TREE_RENTAL'
  | 'HOMEMADE_PRODUCTS'
  | 'HARVEST_BOX'
  | 'HARVEST_PHOTOS'

export type PayoutStatus = 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED'

export type Language = 'en' | 'hi'

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string
  phone: string
  role: UserRole
  name: string
  isVerified: boolean
  avatarUrl?: string
  preferredLanguage: Language
  createdAt: string
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  expiresIn: number // seconds
}

export interface AuthResponse {
  user: AuthUser
  tokens: AuthTokens
  isNewUser: boolean
}

export interface OtpSendPayload {
  phone: string
  role?: UserRole
}

export interface OtpSendResponse {
  maskedPhone: string
  expiresInSeconds: number
  // DEV ONLY — never sent in prod
  devOtp?: string
}

export interface OtpVerifyPayload {
  phone: string
  otp: string
  role: UserRole
}

export interface RefreshTokenPayload {
  refreshToken: string
}

// ─── Location ─────────────────────────────────────────────────────────────────

export interface GeoPoint {
  lat: number
  lng: number
}

export interface Address {
  line1?: string
  village: string
  tehsil: string
  district: string
  state: string
  pincode: string
  geoPoint: GeoPoint
}

// ─── Farmer ───────────────────────────────────────────────────────────────────

export interface FarmerProfile {
  id: string
  userId: string
  name: string
  phone: string
  bio: string
  village: string
  tehsil: string
  district: string
  state: string
  experienceYears: number
  verificationStatus: VerificationStatus
  aadhaarVerified: boolean
  bankVerified: boolean
  rating: number
  reviewCount: number
  totalListings: number
  activeBookings: number
  avatarUrl?: string
  createdAt: string
  updatedAt: string
}

export interface FarmerOnboardingStep1 {
  name: string
  bio: string
  village: string
  tehsil: string
  district: string
  state: string
  pincode: string
  experienceYears: number
}

export interface FarmerOnboardingStep2 {
  aadhaarNumber: string
  khasraDocUrl?: string
}

export interface FarmerOnboardingStep3 {
  bankAccountNumber: string
  ifscCode: string
  accountHolderName: string
  upiId?: string
}

// ─── Listing ──────────────────────────────────────────────────────────────────

export interface CropDetails {
  primaryCrop: string
  seedVariety: string
  harvestSeason: HarvestSeason
  yieldMin: number
  yieldMax: number
  yieldUnit: string // 'quintal/acre' | 'ton/acre' | 'kg/tree'
  estimatedPriceMin: number
  estimatedPriceMax: number
  priceUnit: string // 'per quintal' | 'per kg'
  fertilizerPlan: string
  pesticidePlan: string
}

export interface TreeRentalDetails {
  treeType: string
  variety: string
  ageYears: number
  expectedKgPerSeason: number
  pricePerSeason: number
}

export interface LandListing {
  id: string
  farmerId: string
  farmer: Pick<
    FarmerProfile,
    'id' | 'name' | 'rating' | 'reviewCount' | 'verificationStatus' | 'avatarUrl'
  >
  title: string
  description: string
  landType: LandType
  soilType: SoilType
  plotSizeAcres: number
  address: Address
  distanceKm?: number // computed — not stored
  cropDetails: CropDetails
  treeRentals: TreeRentalDetails[]
  riskLevel: RiskLevel
  riskDescription: string
  logistics: LogisticsOption[]
  addons: AddonType[]
  pricePerMonth: number
  minRentalMonths: number
  status: ListingStatus
  photos: string[]
  videoUrl?: string
  viewCount: number
  bookingCount: number
  createdAt: string
  updatedAt: string
}

export interface CreateListingPayload {
  title: string
  description: string
  landType: LandType
  soilType: SoilType
  plotSizeAcres: number
  address: Omit<Address, 'geoPoint'> & { geoPoint?: GeoPoint }
  cropDetails: CropDetails
  treeRentals?: TreeRentalDetails[]
  riskLevel: RiskLevel
  riskDescription: string
  logistics: LogisticsOption[]
  addons: AddonType[]
  pricePerMonth: number
  minRentalMonths: number
}

export type UpdateListingPayload = Partial<CreateListingPayload> & {
  status?: Extract<ListingStatus, 'ACTIVE' | 'PAUSED'>
}

// ─── Booking ──────────────────────────────────────────────────────────────────

export interface Booking {
  id: string
  listingId: string
  listing: Pick<LandListing, 'id' | 'title' | 'address' | 'pricePerMonth' | 'photos'>
  renterId: string
  farmerId: string
  status: BookingStatus
  startDate: string
  endDate: string
  durationMonths: number
  totalAmount: number
  platformFeePercent: number
  platformFee: number
  farmerReceives: number
  selectedAddons: AddonType[]
  notes?: string
  payoutStatus: PayoutStatus
  createdAt: string
  updatedAt: string
}

export interface CreateBookingPayload {
  listingId: string
  startDate: string
  durationMonths: number
  selectedAddons: AddonType[]
  notes?: string
}

// ─── Reviews ──────────────────────────────────────────────────────────────────

export interface Review {
  id: string
  bookingId: string
  reviewerId: string
  reviewerName: string
  reviewerAvatarUrl?: string
  farmerId: string
  listingId: string
  rating: number // 1-5
  comment: string
  yieldAccuracy: number // 1-5
  farmerResponsiveness: number // 1-5
  valueForMoney: number // 1-5
  createdAt: string
}

export interface CreateReviewPayload {
  bookingId: string
  rating: number
  comment: string
  yieldAccuracy: number
  farmerResponsiveness: number
  valueForMoney: number
}

// ─── Search ───────────────────────────────────────────────────────────────────

export interface ListingSearchParams {
  lat?: number
  lng?: number
  radiusKm?: number
  crop?: string
  riskLevel?: RiskLevel
  landType?: LandType
  maxPricePerMonth?: number
  minPlotSizeAcres?: number
  maxPlotSizeAcres?: number
  harvestSeason?: HarvestSeason
  addons?: AddonType[]
  page?: number
  pageSize?: number
  sortBy?: 'distance' | 'price_asc' | 'price_desc' | 'rating' | 'newest'
  verifiedOnly?: boolean
}

// ─── AI Chat ──────────────────────────────────────────────────────────────────

export type AiPersona = 'farmer' | 'renter'

export interface AiMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
}

export interface AiChatPayload {
  message: string
  persona: AiPersona
  conversationId?: string
  context?: {
    listingId?: string
    farmerId?: string
    cropType?: string
    location?: string
  }
}

export interface AiChatResponse {
  message: AiMessage
  conversationId: string
  suggestedFollowUps?: string[]
}

// ─── Notifications ────────────────────────────────────────────────────────────

export type NotificationType =
  | 'BOOKING_ENQUIRY'
  | 'BOOKING_CONFIRMED'
  | 'BOOKING_CANCELLED'
  | 'REVIEW_RECEIVED'
  | 'PAYOUT_SENT'
  | 'LISTING_APPROVED'
  | 'LISTING_REJECTED'
  | 'OTP_SENT'

export interface Notification {
  id: string
  userId: string
  type: NotificationType
  title: string
  body: string
  data?: Record<string, string>
  readAt?: string
  createdAt: string
}

// ─── API wrappers ─────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  hasMore: boolean
}

export interface ApiSuccess<T = void> {
  success: true
  data: T
  message?: string
}

export interface ApiError {
  success: false
  error: string
  code: string
  statusCode: number
  details?: Record<string, string[]>
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError

// ─── Uploads ──────────────────────────────────────────────────────────────────

export interface UploadResponse {
  url: string
  key: string
  mimeType: string
  sizeBytes: number
}
