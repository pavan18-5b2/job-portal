
import './config/instrument.js'

import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'

import connectDB from './config/db.js'
import connectCloudinary from './config/cloudinary.js'

import * as Sentry from '@sentry/node'
import { clerkMiddleware } from '@clerk/express'

import { clerkWebhooks } from './controllers/webhooks.js'
import companyRoutes from './routes/CompanyRoutes.js'
import jobRoutes from './routes/jobRoutes.js'
import userRoutes from './routes/userRoutes.js'

// ====================================
// 1. ENVIRONMENT VARIABLES
// ====================================

// Load the local .env when it exists.
// On Vercel, variables come from Project Settings.

const envPath = fileURLToPath(
    new URL('./.env', import.meta.url)
)

dotenv.config({
    path: envPath
})

const app = express()

// ====================================
// 2. MIDDLEWARE
// ====================================

app.use(cors())

app.use(clerkMiddleware())

app.use(express.json())

// ====================================
// 3. HEALTH CHECK
// ====================================

app.get('/api/health', (req, res) => {
    return res.status(200).json({
        success: true,
        message: 'Hirvexa Backend API Working'
    })
})

// ====================================
// 4. CLERK WEBHOOK
// ====================================

app.post('/webhooks', clerkWebhooks)

// ====================================
// 5. COMPANY ROUTES
// ====================================

app.use('/api/company', companyRoutes)

// ====================================
// 6. JOB ROUTES
// ====================================

app.use('/api/jobs', jobRoutes)

// ====================================
// 7. USER ROUTES
// ====================================

app.use('/api/user', userRoutes)

// ====================================
// 8. SENTRY ERROR HANDLER
// ====================================

Sentry.setupExpressErrorHandler(app)

// ====================================
// 9. GENERAL ERROR HANDLER
// ====================================

app.use((err, req, res, next) => {
    console.error(
        'Server Error:',
        err.message
    )

    return res.status(err.status || 500).json({
        success: false,
        message: 'Server request failed'
    })
})

// ====================================
// 10. INITIALIZE DATABASE & CLOUDINARY
// ====================================

try {
    await connectDB()
    console.log('MongoDB initialized')

    await connectCloudinary()
    console.log('Cloudinary initialized')

} catch (error) {
    console.error(
        'Backend initialization failed:',
        error.message
    )

    throw error
}

// ====================================
// 11. START ONLY FOR LOCAL DEVELOPMENT
// ====================================

if (!process.env.VERCEL) {
    const PORT = process.env.PORT || 5000

    app.listen(PORT, () => {
        console.log(
            `Server is running on port ${PORT}`
        )
    })
}

// ====================================
// 12. EXPORT FOR VERCEL
// ====================================

export default app
