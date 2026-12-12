
import Job from '../models/Job.js'
import User from '../models/User.js'
import JobApplication from '../models/JobApplications.js'
import Notification from '../models/Notification.js'

import { v2 as cloudinary } from 'cloudinary'
import { isValidObjectId } from 'mongoose'
import { getAuth, clerkClient } from '@clerk/express'

// ====================================
// HELPER: GET OR CREATE CLERK USER
// ====================================

const getOrCreateUser = async (userId) => {

    let user = await User.findById(userId)

    if (user) return user

    const clerkUser = await clerkClient.users.getUser(userId)

    const email =
        clerkUser.emailAddresses.find(
            item => item.id === clerkUser.primaryEmailAddressId
        )?.emailAddress ||
        clerkUser.emailAddresses[0]?.emailAddress

    if (!email) {
        throw new Error('Clerk user has no email address')
    }

    const name =
        [clerkUser.firstName, clerkUser.lastName]
            .filter(Boolean)
            .join(' ') ||
        clerkUser.username ||
        email

    user = await User.findOneAndUpdate(
        { _id: userId },
        {
            $setOnInsert: {
                _id: userId,
                name,
                email,
                image: clerkUser.imageUrl || ''
            }
        },
        {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true
        }
    )

    return user
}

// ====================================
// 1. GET USER DATA
// ====================================

export const getUserData = async (req, res) => {

    try {
        const { userId, isAuthenticated } = getAuth(req)

        if (!isAuthenticated || !userId) {
            return res.status(401).json({
                success: false,
                message: 'User authentication required'
            })
        }

        const user = await getOrCreateUser(userId)

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found in database'
            })
        }

        return res.status(200).json({
            success: true,
            user
        })

    } catch (error) {

        console.error('Get User Error:', error.message)

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch user data'
        })
    }
}

// ====================================
// 2. APPLY FOR JOB
// ====================================

export const applyForJob = async (req, res) => {

    try {
        const { userId, isAuthenticated } = getAuth(req)

        if (!isAuthenticated || !userId) {
            return res.status(401).json({
                success: false,
                message: 'User authentication required'
            })
        }

        const { jobId } = req.body || {}

        // Validate Job ID
        if (!jobId || !isValidObjectId(jobId)) {
            return res.status(400).json({
                success: false,
                message: 'Valid Job ID is required'
            })
        }

        // Check previous application
        const existingApplication =
            await JobApplication.findOne({
                jobId,
                userId
            })

        if (existingApplication) {
            return res.status(409).json({
                success: false,
                message: 'Already Applied'
            })
        }

        // Find job
        const jobData = await Job.findById(jobId)

        if (!jobData) {
            return res.status(404).json({
                success: false,
                message: 'Job Not Found'
            })
        }

        if (!jobData.visible) {
            return res.status(400).json({
                success: false,
                message: 'This job is not accepting applications'
            })
        }

        // ====================================
        // SAVE JOB APPLICATION
        // ====================================

        const application = await JobApplication.create({
            companyId: jobData.companyId,
            userId,
            jobId,
            status: 'Pending',
            date: Date.now()
        })

        // ====================================
        // CREATE SMART NOTIFICATION (NEW)
        // ====================================

        try {
            await Notification.create({
                userId,
                type: 'application',
                title: 'Application Submitted',
                message: `You successfully applied for ${jobData.title}.`,
                link: '/applications',
                isRead: false
            })

            console.log(
                'Application notification created successfully'
            )

        } catch (notificationError) {

            console.error(
                'Notification creation error:',
                notificationError.message
            )
        }

        // ====================================
        // RETURN SUCCESS
        // ====================================

        return res.status(201).json({
            success: true,
            message: 'Applied Successfully',
            application
        })

    } catch (error) {

        console.error(
            'Apply Job Error:',
            error.message
        )

        const isDuplicate = error.code === 11000

        return res.status(
            isDuplicate ? 409 : 500
        ).json({
            success: false,
            message: isDuplicate
                ? 'Already Applied'
                : 'Failed to apply for job'
        })
    }
}

// ====================================
// 3. GET USER JOB APPLICATIONS
// ====================================

export const getUserJobApplications = async (req, res) => {

    try {
        const { userId, isAuthenticated } = getAuth(req)

        if (!isAuthenticated || !userId) {
            return res.status(401).json({
                success: false,
                message: 'User authentication required'
            })
        }

        const applications =
            await JobApplication.find({ userId })
                .populate(
                    'companyId',
                    'name email image'
                )
                .populate(
                    'jobId',
                    'title description location category level salary'
                )
                .sort({ date: -1 })
                .exec()

        return res.status(200).json({
            success: true,
            applications
        })

    } catch (error) {

        console.error(
            'Get User Applications Error:',
            error.message
        )

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch applications'
        })
    }
}

// ====================================
// 4. UPDATE USER RESUME
// ====================================

export const updateUserResume = async (req, res) => {

    try {
        const { userId, isAuthenticated } = getAuth(req)

        if (!isAuthenticated || !userId) {
            return res.status(401).json({
                success: false,
                message: 'User authentication required'
            })
        }

        const resumeFile = req.file

        if (!resumeFile) {
            return res.status(400).json({
                success: false,
                message: 'Please upload a resume'
            })
        }

        const userData = await getOrCreateUser(userId)

        if (!userData) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            })
        }

        // Upload PDF resume to Cloudinary
        const resumeUpload = await cloudinary.uploader.upload(
            resumeFile.path,
            {
                resource_type: 'auto'
            }
        )

        // Save resume URL only once
        userData.resume = resumeUpload.secure_url

        await userData.save()

        return res.status(200).json({
            success: true,
            message: 'Resume Updated',
            user: userData
        })

    } catch (error) {

        console.error(
            'Update Resume Error:',
            error.message
        )

        return res.status(500).json({
            success: false,
            message: 'Failed to update resume'
        })
    }
}
