import Header from "./Header";
import Footer from "./Footer";

export default function Layout({ children }) {
  return (
    <>
      <Header />
      <main style={{ padding: "20px 12px", maxWidth: "1150px", margin: "0 auto" }}>
        {children}
      </main>
      <Footer />
    </>
  );
}
