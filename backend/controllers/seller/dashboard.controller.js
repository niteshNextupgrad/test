import mongoose from "mongoose";
import Product from "../../models/product.model.js";
import Order from "../../models/order.model.js";

export const getSellerDashboard = async (req, res) => {
  try {
    const sellerId = new mongoose.Types.ObjectId(req.user.id);
    const productIds = await Product.find({ seller: sellerId }).distinct("_id");
    const [products, orders] = await Promise.all([
      Product.find({ seller: sellerId }).select("stock isActive"),
      Order.find({ "orderItems.productId": { $in: productIds } }).select("orderItems orderStatus totalPrice createdAt")
    ]);
    const ids = new Set(productIds.map(String));
    const ownOrders = orders.map(o => ({...o.toObject(), orderItems:o.orderItems.filter(i=>ids.has(String(i.productId)))}));
    const revenue = ownOrders.filter(o=>o.orderStatus!=="CANCELLED").reduce((sum,o)=>sum+o.orderItems.reduce((n,i)=>n+Number(i.price||0)*Number(i.quantity||0),0),0);
    return res.json({success:true,data:{
      products:products.length, activeProducts:products.filter(p=>p.isActive).length,
      lowStock:products.filter(p=>p.stock>0&&p.stock<=10).length, orders:ownOrders.length,
      pendingOrders:ownOrders.filter(o=>["PENDING","CONFIRMED","PROCESSING","PACKED"].includes(o.orderStatus)).length,
      unitsSold:ownOrders.filter(o=>o.orderStatus!=="CANCELLED").reduce((n,o)=>n+o.orderItems.reduce((a,i)=>a+i.quantity,0),0),
      revenue:Number(revenue.toFixed(2))
    }});
  } catch(error){return res.status(500).json({success:false,message:error.message});}
};
