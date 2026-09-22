import mongoose from "mongoose";
import { CouponModel } from "../src/models/Coupon";
import { BlogPostModel, BlogCategoryModel, BlogCommentModel } from "../src/models/Blog";
async function main() {
  const uri = process.env.MONGODB_URI;
  if (uri !== "mongodb://127.0.0.1:27139/lapiran_mentor_test") throw new Error("Only the isolated mentor test database is allowed.");
  await mongoose.connect(uri);
  const category = await BlogCategoryModel.findOneAndUpdate({ slug: "mentor-fixture" }, { $setOnInsert: { name: "دسته آموزش", slug: "mentor-fixture" } }, { upsert: true, returnDocument: "after" });
  const post = await BlogPostModel.findOneAndUpdate({ slug: "mentor-fixture" }, { $setOnInsert: {
    title: "مقاله آموزش مدیریت", slug: "mentor-fixture", slugs: ["mentor-fixture"], summary: "خلاصه مقاله آموزشی",
    body: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "متن آزمایشی برای آموزش مدیریت فروشگاه" }] }] },
    categoryId: String(category._id), status: "draft", author: "آموزش", cover: "/images/hero/laptop-2026.png",
  } }, { upsert: true, returnDocument: "after" });
  await BlogCommentModel.findOneAndUpdate({ postId: String(post._id), name: "مشتری آموزش" }, { $setOnInsert: { postId: String(post._id), name: "مشتری آموزش", text: "دیدگاه آزمایشی", status: "pending" } }, { upsert: true });
  await CouponModel.findOneAndUpdate({ code: "MENTOR10" }, { $setOnInsert: { code: "MENTOR10", kind: "percent", value: 10, isActive: true } }, { upsert: true });
  await mongoose.disconnect();
  console.log("Mentor fixtures ready.");
}
main().catch((error) => { console.error(error.message); void mongoose.disconnect().finally(() => process.exit(1)); });
