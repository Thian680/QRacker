import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="page max-w-lg text-center">
      <p className="font-pixel text-6xl text-brand" aria-hidden="true">
        404
      </p>
      <h1 className="page-title mt-4">That page does not exist</h1>
      <img
        className="block mx-auto max-w-[300px] w-full mb-[50px] my-3"
        src="/hores.jpg"
        alt="noting"
      />
      <p className="mt-2 text-muted">
        The link may be old, or the address may have a typo.
      </p>
      <Link to="/" className="btn btn-primary mt-6">
        Back to home
      </Link>
    </div>
  );
}
