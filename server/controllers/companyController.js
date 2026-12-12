
import Company from '../models/Company.js'
import Job from '../models/Job.js'
import JobApplication from '../models/JobApplications.js'
import User from '../models/User.js'
import Notification from '../models/Notification.js'

import bcrypt from 'bcrypt'
import { v2 as cloudinary } from 'cloudinary'
import generateToken from '../utils/generateToken.js'
import fs from 'node:fs/promises'

// ====================================
// 1. REGISTER COMPANY
// ====================================

export const registerCompany = async (req, res) => {
    const { name, email, password } = req.body || {}
    const imageFile = req.file

    let stage = 'validation'

    try {
        if (
            typeof name !== 'string' ||
            !name.trim() ||
            typeof email !== 'string' ||
            !email.trim() ||
            typeof password !== 'string' ||
            !password ||
            !imageFile?.path
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please provide all required fields'
            })
        }

        const normalizedEmail = email.trim().toLowerCase()

        stage = 'database'

        const companyExists = await Company.findOne({
            email: normalizedEmail
        })

        if (companyExists) {
            return res.status(400).json({
                success: false,
                message: 'Company already exists'
            })
        }

        const hashedPassword = await bcrypt.hash(password, 10)

        stage = 'cloudinary'

        const imageUpload = await cloudinary.uploader.upload(
            imageFile.path,
            {
                resource_type: 'image',
                folder: 'company_logos'
            }
        )

        stage = 'database'

        const company = await Company.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            image: imageUpload.secure_url
        })

        const token = generateToken(company._id)

        return res.status(201).json({
            success: true,
            message: 'Company registered successfully',
            company: {
                id: company._id,
                name: company.name,
                email: company.email,
                image: company.image
            },
            token
        })

    } catch (error) {
        console.error('Registration error:', error.message)

        return res.status(
            stage === 'cloudinary' ? 502 : 500
        ).json({
            success: false,
            message: stage === 'cloudinary'
                ? 'Cloudinary upload failed'
                : 'Company registration failed'
        })

    } finally {
        if (imageFile?.path) {
            await fs.unlink(imageFile.path).catch(error => {
                console.error(
                    'File cleanup error:',
                    error.message
                )
            })
        }
    }
}

// ====================================
// 2. COMPANY LOGIN
// ====================================

export const companyLogin = async (req, res) => {
    try {
        const { email, password } = req.body || {}

        if (
            typeof email !== 'string' ||
            !email.trim() ||
            typeof password !== 'string' ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required'
            })
        }

        if (Company.db.readyState !== 1) {
            return res.status(503).json({
                success: false,
                message: 'Database connection unavailable'
            })
        }

        const company = await Company.findOne({
            email: email.trim().toLowerCase()
        }).select('+password')

        if (!company || typeof company.password !== 'string') {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            })
        }

        const isMatch = await bcrypt.compare(
            password,
            company.password
        )

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            })
        }

        const token = generateToken(company._id)

        return res.status(200).json({
            success: true,
            message: 'Login successful',
            company: {
                id: company._id,
                name: company.name,
                email: company.email,
                image: company.image
            },
            token
        })

    } catch (error) {
        console.error('Company login error:', error.message)

        return res.status(500).json({
            success: false,
            message: 'Company login failed'
        })
    }
}

// ====================================
// 3. GET COMPANY DATA
// ====================================

export const getCompanyData = async (req, res) => {
    try {
        const companyId = req.company?._id

        if (!companyId) {
            return res.status(401).json({
                success: false,
                message: 'Company authentication required'
            })
        }

        const company = await Company.findById(
            companyId
        ).select('-password')

        if (!company) {
            return res.status(404).json({
                success: false,
                message: 'Company not found'
            })
        }

        return res.status(200).json({
            success: true,
            company
        })

    } catch (error) {
        console.error('Get company error:', error.message)

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch company'
        })
    }
}

// ====================================
// 4. POST JOB
// ====================================

export const postJob = async (req, res) => {
    try {
        const {
            title,
            description,
            location,
            salary,
            category,
            level
        } = req.body || {}

        const companyId = req.company?._id

        if (!companyId) {
            return res.status(401).json({
                success: false,
                message: 'Company authentication required'
            })
        }

        if (
            !title ||
            !description ||
            !location ||
            salary === undefined ||
            salary === null ||
            String(salary).trim() === '' ||
            !category ||
            !level
        ) {
            return res.status(400).json({
                success: false,
                message: 'All job fields are required'
            })
        }

        const salaryNumber = Number(salary)

        if (
            !Number.isFinite(salaryNumber) ||
            salaryNumber < 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid salary'
            })
        }

        const job = await Job.create({
            title,
            description,
            location,
            category,
            level,
            salary: salaryNumber,
            date: Date.now(),
            visible: true,
            companyId
        })

        return res.status(201).json({
            success: true,
            message: 'Job posted successfully',
            job
        })

    } catch (error) {
        console.error('Post job error:', error.message)

        return res.status(500).json({
            success: false,
            message: error.name === 'ValidationError'
                ? error.message
                : 'Failed to post job'
        })
    }
}

// ====================================
// 5. GET JOB APPLICATIONS
// ====================================

export const getJobApplications = async (req, res) => {
    try {
        const companyId = req.company?._id

        if (!companyId) {
            return res.status(401).json({
                success: false,
                message: 'Company authentication required'
            })
        }

        const applications = await JobApplication.find({
            companyId
        })
            .populate(
                'jobId',
                'title location category'
            )
            .sort({ date: -1 })
            .lean()

        // Get candidate Clerk user IDs
        const userIds = [
            ...new Set(
                applications
                    .map(application => application.userId)
                    .filter(Boolean)
            )
        ]

        // Fetch candidate information
        const users = await User.find({
            _id: { $in: userIds }
        })
            .select('name email image resume')
            .lean()

        const userMap = new Map(
            users.map(user => [
                String(user._id),
                user
            ])
        )

        // Combine applications with candidate details
        const applicationsWithUsers = applications.map(
            application => ({
                ...application,
                userData:
                    userMap.get(
                        String(application.userId)
                    ) || null
            })
        )

        return res.status(200).json({
            success: true,
            applications: applicationsWithUsers
        })

    } catch (error) {
        console.error(
            'Get applications error:',
            error.message
        )

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch applications'
        })
    }
}

// ====================================
// 6. CHANGE APPLICATION STATUS
// WITH SMART NOTIFICATIONS
// ====================================

export const changeJobApplicationStatus = async (req, res) => {
    try {
        const { id, status } = req.body || {}
        const companyId = req.company?._id

        if (!companyId) {
            return res.status(401).json({
                success: false,
                message: 'Company authentication required'
            })
        }

        const allowedStatuses = [
            'Pending',
            'Shortlisted',
            'Rejected'
        ]

        if (!id || !allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid application ID or status'
            })
        }

        // Find application belonging to this recruiter
        const application = await JobApplication.findOne({
            _id: id,
            companyId
        })

        if (!application) {
            return res.status(404).json({
                success: false,
                message: 'Application not found'
            })
        }

        // Avoid duplicate notification for same status
        if (application.status === status) {
            return res.status(200).json({
                success: true,
                message: 'Application already has this status',
                application
            })
        }

        // Update application status
        application.status = status
        await application.save()

        // ====================================
        // CREATE CANDIDATE NOTIFICATION
        // ====================================

        try {
            const job = await Job.findById(
                application.jobId
            ).select('title')

            const jobTitle = job?.title || 'this job'

            let notificationTitle = ''
            let notificationMessage = ''

            if (status === 'Shortlisted') {
                notificationTitle = 'Application Shortlisted'

                notificationMessage =
                    `Congratulations! Your application for ` +
                    `${jobTitle} has been shortlisted.`
            }

            else if (status === 'Rejected') {
                notificationTitle = 'Application Update'

                notificationMessage =
                    `Your application for ${jobTitle} ` +
                    `was not selected.`
            }

            else if (status === 'Pending') {
                notificationTitle = 'Application Under Review'

                notificationMessage =
                    `Your application for ${jobTitle} ` +
                    `is now under review.`
            }

            // Save notification for candidate
            if (notificationTitle && application.userId) {
                await Notification.create({
                    userId: application.userId,
                    type: 'application',
                    title: notificationTitle,
                    message: notificationMessage,
                    link: '/applications',
                    isRead: false
                })

                console.log(
                    'Candidate notification created:',
                    status
                )
            }

        } catch (notificationError) {
            // Status update remains successful even if
            // notification creation fails
            console.error(
                'Notification creation error:',
                notificationError.message
            )
        }

        return res.status(200).json({
            success: true,
            message: 'Application status updated successfully',
            application
        })

    } catch (error) {
        console.error(
            'Update application status error:',
            error.message
        )

        return res.status(
            error.name === 'CastError' ? 400 : 500
        ).json({
            success: false,
            message: error.name === 'CastError'
                ? 'Invalid application ID'
                : 'Failed to update application status'
        })
    }
}

// ====================================
// 7. CHANGE JOB VISIBILITY
// ====================================

export const changeJobVisibility = async (req, res) => {
    try {
        const { id } = req.body || {}
        const companyId = req.company?._id

        if (!companyId) {
            return res.status(401).json({
                success: false,
                message: 'Company authentication required'
            })
        }

        if (!id) {
            return res.status(400).json({
                success: false,
                message: 'Job ID is required'
            })
        }

        // Only find jobs belonging to this recruiter
        const job = await Job.findOne({
            _id: id,
            companyId
        })

        if (!job) {
            return res.status(404).json({
                success: false,
                message: 'Job not found or access denied'
            })
        }

        // Toggle visibility
        job.visible = !job.visible

        await job.save()

        return res.status(200).json({
            success: true,
            message: 'Job visibility updated successfully',
            job
        })

    } catch (error) {
        console.error(
            'Change job visibility error:',
            error.message
        )

        return res.status(
            error.name === 'CastError' ? 400 : 500
        ).json({
            success: false,
            message: error.name === 'CastError'
                ? 'Invalid job ID'
                : 'Failed to change job visibility'
        })
    }
}

// ====================================
// 8. GET COMPANY POSTED JOBS
// ====================================

export const getCompanyPostedJobs = async (req, res) => {
    try {
        const companyId = req.company?._id

        if (!companyId) {
            return res.status(401).json({
                success: false,
                message: 'Company authentication required'
            })
        }

        // Fetch jobs posted by recruiter
        const jobs = await Job.find({
            companyId
        })
            .sort({ date: -1 })
            .lean()

        // Count applications for each job
        const jobsData = await Promise.all(
            jobs.map(async (job) => {

                const applicants =
                    await JobApplication.countDocuments({
                        jobId: job._id,
                        companyId
                    })

                return {
                    ...job,
                    applicants
                }
            })
        )

        return res.status(200).json({
            success: true,
            jobsData
        })

    } catch (error) {
        console.error(
            'Get company jobs error:',
            error.message
        )

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch company jobs'
        })
    }
}
