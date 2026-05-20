import prisma from '@lib/prisma'
import { AppError } from '@middleware/error.middleware'
import { haversineKm, calcPlatformFee } from '@khetly/utils'
import type { ListingStatus, RiskLevel, LandType, HarvestSeason } from '@khetly/types'

export interface SearchParams {
  lat?: number; lng?: number; radiusKm?: number
  crop?: string; riskLevel?: RiskLevel; landType?: LandType
  maxPricePerMonth?: number; minPlotSizeAcres?: number
  harvestSeason?: HarvestSeason; verifiedOnly?: boolean
  page?: number; pageSize?: number
  sortBy?: 'distance' | 'price_asc' | 'price_desc' | 'rating' | 'newest'
}

// ─── Search listings ──────────────────────────────────────────────────────────

export async function searchListings(params: SearchParams) {
  const {
    lat, lng, radiusKm = 25,
    crop, riskLevel, landType, maxPricePerMonth,
    minPlotSizeAcres, harvestSeason, verifiedOnly,
    page = 1, pageSize = 12, sortBy = 'distance',
  } = params

  const where: Record<string, unknown> = {
    status: 'ACTIVE',
    ...(crop && { primaryCrop: { contains: crop, mode: 'insensitive' } }),
    ...(riskLevel && { riskLevel }),
    ...(landType && { landType }),
    ...(maxPricePerMonth && { pricePerMonth: { lte: maxPricePerMonth } }),
    ...(minPlotSizeAcres && { plotSizeAcres: { gte: minPlotSizeAcres } }),
    ...(harvestSeason && { harvestSeason }),
    ...(verifiedOnly && { farmer: { verificationStatus: 'VERIFIED' } }),
  }

  const orderBy = sortBy === 'price_asc' ? { pricePerMonth: 'asc' as const }
    : sortBy === 'price_desc' ? { pricePerMonth: 'desc' as const }
    : sortBy === 'newest' ? { createdAt: 'desc' as const }
    : { createdAt: 'desc' as const } // distance sorting done in memory

  const [rows, total] = await Promise.all([
    prisma.landListing.findMany({
      where,
      orderBy,
      include: {
        farmer: {
          select: {
            id: true,
            verificationStatus: true,
            rating: true,
            reviewCount: true,
            user: { select: { name: true, avatarUrl: true } },
          },
        },
      },
    }),
    prisma.landListing.count({ where }),
  ])

  // Compute distance + sort if geo provided
  let results = rows.map((r) => ({
    ...r,
    farmer: {
      id: r.farmer.id,
      name: r.farmer.user.name,
      avatarUrl: r.farmer.user.avatarUrl ?? undefined,
      verificationStatus: r.farmer.verificationStatus,
      rating: r.farmer.rating,
      reviewCount: r.farmer.reviewCount,
    },
    address: {
      village: r.village, tehsil: r.tehsil, district: r.district,
      state: r.state, pincode: r.pincode,
      geoPoint: { lat: r.lat, lng: r.lng },
    },
    cropDetails: {
      primaryCrop: r.primaryCrop, seedVariety: r.seedVariety,
      harvestSeason: r.harvestSeason, yieldMin: r.yieldMin, yieldMax: r.yieldMax,
      yieldUnit: r.yieldUnit, estimatedPriceMin: r.priceMin, estimatedPriceMax: r.priceMax,
      priceUnit: r.priceUnit, fertilizerPlan: r.fertilizerPlan, pesticidePlan: r.pesticidePlan,
    },
    distanceKm: lat && lng ? haversineKm(lat, lng, r.lat, r.lng) : undefined,
    treeRentals: [],
  }))

  if (lat && lng && radiusKm) {
    results = results.filter((r) => r.distanceKm !== undefined && r.distanceKm <= radiusKm)
  }

  if (sortBy === 'distance' && lat && lng) {
    results.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999))
  }

  const start = (page - 1) * pageSize
  const paginated = results.slice(start, start + pageSize)

  return {
    data: paginated,
    total: results.length,
    page,
    pageSize,
    totalPages: Math.ceil(results.length / pageSize),
    hasMore: start + pageSize < results.length,
  }
}

// ─── Get by ID ────────────────────────────────────────────────────────────────

export async function getListingById(id: string) {
  const r = await prisma.landListing.findUnique({
    where: { id },
    include: {
      farmer: {
        select: {
          id: true, verificationStatus: true, rating: true, reviewCount: true,
          user: { select: { name: true, avatarUrl: true } },
        },
      },
    },
  })
  if (!r) throw new AppError('Listing not found', 404, 'NOT_FOUND')

  await prisma.landListing.update({ where: { id }, data: { viewCount: { increment: 1 } } })

  return {
    ...r,
    farmer: {
      id: r.farmer.id, name: r.farmer.user.name, avatarUrl: r.farmer.user.avatarUrl ?? undefined,
      verificationStatus: r.farmer.verificationStatus, rating: r.farmer.rating, reviewCount: r.farmer.reviewCount,
    },
    address: { village: r.village, tehsil: r.tehsil, district: r.district, state: r.state, pincode: r.pincode, geoPoint: { lat: r.lat, lng: r.lng } },
    cropDetails: { primaryCrop: r.primaryCrop, seedVariety: r.seedVariety, harvestSeason: r.harvestSeason, yieldMin: r.yieldMin, yieldMax: r.yieldMax, yieldUnit: r.yieldUnit, estimatedPriceMin: r.priceMin, estimatedPriceMax: r.priceMax, priceUnit: r.priceUnit, fertilizerPlan: r.fertilizerPlan, pesticidePlan: r.pesticidePlan },
    treeRentals: [],
  }
}

// ─── Create listing ───────────────────────────────────────────────────────────

export async function createListing(farmerId: string, data: Record<string, unknown>) {
  const { address, cropDetails, ...rest } = data as {
    address: { village: string; tehsil: string; district: string; state: string; pincode: string; geoPoint?: { lat: number; lng: number } }
    cropDetails: Record<string, unknown>
    [key: string]: unknown
  }

  return prisma.landListing.create({
    data: {
      farmerId,
      village: address.village, tehsil: address.tehsil, district: address.district,
      state: address.state, pincode: address.pincode,
      lat: address.geoPoint?.lat ?? 0, lng: address.geoPoint?.lng ?? 0,
      primaryCrop: cropDetails['primaryCrop'] as string,
      seedVariety: cropDetails['seedVariety'] as string,
      harvestSeason: cropDetails['harvestSeason'] as HarvestSeason,
      yieldMin: cropDetails['yieldMin'] as number,
      yieldMax: cropDetails['yieldMax'] as number,
      yieldUnit: (cropDetails['yieldUnit'] as string) ?? 'quintal/acre',
      priceMin: cropDetails['estimatedPriceMin'] as number,
      priceMax: cropDetails['estimatedPriceMax'] as number,
      priceUnit: (cropDetails['priceUnit'] as string) ?? 'per quintal',
      fertilizerPlan: (cropDetails['fertilizerPlan'] as string) ?? '',
      pesticidePlan: (cropDetails['pesticidePlan'] as string) ?? '',
      title: rest['title'] as string,
      description: (rest['description'] as string) ?? '',
      landType: rest['landType'] as LandType,
      plotSizeAcres: rest['plotSizeAcres'] as number,
      riskLevel: (rest['riskLevel'] as RiskLevel) ?? 'LOW',
      riskDescription: (rest['riskDescription'] as string) ?? '',
      logistics: (rest['logistics'] as string[]) ?? [],
      addons: (rest['addons'] as string[]) ?? [],
      pricePerMonth: rest['pricePerMonth'] as number,
      minRentalMonths: (rest['minRentalMonths'] as number) ?? 1,
      status: 'DRAFT',
    },
  })
}

// ─── Update listing ───────────────────────────────────────────────────────────

export async function updateListing(id: string, farmerId: string, data: Record<string, unknown>) {
  const existing = await prisma.landListing.findUnique({ where: { id } })
  if (!existing) throw new AppError('Listing not found', 404, 'NOT_FOUND')
  if (existing.farmerId !== farmerId) throw new AppError('Forbidden', 403, 'FORBIDDEN')
  return prisma.landListing.update({ where: { id }, data })
}

// ─── Delete listing ───────────────────────────────────────────────────────────

export async function deleteListing(id: string, farmerId: string) {
  const existing = await prisma.landListing.findUnique({ where: { id } })
  if (!existing) throw new AppError('Listing not found', 404, 'NOT_FOUND')
  if (existing.farmerId !== farmerId) throw new AppError('Forbidden', 403, 'FORBIDDEN')
  await prisma.landListing.update({ where: { id }, data: { status: 'ARCHIVED' } })
}

// ─── Farmer's own listings ────────────────────────────────────────────────────

export async function getFarmerListings(farmerId: string) {
  return prisma.landListing.findMany({
    where: { farmerId },
    orderBy: { createdAt: 'desc' },
  })
}
