
import React, { useEffect, useState } from 'react'
import { assets } from '../assets/assets'
import { useNavigate } from 'react-router-dom'

const getSavedJobIds = () => {
    try {
        const saved = JSON.parse(
            localStorage.getItem('hirvexaSavedJobs') || '[]'
        )

        return Array.isArray(saved) ? saved.map(String) : []
    } catch {
        return []
    }
}

const JobCard = ({ job }) => {

    const navigate = useNavigate()

    const [isSaved, setIsSaved] = useState(() =>
        getSavedJobIds().includes(String(job._id))
    )

    // Keep bookmark status updated
    useEffect(() => {

        const updateSavedStatus = () => {
            setIsSaved(
                getSavedJobIds().includes(String(job._id))
            )
        }

        updateSavedStatus()

        window.addEventListener(
            'hirvexa-saved-jobs-changed',
            updateSavedStatus
        )

        window.addEventListener('storage', updateSavedStatus)

        return () => {
            window.removeEventListener(
                'hirvexa-saved-jobs-changed',
                updateSavedStatus
            )

            window.removeEventListener(
                'storage',
                updateSavedStatus
            )
        }

    }, [job._id])

    // Save or remove bookmarked job
    const handleSaveJob = () => {

        const jobId = String(job._id)
        const savedJobs = getSavedJobIds()

        const updatedJobs = savedJobs.includes(jobId)
            ? savedJobs.filter(id => id !== jobId)
            : [...savedJobs, jobId]

        localStorage.setItem(
            'hirvexaSavedJobs',
            JSON.stringify(updatedJobs)
        )

        setIsSaved(updatedJobs.includes(jobId))

        window.dispatchEvent(
            new Event('hirvexa-saved-jobs-changed')
        )
    }

    const openJob = () => {
        navigate(`/apply-job/${job._id}`)
        window.scrollTo(0, 0)
    }

    return (
        <div className="group bg-white border border-gray-100 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:border-violet-200 hover:-translate-y-1 transition-all duration-300">

            {/* Company Logo and Bookmark */}
            <div className="flex justify-between items-center">

                <div className="w-12 h-12 bg-violet-50 rounded-xl flex items-center justify-center">
                    <img
                        className="h-8 w-8 object-contain"
                        src={job.companyId.image}
                        alt="Company"
                    />
                </div>

                {/* SAVE JOB BUTTON */}
                <button
                    type="button"
                    onClick={handleSaveJob}
                    aria-label={
                        isSaved ? 'Remove saved job' : 'Save job'
                    }
                    aria-pressed={isSaved}
                    title={
                        isSaved ? 'Remove from saved jobs' : 'Save job'
                    }
                    className={`w-9 h-9 rounded-full border flex items-center justify-center transition ${
                        isSaved
                            ? 'bg-violet-100 text-violet-700 border-violet-300'
                            : 'border-gray-200 text-gray-400 hover:text-violet-600 hover:bg-violet-50'
                    }`}
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill={isSaved ? 'currentColor' : 'none'}
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M6 4h12v17l-6-4-6 4z" />
                    </svg>
                </button>

            </div>

            {/* Job Details */}
            <h3 className="text-xl font-bold text-gray-900 mt-5 group-hover:text-violet-700 transition">
                {job.title}
            </h3>

            <div className="flex flex-wrap items-center gap-2 mt-3">

                <span className="bg-violet-50 text-violet-700 text-xs font-medium px-3 py-1.5 rounded-full">
                    {job.location}
                </span>

                <span className="bg-indigo-50 text-indigo-700 text-xs font-medium px-3 py-1.5 rounded-full">
                    {job.level}
                </span>

            </div>

            {/* Description */}
            <div
                className="text-gray-500 text-sm leading-relaxed mt-5 min-h-[90px]"
                dangerouslySetInnerHTML={{
                    __html: (job.description || '').slice(0, 150) + '...'
                }}
            />

            {/* Buttons */}
            <div className="flex gap-3 mt-6">

                <button
                    onClick={openJob}
                    type="button"
                    className="flex-1 bg-violet-600 text-white text-sm font-semibold px-4 py-3 rounded-xl hover:bg-violet-700 shadow-sm hover:shadow-md transition"
                >
                    Apply Now →
                </button>

                <button
                    onClick={openJob}
                    type="button"
                    className="flex-1 border border-gray-200 text-gray-700 text-sm font-semibold px-3 py-3 rounded-xl hover:border-violet-500 hover:text-violet-600 transition"
                >
                    Learn More
                </button>

            </div>

            {/* Branding */}
            <div className="mt-5 pt-4 border-t border-gray-100 flex justify-between items-center">

                <span className="text-xs text-gray-400">
                    Powered by Hirvexa
                </span>

                <span className="text-xs font-semibold text-violet-600">
                    {isSaved ? '♥ Saved Job' : 'Explore Career ✦'}
                </span>

            </div>

        </div>
    )
}

export default JobCard
