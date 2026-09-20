import { loadOperationalEnvironment } from "./lib/operational-env";
import mongoose from "mongoose";
import { migrateBlog } from "../src/lib/blog/migrate";
import {
  BlogPostModel,
  BlogCategoryModel,
  BlogCommentModel,
  BlogGuardModel,
} from "../src/models/Blog";
import { connectDB } from "../src/lib/db";
async function main() {
  try {
    loadOperationalEnvironment();
    await connectDB();
    if (!process.argv.includes("--apply")) {
      console.log(JSON.stringify({ existingPosts: await BlogPostModel.countDocuments(), apply: false }));
      return;
    }
    for (const model of [
      BlogPostModel,
      BlogCategoryModel,
      BlogCommentModel,
      BlogGuardModel,
    ])
      await model.createIndexes();
    console.log(`Imported ${await migrateBlog()} articles.`);
  } catch {
    console.error(
      "Blog migration failed. Check database configuration and duplicate slugs.",
    );
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
void main();
