import { OperationalGuardModel } from "../../src/models/OperationalGuard";
import {
  BlogPostModel, BlogCategoryModel, BlogCommentModel, BlogGuardModel,
  ChatUsageModel,
  ChatGuardModel,
  CategoryModel,
  BrandModel,
  SiteContentModel,
  OrderModel,
  ProductModel,
  ReviewModel,
  CouponModel,
  UserModel,
  SmsNotificationModel,
  AdminNotificationModel,
} from "../../src/models";
import { BlogGenerationModel } from "../../src/models/BlogGeneration";

/** connectDB disables autoIndex, so call this after any schema/index change. */
export const allModels = [OperationalGuardModel, BrandModel, BlogGenerationModel, BlogPostModel, BlogCategoryModel, BlogCommentModel, BlogGuardModel, ChatUsageModel, ChatGuardModel, SiteContentModel, CategoryModel, ProductModel, UserModel, OrderModel, SmsNotificationModel, AdminNotificationModel, ReviewModel, CouponModel] as const;
export async function syncAllIndexes(): Promise<void> {
  for (const model of allModels) {
    const dropped = await model.syncIndexes();
    const indexes = await model.listIndexes();
    const names = indexes.map((index) => index.name).join(", ");
    const droppedNote = dropped.length ? `, dropped [${dropped.join(", ")}]` : "";
    console.log(`${model.modelName}: indexes [${names}]${droppedNote}`);
  }
}
