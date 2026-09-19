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
  UserModel,
} from "../../src/models";
import { BlogGenerationModel } from "../../src/models/BlogGeneration";

/** connectDB disables autoIndex, so call this after any schema/index change. */
export async function syncAllIndexes(): Promise<void> {
  const models = [BrandModel, BlogGenerationModel, BlogPostModel, BlogCategoryModel, BlogCommentModel, BlogGuardModel, ChatUsageModel, ChatGuardModel, SiteContentModel, CategoryModel, ProductModel, UserModel, OrderModel, ReviewModel] as const;
  for (const model of models) {
    const dropped = await model.syncIndexes();
    const indexes = await model.listIndexes();
    const names = indexes.map((index) => index.name).join(", ");
    const droppedNote = dropped.length ? `, dropped [${dropped.join(", ")}]` : "";
    console.log(`${model.modelName}: indexes [${names}]${droppedNote}`);
  }
}
