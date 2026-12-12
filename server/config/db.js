import mongoose from 'mongoose';

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI, {
            dbName: 'test'
        });

        console.log('Database Connected');
        console.log('Database:', mongoose.connection.name);

    } catch (error) {
        console.error('MongoDB error:', error.message);
        process.exit(1);
    }
};

export default connectDB;