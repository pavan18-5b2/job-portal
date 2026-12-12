
import React, { useEffect, useState, useContext } from 'react'
import { assets } from '../assets/assets'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'

const RecruiterLogin = () => {

    const navigate = useNavigate()

    const [state, setState] = useState('Login')
    const [name, setName] = useState('')
    const [password, setPassword] = useState('')
    const [email, setEmail] = useState('')
    const [image, setImage] = useState(null)
    const [imagePreview, setImagePreview] = useState('')
    const [isTextDataSubmitted, setIsTextDataSubmitted] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const {
        setShowRecruiterLogin,
        backendUrl,
        setCompanyToken,
        setCompanyData
    } = useContext(AppContext)

    // Handle Login and Sign Up
    const onSubmitHandler = async (e) => {
        e.preventDefault()
        setError('')

        // First step of Sign Up
        if (state === 'Sign Up' && !isTextDataSubmitted) {
            setIsTextDataSubmitted(true)
            return
        }

        // Check company logo
        if (state === 'Sign Up' && !image) {
            setError('Please upload your company logo')
            toast.error('Please upload your company logo')
            return
        }

        if (!backendUrl) {
            setError('Backend URL is not configured')
            toast.error('Backend URL is not configured')
            return
        }

        const baseUrl = backendUrl.replace(/\/+$/, '')

        try {
            setLoading(true)

            let data

            if (state === 'Login') {

                // Company Login API
                const response = await axios.post(
                    `${baseUrl}/api/company/login`,
                    {
                        email,
                        password
                    }
                )

                data = response.data

            } else {

                // Company Registration API
                const formData = new FormData()

                formData.append('name', name)
                formData.append('email', email)
                formData.append('password', password)
                formData.append('image', image)

                const response = await axios.post(
                    `${backendUrl}/api/company/register`,
                    formData
                )

                data = response.data
            }

            if (data.success && data.token) {

                // Save company token
                setCompanyToken(data.token)

                // Save company details
                setCompanyData(data.company)

                // Store JWT locally
                localStorage.setItem(
                    'companyToken',
                    data.token
                )

                // Success notification
                toast.success(
                    state === 'Login'
                        ? 'Login successful!'
                        : 'Company registered successfully!'
                )

                // Close popup
                setShowRecruiterLogin(false)

                // Navigate to dashboard
                navigate('/dashboard')

            } else {
                const message = data.message || 'Authentication failed'

                setError(message)
                toast.error(message)
            }

        } catch (err) {

            const message =
                err.response?.data?.message ||
                'Something went wrong. Please try again.'

            console.error('Authentication error:', message)

            setError(message)
            toast.error(message)

        } finally {
            setLoading(false)
        }
    }

    // Preview company logo
    useEffect(() => {

        if (!image) {
            setImagePreview('')
            return
        }

        const url = URL.createObjectURL(image)

        setImagePreview(url)

        return () => URL.revokeObjectURL(url)

    }, [image])

    // Prevent background scrolling
    useEffect(() => {

        const previousOverflow = document.body.style.overflow

        document.body.style.overflow = 'hidden'

        return () => {
            document.body.style.overflow = previousOverflow
        }

    }, [])

    // Switch between Login and Sign Up
    const switchState = (newState) => {
        setState(newState)
        setIsTextDataSubmitted(false)
        setError('')
    }

    return (
        <div className='fixed inset-0 z-50 backdrop-blur-md bg-slate-950/60 flex justify-center items-center px-4 py-6'>

            <form
                onSubmit={onSubmitHandler}
                className='relative bg-white w-full max-w-md p-7 sm:p-10 rounded-3xl text-slate-500 shadow-2xl border border-white/50 overflow-hidden'
            >

                {/* Top Gradient Design */}
                <div className='absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-600 via-violet-500 to-purple-500'></div>

                {/* Logo / Heading */}
                <div className='text-center mt-2'>

                    <div className='inline-flex items-center justify-center w-14 h-14 bg-violet-50 rounded-2xl mb-4'>
                        <img
                            src={assets.suitcase_icon}
                            alt="Recruiter"
                            className='w-7'
                        />
                    </div>

                    <h1 className='text-2xl sm:text-3xl text-gray-900 font-bold tracking-tight'>
                        Recruiter {state}
                    </h1>

                    <p className='text-sm text-gray-500 mt-2'>
                        {state === 'Login'
                            ? 'Welcome back! Please sign in to continue.'
                            : 'Create your recruiter account to get started.'}
                    </p>

                </div>

                {/* Company Logo Upload */}
                {state === 'Sign Up' && isTextDataSubmitted
                    ? (
                        <div className='flex items-center gap-5 my-10 bg-violet-50 border border-violet-100 p-5 rounded-2xl'>

                            <label
                                htmlFor="image"
                                className='cursor-pointer shrink-0'
                            >

                                <img
                                    className='w-20 h-20 rounded-2xl object-cover border-2 border-white shadow-md'
                                    src={imagePreview || assets.upload_area}
                                    alt="Company logo preview"
                                />

                                <input
                                    onChange={(e) => {

                                        const file = e.target.files?.[0]

                                        if (!file) return

                                        if (!['image/png', 'image/jpeg'].includes(file.type)) {
                                            setError('Only PNG and JPG images are allowed')
                                            toast.error('Only PNG and JPG images are allowed')
                                            e.target.value = ''
                                            return
                                        }

                                        if (file.size > 5 * 1024 * 1024) {
                                            setError('Image must be smaller than 5 MB')
                                            toast.error('Image must be smaller than 5 MB')
                                            e.target.value = ''
                                            return
                                        }

                                        setImage(file)
                                        setError('')
                                    }}
                                    type="file"
                                    id="image"
                                    accept="image/png,image/jpeg"
                                    hidden
                                />

                            </label>

                            <div>
                                <p className='font-semibold text-gray-800'>
                                    Upload Company Logo
                                </p>

                                <p className='text-xs text-gray-500 mt-1'>
                                    Choose your company image.
                                </p>
                            </div>

                        </div>
                    )
                    : (
                        <>

                            {/* Company Name */}
                            {state !== 'Login' && (
                                <div className='border border-gray-200 bg-gray-50 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100 px-4 py-3.5 flex items-center gap-3 rounded-xl mt-7 transition-all'>

                                    <img
                                        src={assets.person_icon}
                                        alt=""
                                        className='w-5 opacity-60'
                                    />

                                    <input
                                        className='outline-none text-sm w-full bg-transparent text-gray-800'
                                        onChange={(e) => setName(e.target.value)}
                                        value={name}
                                        type="text"
                                        placeholder="Company Name"
                                        required
                                    />

                                </div>
                            )}

                            {/* Email */}
                            <div className='border border-gray-200 bg-gray-50 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100 px-4 py-3.5 flex items-center gap-3 rounded-xl mt-5 transition-all'>

                                <img
                                    src={assets.email_icon}
                                    alt=""
                                    className='w-5 opacity-60'
                                />

                                <input
                                    className='outline-none text-sm w-full bg-transparent text-gray-800'
                                    onChange={(e) => setEmail(e.target.value)}
                                    value={email}
                                    type="email"
                                    placeholder="Email Id"
                                    required
                                />

                            </div>

                            {/* Password */}
                            <div className='border border-gray-200 bg-gray-50 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100 px-4 py-3.5 flex items-center gap-3 rounded-xl mt-5 transition-all'>

                                <img
                                    src={assets.lock_icon}
                                    alt=""
                                    className='w-5 opacity-60'
                                />

                                <input
                                    className='outline-none text-sm w-full bg-transparent text-gray-800'
                                    onChange={(e) => setPassword(e.target.value)}
                                    value={password}
                                    type="password"
                                    placeholder="Password"
                                    required
                                />

                            </div>

                        </>
                    )
                }

                {/* Error Message */}
                {error && (
                    <p
                        role="alert"
                        className='text-red-500 text-sm mt-4 text-center'
                    >
                        {error}
                    </p>
                )}

                {/* Forgot Password */}
                {state === 'Login' && (
                    <p className='text-sm text-violet-600 mt-5 text-right font-medium'>
                        Forgot Password?
                    </p>
                )}

                {/* Submit Button */}
                <button
                    type="submit"
                    disabled={loading}
                    className='bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 transition-all duration-300 w-full text-white py-3.5 rounded-xl font-semibold shadow-lg shadow-violet-200 hover:shadow-violet-300 mt-7 disabled:opacity-60'
                >
                    {loading
                        ? 'Please wait...'
                        : state === 'Login'
                            ? 'Login'
                            : isTextDataSubmitted
                                ? 'Create Account'
                                : 'Next'}
                </button>

                {/* Switch Login / Sign Up */}
                {state === 'Login'
                    ? (
                        <p className='mt-7 text-center text-sm text-gray-500'>
                            Don't have an account?

                            <span
                                className='text-violet-600 cursor-pointer ml-1 font-semibold hover:text-indigo-700'
                                onClick={() => switchState('Sign Up')}
                            >
                                Sign Up
                            </span>
                        </p>
                    )
                    : (
                        <p className='mt-7 text-center text-sm text-gray-500'>
                            Already have an account?

                            <span
                                className='text-violet-600 cursor-pointer ml-1 font-semibold hover:text-indigo-700'
                                onClick={() => switchState('Login')}
                            >
                                Login
                            </span>
                        </p>
                    )
                }

                {/* Close Button */}
                <img
                    onClick={() => setShowRecruiterLogin(false)}
                    className='absolute top-6 right-6 cursor-pointer w-5 opacity-60 hover:opacity-100 transition'
                    src={assets.cross_icon}
                    alt="Close"
                />

            </form>
        </div>
    )
}

export default RecruiterLogin
