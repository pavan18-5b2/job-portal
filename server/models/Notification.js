
import mongoose from 'mongoose'

const notificationSchema = new mongoose.Schema(
    {
        userId: {
            type: String,
            required: true,
            index: true
        },

        type: {
            type: String,
            enum: ['application', 'job', 'interview'],
            required: true
        },

        title: {
            type: String,
            required: true
        },

        message: {
            type: String,
            required: true
        },

        link: {
            type: String,
            default: '/applications'
        },

        isRead: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
)

notificationSchema.index({
    userId: 1,
    createdAt: -1
})

const Notification =
    mongoose.models.Notification ||
    mongoose.model('Notification', notificationSchema)

export default Notification
