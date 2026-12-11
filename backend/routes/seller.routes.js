import express from "express";
import { protect, sellerOrAdmin } from "../middleware/auth.middleware.js";
import { getSellerDashboard } from "../controllers/seller/dashboard.controller.js";
import { getSellerProducts, assertOwnProduct, deleteSellerProduct, getSellerOrders, updateSellerOrderStatus, getSellerReviews, replyToSellerReview, reportSellerReview, restoreSellerProduct } from "../controllers/seller/seller.controller.js";
import { createProduct, updateProduct, importProductsCsv } from "../controllers/admin/product.controller.js";
import upload from "../middleware/upload.middleware.js";
import cloudinary from "../config/cloudinary.js";
import { Readable } from "stream";
const router=express.Router();
router.use(protect,sellerOrAdmin);
router.get("/dashboard",getSellerDashboard);
router.get("/products",getSellerProducts);
router.post("/products/import.csv",express.text({type:["text/csv","text/plain"],limit:"5mb"}),(req,_res,next)=>{req.body={csv:req.body};next();},importProductsCsv);
router.post("/products/upload",upload.array("images",10),async(req,res)=>{
  try{
    const files=req.files||[];
    if(!files.length)return res.status(400).json({success:false,message:"Select images to upload"});
    const data=await Promise.all(files.map(file=>new Promise((resolve,reject)=>{
      const stream=cloudinary.uploader.upload_stream({folder:"mystore/products",resource_type:"image"},(error,result)=>error?reject(error):resolve({url:result.secure_url,publicId:result.public_id}));
      Readable.from(file.buffer).pipe(stream);
    })));
    return res.json({success:true,data});
  }catch(error){return res.status(500).json({success:false,message:error.message});}
});
router.post("/products",createProduct);
router.put("/products/:id",assertOwnProduct,updateProduct);
router.patch("/products/:id/restore",assertOwnProduct,restoreSellerProduct);
router.delete("/products/:id",assertOwnProduct,deleteSellerProduct);
router.get("/reviews",getSellerReviews);
router.post("/reviews/:reviewId/reply",replyToSellerReview);
router.post("/reviews/:reviewId/report",reportSellerReview);
router.get("/orders",getSellerOrders);
router.patch("/orders/:id/status",updateSellerOrderStatus);
export default router;
