import BlogCard from "./BlogCard";

// Shows loading, error, empty and the list of cards
function PostGrid({ blogs, loading, error, emptyText = "No articles found." }) {
    if (loading) return <p className="list-message">Loading articles...</p>;
    if (error) return <p className="list-message error">{error}</p>;
    if (blogs.length === 0) return <p className="list-message">{emptyText}</p>;

    return (
        <div className="blog-grid">
            {blogs.map((blog) => (
                <BlogCard key={blog._id} blog={blog} />
            ))}
        </div>
    );
}

export default PostGrid;
