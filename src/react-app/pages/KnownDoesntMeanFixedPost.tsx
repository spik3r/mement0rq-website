import { Link } from "react-router-dom";
import PageHeading from "../components/PageHeading";
import { articleDate, articles, pages } from "../site-model";
import { BlogPostBlock, BlogPostDate, BlogPostBody } from "../components/blocks/BlogPost";
import copy from "./known-doesnt-mean-fixed.md?raw";

const paragraphs = copy.trim().split(/\r?\n\r?\n/).slice(1);

export default function KnownDoesntMeanFixedPost() {
  const article = articles.find((entry) =>
    entry.status === "published" && entry.page === "KnownDoesntMeanFixed");
  if (article?.status !== "published") throw new Error("KnownDoesntMeanFixed must have published metadata");
  return (
    <>
      <PageHeading page="KnownDoesntMeanFixed" article />
      <BlogPostBlock>
        <BlogPostDate><time dateTime={article.date}>{articleDate(article.date)}</time> · ~{article.readMinutes} min read</BlogPostDate>
        <BlogPostBody>
          {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          <p style={{ marginTop: 32, fontSize: 13, color: "var(--muted)" }}>
            <Link to={pages.Blog.path} className="inline">back to blog</Link>
          </p>
        </BlogPostBody>
      </BlogPostBlock>
    </>
  );
}
