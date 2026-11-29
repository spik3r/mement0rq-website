import { useEffect, type ReactElement } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import GlobalStyles from "./GlobalStyles";
import PageLayout from "./components/PageLayout";
import Home from "./pages/Home";
import Resources from "./pages/Resources";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import AiReconPost from "./pages/AiReconPost";
import { articles, pages, publishedArticle, type PageId } from "./site-model";

const views = {
  Home: <Home />,
  Resources: <Resources />,
  Blog: <Blog />,
  AiRecon: <AiReconPost />,
  GettingStarted: <BlogPost />,
} satisfies Record<PageId, ReactElement>;

function Page({ id }: { id: PageId }) {
  const { title, description } = pages[id];
  useEffect(() => {
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  }, [title, description]);
  return views[id];
}

function App() {
  const publicArticles = new Set(articles.flatMap((article) => publishedArticle(article)?.page ?? []));
  const publicPages = (Object.keys(views) as PageId[]).filter((id) => {
    const page = pages[id];
    return !("parent" in page) || page.parent !== "Blog" || publicArticles.has(id);
  });
  return (
    <>
      <GlobalStyles />
      <BrowserRouter>
        <Routes>
          <Route element={<PageLayout />}>
            {publicPages.map((id) => (
              <Route key={id} path={pages[id].path} element={<Page id={id} />} />
            ))}
            <Route path="*" element={<h1>Not found</h1>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;
