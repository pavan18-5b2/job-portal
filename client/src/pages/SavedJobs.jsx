
import React, { useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppConstant } from '../context/AppContext'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import JobCard from '../components/JobCard'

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

const SavedJobs = () => {

    const { jobs = [], loadingJobs, jobsError } = useContext(AppConstant)

    const [savedJobIds, setSavedJobIds] = useState(getSavedJobIds)

    useEffect(() => {

        const refreshSavedJobs = () => {
            setSavedJobIds(getSavedJobIds())
        }

        window.addEventListener(
            'hirvexa-saved-jobs-changed',
            refreshSavedJobs
        )

        window.addEventListener('storage', refreshSavedJobs)

        return () => {
            window.removeEventListener(
                'hirvexa-saved-jobs-changed',
                refreshSavedJobs
            )

            window.removeEventListener('storage', refreshSavedJobs)
        }

    }, [])

    const savedJobs = jobs.filter(job =>
        savedJobIds.includes(String(job._id))
    )

    return (
        <>
            <Navbar />

            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-violet-50 py-12">

                <div className="container mx-auto px-4 2xl:px-20">

                    <div className="mb-10">

                        <h1 className="text-3xl font-bold text-gray-900">
                            ❤️ My Saved Jobs
                        </h1>

                        <p className="text-gray-500 mt-3">
                            Your bookmarked job opportunities.
                        </p>

                    </div>

                    {loadingJobs ? (

                        <p className="text-gray-500">
                            Loading saved jobs...
                        </p>

                    ) : jobsError ? (

                        <p className="text-red-500">
                            Unable to load jobs: {jobsError}
                        </p>

                    ) : savedJobs.length > 0 ? (

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

                            {savedJobs.map(job => (
                                <JobCard
                                    key={job._id}
                                    job={job}
                                />
                            ))}

                        </div>

                    ) : (

                        <div className="bg-white border border-gray-100 rounded-2xl p-12 text-center shadow-sm">

                            <h2 className="text-xl font-semibold text-gray-900">
                                {savedJobIds.length > 0
                                    ? 'No saved jobs are currently available'
                                    : 'No Saved Jobs Yet'}
                            </h2>

                            <p className="text-gray-500 mt-3">
                                Browse opportunities and bookmark your favorite jobs.
                            </p>

                            <Link
                                to="/"
                                className="inline-block mt-6 bg-violet-600 text-white px-6 py-3 rounded-xl hover:bg-violet-700"
                            >
                                Explore Jobs
                            </Link>

                        </div>

                    )}

                </div>
            </div>

            <Footer />
        </>
    )
}

export default SavedJobs
