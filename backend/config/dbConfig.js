import mongoose from "mongoose";

const dbConnect = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URL);

        if (conn) console.log(`DB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error("Failed to connect to DB:", error.message);
        throw error;
    }
};

export default dbConnect;