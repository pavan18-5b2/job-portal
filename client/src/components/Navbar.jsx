
import React, {
    useContext,
    useState,
    useEffect,
    useCallback,
    useRef
} from 'react'

import {
    useClerk,
    UserButton,
    useUser,
    useAuth
} from '@clerk/clerk-react'

import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { AppContext } from '../context/AppContext'

const Navbar = () => {

    const navigate = useNavigate()

    const { openSignIn } = useClerk()
    const { user } = useUser()
    const { isLoaded, isSignedIn, getToken } = useAuth()

    const {
        backendUrl,
        setShowRecruiterLogin,
        companyToken,
        companyData,
        setCompanyToken,
        setCompanyData
    } = useContext(AppContext)

    // Notification states
    const [notifications, setNotifications] = useState([])
    const [unreadCount, setUnreadCount] = useState(0)
    const [showNotifications, setShowNotifications] =
        useState(false)

    const [notificationLoading, setNotificationLoading] =
        useState(false)

    const [notificationError, setNotificationError] =
        useState('')

    const notificationRef = useRef(null)

    const baseUrl = backendUrl?.replace(/\/+$/, '')

    // ====================================
    // 1. RECRUITER LOGOUT
    // ====================================

    const handleRecruiterLogout = () => {

        localStorage.removeItem('companyToken')

        setCompanyToken(null)
        setCompanyData(null)

        navigate('/')
    }

    // ====================================
    // 2. FETCH NOTIFICATIONS
    // ====================================

    const fetchNotifications = useCallback(
        async ({ signal, silent = false } = {}) => {

            if (!baseUrl || !isSignedIn) return

            try {
                if (!silent) {
                    setNotificationLoading(true)
                }

                const token = await getToken()

                if (signal?.aborted) return

                if (!token) {
                    throw new Error(
                        'Clerk authentication token unavailable'
                    )
                }

                const { data } = await axios.get(
                    `${baseUrl}/api/user/notifications`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        },
                        signal
                    }
                )

                if (signal?.aborted) return

                if (data.success) {
                    setNotifications(data.notifications || [])
                    setUnreadCount(data.unreadCount || 0)
                    setNotificationError('')
                } else {
                    throw new Error(
                        data.message ||
                        'Failed to load notifications'
                    )
                }

            } catch (error) {

                if (
                    signal?.aborted ||
                    axios.isCancel(error)
                ) return

                console.error(
                    'Notification Error:',
                    error.response?.data || error.message
                )

                setNotificationError(
                    error.response?.data?.message ||
                    'Unable to load notifications'
                )

            } finally {

                if (!silent && !signal?.aborted) {
                    setNotificationLoading(false)
                }
            }
        },
        [baseUrl, isSignedIn, getToken]
    )

    // ====================================
    // 3. LOAD & REFRESH NOTIFICATIONS
    // ====================================

    useEffect(() => {

        if (!isLoaded) return

        if (!isSignedIn || !user) {
            setNotifications([])
            setUnreadCount(0)
            setShowNotifications(false)
            setNotificationError('')
            setNotificationLoading(false)
            return
        }

        const controller = new AbortController()

        fetchNotifications({
            signal: controller.signal
        })

        // Refresh notifications every 30 seconds
        const interval = setInterval(() => {
            fetchNotifications({
                signal: controller.signal,
                silent: true
            })
        }, 30000)

        return () => {
            clearInterval(interval)
            controller.abort()
        }

    }, [
        isLoaded,
        isSignedIn,
        user?.id,
        fetchNotifications
    ])

    // ====================================
    // 4. CLOSE DROPDOWN ON OUTSIDE CLICK
    // ====================================

    useEffect(() => {

        if (!showNotifications) return

        const handleOutsideClick = (event) => {
            if (
                notificationRef.current &&
                !notificationRef.current.contains(event.target)
            ) {
                setShowNotifications(false)
            }
        }

        const handleEscape = (event) => {
            if (event.key === 'Escape') {
                setShowNotifications(false)
            }
        }

        document.addEventListener(
            'mousedown',
            handleOutsideClick
        )

        document.addEventListener('keydown', handleEscape)

        return () => {
            document.removeEventListener(
                'mousedown',
                handleOutsideClick
            )

            document.removeEventListener(
                'keydown',
                handleEscape
            )
        }

    }, [showNotifications])

    // ====================================
    // 5. MARK SINGLE NOTIFICATION AS READ
    // ====================================

    const handleNotificationClick = async (notification) => {

        setShowNotifications(false)

        // Only allow internal application links
        const target =
            typeof notification.link === 'string' &&
            notification.link.startsWith('/') &&
            !notification.link.startsWith('//') &&
            !notification.link.includes('\\')
                ? notification.link
                : '/applications'

        if (!notification.isRead) {
            try {
                const token = await getToken()

                if (!token) {
                    throw new Error('Please sign in again')
                }

                await axios.patch(
                    `${baseUrl}/api/user/notifications/${notification._id}/read`,
                    {},
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                )

                setNotifications(previous =>
                    previous.map(item =>
                        item._id === notification._id
                            ? { ...item, isRead: true }
                            : item
                    )
                )

                setUnreadCount(previous =>
                    Math.max(0, previous - 1)
                )

            } catch (error) {
                console.error(
                    'Mark Notification Read Error:',
                    error.response?.data || error.message
                )
            }
        }

        navigate(target)
    }

    // ====================================
    // 6. MARK ALL NOTIFICATIONS AS READ
    // ====================================

    const markAllAsRead = async () => {

        if (!unreadCount) return

        try {
            const token = await getToken()

            if (!token) {
                throw new Error('Please sign in again')
            }

            const { data } = await axios.patch(
                `${baseUrl}/api/user/notifications/read-all`,
                {},
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            )

            if (!data.success) {
                throw new Error(
                    data.message || 'Failed to mark as read'
                )
            }

            setNotifications(previous =>
                previous.map(item => ({
                    ...item,
                    isRead: true
                }))
            )

            setUnreadCount(0)
            setNotificationError('')

        } catch (error) {

            console.error(
                'Mark All Read Error:',
                error.response?.data || error.message
            )

            setNotificationError(
                'Unable to mark notifications as read'
            )
        }
    }

    // ====================================
    // 7. NAVBAR UI
    // ====================================

    return (
        <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100">

            <div className="container px-4 2xl:px-20 mx-auto">

                <div className="flex justify-between items-center py-4 gap-4">

                    {/* HIRVEXA BRANDING */}

                    <Link to="/" className="flex items-center gap-2">

                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 flex items-center justify-center shadow-md">

                            <span className="text-white text-2xl font-bold">
                                H
                            </span>

                        </div>

                        <span className="text-2xl font-extrabold tracking-tight text-gray-900">
                            Hirvexa
                            <span className="text-violet-600">.</span>
                        </span>

                    </Link>

                    {/* DESKTOP NAVIGATION */}

                    <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-600">

                        <Link
                            to="/"
                            className="hover:text-violet-600 transition"
                        >
                            Home
                        </Link>

                        <a
                            href="/#jobs"
                            className="hover:text-violet-600 transition"
                        >
                            Find Jobs
                        </a>

                        <a
                            href="/#companies"
                            className="hover:text-violet-600 transition"
                        >
                            Companies
                        </a>

                        <Link
                            to="/saved-jobs"
                            className="hover:text-violet-600 transition flex items-center gap-2"
                        >
                            ❤️ Saved Jobs
                        </Link>

                    </div>

                    {/* AUTHENTICATION */}

                    <div className="flex items-center gap-4">

                        {/* MOBILE SAVED JOBS */}

                        <Link
                            to="/saved-jobs"
                            className="md:hidden text-violet-600 text-xl"
                            aria-label="Saved Jobs"
                            title="Saved Jobs"
                        >
                            ♡
                        </Link>

                        {/* RECRUITER AUTHENTICATION */}

                        {!companyToken ? (

                            <button
                                type="button"
                                onClick={() => setShowRecruiterLogin(true)}
                                className="block text-sm font-semibold text-gray-600 hover:text-violet-600 transition"
                            >
                                Recruiter Login
                            </button>

                        ) : (

                            <div className="flex items-center gap-3">

                                <Link
                                    to="/dashboard"
                                    className="text-sm font-semibold text-violet-600 hover:text-indigo-700 transition"
                                >
                                    {companyData?.name || 'Dashboard'}
                                </Link>

                                <button
                                    type="button"
                                    onClick={handleRecruiterLogout}
                                    className="text-sm font-semibold text-red-500 hover:text-red-700 transition"
                                >
                                    Logout
                                </button>

                            </div>

                        )}

                        {/* CLERK CANDIDATE AUTHENTICATION */}

                        {user ? (

                            <div className="flex items-center gap-4">

                                <Link
                                    to="/applications"
                                    className="hidden sm:block text-sm font-semibold text-gray-700 hover:text-violet-600 transition"
                                >
                                    Applied Jobs
                                </Link>

                                {/* ====================================
                                    SMART NOTIFICATION BELL
                                ==================================== */}

                                {isSignedIn && (

                                    <div
                                        className="relative"
                                        ref={notificationRef}
                                    >

                                        <button
                                            type="button"
                                            onClick={() => {
                                                const nextOpen = !showNotifications
                                                setShowNotifications(nextOpen)

                                                if (nextOpen) {
                                                    fetchNotifications()
                                                }
                                            }}
                                            aria-label={`Notifications, ${unreadCount} unread`}
                                            aria-expanded={showNotifications}
                                            aria-haspopup="true"
                                            className="relative flex items-center justify-center w-10 h-10 rounded-full bg-violet-50 hover:bg-violet-100 border border-violet-100 transition"
                                            title="Notifications"
                                        >

                                            <span className="text-xl" aria-hidden="true">
                                                🔔
                                            </span>

                                            {unreadCount > 0 && (

                                                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold min-w-5 h-5 px-1 rounded-full flex items-center justify-center border-2 border-white">

                                                    {unreadCount > 99
                                                        ? '99+'
                                                        : unreadCount}

                                                </span>

                                            )}

                                        </button>

                                        {/* NOTIFICATIONS DROPDOWN */}

                                        {showNotifications && (

                                            <div className="fixed right-4 top-16 w-[calc(100vw-2rem)] sm:absolute sm:right-0 sm:top-12 sm:w-96 bg-white border border-violet-100 rounded-2xl shadow-2xl overflow-hidden z-[60]">

                                                {/* DROPDOWN HEADER */}

                                                <div className="flex items-center justify-between gap-3 px-5 py-4 bg-gradient-to-r from-violet-50 to-indigo-50 border-b border-violet-100">

                                                    <div>
                                                        <h3 className="font-bold text-gray-900">
                                                            Notifications
                                                        </h3>

                                                        <p className="text-xs text-gray-500">
                                                            {unreadCount} unread
                                                        </p>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={markAllAsRead}
                                                        disabled={unreadCount === 0}
                                                        className="text-xs font-semibold text-violet-600 hover:text-violet-800 disabled:opacity-40"
                                                    >
                                                        Mark all as read
                                                    </button>

                                                </div>

                                                {/* LOADING */}

                                                {notificationLoading && (
                                                    <p className="text-sm text-gray-500 text-center py-4">
                                                        Loading notifications...
                                                    </p>
                                                )}

                                                {/* ERROR */}

                                                {notificationError && (
                                                    <p className="text-xs text-red-600 px-5 py-3 bg-red-50">
                                                        {notificationError}
                                                    </p>
                                                )}

                                                {/* NOTIFICATION LIST */}

                                                <div className="max-h-80 overflow-y-auto">

                                                    {!notificationLoading &&
                                                        notifications.length === 0 &&
                                                        !notificationError && (

                                                            <div className="text-center px-5 py-10">

                                                                <div className="text-3xl mb-3">
                                                                    🔔
                                                                </div>

                                                                <p className="font-semibold text-gray-700">
                                                                    No notifications yet
                                                                </p>

                                                                <p className="text-sm text-gray-400 mt-1">
                                                                    Your job updates will appear here.
                                                                </p>

                                                            </div>

                                                        )}

                                                    {notifications.map(notification => (

                                                        <button
                                                            key={notification._id}
                                                            type="button"
                                                            onClick={() =>
                                                                handleNotificationClick(notification)
                                                            }
                                                            className={`w-full text-left px-5 py-4 border-b border-gray-100 hover:bg-violet-50 transition ${
                                                                notification.isRead
                                                                    ? 'bg-white'
                                                                    : 'bg-violet-50/70'
                                                            }`}
                                                        >

                                                            <div className="flex items-start gap-3">

                                                                <span className="text-xl">

                                                                    {notification.type === 'job'
                                                                        ? '💼'
                                                                        : notification.type === 'interview'
                                                                            ? '📅'
                                                                            : '✅'}

                                                                </span>

                                                                <div className="flex-1 min-w-0">

                                                                    <div className="flex items-start justify-between gap-2">

                                                                        <p className="font-semibold text-sm text-gray-900">
                                                                            {notification.title}
                                                                        </p>

                                                                        {!notification.isRead && (
                                                                            <span className="w-2 h-2 rounded-full bg-violet-600 shrink-0 mt-1" />
                                                                        )}

                                                                    </div>

                                                                    <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                                                                        {notification.message}
                                                                    </p>

                                                                    <p className="text-[11px] text-gray-400 mt-2">
                                                                        {notification.createdAt
                                                                            ? new Date(
                                                                                notification.createdAt
                                                                            ).toLocaleString()
                                                                            : ''}
                                                                    </p>

                                                                </div>

                                                            </div>

                                                        </button>

                                                    ))}

                                                </div>

                                                {/* DROPDOWN FOOTER */}

                                                <div className="px-5 py-3 border-t border-gray-100 text-center">

                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setShowNotifications(false)
                                                            navigate('/applications')
                                                        }}
                                                        className="text-sm text-violet-600 font-semibold hover:text-violet-800"
                                                    >
                                                        View Applied Jobs
                                                    </button>

                                                </div>

                                            </div>

                                        )}

                                    </div>

                                )}

                                <div className="hidden sm:block h-6 w-px bg-gray-200" />

                                <span className="hidden md:block text-sm text-gray-600">
                                    Hi, {user.firstName || 'User'}
                                </span>

                                <UserButton />

                            </div>

                        ) : (

                            <button
                                type="button"
                                onClick={() => openSignIn()}
                                className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white px-5 sm:px-7 py-2.5 rounded-full text-sm font-semibold shadow-md hover:shadow-lg hover:scale-105 transition duration-300"
                            >
                                Login / Sign Up
                            </button>

                        )}

                    </div>

                </div>

            </div>

        </nav>
    )
}

export default Navbar
