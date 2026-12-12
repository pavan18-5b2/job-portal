
import mongoose from 'mongoose';
import Job from '../models/Job.js';

// 1. GET ALL JOBS
export const getJobs = async (req, res) => {
    try {
        // Check MongoDB database
        console.log('Database:', Job.db.name);

        // Check total jobs in database
        const totalJobs = await Job.countDocuments();
        console.log('Total Jobs:', totalJobs);

        // Check visible jobs
        const visibleJobs = await Job.countDocuments({
            visible: true
        });
        console.log('Visible Jobs:', visibleJobs);

        // Fetch visible jobs
        const jobs = await Job.find({
            visible: true
        }).populate({
            path: 'companyId',
            select: '-password'
        });

        return res.status(200).json({
            success: true,
            jobs
        });

    } catch (error) {
        console.error('Get Jobs Error:', error.message);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// 2. GET SINGLE JOB BY ID
export const getJobById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid Job ID'
            });
        }

        const job = await Job.findOne({
            _id: id,
            visible: true
        }).populate({
            path: 'companyId',
            select: '-password'
        });

        if (!job) {
            return res.status(404).json({
                success: false,
                message: 'Job not found'
            });
        }

        return res.status(200).json({
            success: true,
            job
        });

    } catch (error) {
        console.error('Get Job Error:', error.message);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
