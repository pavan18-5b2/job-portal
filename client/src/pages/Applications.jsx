
import React, { useState, useEffect, useContext } from 'react'
import { useAuth } from '@clerk/clerk-react'
import axios from 'axios'
import Navbar from '../components/Navbar'
import { assets } from '../assets/assets'
import { AppContext } from '../context/AppContext'
import moment from 'moment'
import Footer from '../components/Footer'
import { toast } from 'react-toastify'

const Applications = () => {

    const { backendUrl } = useContext(AppContext)
    const { getToken, isLoaded, isSignedIn } = useAuth()

    // Resume states
    const [isEdit, setIsEdit] = useState(false)
    const [resume, setResume] = useState(null)
    const [resumeUrl, setResumeUrl] = useState('')

    // Application states
    const [applications, setApplications] = useState([])
    const [loading, setLoading] = useState(true)
    const [uploading, setUploading] = useState(false)
    const [error, setError] = useState('')

    // ATS Analyzer states
    const [analyzing, setAnalyzing] = useState(false)
    const [atsResult, setAtsResult] = useState(null)

    // ====================================
    // 1. FETCH USER APPLICATIONS
    // ====================================

    useEffect(() => {

        if (!isLoaded) return

        if (!isSignedIn) {
            setApplications([])
            setResumeUrl('')
            setAtsResult(null)
            setError('')
            setLoading(false)
            return
        }

        const controller = new AbortController()

        const fetchApplications = async () => {
            try {
                setLoading(true)
                setError('')

                if (!backendUrl) {
                    throw new Error('Backend URL is not configured')
                }

                const baseUrl = backendUrl.replace(/\/+$/, '')
                const token = await getToken()

                if (!token) {
                    throw new Error('Please sign in again')
                }

                const headers = {
                    Authorization: `Bearer ${token}`
                }

                const { data } = await axios.get(
                    `${baseUrl}/api/user/applications`,
                    {
                        headers,
                        signal: controller.signal
                    }
                )

                if (!data.success) {
                    throw new Error(
                        data.message || 'Failed to fetch applications'
                    )
                }

                if (controller.signal.aborted) return

                setApplications(data.applications || [])

                // Fetch saved resume
                try {
                    const userResponse = await axios.get(
                        `${baseUrl}/api/user/user`,
                        {
                            headers,
                            signal: controller.signal
                        }
                    )

                    if (
                        !controller.signal.aborted &&
                        userResponse.data.success
                    ) {
                        setResumeUrl(
                            userResponse.data.user?.resume || ''
                        )
                    }

                } catch (resumeError) {
                    if (!controller.signal.aborted) {
                        console.error(
                            'Resume fetch error:',
                            resumeError.message
                        )
                    }
                }

            } catch (err) {

                if (controller.signal.aborted || axios.isCancel(err)) {
                    return
                }

                const message =
                    err.response?.data?.message ||
                    err.message ||
                    'Failed to load applications'

                setError(message)
                console.error('Applications error:', message)

            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        fetchApplications()

        return () => controller.abort()

    }, [backendUrl, getToken, isLoaded, isSignedIn])

    // ====================================
    // 2. UPLOAD PDF RESUME
    // ====================================

    const handleResumeUpload = async () => {

        if (!resume) {
            toast.error('Please select a PDF resume')
            return
        }

        if (
            resume.type !== 'application/pdf' ||
            !resume.name.toLowerCase().endsWith('.pdf')
        ) {
            toast.error('Only PDF resumes are allowed')
            return
        }

        if (resume.size > 5 * 1024 * 1024) {
            toast.error('Resume must be smaller than 5 MB')
            return
        }

        if (!backendUrl) {
            toast.error('Backend URL is not configured')
            return
        }

        try {
            setUploading(true)

            const token = await getToken()

            if (!token) {
                throw new Error('Please sign in again')
            }

            const baseUrl = backendUrl.replace(/\/+$/, '')

            const formData = new FormData()
            formData.append('resume', resume)

            const { data } = await axios.post(
                `${baseUrl}/api/user/update-resume`,
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            )

            if (!data.success) {
                throw new Error(
                    data.message || 'Resume upload failed'
                )
            }

            // Old ATS score is no longer valid
            setAtsResult(null)

            if (data.user?.resume) {
                setResumeUrl(data.user.resume)
            }

            setIsEdit(false)
            setResume(null)

            toast.success('Resume updated successfully')

            // Refresh resume URL
            try {
                const userResponse = await axios.get(
                    `${baseUrl}/api/user/user`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                )

                if (userResponse.data.success) {
                    setResumeUrl(
                        userResponse.data.user?.resume || ''
                    )
                }
            } catch (refreshError) {
                console.error(
                    'Resume refresh error:',
                    refreshError.message
                )
            }

        } catch (err) {
            console.error('Resume Upload Error:', err)

            toast.error(
                err.response?.data?.message ||
                err.message ||
                'Resume upload failed'
            )

        } finally {
            setUploading(false)
        }
    }

    // ====================================
    // 3. ATS RESUME ANALYZER
    // ====================================

    const handleAnalyzeResume = async () => {

        if (!isSignedIn || !resumeUrl) {
            toast.error('Please upload your PDF resume first')
            return
        }

        if (!backendUrl) {
            toast.error('Backend URL is not configured')
            return
        }

        try {
            setAnalyzing(true)
            setAtsResult(null)

            const token = await getToken()

            if (!token) {
                throw new Error('Please sign in again')
            }

            const baseUrl = backendUrl.replace(/\/+$/, '')

            const { data } = await axios.get(
                `${baseUrl}/api/user/analyze-resume`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    timeout: 30000
                }
            )

            if (!data.success || !data.analysis) {
                throw new Error(
                    data.message || 'Resume analysis failed'
                )
            }

            setAtsResult(data.analysis)
            toast.success('Resume analyzed successfully!')

        } catch (err) {

            console.error('ATS Analysis Error:', err)

            toast.error(
                err.response?.data?.message ||
                err.message ||
                'Failed to analyze resume'
            )

        } finally {
            setAnalyzing(false)
        }
    }

    // ====================================
    // 4. APPLICATION STATUS COLORS
    // ====================================

    const getStatusClass = (status) => {

        if (
            status === 'Shortlisted' ||
            status === 'Accepted' ||
            status === 'Hired'
        ) {
            return 'bg-green-100 text-green-700'
        }

        if (status === 'Rejected') {
            return 'bg-red-100 text-red-700'
        }

        return 'bg-yellow-100 text-yellow-700'
    }

    // ====================================
    // 5. PAGE UI
    // ====================================

    return (
        <div>
            <Navbar />

            <div className='min-h-[65vh] bg-gradient-to-br from-slate-50 via-white to-violet-50 py-10'>
                <div className='container px-4 2xl:px-20 mx-auto'>

                    {/* RESUME SECTION */}

                    <div className='bg-white border border-gray-100 shadow-sm rounded-2xl p-6 sm:p-8 mb-10'>

                        <div className='flex items-center gap-3 mb-6'>
                            <div className='w-1.5 h-8 bg-gradient-to-b from-indigo-600 to-violet-500 rounded-full' />

                            <h2 className='text-2xl font-bold text-gray-900'>
                                Your Resume
                            </h2>
                        </div>

                        {!isSignedIn ? (

                            <p className='text-gray-500'>
                                Sign in to manage your resume.
                            </p>

                        ) : isEdit ? (

                            <div className='flex flex-wrap items-center gap-3'>

                                <label
                                    className='flex items-center cursor-pointer'
                                    htmlFor='resumeUpload'
                                >
                                    <p className='bg-violet-50 border border-violet-200 text-violet-700 hover:bg-violet-100 px-5 py-3 rounded-xl font-medium transition-all mr-3'>
                                        {resume
                                            ? resume.name
                                            : 'Select Resume'
                                        }
                                    </p>

                                    <input
                                        id='resumeUpload'
                                        type='file'
                                        accept='.pdf,application/pdf'
                                        onChange={(e) => {
                                            setResume(
                                                e.target.files?.[0] || null
                                            )
                                        }}
                                        hidden
                                    />

                                    <img
                                        className='w-6'
                                        src={assets.profile_upload_icon}
                                        alt=''
                                    />
                                </label>

                                <button
                                    type='button'
                                    onClick={handleResumeUpload}
                                    disabled={uploading || !resume}
                                    className='bg-green-50 text-green-700 border border-green-300 hover:bg-green-100 px-6 py-3 rounded-xl font-semibold disabled:opacity-50'
                                >
                                    {uploading
                                        ? 'Uploading...'
                                        : 'Save'
                                    }
                                </button>

                                <button
                                    type='button'
                                    onClick={() => {
                                        setIsEdit(false)
                                        setResume(null)
                                    }}
                                    className='px-5 py-3 rounded-xl border border-gray-200 text-gray-600'
                                >
                                    Cancel
                                </button>

                            </div>

                        ) : (

                            <div className='flex flex-wrap items-center gap-3 bg-gray-50 border border-gray-100 rounded-xl p-4 w-full sm:w-fit'>

                                {resumeUrl ? (

                                    <a
                                        href={resumeUrl}
                                        target='_blank'
                                        rel='noopener noreferrer'
                                        className='bg-violet-50 border border-violet-200 text-violet-700 px-5 py-3 rounded-xl font-medium'
                                    >
                                        View Resume
                                    </a>

                                ) : (

                                    <span className='text-gray-500 text-sm'>
                                        No resume uploaded
                                    </span>

                                )}

                                <button
                                    type='button'
                                    onClick={() => setIsEdit(true)}
                                    className='text-gray-600 hover:text-violet-700 border border-gray-300 bg-white rounded-xl px-6 py-3 font-medium'
                                >
                                    {resumeUrl
                                        ? 'Edit'
                                        : 'Upload Resume'
                                    }
                                </button>

                                {/* ATS ANALYZER BUTTON */}

                                {resumeUrl && (
                                    <button
                                        type='button'
                                        onClick={handleAnalyzeResume}
                                        disabled={analyzing || uploading}
                                        className='bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white px-6 py-3 rounded-xl font-semibold disabled:opacity-50'
                                    >
                                        {analyzing
                                            ? 'Analyzing...'
                                            : 'Analyze Resume'
                                        }
                                    </button>
                                )}

                            </div>

                        )}

                    </div>

                    {/* ATS RESUME ANALYSIS RESULTS */}

                    {atsResult && (

                        <div className='bg-white border border-violet-100 rounded-2xl shadow-sm p-6 sm:p-8 mb-10'>

                            <h2 className='text-2xl font-bold text-gray-900 mb-6'>
                                ATS Resume Analysis
                            </h2>

                            {/* Overall Score */}

                            <div className='bg-violet-50 rounded-xl p-6 text-center mb-6'>

                                <p className='text-5xl font-bold text-violet-700'>
                                    {atsResult.score}/100
                                </p>

                                <p className='text-gray-600 mt-2 font-semibold'>
                                    {atsResult.grade}
                                </p>

                            </div>

                            {/* Score Breakdown */}

                            <h3 className='font-bold text-lg mb-4'>
                                Score Breakdown
                            </h3>

                            <div className='space-y-4 mb-8'>

                                {(atsResult.breakdown || []).map(
                                    (item, index) => (

                                        <div key={item.label || index}>

                                            <div className='flex justify-between text-sm mb-2'>

                                                <span>
                                                    {item.label}
                                                </span>

                                                <span className='font-semibold'>
                                                    {item.score}/{item.max}
                                                </span>

                                            </div>

                                            <div className='w-full bg-violet-100 rounded-full h-2 overflow-hidden'>

                                                <div
                                                    className='bg-violet-600 h-2 rounded-full'
                                                    style={{
                                                        width: `${
                                                            item.max
                                                                ? Math.min(
                                                                    100,
                                                                    Math.max(
                                                                        0,
                                                                        item.score / item.max * 100
                                                                    )
                                                                )
                                                                : 0
                                                        }%`
                                                    }}
                                                />

                                            </div>

                                        </div>

                                    )
                                )}

                            </div>

                            {/* Detected Skills */}

                            <h3 className='font-bold text-lg mb-3'>
                                Detected Skills
                            </h3>

                            <div className='flex flex-wrap gap-2 mb-8'>

                                {atsResult.matchedSkills?.length ? (

                                    atsResult.matchedSkills.map(skill => (

                                        <span
                                            key={skill}
                                            className='bg-violet-100 text-violet-700 px-3 py-1 rounded-full text-sm'
                                        >
                                            {skill}
                                        </span>

                                    ))

                                ) : (

                                    <p className='text-gray-500 text-sm'>
                                        No skills detected from the predefined list.
                                    </p>

                                )}

                            </div>

                            {/* Suggestions */}

                            <h3 className='font-bold text-lg mb-3'>
                                Resume Improvement Suggestions
                            </h3>

                            <ul className='list-disc pl-6 space-y-2 text-gray-700'>

                                {(atsResult.suggestions || []).map(
                                    (suggestion, index) => (

                                        <li key={index}>
                                            {suggestion}
                                        </li>

                                    )
                                )}

                            </ul>

                            <p className='text-xs text-gray-500 mt-6'>
                                {atsResult.note ||
                                    'Estimated resume-quality score, not an official ATS score.'}
                            </p>

                        </div>

                    )}

                    {/* APPLIED JOBS SECTION */}

                    <div className='bg-white border border-gray-100 shadow-sm rounded-2xl p-6 sm:p-8'>

                        <div className='flex items-center justify-between flex-wrap gap-3 mb-7'>

                            <div>

                                <div className='flex items-center gap-3'>

                                    <div className='w-1.5 h-8 bg-gradient-to-b from-indigo-600 to-violet-500 rounded-full' />

                                    <h2 className='text-2xl font-bold text-gray-900'>
                                        Jobs Applied
                                    </h2>

                                </div>

                                <p className='text-sm text-gray-500 mt-2'>
                                    Track the status of your job applications.
                                </p>

                            </div>

                            <span className='bg-violet-50 text-violet-700 border border-violet-100 px-4 py-2 rounded-full text-sm font-semibold'>
                                {applications.length} Applications
                            </span>

                        </div>

                        {!isLoaded || loading ? (

                            <p className='text-gray-500 text-center py-10'>
                                Loading applications...
                            </p>

                        ) : !isSignedIn ? (

                            <p className='text-gray-500 text-center py-10'>
                                Please sign in to view your applications.
                            </p>

                        ) : error ? (

                            <p className='text-red-500 text-center py-10'>
                                {error}
                            </p>

                        ) : applications.length === 0 ? (

                            <p className='text-gray-500 text-center py-10'>
                                You haven't applied for any jobs yet.
                            </p>

                        ) : (

                            <div className='overflow-x-auto rounded-xl border border-gray-100'>

                                <table className='min-w-full bg-white text-sm text-left'>

                                    <thead className='bg-gradient-to-r from-indigo-50 to-violet-50 text-gray-700'>

                                        <tr>

                                            <th className='py-4 px-5 font-semibold'>
                                                Company
                                            </th>

                                            <th className='py-4 px-5 font-semibold'>
                                                Job Title
                                            </th>

                                            <th className='py-4 px-5 font-semibold'>
                                                Location
                                            </th>

                                            <th className='py-4 px-5 font-semibold'>
                                                Date
                                            </th>

                                            <th className='py-4 px-5 font-semibold'>
                                                Status
                                            </th>

                                        </tr>

                                    </thead>

                                    <tbody>

                                        {applications.map(application => (

                                            <tr
                                                key={application._id}
                                                className='border-b border-gray-100 hover:bg-violet-50/40 transition-colors'
                                            >

                                                {/* Company */}

                                                <td className='py-4 px-5'>

                                                    <div className='flex items-center gap-3 whitespace-nowrap'>

                                                        {application.companyId?.image && (

                                                            <img
                                                                className='w-9 h-9 object-contain'
                                                                src={application.companyId.image}
                                                                alt=''
                                                            />

                                                        )}

                                                        <span className='font-semibold text-gray-800'>
                                                            {application.companyId?.name ||
                                                                'Company unavailable'}
                                                        </span>

                                                    </div>

                                                </td>

                                                {/* Job Title */}

                                                <td className='py-4 px-5 font-medium text-gray-700 whitespace-nowrap'>
                                                    {application.jobId?.title ||
                                                        'Job unavailable'}
                                                </td>

                                                {/* Location */}

                                                <td className='py-4 px-5 text-gray-500 whitespace-nowrap'>
                                                    {application.jobId?.location || '-'}
                                                </td>

                                                {/* Application Date */}

                                                <td className='py-4 px-5 text-gray-500 whitespace-nowrap'>
                                                    {moment(application.date).format('ll')}
                                                </td>

                                                {/* Application Status */}

                                                <td className='py-4 px-5 whitespace-nowrap'>

                                                    <span
                                                        className={`${getStatusClass(application.status)} px-4 py-1.5 rounded-full text-xs font-semibold`}
                                                    >
                                                        {application.status || 'Pending'}
                                                    </span>

                                                </td>

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>

                            </div>

                        )}

                    </div>

                </div>
            </div>

            <Footer />
        </div>
    )
}

export default Applications
