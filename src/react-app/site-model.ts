import model from "./site-model.json";
import { validate as canPublish } from "../../editorial/generated/validator";

export const { site, pages } = model;
export type PageId = keyof typeof pages;
type Article =
  | { id: string; status: "published"; page: PageId; date: string; readMinutes: number; editoriallyReviewed: boolean }
  | { id: string; status: "draft"; title: string };

// The model validator checks these cross-references during the build.
export const navigation = model.navigation as PageId[];
export const articles = model.articles as Article[];

// The model decides eligibility. The existing build checks cross-references,
// date format and read time; this is not a substitute for those checks.
export function publishedArticle(article: Article) {
  const page = "page" in article && Object.prototype.hasOwnProperty.call(pages, article.page) ? pages[article.page] : null;
  const eligible = canPublish({
    status: article.status,
    editoriallyReviewed: "editoriallyReviewed" in article ? article.editoriallyReviewed : undefined,
    hasArticlePage: page !== null && "parent" in page && page.parent === "Blog",
  });
  return eligible && "page" in article ? article : undefined;
}

export function articleDate(date: string) {
  return new Intl.DateTimeFormat("en-AU", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${date}-01T00:00:00Z`));
}
