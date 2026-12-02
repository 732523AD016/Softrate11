import { useEffect, useState } from "react";
import { apiRequest } from "./helpers";

// Loads the category list from the server
function useCategories() {
    const [categories, setCategories] = useState([]);

    useEffect(() => {
        apiRequest("/categories")
            .then(setCategories)
            .catch(() => setCategories([]));
    }, []);

    return categories;
}

export default useCategories;
