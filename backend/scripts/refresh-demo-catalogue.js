import "dotenv/config";
import mongoose from "mongoose";
import dbConnect from "../config/dbConfig.js";
import User from "../models/user.model.js";
import Product from "../models/product.model.js";
import Category from "../models/category.model.js";
import Brand from "../models/brand.model.js";
import Banner from "../models/banner.model.js";
import Campaign from "../models/campaign.model.js";
import Coupon from "../models/coupon.model.js";
import StoreSetting from "../models/store-setting.model.js";
import Order from "../models/order.model.js";

const photoIds = [
  "photo-1523275335684-37898b6baf30","photo-1505740420928-5e560c06d30e","photo-1542291026-7eec264c27ff",
  "photo-1526170375885-4d8ecf77b99f","photo-1512499617640-c74ae3a79d37","photo-1546868871-7041f2a55e12",
  "photo-1511707171634-5f897ff02aa9","photo-1496181133206-80ce9b88a853","photo-1517336714731-489689fd1ca8",
  "photo-1529139574466-a303027c1d8f","photo-1521572163474-6864f9cf17ab","photo-1551028719-00167b16eac5",
  "photo-1553062407-98eeb64c6a62","photo-1584917865442-de89df76afd3","photo-1494438639946-1ebd1d20bf85",
  "photo-1600210492486-724fe5c67fb0","photo-1616486338812-3dadae4b4ace","photo-1586023492125-27b2c045efd7",
  "photo-1505693416388-ac5ce068fe85","photo-1555041469-a586c61ea9bc","photo-1493663284031-b7e3aefcae8e",
  "photo-1523381210434-271e8be1f52b","photo-1544441893-675973e31985","photo-1512499617640-c74ae3a79d37"
];
const imageUrl = (index) => `https://images.unsplash.com/${photoIds[index % photoIds.length]}?auto=format&fit=crop&w=1000&q=82`;
const categoryPhotoPools = [
  { match: /cloth|fashion|apparel|wear|shoe|footwear/, ids: ["photo-1529139574466-a303027c1d8f", "photo-1521572163474-6864f9cf17ab", "photo-1551028719-00167b16eac5", "photo-1523381210434-271e8be1f52b", "photo-1544441893-675973e31985"] },
  { match: /electronic|mobile|computer|laptop|audio|camera/, ids: ["photo-1511707171634-5f897ff02aa9", "photo-1496181133206-80ce9b88a853", "photo-1517336714731-489689fd1ca8", "photo-1505740420928-5e560c06d30e", "photo-1523275335684-37898b6baf30"] },
  { match: /furniture|home|decor|kitchen/, ids: ["photo-1600210492486-724fe5c67fb0", "photo-1616486338812-3dadae4b4ace", "photo-1586023492125-27b2c045efd7", "photo-1505693416388-ac5ce068fe85", "photo-1555041469-a586c61ea9bc"] },
  { match: /grocery|food|beauty|personal|health/, ids: ["photo-1542838132-92c53300491e", "photo-1509440159596-0249088772ff", "photo-1546069901-ba9599a7e63c", "photo-1596462502278-27bfdc403348", "photo-1608248543803-ba4f8c70ae0b"] },
];
const categoryImageUrl = (categoryName, index) => {
  const pool = categoryPhotoPools.find((entry) => entry.match.test(String(categoryName).toLowerCase()))?.ids || photoIds;
  return `https://images.unsplash.com/${pool[index % pool.length]}?auto=format&fit=crop&w=1000&q=82`;
};
const slugify = (v) => String(v).toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const brandNames = ["Northstar","Urban Loom","Everyday Co.","Nova Living","PixelCraft","Terra Home","Mode Studio","Brightline","Oak & Ivory","Aster Goods"];
const colors = [{name:"Black",code:"#171717"},{name:"White",code:"#f5f5f4"},{name:"Navy",code:"#1e3a8a"},{name:"Olive",code:"#64734b"},{name:"Beige",code:"#d6c6a5"}];
const clothingSizes = ["S","M","L","XL","XXL"];

async function main() {
  await dbConnect();
  const owner = await User.findOne({ role: "seller" }).sort({ createdAt: 1 })
    || await User.findOne({ role: { $in: ["superadmin","admin"] } }).sort({ createdAt: 1 });
  if (!owner) throw new Error("No seller/admin account exists. Promote the intended listing owner to seller or admin first; this script never creates or changes user accounts.");
  const brands = [];
  for (const name of brandNames) {
    const slug = slugify(name);
    const brand = await Brand.findOneAndUpdate(
      { slug },
      { $setOnInsert: { name, slug, description: `${name} curated products for everyday living.`, logo: imageUrl(brands.length), isActive: true } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    if (!brand.logo || !/^https?:\/\//i.test(brand.logo)) {
      brand.logo = imageUrl(brands.length);
      await brand.save();
    }
    brands.push(brand);
  }

  const categories = await Category.find({}).sort({ createdAt: 1 });
  if (!categories.length) throw new Error("No categories found. Create your store categories first.");
  let updatedExisting = 0, createdProducts = 0;
  for (const category of categories) {
    if (!category.image || !/^https?:\/\//i.test(category.image)) {
      category.image = imageUrl(categories.indexOf(category));
      await category.save();
    }
    const existing = await Product.find({ category: category._id }).sort({ createdAt: 1 });
    for (const product of existing) {
      const update = {};
      const safeName = String(product.name || `${category.name} item ${String(product._id).slice(-5)}`).trim();
      const basePrice = Number(product.price) > 0 ? Number(product.price) : 999 + (updatedExisting % 20) * 100;
      if (!product.name || !product.name.trim()) update.name = safeName;
      if (!product.slug || !product.slug.trim()) update.slug = `${slugify(safeName)}-${String(product._id).slice(-6)}`;
      if (!Number.isFinite(Number(product.price)) || Number(product.price) <= 0) update.price = basePrice;
      if (!product.images?.length || product.images.some(url => !/^https?:\/\//i.test(url))) update.images = [imageUrl(updatedExisting), imageUrl(updatedExisting+1), imageUrl(updatedExisting+2)];
      if (!product.description || product.description.trim().length < 10) update.description = `${safeName} from ${category.name}. A thoughtfully selected everyday product with practical features, dependable quality and a design made for regular use.`;
      if (!product.brand) update.brand = brands[updatedExisting % brands.length].name;
      if (!product.seller) update.seller = owner._id;
      if (product.isActive === undefined) update.isActive = true;
      if (product.isAvailable === undefined) update.isAvailable = true;
      // A zero stock value is intentional inventory data, not a missing field.
      // Only repair stock when it is genuinely absent or invalid.
      const priorStock = product.stock === undefined || product.stock === null || !Number.isFinite(Number(product.stock))
        ? 15
        : Math.max(0, Number(product.stock));
      if (product.stock === undefined || product.stock === null || !Number.isFinite(Number(product.stock))) update.stock = priorStock;
      const categoryName = category.name.toLowerCase();
      if (!product.variants?.length) {
        const photo = categoryImageUrl(categoryName, updatedExisting);
        if (/cloth|fashion|apparel|wear|shoe|footwear/.test(categoryName)) {
          update.variants = clothingSizes.slice(0,4).map((size,i)=>({label:`${size} / ${colors[i%colors.length].name}`,size,color:colors[i%colors.length].name,colorCode:colors[i%colors.length].code,sku:`${slugify(safeName).slice(0,18)}-${size}-${i}`,price:basePrice,stock:4,images:[photo]}));
        } else if (/electronic|mobile|computer|laptop|audio|camera/.test(categoryName)) {
          update.variants = ["128","256","512"].map((value,i)=>({label:`${value} GB`,unit:"GB",value,sku:`${slugify(safeName).slice(0,18)}-${value}GB`,price:basePrice+i*500,stock:5,images:[photo]}));
        } else if (/grocery|food|beauty|personal|health/.test(categoryName)) {
          update.variants = [{label:"250 g",unit:"g",value:"250",sku:`${slugify(safeName).slice(0,18)}-250G`,price:Math.max(49,Math.round(basePrice*.45)),stock:5,images:[photo]},{label:"500 g",unit:"g",value:"500",sku:`${slugify(safeName).slice(0,18)}-500G`,price:Math.max(79,Math.round(basePrice*.75)),stock:5,images:[photo]},{label:"1 kg",unit:"kg",value:"1",sku:`${slugify(safeName).slice(0,18)}-1KG`,price:basePrice,stock:5,images:[photo]}];
        } else {
          update.variants = colors.slice(0,3).map((color,i)=>({label:color.name,color:color.name,colorCode:color.code,sku:`${slugify(safeName).slice(0,18)}-${color.name.toUpperCase()}`,price:basePrice,stock:5,images:[photo]}));
        }
        // Preserve the existing aggregate inventory while introducing options.
        const optionCount = update.variants.length;
        update.variants = update.variants.map((variant, index) => ({
          ...variant,
          stock: Math.floor(priorStock / optionCount) + (index < (priorStock % optionCount) ? 1 : 0),
        }));
        update.stock = priorStock;
      } else {
        update.variants = product.variants.map((variant,index)=>({
          ...variant.toObject(),
          // Existing zero-stock options stay out of stock; do not fabricate inventory.
          stock: variant.stock === undefined || variant.stock === null || !Number.isFinite(Number(variant.stock)) ? 0 : Math.max(0, Number(variant.stock)),
          price: Number(variant.price)>0 ? Number(variant.price) : basePrice,
          sku: variant.sku || `${slugify(safeName).slice(0,18)}-OPT-${index+1}`,
          images: variant.images?.length ? variant.images : ((update.images || product.images || []).slice(0,1))
        }));
        update.stock = update.variants.reduce((sum,variant)=>sum+Number(variant.stock||0),0);
      }
      if (!product.attributes || !Object.keys(product.attributes).length) {
        update.attributes = /electronic|mobile|computer|laptop|audio/.test(categoryName) ? { warranty:"1 year", connectivity:"As listed" } : /furniture|home|decor/.test(categoryName) ? { material:"Mixed materials", care:"Wipe clean" } : /cloth|fashion|apparel|wear/.test(categoryName) ? { fit:"Regular fit", care:"Follow garment label" } : { unit:"1 piece", care:"See product instructions" };
      }
      const unset = Number(product.discountedPrice) <= 0 || Number(product.discountedPrice) >= basePrice ? { discountedPrice: 1 } : {};
      if (Object.keys(update).length || Object.keys(unset).length) {
        await Product.updateOne({_id:product._id},{$set:update,...(Object.keys(unset).length ? {$unset:unset} : {})});
        updatedExisting++;
      }
    }
    const visibleCount = existing.filter((product) => product.isActive !== false && product.isAvailable !== false).length;
    const needed = Math.max(0, 20 - visibleCount);
    for (let i=0;i<needed;i++) {
      const index = existing.length + i + 1;
      const name = `${category.name} Essential ${String(index).padStart(2,"0")}`;
      const slug = `${slugify(category.name)}-essential-${String(index).padStart(2,"0")}`;
      const photoIndex = (categories.indexOf(category)*7+i*3)%photoIds.length;
      const price = 499 + ((categories.indexOf(category)*137 + i*223)%8500);
      const categoryName = category.name.toLowerCase();
      const primaryPhoto = categoryImageUrl(categoryName, photoIndex);
      const variants = /cloth|fashion|apparel|wear|shoe|footwear/.test(categoryName)
        ? clothingSizes.slice(0,4).map((size,j)=>({label:`${size} / ${colors[j%colors.length].name}`,size,color:colors[j%colors.length].name,colorCode:colors[j%colors.length].code,sku:`${slug.slice(0,20)}-${size}-${j}`,price,stock:5,images:[primaryPhoto]}))
        : /electronic|mobile|computer|laptop|audio|camera/.test(categoryName)
          ? ["128","256","512"].map((value,j)=>({label:`${value} GB`,unit:"GB",value,sku:`${slug.slice(0,20)}-${value}GB`,price:price+j*500,stock:5,images:[primaryPhoto]}))
          : /grocery|food|beauty|personal|health/.test(categoryName)
            ? [{label:"250 g",unit:"g",value:"250",sku:`${slug.slice(0,20)}-250G`,price:Math.max(49,Math.round(price*.45)),stock:5,images:[primaryPhoto]},{label:"500 g",unit:"g",value:"500",sku:`${slug.slice(0,20)}-500G`,price:Math.max(79,Math.round(price*.75)),stock:5,images:[primaryPhoto]},{label:"1 kg",unit:"kg",value:"1",sku:`${slug.slice(0,20)}-1KG`,price,stock:5,images:[primaryPhoto]}]
            : colors.slice(0,3).map((color,j)=>({label:color.name,color:color.name,colorCode:color.code,sku:`${slug.slice(0,20)}-${color.name.toUpperCase()}`,price,stock:5,images:[primaryPhoto]}));
      await Product.updateOne({slug},{$setOnInsert:{
        name,slug,description:`${name} from ${category.name}. A carefully selected product featuring dependable materials, practical details and an everyday design. Review the product specifications and available options before ordering.`,
        brand:brands[(i+categories.indexOf(category))%brands.length].name,category:category._id,
        images:[primaryPhoto,categoryImageUrl(categoryName,photoIndex+1),categoryImageUrl(categoryName,photoIndex+2)],
        price,discountedPrice:Math.round(price*0.9),stock:variants.reduce((n,v)=>n+v.stock,0),
        variants,attributes:/electronic|mobile|computer|laptop|audio/.test(categoryName)?{warranty:"1 year",connectivity:"As listed"}:/furniture|home|decor/.test(categoryName)?{material:"Engineered wood / mixed materials",care:"Wipe clean"}:/cloth|fashion|apparel|wear/.test(categoryName)?{fit:"Regular fit",care:"Follow garment label"}:{unit:"1 piece",care:"See product instructions"},
        seller:owner._id,isActive:true,isAvailable:true,isFeatured:i<4,tags:[slugify(category.name),"demo-catalogue"]
      }},{upsert:true});
      createdProducts++;
    }
  }

  const now = new Date(), future = new Date(now); future.setDate(future.getDate()+60);
  let campaign = await Campaign.findOne({name:"MyStore Welcome Campaign"});
  if (!campaign) campaign = await Campaign.create({name:"MyStore Welcome Campaign",description:"Sample campaign record for storefront and admin dashboard preview.",type:"Promotional",budget:25000,startDate:now,endDate:future,targetAudience:"All Customers",status:"Active"});
  const bannerCount = await Banner.countDocuments();
  if (!bannerCount) await Banner.create([
    {title:"Discover your everyday favourites",subtitle:"Explore the latest additions to MyStore",image:imageUrl(14),placement:"Homepage Hero",device:"All Devices",startDate:now,endDate:future,status:"Active",link:"/shop",campaignId:campaign._id},
    {title:"Thoughtful finds for every room",subtitle:"Refresh your home with practical essentials",image:imageUrl(15),placement:"Homepage Secondary",device:"All Devices",startDate:now,endDate:future,status:"Active",link:"/shop"}
  ]);
  await Coupon.updateOne({code:"welcome10"},{$setOnInsert:{code:"welcome10",name:"Welcome offer",description:"Demo coupon for staging only.",discountType:"percentage",discountValue:10,minOrderPrice:499,usageLimit:500,startsAt:now,expiresAt:future,isActive:true}},{upsert:true});
  // Backfill only timestamps that are already known; never guess historical event times.
  let migratedOrders = 0;
  const historicalOrders = await Order.find({});
  for (const order of historicalOrders) {
    if (!order.statusTimeline?.length) {
      const timeline = [{ status: "PENDING", note: "Order placed", changedAt: order.createdAt }];
      if (order.confirmedAt) timeline.push({ status: "CONFIRMED", note: "Historical confirmation", changedAt: order.confirmedAt });
      if (order.processingAt) timeline.push({ status: "PROCESSING", note: "Historical processing", changedAt: order.processingAt });
      if (order.packedAt) timeline.push({ status: "PACKED", note: "Historical packing", changedAt: order.packedAt });
      if (order.shippedAt) timeline.push({ status: "SHIPPED", note: "Historical dispatch", changedAt: order.shippedAt });
      if (order.outForDeliveryAt) timeline.push({ status: "OUT_FOR_DELIVERY", note: "Historical out-for-delivery update", changedAt: order.outForDeliveryAt });
      if (order.deliveredAt) timeline.push({ status: "DELIVERED", note: "Historical delivery", changedAt: order.deliveredAt });
      if (order.cancelledAt) timeline.push({ status: "CANCELLED", note: "Historical cancellation", changedAt: order.cancelledAt });
      order.statusTimeline = timeline;
      await order.save();
      migratedOrders++;
    }
  }

  const settings = [
    ["freeShippingThreshold",500,"Free shipping threshold","shipping"],
    ["shippingFee",99,"Shipping fee","shipping"],
    ["storeName","MyStore","Store name","general"],
    ["maintenanceMode",false,"Maintenance mode","general"]
  ];
  for (const [key,value,label,group] of settings) await StoreSetting.updateOne({key},{$setOnInsert:{key,value,label,group}},{upsert:true});
  console.log(JSON.stringify({owner:owner.email,categories:categories.length,updatedExisting,createdProducts,totalProducts:await Product.countDocuments(),brands:brands.length,banners:await Banner.countDocuments(),campaigns:await Campaign.countDocuments(),coupons:await Coupon.countDocuments(),migratedOrders},null,2));
}
main().catch(error=>{console.error("Demo catalogue refresh failed:",error);process.exitCode=1;}).finally(async()=>{await mongoose.disconnect();});
