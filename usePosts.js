import { useEffect, useState } from "react";
import { apiRequest } from "./helpers";

// Loads one page of published posts. params example: { page: 2, category: "travel" }
function usePosts(params) {
    const [result, setResult] = useState({ blogs: [], totalPages: 1, totalBlogs: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // A string is easy to compare, so the effect runs only when something really changed
    const queryString = new URLSearchParams(
        Object.entries(params).filter(([, value]) => value)
    ).toString();

    useEffect(() => {
        let cancelled = false;

        setLoading(true);
        setError("");

        apiRequest(`/blogs?${queryString}`)
            .then((data) => !cancelled && setResult(data))
            .catch((err) => !cancelled && setError(err.message))
            .finally(() => !cancelled && setLoading(false));

        // Ignore the answer if the visitor already moved to another page
        return () => {
            cancelled = true;
        };
    }, [queryString]);

    return { ...result, loading, error };
}

export default usePosts;
