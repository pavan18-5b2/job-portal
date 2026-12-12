
import React, { useEffect, useState, useContext } from 'react'
import axios from 'axios'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useAuth, useClerk } from '@clerk/clerk-react'
import { toast } from 'react-toastify'

import { AppConstant } from '../context/AppContext'
import Loading from '../components/Loading'
import { assets } from '../assets/assets'
import Navbar from '../components/Navbar'
import JobCard from '../components/JobCard'
import JobShareButtons from '../components/JobShareButtons.jsx'
import Footer from '../components/Footer'

import kconvert from 'k-convert'
import moment from 'moment'

const ApplyJob = () => {

    const { id } = useParams()
    const navigate = useNavigate()

    const {
        jobs,
        backendUrl,
        userApplications,
        setUserApplications
    } = useContext(AppConstant)

    // Clerk Authentication
    const { isSignedIn, userId, getToken } = useAuth()
    const { openSignIn } = useClerk()

    // Job State
    const [jobData, setJobData] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    // Application State
    const [applying, setApplying] = useState(false)
    const [applied, setApplied] = useState(false)
    const [checkingApplications, setCheckingApplications] = useState(false)

    const baseUrl = backendUrl?.replace(/\/+$/, '')

    // ====================================
    // 1. FETCH JOB DETAILS
    // ====================================

    useEffect(() => {

        const controller = new AbortController()

        const fetchJob = async () => {

            try {
                setLoading(true)
                setError('')
                setJobData(null)

                if (!baseUrl) {
                    throw new Error('Backend URL is not configured')
                }

                const { data } = await axios.get(
                    `${baseUrl}/api/jobs/${id}`,
                    {
                        signal: controller.signal
                    }
                )

                if (controller.signal.aborted) return

                if (!data.success) {
                    throw new Error(
                        data.message || 'Job not found'
                    )
                }

                const job = data.job || data.jobData

                if (!job) {
                    throw new Error('Job details missing')
                }

                setJobData(job)

            } catch (err) {

                if (controller.signal.aborted || axios.isCancel(err)) {
                    return
                }

                console.error('Fetch Job Error:', err)

                setError(
                    err.response?.data?.message ||
                    err.message ||
                    'Unable to fetch job'
                )

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        fetchJob()

        return () => controller.abort()

    }, [id, baseUrl])

    // ====================================
    // 2. RESET APPLICATION STATE
    // ====================================

    useEffect(() => {
        setApplied(false)
    }, [id, userId])

    // ====================================
    // 3. FETCH EXISTING APPLICATIONS
    // ====================================

    useEffect(() => {

        if (!isSignedIn || !userId || !baseUrl) {
            setCheckingApplications(false)
            return
        }

        const controller = new AbortController()

        const fetchApplications = async () => {

            try {
                setCheckingApplications(true)

                const token = await getToken()

                if (controller.signal.aborted) return

                if (!token) {
                    throw new Error(
                        'Clerk authentication token unavailable'
                    )
                }

                const { data } = await axios.get(
                    `${baseUrl}/api/user/applications`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        },
                        signal: controller.signal
                    }
                )

                if (controller.signal.aborted) return

                if (data.success) {
                    setUserApplications(
                        data.applications || []
                    )
                }

            } catch (err) {

                if (controller.signal.aborted || axios.isCancel(err)) {
                    return
                }

                console.error(
                    'Fetch Applications Error:',
                    err.response?.data?.message || err.message
                )

            } finally {

                if (!controller.signal.aborted) {
                    setCheckingApplications(false)
                }
            }
        }

        fetchApplications()

        return () => controller.abort()

    }, [
        isSignedIn,
        userId,
        baseUrl,
        getToken,
        setUserApplications
    ])

    // ====================================
    // 4. CHECK ALREADY APPLIED
    // ====================================

    const hasApplied = Boolean(isSignedIn) && (
        applied ||
        (userApplications || []).some(application => {

            const appliedJobId =
                application.jobId?._id ||
                application.jobId

            return String(appliedJobId) === String(id)
        })
    )

    // ====================================
    // 5. APPLY FOR JOB
    // ====================================

    const applyHandler = async () => {

        // Check candidate login
        if (!isSignedIn) {
            openSignIn()
            return
        }

        // Prevent duplicate application
        if (hasApplied) {
            toast.info('You have already applied for this job')
            return
        }

        if (applying || checkingApplications) return

        if (!baseUrl) {
            toast.error('Backend URL is not configured')
            return
        }

        try {
            setApplying(true)

            // Get Clerk token
            const token = await getToken()

            if (!token) {
                throw new Error(
                    'Authentication token unavailable'
                )
            }

            // Send application to backend
            const { data } = await axios.post(
                `${baseUrl}/api/user/apply`,
                {
                    jobId: id
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            )

            if (!data.success) {
                toast.error(
                    data.message || 'Failed to apply for job'
                )
                return
            }

            // Application successful
            setApplied(true)

            toast.success(
                data.message || 'Applied Successfully!'
            )

            // Refresh candidate applications
            try {

                const response = await axios.get(
                    `${baseUrl}/api/user/applications`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                )

                if (response.data.success) {
                    setUserApplications(
                        response.data.applications || []
                    )
                }

            } catch (refreshError) {

                console.error(
                    'Refresh Applications Error:',
                    refreshError.response?.data ||
                    refreshError.message
                )
            }

            // Redirect to Applied Jobs page
            navigate('/applications')

        } catch (err) {

            console.error('Apply Job Error:', {
                status: err.response?.status,
                response: err.response?.data,
                url: err.config?.url
            })

            if (err.response?.status === 401) {

                toast.error(
                    'User authentication required. Please check Clerk login.'
                )

            } else if (err.response?.status === 409) {

                toast.info('You have already applied for this job')

            } else {

                toast.error(
                    err.response?.data?.message ||
                    err.message ||
                    'Something went wrong while applying'
                )
            }

        } finally {
            setApplying(false)
        }
    }

    // ====================================
    // 6. LOADING AND ERROR STATES
    // ====================================

    if (loading) {
        return <Loading />
    }

    if (error || !jobData) {
        return (
            <>
                <Navbar />

                <div className='min-h-[70vh] flex flex-col items-center justify-center gap-4 px-4 text-center'>

                    <h2 className='text-2xl font-bold text-slate-800'>
                        Job Not Found
                    </h2>

                    <p className='text-slate-500'>
                        {error || 'This job is unavailable.'}
                    </p>

                    <Link
                        to='/'
                        className='bg-violet-600 text-white px-6 py-3 rounded-xl font-semibold'
                    >
                        Browse Jobs
                    </Link>

                </div>

                <Footer />
            </>
        )
    }

    // ====================================
    // 7. COMPANY INFORMATION
    // ====================================

    const company =
        jobData.companyId &&
        typeof jobData.companyId === 'object'
            ? jobData.companyId
            : null

    const companyName = company?.name || 'Company'
    const companyImage = company?.image || assets.company_icon

    const currentCompanyId = String(
        company?._id || jobData.companyId || ''
    )

    // ====================================
    // 8. MORE JOBS
    // ====================================

    const moreJobs = (jobs || [])
        .filter(job =>
            Boolean(currentCompanyId) &&
            String(job._id) !== String(jobData._id) &&
            String(
                job.companyId?._id ||
                job.companyId ||
                ''
            ) === currentCompanyId
        )
        .slice(0, 4)

    // ====================================
    // 9. APPLY BUTTON
    // ====================================

    const applyButtonText = hasApplied
        ? 'Already Applied ✓'
        : applying
            ? 'Applying...'
            : checkingApplications
                ? 'Checking...'
                : 'Apply Now →'

    const applyButtonDisabled =
        applying || hasApplied || checkingApplications

    // ====================================
    // 10. PAGE UI
    // ====================================

    return (
        <>
            <Navbar />

            <div className='min-h-screen bg-gradient-to-br from-slate-50 via-white to-violet-50 py-10'>

                <div className='container px-4 2xl:px-20 mx-auto'>

                    {/* Job Header */}
                    <div className='relative overflow-hidden bg-gradient-to-r from-indigo-50 via-white to-violet-100 border border-violet-200 rounded-2xl shadow-sm p-6 sm:p-10 lg:p-14 mb-10'>

                        <div className='absolute right-0 top-0 w-72 h-72 bg-violet-200/30 rounded-full blur-3xl' />

                        <div className='relative flex flex-col lg:flex-row justify-between items-center gap-8'>

                            <div className='flex flex-col sm:flex-row items-center gap-6'>

                                {/* Company Logo */}
                                <div className='bg-white p-4 rounded-2xl shadow-md border border-gray-100'>

                                    <img
                                        className='h-20 w-20 object-contain'
                                        src={companyImage}
                                        alt={companyName}
                                    />

                                </div>

                                {/* Job Information */}
                                <div className='text-center sm:text-left'>

                                    <h1 className='text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 tracking-tight'>
                                        {jobData.title}
                                    </h1>

                                    <div className='flex flex-wrap justify-center sm:justify-start gap-3 mt-5 text-sm text-gray-600'>

                                        {/* Company */}
                                        <span className='flex items-center gap-2 bg-white px-3 py-2 rounded-full shadow-sm'>

                                            <img
                                                className='w-4'
                                                src={assets.suitcase_icon}
                                                alt=''
                                            />

                                            {companyName}
                                        </span>

                                        {/* Location */}
                                        <span className='flex items-center gap-2 bg-white px-3 py-2 rounded-full shadow-sm'>

                                            <img
                                                className='w-4'
                                                src={assets.location_icon}
                                                alt=''
                                            />

                                            {jobData.location}
                                        </span>

                                        {/* Experience */}
                                        <span className='flex items-center gap-2 bg-white px-3 py-2 rounded-full shadow-sm'>

                                            <img
                                                className='w-4'
                                                src={assets.person_icon}
                                                alt=''
                                            />

                                            {jobData.level}
                                        </span>

                                        {/* Salary */}
                                        <span className='flex items-center gap-2 bg-white px-3 py-2 rounded-full shadow-sm'>

                                            <img
                                                className='w-4'
                                                src={assets.money_icon}
                                                alt=''
                                            />

                                            CTC: {kconvert.convertTo(jobData.salary)}
                                        </span>

                                    </div>
                                </div>
                            </div>

                            {/* Top Apply Button */}
                            <div className='flex flex-col items-center lg:items-end gap-3 shrink-0'>

                                <button
                                    type='button'
                                    onClick={applyHandler}
                                    disabled={applyButtonDisabled}
                                    className='bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-semibold px-10 py-3.5 rounded-xl shadow-lg shadow-indigo-200 transition-all duration-300 hover:-translate-y-1 disabled:opacity-60 disabled:cursor-not-allowed'
                                >
                                    {applyButtonText}
                                </button>

                                <p className='text-sm text-gray-500'>
                                    Posted {moment(jobData.date).fromNow()}
                                </p>

                            </div>

                        </div>
                    </div>

                    {/* Job Description and More Jobs */}
                    <div className='grid grid-cols-1 lg:grid-cols-3 gap-8 items-start'>

                        {/* Left Section */}
                        <div className='lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-9'>

                            <div className='flex items-center gap-3 mb-6'>

                                <div className='w-1.5 h-8 bg-gradient-to-b from-indigo-600 to-violet-500 rounded-full' />

                                <h2 className='text-2xl font-bold text-gray-900'>
                                    Job Description
                                </h2>

                            </div>

                            <div
                                className='rich-text text-gray-600 leading-8'
                                dangerouslySetInnerHTML={{
                                    __html: jobData.description || ''
                                }}
                            />

                            <div className='mt-10 pt-7 border-t border-gray-100'>

                                <h3 className='text-lg font-semibold text-gray-900 mb-3'>
                                    Interested in this opportunity?
                                </h3>

                                <p className='text-sm text-gray-500 mb-5'>
                                    Take the next step in your career journey.
                                </p>

                                {/* Bottom Apply Button */}
                                <button
                                    type='button'
                                    onClick={applyHandler}
                                    disabled={applyButtonDisabled}
                                    className='bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-semibold px-10 py-3 rounded-xl shadow-md shadow-indigo-100 transition-all duration-300 hover:-translate-y-1 disabled:opacity-60 disabled:cursor-not-allowed'
                                >
                                    {applyButtonText}
                                </button>

                                {/* Job Sharing */}
                                <JobShareButtons />

                            </div>
                        </div>

                        {/* More Jobs Section */}
                        <div className='w-full'>

                            <div className='bg-white rounded-2xl border border-gray-100 shadow-sm p-6'>

                                <div className='flex items-center gap-3 mb-6'>

                                    <div className='bg-violet-100 p-2.5 rounded-lg'>

                                        <img
                                            src={assets.suitcase_icon}
                                            alt=''
                                            className='w-5'
                                        />

                                    </div>

                                    <h2 className='text-lg font-bold text-gray-900'>
                                        More Jobs
                                    </h2>

                                </div>

                                <p className='text-sm text-gray-500 mb-5'>
                                    Explore more opportunities from {companyName}
                                </p>

                                <div className='flex flex-col gap-5'>

                                    {moreJobs.map(job => (

                                        <div
                                            key={job._id}
                                            className='border border-gray-100 rounded-xl p-2 hover:border-violet-200 hover:shadow-md transition-all duration-300'
                                        >
                                            <JobCard job={job} />
                                        </div>

                                    ))}

                                    {moreJobs.length === 0 && (

                                        <p className='text-sm text-slate-400'>
                                            No other jobs available from this company.
                                        </p>

                                    )}

                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>

            <Footer />
        </>
    )
}

export default ApplyJob
