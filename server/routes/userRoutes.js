
import express from 'express'

import {
    getUserData,
    applyForJob,
    getUserJobApplications,
    updateUserResume
} from '../controllers/userController.js'

import resumeUpload from '../config/resumeUpload.js'
import { analyzeResume } from '../controllers/atsController.js'
import {
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead
} from '../controllers/notificationController.js'

const router = express.Router()

// Get candidate details
router.get('/user', getUserData)

// Apply for job
router.post('/apply', applyForJob)

// Get applied jobs
router.get('/applications', getUserJobApplications)

// Upload PDF resume
router.post(
    '/update-resume',
    resumeUpload.single('resume'),
    updateUserResume
)

// ATS Resume Score Analyzer
router.get('/analyze-resume', analyzeResume)


// ====================================
// SMART NOTIFICATIONS
// ====================================

// View notifications
router.get('/notifications', getNotifications)

// Mark all notifications as read
router.patch(
    '/notifications/read-all',
    markAllNotificationsRead
)

// Mark one notification as read
router.patch(
    '/notifications/:id/read',
    markNotificationRead
)


export default router
