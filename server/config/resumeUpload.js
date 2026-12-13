
import multer from 'multer'
import os from 'node:os'

const resumeUpload = multer({
    dest: process.env.VERCEL
        ? os.tmpdir()
        : 'uploads/',

    limits: {
        fileSize: 5 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
            cb(null, true)
        } else {
            const error = new Error(
                'Only PDF resumes are allowed'
            )

            error.status = 400
            cb(error)
        }
    }
})

export default resumeUpload
