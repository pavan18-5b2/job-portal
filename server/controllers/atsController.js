
import axios from 'axios'
import { getAuth } from '@clerk/express'

import User from '../models/User.js'
import { scoreResumeText } from '../services/atsScorer.js'

// ====================================
// 1. CONFIGURATION
// ====================================

const MAX_PDF_BYTES = 5 * 1024 * 1024

// ====================================
// 2. VALIDATE CLOUDINARY RESUME URL
// ====================================

const getSafeResumeUrl = (value) => {
    try {
        const url = new URL(value)

        const cloudName =
            process.env.CLOUDINARY_CLOUD_NAME

        if (!cloudName) {
            return null
        }

        if (
            url.protocol !== 'https:' ||
            url.hostname !== 'res.cloudinary.com' ||
            url.username ||
            url.password ||
            url.port
        ) {
            return null
        }

        if (
            !url.pathname.startsWith(
                `/${cloudName}/`
            )
        ) {
            return null
        }

        if (
            !/^\/[^/]+\/(image|raw)\/upload\//.test(
                url.pathname
            )
        ) {
            return null
        }

        if (
            !url.pathname
                .toLowerCase()
                .endsWith('.pdf')
        ) {
            return null
        }

        if (url.search) {
            return null
        }

        return url.toString()

    } catch (error) {
        return null
    }
}

// ====================================
// 3. ANALYZE RESUME
// ====================================

export const analyzeResume = async (req, res) => {
    try {

        // STEP 1: Authenticate user
        const { userId } = getAuth(req)

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'Please sign in first'
            })
        }

        // STEP 2: Find user resume
        const user = await User.findById(userId)

        if (!user || !user.resume) {
            return res.status(400).json({
                success: false,
                message: 'Please upload your PDF resume first'
            })
        }

        // STEP 3: Validate resume URL
        const resumeUrl = getSafeResumeUrl(
            user.resume
        )

        if (!resumeUrl) {
            return res.status(400).json({
                success: false,
                message: 'Please upload a valid Cloudinary PDF resume'
            })
        }

        // STEP 4: Download PDF from Cloudinary
        const response = await axios.get(
            resumeUrl,
            {
                responseType: 'arraybuffer',
                timeout: 15000,
                maxContentLength: MAX_PDF_BYTES,
                maxRedirects: 0
            }
        )

        const buffer = Buffer.from(
            response.data
        )

        // STEP 5: Validate PDF size
        if (buffer.length > MAX_PDF_BYTES) {
            return res.status(413).json({
                success: false,
                message: 'PDF must be smaller than 5 MB'
            })
        }

        // STEP 6: Validate PDF content
        if (
            buffer.subarray(0, 5).toString()
            !== '%PDF-'
        ) {
            return res.status(415).json({
                success: false,
                message: 'The saved file is not a valid PDF'
            })
        }

        // ====================================
        // STEP 7: LAZY LOAD PDF PARSER
        // ====================================

        // This import runs only when a user
        // requests resume analysis.

        const { PDFParse } = await import(
            'pdf-parse'
        )

        const parser = new PDFParse({
            data: new Uint8Array(buffer)
        })

        let parsed

        try {
            parsed = await parser.getText()
        } finally {
            await parser.destroy()
        }

        // STEP 8: Calculate ATS score
        const analysis = scoreResumeText(
            parsed.text,
            parsed.total || 1
        )

        // STEP 9: Return ATS analysis
        return res.status(200).json({
            success: true,
            analysis
        })

    } catch (error) {

        console.error(
            'ATS Analyzer Error:',
            error.response?.status || error.message
        )

        // Invalid or unreadable resume
        if (error.status === 422) {
            return res.status(422).json({
                success: false,
                message: error.message
            })
        }

        // Cloudinary access denied
        if (
            [401, 403].includes(
                error.response?.status
            )
        ) {
            return res.status(502).json({
                success: false,
                message: 'Cloudinary blocked PDF access. Check PDF delivery settings.'
            })
        }

        // PDF not found
        if (error.response?.status === 404) {
            return res.status(404).json({
                success: false,
                message: 'PDF not found in Cloudinary'
            })
        }

        // Unexpected error
        return res.status(500).json({
            success: false,
            message: 'Unable to analyze resume'
        })
    }
}
