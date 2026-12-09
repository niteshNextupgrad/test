
import cloudinary from '../config/cloudinary.js';
import { Readable } from 'stream';

const uploadToCloudinary = (file, folder) => new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder, resource_type: 'image' }, (error, result) => {
        if (error) return reject(error);
        resolve({ url: result.secure_url, publicId: result.public_id });
    });
    Readable.from(file.buffer).pipe(stream);
});

const uploadImages = async (req, res) => {
    try {
        const files = req.files || [];
        if (!files.length) return res.status(400).json({ success: false, message: 'Select at least one image to upload.' });
        if (files.length > 10) return res.status(400).json({ success: false, message: 'You can upload a maximum of 10 images.' });
        const folder = req.path.includes('/banners') ? 'mystore/banners' : 'mystore/products';
        const data = await Promise.all(files.map((file) => uploadToCloudinary(file, folder)));
        return res.status(200).json({ success: true, message: 'Images uploaded successfully.', data });
    } catch (error) {
        console.error('Image upload error:', error);
        return res.status(500).json({ success: false, message: 'One or more images could not be uploaded.' });
    }
};

const uploadImage = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Please select an image to upload.',
            });
        }

        // Select a fixed Cloudinary folder based on the admin route.
        const folder = req.path.includes('/banners')
    ? 'mystore/banners'
    : 'mystore/products';

        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder,
                resource_type: 'image',
            },
            (error, result) => {
                if (error) {
                    console.error('Cloudinary upload error:', error);

                    return res.status(500).json({
                        success: false,
                        message: 'Image upload failed. Please try again.',
                    });
                }

                return res.status(200).json({
                    success: true,
                    message: 'Image uploaded successfully.',
                    data: {
                        url: result.secure_url,
                        publicId: result.public_id,
                    },
                });
            }
        );

        Readable.from(req.file.buffer).pipe(uploadStream);

    } catch (error) {
        console.error('Image upload error:', error);

        return res.status(500).json({
            success: false,
            message: 'Something went wrong while uploading the image.',
        });
    }
};

export { uploadImage, uploadImages };
