import PageHeading from "../components/PageHeading";
import { BlogIndexPanel, TerminalBlock, PostRow, PostRowPlaceholder, PostList } from "../components/sections/Blog";
import { articleDate, articles, pages, publishedArticle } from "../site-model";

export default function Blog() {
  const published = articles.flatMap((entry) => publishedArticle(entry) ?? []);
  return (
    <>
      <PageHeading page="Blog" />
      <BlogIndexPanel>
        <div className="badge">{published.length} published</div>
        <h2>Writeups and notes from the bench</h2>
        <TerminalBlock>
          <span className="line"><span className="prompt">$</span> ls posts/</span>
          {published.map((article) => (
            <span key={article.id} className="line">{pages[article.page].path.split("/").pop()}</span>
          ))}
        </TerminalBlock>
      </BlogIndexPanel>
      <PostList>
        {articles.map((article, i) => {
          const index = String(i + 1).padStart(2, "0");
          const publishedEntry = publishedArticle(article);
          if (publishedEntry) {
            const page = pages[publishedEntry.page];
            return (
              <PostRow key={article.id} to={page.path}>
                <div className="left"><span className="number">{index}</span><span className="title">{page.heading}</span></div>
                <time className="meta" dateTime={publishedEntry.date}>{articleDate(publishedEntry.date)}</time>
              </PostRow>
            );
          }
          return (
            <PostRowPlaceholder key={article.id}>
              <div className="left"><span className="number">{index}</span><span className="title">{"title" in article ? article.title : article.id}</span></div>
              <span className="meta"><span className="status">drafting</span></span>
            </PostRowPlaceholder>
          );
        })}
      </PostList>
    </>
  );
}
