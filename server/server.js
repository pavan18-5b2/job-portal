
import './config/instrument.js'

import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'

import connectDB from './config/db.js'
import connectCloudinary from './config/cloudinary.js'

import * as Sentry from '@sentry/node'

import {
    clerkMiddleware,
    clerkClient,
    getAuth
} from '@clerk/express'

import { clerkWebhooks } from './controllers/webhooks.js'
import companyRoutes from './routes/CompanyRoutes.js'
import jobRoutes from './routes/jobRoutes.js'
import userRoutes from './routes/userRoutes.js'

// ====================================
// 1. LOAD ENVIRONMENT VARIABLES
// ====================================

const envPath = fileURLToPath(
    new URL('./.env', import.meta.url)
)

const envResult = dotenv.config({
    path: envPath
})

if (envResult.error) {
    throw new Error('Could not load server/.env')
}

// Check environment variables
console.log('Environment Configuration:', {
    mongoDB: Boolean(process.env.MONGODB_URI),
    cloudinary: Boolean(process.env.CLOUDINARY_CLOUD_NAME),
    clerkPublishableKey:
        Boolean(process.env.CLERK_PUBLISHABLE_KEY),
    clerkSecretKey:
        Boolean(process.env.CLERK_SECRET_KEY)
})

// ====================================
// 2. INITIALIZE EXPRESS
// ====================================

const app = express()

// ====================================
// 3. CONNECT DATABASE & CLOUDINARY
// ====================================

try {
    await connectDB()
    console.log('MongoDB initialized')

    await connectCloudinary()
    console.log('Cloudinary initialized')

} catch (error) {
    console.error(
        'Initialization failed:',
        error.message
    )

    process.exit(1)
}

// ====================================
// 4. MIDDLEWARE
// ====================================

// Register Clerk middleware only once
app.use(
    clerkMiddleware({
        debug: true
    })
)

app.use(cors())
app.use(express.json())

// ====================================
// 5. TEST API
// ====================================

app.get('/', (req, res) => {
    res.status(200).send('API Working')
})

// ====================================
// 6. SENTRY TEST ROUTE
// ====================================

app.get('/debug-sentry', (req, res) => {
    throw new Error('My first Sentry error!')
})

// ====================================
// 7. CLERK WEBHOOK
// ====================================

app.post('/webhooks', clerkWebhooks)

// ====================================
// 8. COMPANY ROUTES
// ====================================

app.use('/api/company', companyRoutes)

// ====================================
// 9. JOB ROUTES
// ====================================

app.use('/api/jobs', jobRoutes)

// ====================================
// 10. CLERK AUTHENTICATION DIAGNOSTIC
// ====================================

// Temporary diagnostic: remove after debugging

app.use('/api/user', async (req, res, next) => {

    try {
        // Authentication from Clerk middleware
        const auth = getAuth(req)

        const authorization =
            req.get('authorization') || ''

        console.log('CLERK MIDDLEWARE:', {
            authenticated: auth.isAuthenticated,
            hasUserId: Boolean(auth.userId),
            hasBearerToken:
                authorization.startsWith('Bearer ')
        })

        // Build an absolute URL for Clerk verification
        const url = new URL(
            req.originalUrl,
            `${req.protocol}://${req.get('host')}`
        )

        // Preserve original request headers
        const headers = new Headers()

        for (
            const [key, value]
            of Object.entries(req.headers)
        ) {
            if (typeof value === 'string') {
                headers.set(key, value)
            } else if (Array.isArray(value)) {
                headers.set(key, value.join(', '))
            }
        }

        // Verify the Clerk session independently
        const result =
            await clerkClient.authenticateRequest(
                new Request(url.href, {
                    headers
                }),
                {
                    secretKey:
                        process.env.CLERK_SECRET_KEY,
                    publishableKey:
                        process.env.CLERK_PUBLISHABLE_KEY
                }
            )

        // Print safe diagnostic details only
        console.log('CLERK VERIFICATION:', {
            authenticated: result.isAuthenticated,
            status: result.status,
            reason: result.reason,
            message: result.message,
            jwtFormat:
                authorization.startsWith('Bearer ') &&
                authorization.slice(7).split('.').length === 3
        })

    } catch (error) {
        console.error(
            'CLERK VERIFICATION ERROR:',
            error.message
        )
    }

    next()

}, userRoutes)

// ====================================
// 11. SENTRY ERROR HANDLER
// ====================================

Sentry.setupExpressErrorHandler(app)

// ====================================
// 12. GENERAL ERROR HANDLER
// ====================================

app.use((err, req, res, next) => {

    console.error(
        'Server error:',
        err.message
    )

    res.status(err.status || 500).json({
        success: false,
        message: 'Server request failed'
    })
})

// ====================================
// 13. START SERVER
// ====================================

const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
    console.log(
        `Server is running on port ${PORT}`
    )
})
