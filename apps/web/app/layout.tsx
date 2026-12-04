import type { Metadata } from "next";
import { demo } from "../lib/db";
import "./style.css";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Ends & Means | Research atlas",
  description: "Explore evidence-backed public records.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to research
        </a>
        {demo && (
          <aside className="banner">
            Demonstration mode · All records shown are synthetic.
          </aside>
        )}
        <header>
          <div className="mast">
            <a className="brand" href="/">
              Ends <i>&amp;</i> Means
            </a>
            <nav aria-label="Main navigation">
              <a href="/">Atlas</a>
              <a href="/methodology">Methodology</a>
            </nav>
            <form action="/search" role="search">
              <input
                type="search"
                name="q"
                maxLength={150}
                aria-label="Search the atlas"
                placeholder="Search the atlas"
              />
              <button>Search</button>
            </form>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer>
          Ends &amp; Means <span>Public research atlas</span>{" "}
          <a href="/methodology">Evidence &amp; methodology</a>
        </footer>
      </body>
    </html>
  );
}
