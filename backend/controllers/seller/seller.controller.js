import mongoose from "mongoose";
import Product from "../../models/product.model.js";
import Order from "../../models/order.model.js";
import Cart from "../../models/cart.model.js";
import Wishlist from "../../models/wishlist.model.js";
import Review from "../../models/review.model.js";
import Category from "../../models/category.model.js";
import User from "../../models/user.model.js";
import { notifyOrderStatus } from "../../services/notification.service.js";

const statuses=["PENDING","CONFIRMED","PROCESSING","PACKED","SHIPPED","OUT_FOR_DELIVERY","DELIVERED"];
export const getSellerProducts=async(req,res)=>{
  try{
    const page=Math.max(1,Number.parseInt(req.query.page,10)||1);
    const limit=Math.min(100,Math.max(1,Number.parseInt(req.query.limit,10)||20));
    const filter={seller:req.user.id};
    if(req.query.status==='active') filter.isActive=true;
    if(req.query.status==='inactive') filter.isActive=false;
    if(req.query.stock==='out') filter.stock={$lte:0};
    if(req.query.stock==='low') filter.stock={$gt:0,$lte:5};
    if(req.query.stock==='available') filter.stock={$gt:5};
    if(req.query.category && mongoose.isValidObjectId(req.query.category)) filter.category=req.query.category;
    if(req.query.q){const escaped=String(req.query.q).trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const matchingCategories=await Category.find({name:{$regex:escaped,$options:'i'}}).distinct('_id');filter.$or=[{name:{$regex:escaped,$options:'i'}},{brand:{$regex:escaped,$options:'i'}},{'variants.sku':{$regex:escaped,$options:'i'}},{category:{$in:matchingCategories}}];}
    const [items,total]=await Promise.all([Product.find(filter).populate("category","name").sort({createdAt:-1}).skip((page-1)*limit).limit(limit),Product.countDocuments(filter)]);
    return res.json({success:true,data:items,pagination:{page,limit,total,pages:Math.ceil(total/limit)}});
  }catch(e){return res.status(500).json({success:false,message:e.message});}
};

export const getSellerReviews=async(req,res)=>{
  try{
    const page=Math.max(1,parseInt(req.query.page,10)||1);
    const limit=Math.min(100,Math.max(1,parseInt(req.query.limit,10)||20));
    const productIds=await Product.find({seller:req.user.id}).distinct('_id');
    const filter={product:{$in:productIds}};
    if(req.query.rating) filter.rating=Number(req.query.rating);
    if(req.query.status && ['PENDING','APPROVED','REJECTED'].includes(req.query.status)) filter.moderationStatus=req.query.status;
    if(req.query.product && mongoose.isValidObjectId(req.query.product)) filter.product=req.query.product;
    if(req.query.q){const q=String(req.query.q).trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const matchingProducts=await Product.find({seller:req.user.id,name:{$regex:q,$options:'i'}}).distinct('_id');filter.$or=[{title:{$regex:q,$options:'i'}},{comment:{$regex:q,$options:'i'}},{product:{$in:matchingProducts}}];}
    if(req.query.from||req.query.to){filter.createdAt={};if(req.query.from&&!Number.isNaN(Date.parse(req.query.from)))filter.createdAt.$gte=new Date(req.query.from);if(req.query.to&&!Number.isNaN(Date.parse(req.query.to))){const to=new Date(req.query.to);to.setHours(23,59,59,999);filter.createdAt.$lte=to;}}
    const [data,total]=await Promise.all([Review.find(filter).populate('product','name images').populate('user','name avatar').sort({createdAt:-1}).skip((page-1)*limit).limit(limit).lean(),Review.countDocuments(filter)]);
    return res.json({success:true,data,pagination:{page,limit,total,pages:Math.ceil(total/limit)}});
  }catch(e){return res.status(500).json({success:false,message:e.message});}
};
export const replyToSellerReview=async(req,res)=>{
  try{
    const text=String(req.body.reply||'').trim();
    if(!text||text.length>1000)return res.status(400).json({success:false,message:'Reply must contain 1 to 1000 characters'});
    const review=await Review.findById(req.params.reviewId);
    if(!review)return res.status(404).json({success:false,message:'Review not found'});
    const owns=await Product.exists({_id:review.product,seller:req.user.id});
    if(!owns)return res.status(403).json({success:false,message:'This review is not for one of your products'});
    if(review.moderationStatus!=='APPROVED')return res.status(409).json({success:false,message:'You can reply after the platform approves this review'});
    review.sellerReply=text;review.sellerReplyAt=new Date();await review.save();
    return res.json({success:true,message:'Your reply was saved',data:review});
  }catch(e){return res.status(500).json({success:false,message:e.message});}
};
export const reportSellerReview=async(req,res)=>{
  try{
    const reason=String(req.body.reason||'').trim();
    if(!reason||reason.length>1000)return res.status(400).json({success:false,message:'Provide a report reason (maximum 1000 characters)'});
    const review=await Review.findById(req.params.reviewId);
    if(!review)return res.status(404).json({success:false,message:'Review not found'});
    const owns=await Product.exists({_id:review.product,seller:req.user.id});
    if(!owns)return res.status(403).json({success:false,message:'This review is not for one of your products'});
    review.sellerReport=reason;review.sellerReportedAt=new Date();await review.save();
    return res.json({success:true,message:'Review reported to the platform team',data:review});
  }catch(e){return res.status(500).json({success:false,message:e.message});}
};
export const assertOwnProduct=async(req,res,next)=>{
  try{
    if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({success:false,message:"Invalid product ID"});
    const product=await Product.findOne({_id:req.params.id,seller:req.user.id});
    if(!product)return res.status(404).json({success:false,message:"Product not found in your seller account"});
    req.sellerProduct=product;next();
  }catch(e){return res.status(500).json({success:false,message:e.message});}
};
export const deleteSellerProduct=async(req,res)=>{
  try{
    // Keep order/review references intact; remove the product from the live catalogue.
    req.sellerProduct.isActive=false;
    req.sellerProduct.isAvailable=false;
    await req.sellerProduct.save();
    await Promise.all([
      Cart.updateMany({status:"active", "items.productId":req.sellerProduct._id}, {$pull:{items:{productId:req.sellerProduct._id}}}),
      Wishlist.updateMany({"items.productId":req.sellerProduct._id}, {$pull:{items:{productId:req.sellerProduct._id}}}),
    ]);
    return res.json({success:true,message:"Product archived and removed from active carts and wishlists",data:{_id:req.sellerProduct._id,isActive:false,isAvailable:false}});
  } catch(e){return res.status(500).json({success:false,message:e.message});}
};
export const getSellerOrders=async(req,res)=>{
  try{
    const page=Math.max(1,parseInt(req.query.page,10)||1);
    const limit=Math.min(100,Math.max(1,parseInt(req.query.limit,10)||20));
    const ids=await Product.find({seller:req.user.id}).distinct('_id');
    const filter={"orderItems.productId":{$in:ids}};
    if(req.query.status && ['PENDING','CONFIRMED','PROCESSING','PACKED','SHIPPED','OUT_FOR_DELIVERY','DELIVERED','CANCELLED'].includes(req.query.status))filter.orderStatus=req.query.status;
    if(req.query.q){const q=String(req.query.q).trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const users=await User.find({$or:[{name:{$regex:q,$options:'i'}},{email:{$regex:q,$options:'i'}}]}).distinct('_id');const matchingProducts=await Product.find({seller:req.user.id,name:{$regex:q,$options:'i'}}).distinct('_id');const alternatives=[{_id:mongoose.isValidObjectId(q)?q:null},{user:{$in:users}},{"orderItems.productId":{$in:matchingProducts}}].filter(x=>x._id!==null||x.user||x['orderItems.productId']);filter.$and=[{"orderItems.productId":{$in:ids}},{$or:alternatives}];delete filter['orderItems.productId'];}
    if(req.query.from||req.query.to){filter.createdAt={};if(req.query.from&&!Number.isNaN(Date.parse(req.query.from)))filter.createdAt.$gte=new Date(req.query.from);if(req.query.to&&!Number.isNaN(Date.parse(req.query.to))){const to=new Date(req.query.to);to.setHours(23,59,59,999);filter.createdAt.$lte=to;}}
    const [orders,total]=await Promise.all([Order.find(filter).populate('user','name email mobile').sort({createdAt:-1}).skip((page-1)*limit).limit(limit).lean(),Order.countDocuments(filter)]);
    return res.json({success:true,data:orders.map(o=>({...o,sellerItems:o.orderItems.filter(i=>ids.some(id=>String(id)===String(i.productId)))})),pagination:{page,limit,total,pages:Math.ceil(total/limit)}});
  }catch(e){return res.status(500).json({success:false,message:e.message});}
};
export const updateSellerOrderStatus=async(req,res)=>{
  try{
    const {orderStatus,note=""}=req.body;
    if(!statuses.includes(orderStatus))return res.status(400).json({success:false,message:"Invalid seller order status"});
    const ids=await Product.find({seller:req.user.id}).distinct("_id");
    const order=await Order.findById(req.params.id);
    if(!order||!order.orderItems.some(i=>ids.some(id=>String(id)===String(i.productId))))return res.status(404).json({success:false,message:"Order not found for your products"});
    if(order.orderItems.some(i=>!ids.some(id=>String(id)===String(i.productId))))return res.status(409).json({success:false,message:"This order contains products from multiple sellers. Order-level status must be managed by the store administrator."});
    if(order.paymentMethod==="ONLINE"&&!order.isPaid)return res.status(400).json({success:false,message:"Online payment is not confirmed for this order yet"});
    if(["CANCELLED","DELIVERED"].includes(order.orderStatus))return res.status(400).json({success:false,message:"This order is already completed or cancelled"});
    if(statuses.indexOf(orderStatus)<=statuses.indexOf(order.orderStatus))return res.status(400).json({success:false,message:"Order status can only move forward"});
    const now=new Date(),previous=order.orderStatus;
    order.orderStatus=orderStatus;
    const field={CONFIRMED:"confirmedAt",PROCESSING:"processingAt",PACKED:"packedAt",SHIPPED:"shippedAt",OUT_FOR_DELIVERY:"outForDeliveryAt",DELIVERED:"deliveredAt"}[orderStatus];
    if(field&&!order[field])order[field]=now;
    if(orderStatus==="DELIVERED"){
      order.isDelivered=true;
      if(order.paymentMethod==="COD"&&!order.isPaid){order.isPaid=true;order.paidAt=now;order.paymentResult={id:`COD-${order._id}`,status:"COD_COLLECTED",update_time:now.toISOString()};}
    }
    order.statusTimeline.push({status:orderStatus,note:String(note).slice(0,500),changedBy:req.user.id,changedAt:now});
    await order.save();await notifyOrderStatus(order,orderStatus,previous,"store");
    return res.json({success:true,data:order,message:"Order status updated"});
  }catch(e){return res.status(500).json({success:false,message:e.message});}
};

export const restoreSellerProduct=async(req,res)=>{
  try{req.sellerProduct.isActive=true;req.sellerProduct.isAvailable=true;await req.sellerProduct.save();return res.json({success:true,message:"Product restored to the active catalogue",data:req.sellerProduct});}
  catch(e){return res.status(500).json({success:false,message:e.message});}
};
