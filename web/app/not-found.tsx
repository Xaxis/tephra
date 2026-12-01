import Link from "next/link";

export default function NotFound() {
  return (
    <div className="notfound">
      <span className="eyebrow">404</span>
      <h1>Nothing fell here</h1>
      <p className="lede">This page does not exist, or it moved when the data changed.</p>
      <p>
        <Link className="button" href="/">
          Back to the start
        </Link>
      </p>
    </div>
  );
}
