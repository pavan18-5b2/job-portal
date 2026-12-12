
import React from 'react'
import { toast } from 'react-toastify'

const JobShareButtons = () => {

    const jobUrl = window.location.href

    // Copy job link
    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(jobUrl)
            toast.success('Job link copied!')
        } catch (error) {
            toast.error('Unable to copy job link')
        }
    }

    // Share on WhatsApp
    const shareWhatsApp = () => {
        const text = `Check out this job on Hirvexa: ${jobUrl}`

        window.open(
            `https://wa.me/?text=${encodeURIComponent(text)}`,
            '_blank',
            'noopener,noreferrer'
        )
    }

    // Share on LinkedIn
    const shareLinkedIn = () => {
        window.open(
            `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(jobUrl)}`,
            '_blank',
            'noopener,noreferrer'
        )
    }

    return (
        <div className="mt-6">

            <h3 className="text-lg font-semibold mb-3">
                Share This Job
            </h3>

            <div className="flex flex-wrap gap-3">

                <button
                    type="button"
                    onClick={copyLink}
                    className="px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                    🔗 Copy Link
                </button>

                <button
                    type="button"
                    onClick={shareWhatsApp}
                    className="px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200"
                >
                    WhatsApp
                </button>

                <button
                    type="button"
                    onClick={shareLinkedIn}
                    className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200"
                >
                    LinkedIn
                </button>

            </div>

        </div>
    )
}

export default JobShareButtons
