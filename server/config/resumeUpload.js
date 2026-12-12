
import multer from 'multer'

const resumeUpload = multer({
    dest: 'uploads/',
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
            cb(null, true)
        } else {
            const error = new Error('Only PDF resumes are allowed')
            error.status = 400
            cb(error)
        }
    }
})

export default resumeUpload
