import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <section className="section min-h-[60vh] flex items-center justify-center">
      <div className="container-x text-center max-w-md">
        <span className="font-heading text-8xl font-black bg-gradient-to-r from-brand-600 via-indigo-600 to-electric-500 bg-clip-text text-transparent">
          404
        </span>
        <h1 className="mt-4 font-heading text-3xl font-extrabold text-slate-900 dark:text-white">
          Page Not Found
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          The link you requested might be broken or the page has moved to another address.
        </p>
        <div className="mt-8">
          <Link to="/" className="btn-primary">
            <ArrowLeft className="h-4 w-4" />
            <span>Return to Homepage</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
