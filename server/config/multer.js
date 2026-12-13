
import multer from 'multer'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

// Use temporary storage on Vercel
// Keep the existing uploads folder locally
const uploadDir = process.env.VERCEL
    ? path.join(os.tmpdir(), 'hirvexa-uploads')
    : path.join(process.cwd(), 'uploads')

fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir)
    },

    filename: (req, file, cb) => {
        const uniqueName =
            Date.now() + '-' +
            Math.round(Math.random() * 1e9)

        cb(
            null,
            uniqueName + path.extname(file.originalname)
        )
    }
})

const upload = multer({
    storage,

    limits: {
        fileSize: 5 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        if (
            ['image/jpeg', 'image/png'].includes(file.mimetype)
        ) {
            cb(null, true)
        } else {
            cb(
                new Error('Only JPG and PNG images are allowed')
            )
        }
    }
})

export default upload
