
import React, { useContext, useEffect, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { AppContext } from '../context/AppContext'
import {
    Users,
    FileText,
    MapPin,
    BriefcaseBusiness,
    Download,
    Sparkles,
    UserRound
} from 'lucide-react'

const ViewApplications = () => {

    const { backendUrl, companyToken } = useContext(AppContext)

    const [applications, setApplications] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [updatingId, setUpdatingId] = useState(null)

    const baseUrl = backendUrl?.replace(/\/+$/, '')

    // Fetch applications belonging to recruiter
    useEffect(() => {

        let active = true

        const fetchApplications = async () => {

            try {
                setLoading(true)
                setError('')

                if (!companyToken || !baseUrl) {
                    throw new Error('Recruiter authentication required')
                }

                const { data } = await axios.get(
                    `${baseUrl}/api/company/applications`,
                    {
                        headers: {
                            token: companyToken,
                            Authorization: `Bearer ${companyToken}`
                        }
                    }
                )

                if (!data.success) {
                    throw new Error(
                        data.message || 'Failed to fetch applications'
                    )
                }

                if (active) {
                    setApplications(
                        Array.isArray(data.applications)
                            ? data.applications
                            : []
                    )
                }

            } catch (err) {

                if (active) {
                    const message =
                        err.response?.data?.message ||
                        err.message ||
                        'Unable to load applications'

                    setError(message)
                }

            } finally {
                if (active) {
                    setLoading(false)
                }
            }
        }

        fetchApplications()

        return () => {
            active = false
        }

    }, [companyToken, baseUrl])

    // Change application status
    const handleStatusChange = async (applicationId, status) => {

        if (!companyToken || !baseUrl) {
            toast.error('Please login as recruiter')
            return
        }

        try {
            setUpdatingId(applicationId)

            const { data } = await axios.post(
                `${baseUrl}/api/company/change-status`,
                {
                    id: applicationId,
                    status
                },
                {
                    headers: {
                        token: companyToken,
                        Authorization: `Bearer ${companyToken}`
                    }
                }
            )

            if (!data.success) {
                throw new Error(
                    data.message || 'Status update failed'
                )
            }

            setApplications(prev =>
                prev.map(application =>
                    application._id === applicationId
                        ? { ...application, status }
                        : application
                )
            )

            toast.success('Application status updated')

        } catch (err) {

            toast.error(
                err.response?.data?.message ||
                err.message ||
                'Failed to update status'
            )

        } finally {
            setUpdatingId(null)
        }
    }

    const getStatusStyle = (status) => {

        if (status === 'Shortlisted') {
            return 'bg-emerald-50 text-emerald-700 border-emerald-200'
        }

        if (status === 'Rejected') {
            return 'bg-red-50 text-red-600 border-red-200'
        }

        return 'bg-amber-50 text-amber-700 border-amber-200'
    }

    return (
        <div className='w-full min-h-screen bg-[#f8f9fd] p-4 sm:p-6 lg:p-8'>

            {/* Header */}
            <div className='relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-700 via-indigo-700 to-blue-700 p-6 sm:p-8 mb-7 shadow-lg shadow-indigo-100'>

                <div className='absolute -right-10 -top-16 w-56 h-56 rounded-full bg-white/10' />
                <div className='absolute right-40 -bottom-24 w-48 h-48 rounded-full bg-white/10' />

                <div className='relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5'>

                    <div>
                        <div className='flex items-center gap-2 text-violet-100 text-xs font-semibold uppercase tracking-[2px] mb-3'>
                            <Sparkles size={14} />
                            Recruiter Workspace
                        </div>

                        <h1 className='text-2xl sm:text-3xl font-bold text-white'>
                            Applications Overview
                        </h1>

                        <p className='text-indigo-100 text-sm mt-2'>
                            Discover talent and manage your job applicants.
                        </p>
                    </div>

                    <div className='flex items-center gap-3 bg-white/15 backdrop-blur-md border border-white/20 rounded-xl px-5 py-3 w-fit'>

                        <div className='w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center'>
                            <Users size={21} className='text-white' />
                        </div>

                        <div>
                            <p className='text-white text-2xl font-bold leading-none'>
                                {applications.length}
                            </p>

                            <p className='text-indigo-100 text-xs mt-1'>
                                Total Applications
                            </p>
                        </div>

                    </div>

                </div>
            </div>

            {/* Main Card */}
            <div className='bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden'>

                {/* Card Heading */}
                <div className='px-5 sm:px-7 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3'>

                    <div>
                        <h2 className='text-lg font-bold text-slate-800'>
                            Candidate Applications
                        </h2>

                        <p className='text-sm text-slate-400 mt-1'>
                            Review candidates, job details, resumes and status.
                        </p>
                    </div>

                    <div className='flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full px-3 py-2 w-fit'>
                        <span className='w-2 h-2 rounded-full bg-emerald-500' />
                        Application list
                    </div>

                </div>

                {/* Error Message */}
                {error && (
                    <div
                        role='alert'
                        className='m-5 p-4 bg-red-50 text-red-600 rounded-xl text-sm'
                    >
                        {error}
                    </div>
                )}

                {/* Applications Table */}
                <div className='overflow-x-auto'>
                    <table className='w-full min-w-[900px] text-sm text-left'>

                        <thead>
                            <tr className='bg-slate-50/80 text-slate-500 uppercase text-xs tracking-wider'>
                                <th className='py-4 px-6 font-semibold'>No.</th>
                                <th className='py-4 px-6 font-semibold'>Applicant</th>
                                <th className='py-4 px-6 font-semibold'>Applied Position</th>
                                <th className='py-4 px-6 font-semibold'>Location</th>
                                <th className='py-4 px-6 font-semibold'>Resume</th>
                                <th className='py-4 px-6 font-semibold'>Status</th>
                                <th className='py-4 px-6 font-semibold'>Action</th>
                            </tr>
                        </thead>

                        <tbody className='divide-y divide-slate-100'>

                            {loading ? (

                                <tr>
                                    <td
                                        colSpan={7}
                                        className='py-16 text-center text-slate-500'
                                    >
                                        Loading applications...
                                    </td>
                                </tr>

                            ) : applications.length === 0 ? (

                                <tr>
                                    <td colSpan={7} className='py-16 text-center'>

                                        <div className='flex flex-col items-center'>

                                            <div className='w-14 h-14 rounded-2xl bg-violet-50 flex items-center justify-center mb-3'>
                                                <UserRound size={26} className='text-violet-500' />
                                            </div>

                                            <p className='font-semibold text-slate-700'>
                                                No applications yet
                                            </p>

                                            <p className='text-sm text-slate-400 mt-1'>
                                                Candidate applications will appear here.
                                            </p>

                                        </div>
                                    </td>
                                </tr>

                            ) : applications.map((application, index) => {

                                const applicant =
                                    application.userData ||
                                    (
                                        typeof application.userId === 'object'
                                            ? application.userId
                                            : null
                                    )

                                const job = application.jobId
                                const resumeUrl = applicant?.resume

                                const status = application.status || 'Pending'

                                return (
                                    <tr
                                        key={application._id}
                                        className='group hover:bg-violet-50/40 transition duration-200'
                                    >

                                        {/* Number */}
                                        <td className='py-5 px-6'>
                                            <span className='text-slate-400 font-semibold'>
                                                {String(index + 1).padStart(2, '0')}
                                            </span>
                                        </td>

                                        {/* Applicant */}
                                        <td className='py-5 px-6'>

                                            <div className='flex items-center gap-3'>

                                                {applicant?.image ? (

                                                    <img
                                                        src={applicant.image}
                                                        alt=''
                                                        className='w-11 h-11 rounded-full object-cover border-2 border-white shadow-sm ring-1 ring-slate-200'
                                                    />

                                                ) : (

                                                    <div className='w-11 h-11 rounded-full bg-violet-100 flex items-center justify-center'>
                                                        <UserRound size={22} className='text-violet-600' />
                                                    </div>

                                                )}

                                                <div>
                                                    <p className='font-semibold text-slate-800'>
                                                        {applicant?.name || 'Candidate'}
                                                    </p>

                                                    <p className='text-xs text-slate-400 mt-1'>
                                                        {applicant?.email || 'Applicant'}
                                                    </p>
                                                </div>

                                            </div>
                                        </td>

                                        {/* Job Title */}
                                        <td className='py-5 px-6'>

                                            <div className='flex items-center gap-2.5'>

                                                <div className='w-8 h-8 rounded-lg bg-violet-50 flex items-center justify-center'>
                                                    <BriefcaseBusiness size={15} className='text-violet-600' />
                                                </div>

                                                <span className='font-medium text-slate-700'>
                                                    {job?.title || 'Job unavailable'}
                                                </span>

                                            </div>
                                        </td>

                                        {/* Location */}
                                        <td className='py-5 px-6'>
                                            <div className='flex items-center gap-2 text-slate-500'>
                                                <MapPin size={15} className='text-slate-400' />
                                                {job?.location || '-'}
                                            </div>
                                        </td>

                                        {/* Resume */}
                                        <td className='py-5 px-6'>

                                            {resumeUrl ? (

                                                <a
                                                    href={resumeUrl}
                                                    target='_blank'
                                                    rel='noopener noreferrer'
                                                    className='inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-violet-50 text-violet-700 font-semibold text-xs border border-violet-100 hover:bg-violet-100 transition'
                                                >
                                                    <FileText size={15} />
                                                    View Resume
                                                    <Download size={14} />
                                                </a>

                                            ) : (

                                                <span className='text-slate-400 text-xs'>
                                                    Not uploaded
                                                </span>

                                            )}

                                        </td>

                                        {/* Current Status */}
                                        <td className='py-5 px-6'>

                                            <span
                                                className={`inline-flex px-3 py-1.5 rounded-full text-xs font-semibold border ${getStatusStyle(status)}`}
                                            >
                                                {status}
                                            </span>

                                        </td>

                                        {/* Status Update */}
                                        <td className='py-5 px-6'>

                                            <select
                                                aria-label='Change application status'
                                                value={status}
                                                disabled={updatingId === application._id}
                                                onChange={(e) =>
                                                    handleStatusChange(
                                                        application._id,
                                                        e.target.value
                                                    )
                                                }
                                                className='border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-700 text-xs font-medium focus:outline-none focus:border-violet-500 disabled:opacity-50'
                                            >
                                                <option value='Pending'>
                                                    Pending
                                                </option>
                                                <option value='Shortlisted'>
                                                    Shortlisted
                                                </option>
                                                <option value='Rejected'>
                                                    Rejected
                                                </option>
                                            </select>

                                        </td>

                                    </tr>
                                )
                            })}

                        </tbody>
                    </table>
                </div>

                {/* Footer */}
                <div className='px-5 sm:px-7 py-4 border-t border-slate-100 flex items-center justify-between'>

                    <p className='text-xs text-slate-400'>
                        Showing {applications.length} applications
                    </p>

                    <p className='text-xs font-medium text-violet-600'>
                        Powered by Hirvexa
                    </p>

                </div>

            </div>
        </div>
    )
}

export default ViewApplications
