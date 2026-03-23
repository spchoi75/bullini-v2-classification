import { z } from "zod";

export const newsArticleSchema = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string().url(),
  content: z.string(),
  source: z.string(),
  publishedDate: z.string(),
});

export type NewsArticle = z.infer<typeof newsArticleSchema>;
