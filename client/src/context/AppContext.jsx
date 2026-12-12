
import {
    createContext,
    useState,
    useEffect,
    useCallback
} from 'react'

import axios from 'axios'
import { useAuth, useUser } from '@clerk/clerk-react'

export const AppContext = createContext()

// Support components using the old context name
export const AppConstant = AppContext

export const AppContextProvider = ({ children }) => {

    const backendUrl = import.meta.env.VITE_BACKEND_URL

    // Clerk Authentication
    const { user, isLoaded } = useUser()
    const { getToken } = useAuth()

    // ====================================
    // SEARCH STATE
    // ====================================

    const [searchFilter, setSearchFilter] = useState({
        title: '',
        location: ''
    })

    const [isSearched, setIsSearched] = useState(false)

    // ====================================
    // JOBS STATE
    // ====================================

    const [jobs, setJobs] = useState([])
    const [loadingJobs, setLoadingJobs] = useState(false)
    const [jobsError, setJobsError] = useState(null)

    // ====================================
    // RECRUITER LOGIN
    // ====================================

    const [showRecruiterLogin, setShowRecruiterLogin] =
        useState(false)

    const [companyToken, setCompanyToken] = useState(() => {
        return localStorage.getItem('companyToken') || null
    })

    const [companyData, setCompanyData] = useState(null)

    // ====================================
    // CANDIDATE STATE
    // ====================================

    const [userData, setUserData] = useState(null)

    const [userApplications, setUserApplications] =
        useState([])

    const baseUrl = backendUrl?.replace(/\/+$/, '')

    // ====================================
    // FETCH ALL JOBS
    // ====================================

    const fetchJobs = useCallback(async () => {

        try {

            setLoadingJobs(true)
            setJobsError(null)

            if (!baseUrl) {
                throw new Error('Backend URL is not configured')
            }

            const response = await fetch(
                `${baseUrl}/api/jobs`
            )

            const data = await response.json()

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || 'Failed to fetch jobs'
                )
            }

            setJobs(data.jobs || [])

        } catch (error) {

            console.error(
                'Fetch Jobs Error:',
                error.message
            )

            setJobsError(error.message)
            setJobs([])

        } finally {

            setLoadingJobs(false)

        }

    }, [baseUrl])

    // ====================================
    // SAVE COMPANY TOKEN
    // ====================================

    useEffect(() => {

        if (companyToken) {

            localStorage.setItem(
                'companyToken',
                companyToken
            )

        } else {

            localStorage.removeItem('companyToken')
            setCompanyData(null)

        }

    }, [companyToken])

    // ====================================
    // FETCH COMPANY DATA
    // ====================================

    useEffect(() => {

        if (!companyToken || !baseUrl) return

        const controller = new AbortController()

        const fetchCompanyData = async () => {

            try {

                const response = await fetch(
                    `${baseUrl}/api/company/company`,
                    {
                        headers: {
                            Authorization: `Bearer ${companyToken}`
                        },
                        signal: controller.signal
                    }
                )

                if (controller.signal.aborted) return

                if (response.status === 401) {
                    setCompanyToken(null)
                    return
                }

                const data = await response.json()

                if (!response.ok || !data.success) {
                    throw new Error(
                        data.message ||
                        'Failed to fetch company'
                    )
                }

                setCompanyData(data.company)

            } catch (error) {

                if (
                    error.name !== 'AbortError' &&
                    !controller.signal.aborted
                ) {
                    console.error(
                        'Fetch Company Error:',
                        error.message
                    )
                }

            }

        }

        fetchCompanyData()

        return () => controller.abort()

    }, [companyToken, baseUrl])

    // ====================================
    // FETCH CANDIDATE USER DATA
    // ====================================

    const fetchUserData = useCallback(async (signal) => {

        try {

            if (!user?.id) {
                setUserData(null)
                return
            }

            if (!baseUrl) {
                throw new Error(
                    'Backend URL is not configured'
                )
            }

            // Get Clerk authentication token
            const token = await getToken()

            if (signal?.aborted) return

            if (!token) {
                throw new Error(
                    'Authentication token not available'
                )
            }

            // Fetch user details from MongoDB
            const { data } = await axios.get(
                `${baseUrl}/api/user/user`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    signal
                }
            )

            if (signal?.aborted) return

            if (data.success) {

                setUserData(
                    data.user || data.userData || null
                )

                console.log(
                    'User data fetched successfully'
                )

            } else {

                throw new Error(
                    data.message ||
                    'Failed to fetch user data'
                )

            }

        } catch (error) {

            if (signal?.aborted || axios.isCancel(error)) {
                return
            }

            console.error(
                'Fetch User Data Error:',
                error.response?.data?.message ||
                error.message
            )

            setUserData(null)

        }

    }, [user?.id, getToken, baseUrl])

    // ====================================
    // FETCH USER DATA AFTER CLERK LOGIN
    // ====================================

    useEffect(() => {

        if (!isLoaded) return

        // Clear previous candidate data
        setUserData(null)
        setUserApplications([])

        if (!user?.id) return

        const controller = new AbortController()

        fetchUserData(controller.signal)

        return () => controller.abort()

    }, [isLoaded, user?.id, fetchUserData])

    // ====================================
    // FETCH JOBS ON PAGE LOAD
    // ====================================

    useEffect(() => {

        fetchJobs()

    }, [fetchJobs])

    // ====================================
    // COMPANY LOGOUT
    // ====================================

    const logoutCompany = () => {

        setCompanyToken(null)
        setCompanyData(null)

        localStorage.removeItem('companyToken')

    }

    // ====================================
    // CONTEXT VALUES
    // ====================================

    const value = {

        backendUrl,

        // Search
        searchFilter,
        setSearchFilter,

        isSearched,
        setIsSearched,

        // Jobs
        jobs,
        setJobs,
        fetchJobs,
        loadingJobs,
        jobsError,

        // Recruiter Login Popup
        showRecruiterLogin,
        setShowRecruiterLogin,

        // Recruiter Authentication
        companyToken,
        setCompanyToken,

        companyData,
        setCompanyData,

        logoutCompany,

        // Candidate Information
        userData,
        setUserData,
        fetchUserData,

        // Candidate Applications
        userApplications,
        setUserApplications
    }

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    )
}
