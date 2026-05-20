import type { Request, Response, NextFunction } from 'express'
import * as svc from './farmer.service'

export async function getProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await svc.getOrCreateFarmerProfile(req.userId)
    res.json({ success: true, data })
  } catch (err) { next(err) }
}

export async function updateProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await svc.updateFarmerProfile(req.userId, req.body)
    res.json({ success: true, data })
  } catch (err) { next(err) }
}

export async function getStats(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await svc.getFarmerStats(req.userId)
    res.json({ success: true, data })
  } catch (err) { next(err) }
}

export async function getBookings(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await svc.getFarmerBookings(req.userId)
    res.json({ success: true, data })
  } catch (err) { next(err) }
}

export async function updateBookingStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await svc.updateBookingStatus(req.params['bookingId']!, req.userId, req.body.status)
    res.json({ success: true, data })
  } catch (err) { next(err) }
}
