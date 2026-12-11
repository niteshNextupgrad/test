import mongoose from "mongoose";
import Product from "../../models/product.model.js";
import Order from "../../models/order.model.js";
import Refund from "../../models/refund.model.js";

export const getSellerDashboard = async (req, res) => {
  try {
    const sellerId = new mongoose.Types.ObjectId(req.user.id);
    const productIds = await Product.find({ seller: sellerId }).distinct("_id");
    const [products, orders] = await Promise.all([
      Product.find({ seller: sellerId }).select("stock isActive"),
      Order.find({ "orderItems.productId": { $in: productIds } }).select("orderItems orderStatus totalPrice isPaid createdAt")
    ]);
    const ids = new Set(productIds.map(String));
    const ownOrders = orders.map(o => ({...o.toObject(), orderItems:o.orderItems.filter(i=>ids.has(String(i.productId)))}));
    const paidOrders = ownOrders.filter(o=>o.isPaid===true && o.orderStatus!=="CANCELLED");
    const paidOrderIds = paidOrders.map((order) => order._id);
    const processedReturnRefunds = await Refund.find({ order: { $in: paidOrderIds }, status: "PROCESSED", returnRequest: { $ne: null } }).populate("returnRequest", "items").lean();
    const returnedByProduct = new Map();
    let sellerRefundShare = 0;
    for (const refund of processedReturnRefunds) {
      const lines = refund.returnRequest?.items || [];
      const grossAll = lines.reduce((sum, line) => sum + Number(line.unitPrice || 0) * Number(line.quantity || 0), 0);
      const sellerLines = lines.filter((line) => ids.has(String(line.productId)));
      const grossSeller = sellerLines.reduce((sum, line) => sum + Number(line.unitPrice || 0) * Number(line.quantity || 0), 0);
      if (grossAll > 0 && grossSeller > 0) sellerRefundShare += Number(refund.amount || 0) * (grossSeller / grossAll);
      for (const line of sellerLines) returnedByProduct.set(String(line.productId), (returnedByProduct.get(String(line.productId)) || 0) + Number(line.quantity || 0));
    }
    const grossRevenue = paidOrders.reduce((sum,o)=>sum+o.orderItems.reduce((n,i)=>n+Number(i.price||0)*Number(i.quantity||0),0),0);
    const revenue = Math.max(0, grossRevenue - sellerRefundShare);
    const grossUnits = paidOrders.reduce((n,o)=>n+o.orderItems.reduce((a,i)=>a+i.quantity,0),0);
    const returnedUnits = [...returnedByProduct.values()].reduce((sum, quantity) => sum + quantity, 0);
    return res.json({success:true,data:{
      products:products.length, activeProducts:products.filter(p=>p.isActive).length,
      lowStock:products.filter(p=>p.stock>0&&p.stock<=10).length, outOfStock:products.filter(p=>p.stock<=0).length, orders:ownOrders.length,
      pendingOrders:ownOrders.filter(o=>["PENDING","CONFIRMED","PROCESSING","PACKED"].includes(o.orderStatus)).length,
      unitsSold:Math.max(0,grossUnits-returnedUnits), grossRevenue:Number(grossRevenue.toFixed(2)),
      processedRefundShare:Number(sellerRefundShare.toFixed(2)), revenue:Number(revenue.toFixed(2))
    }});
  } catch(error){return res.status(500).json({success:false,message:error.message});}
};
