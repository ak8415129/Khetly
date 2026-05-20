import prisma from '@lib/prisma'
import { AppError } from '@middleware/error.middleware'

export async function getOrCreateFarmerProfile(userId: string) {
  let profile = await prisma.farmerProfile.findUnique({
    where: { userId },
    include: { user: { select: { name: true, phone: true, avatarUrl: true } } },
  })
  if (!profile) {
    profile = await prisma.farmerProfile.create({
      data: { userId },
      include: { user: { select: { name: true, phone: true, avatarUrl: true } } },
    })
  }
  return profile
}

export async function updateFarmerProfile(userId: string, data: Record<string, unknown>) {
  const profile = await prisma.farmerProfile.findUnique({ where: { userId } })
  if (!profile) throw new AppError('Farmer profile not found', 404, 'NOT_FOUND')

  // Update user name if provided
  if (data['name']) {
    await prisma.user.update({ where: { id: userId }, data: { name: data['name'] as string } })
  }

  const { name, ...profileData } = data
  return prisma.farmerProfile.update({
    where: { userId },
    data: profileData,
    include: { user: { select: { name: true, phone: true, avatarUrl: true } } },
  })
}

export async function getFarmerStats(userId: string) {
  const profile = await prisma.farmerProfile.findUnique({ where: { userId } })
  if (!profile) return { totalListings: 0, activeListings: 0, totalEarnings: 0, averageRating: 0, totalBookings: 0, pendingBookings: 0 }

  const [totalListings, activeListings, bookings] = await Promise.all([
    prisma.landListing.count({ where: { farmerId: profile.id } }),
    prisma.landListing.count({ where: { farmerId: profile.id, status: 'ACTIVE' } }),
    prisma.booking.findMany({ where: { farmerId: profile.id }, select: { farmerReceives: true, status: true } }),
  ])

  const totalEarnings = bookings.filter(b => b.status === 'COMPLETED').reduce((sum, b) => sum + b.farmerReceives, 0)
  const pendingBookings = bookings.filter(b => b.status === 'ENQUIRY').length

  return {
    totalListings, activeListings,
    totalEarnings, averageRating: profile.rating,
    totalBookings: bookings.length, pendingBookings,
  }
}

export async function getFarmerBookings(userId: string) {
  const profile = await prisma.farmerProfile.findUnique({ where: { userId } })
  if (!profile) return []

  return prisma.booking.findMany({
    where: { farmerId: profile.id },
    include: {
      listing: { select: { id: true, title: true, village: true, district: true, photos: true, pricePerMonth: true } },
      renter: { select: { id: true, name: true, phone: true, avatarUrl: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
}

export async function updateBookingStatus(bookingId: string, userId: string, status: string) {
  const profile = await prisma.farmerProfile.findUnique({ where: { userId } })
  if (!profile) throw new AppError('Farmer profile not found', 404, 'NOT_FOUND')

  const booking = await prisma.booking.findUnique({ where: { id: bookingId } })
  if (!booking) throw new AppError('Booking not found', 404, 'NOT_FOUND')
  if (booking.farmerId !== profile.id) throw new AppError('Forbidden', 403, 'FORBIDDEN')

  return prisma.booking.update({ where: { id: bookingId }, data: { status: status as never } })
}
