import multer from 'multer';
const storage = multer.memoryStorage();

const fileFilter = (_req, file, callback) => {
    const allowedTyepes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

    if (allowedTyepes.includes(file.mimetype)) {
        callback(null, true);
    } else {
        callback(new Error('Invalid file type. Only JPEG, JPG, PNG, WEBP and GIF are allowed.'), false);
    }
}
const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } }); // 5MB limit


export default upload;