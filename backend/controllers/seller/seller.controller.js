import mongoose from "mongoose";
import Product from "../../models/product.model.js";
import Order from "../../models/order.model.js";
import { notifyOrderStatus } from "../../services/notification.service.js";

const statuses=["PENDING","CONFIRMED","PROCESSING","PACKED","SHIPPED","OUT_FOR_DELIVERY","DELIVERED"];
export const getSellerProducts=async(req,res)=>{
  try{return res.json({success:true,data:await Product.find({seller:req.user.id}).populate("category","name").sort({createdAt:-1})});}
  catch(e){return res.status(500).json({success:false,message:e.message});}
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
  try{await req.sellerProduct.deleteOne();return res.json({success:true,message:"Product removed"});}
  catch(e){return res.status(500).json({success:false,message:e.message});}
};
export const getSellerOrders=async(req,res)=>{
  try{
    const ids=await Product.find({seller:req.user.id}).distinct("_id");
    const orders=await Order.find({"orderItems.productId":{$in:ids}}).populate("user","name email mobile").sort({createdAt:-1}).lean();
    return res.json({success:true,data:orders.map(o=>({...o,sellerItems:o.orderItems.filter(i=>ids.some(id=>String(id)===String(i.productId)))}))});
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
