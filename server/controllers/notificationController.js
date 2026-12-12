
import { getAuth } from '@clerk/express'
import { isValidObjectId } from 'mongoose'
import Notification from '../models/Notification.js'

// ====================================
// GET CANDIDATE NOTIFICATIONS
// ====================================

export const getNotifications = async (req, res) => {
    try {
        const { userId } = getAuth(req)

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'User authentication required'
            })
        }

        const notifications = await Notification.find({
            userId
        })
            .sort({ createdAt: -1 })
            .limit(30)
            .lean()

        const unreadCount = await Notification.countDocuments({
            userId,
            isRead: false
        })

        return res.json({
            success: true,
            notifications,
            unreadCount
        })

    } catch (error) {
        console.error('Get Notifications Error:', error.message)

        return res.status(500).json({
            success: false,
            message: 'Failed to load notifications'
        })
    }
}

// ====================================
// MARK ONE NOTIFICATION AS READ
// ====================================

export const markNotificationRead = async (req, res) => {
    try {
        const { userId } = getAuth(req)

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'User authentication required'
            })
        }

        const { id } = req.params

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid notification ID'
            })
        }

        const notification = await Notification.findOneAndUpdate(
            {
                _id: id,
                userId
            },
            {
                $set: { isRead: true }
            },
            {
                new: true
            }
        )

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found'
            })
        }

        return res.json({
            success: true,
            notification
        })

    } catch (error) {
        console.error('Mark Read Error:', error.message)

        return res.status(500).json({
            success: false,
            message: 'Failed to update notification'
        })
    }
}

// ====================================
// MARK ALL NOTIFICATIONS AS READ
// ====================================

export const markAllNotificationsRead = async (req, res) => {
    try {
        const { userId } = getAuth(req)

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'User authentication required'
            })
        }

        await Notification.updateMany(
            {
                userId,
                isRead: false
            },
            {
                $set: { isRead: true }
            }
        )

        return res.json({
            success: true,
            message: 'All notifications marked as read'
        })

    } catch (error) {
        console.error('Mark All Read Error:', error.message)

        return res.status(500).json({
            success: false,
            message: 'Failed to update notifications'
        })
    }
}
