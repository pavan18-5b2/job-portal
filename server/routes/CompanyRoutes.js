
import express from 'express'

import {
    registerCompany,
    companyLogin,
    getCompanyData,
    postJob,
    getJobApplications,
    changeJobApplicationStatus,
    changeJobVisibility,
    getCompanyPostedJobs
} from '../controllers/companyController.js'

import upload from '../config/multer.js'

import { protectCompany } from '../middlewares/authMiddleware.js'

const router = express.Router()

// Register a company
router.post('/register', upload.single('image'), registerCompany)

// Company login
router.post('/login', companyLogin)

// Get company data
router.get('/company', protectCompany , getCompanyData)

// Post a new job
router.post('/post-job',protectCompany, postJob)

// Get applications data of company jobs
router.get('/applications',protectCompany, getJobApplications)

// Get company job list
router.get('/list-jobs',protectCompany, getCompanyPostedJobs)

// Change job application status
router.post('/change-status',protectCompany, changeJobApplicationStatus)

// Change job visibility
router.post('/change-visibility',protectCompany, changeJobVisibility)

export default router
