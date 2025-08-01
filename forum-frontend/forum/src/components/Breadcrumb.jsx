import { Link } from "react-router-dom";

export default function Breadcrumb({ categoryName }) {
  if (!categoryName) return null;
  return (
    <nav className="breadcrumb">
      <Link to="/">Forumlar</Link>
      <span> &gt; </span>
      <Link to={`/category/${categoryName}`}>{categoryName}</Link>
    </nav>
  );
}
