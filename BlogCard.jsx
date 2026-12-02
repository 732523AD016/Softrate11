import { Link } from "react-router-dom";
import { getImageUrl, getPostUrl, formatDate, getAuthorName, makeSlug } from "../utils/helpers";

// Card used on the home page, article list, category and tag pages.
function BlogCard({ blog }) {
    const imageUrl = getImageUrl(blog.image);
    const postUrl = getPostUrl(blog);

    return (
        <article className="blog-card">
            <Link to={postUrl} className="blog-card-image">
                {imageUrl ? (
                    <img
                        src={imageUrl}
                        alt={blog.title}
                        width="640"
                        height="400"
                        loading="lazy"
                        decoding="async"
                    />
                ) : (
                    <div className="blog-image-placeholder">No image</div>
                )}
            </Link>

            <div className="blog-card-content">
                <div className="blog-card-top">
                    {blog.category && (
                        <Link to={`/category/${makeSlug(blog.category)}`} className="category">
                            {blog.category}
                        </Link>
                    )}
                    <span>{blog.readingTime || 1} min read</span>
                </div>

                <h3>
                    <Link to={postUrl}>{blog.title}</Link>
                </h3>

                <p className="blog-excerpt">{blog.excerpt}</p>

                <Link to={postUrl} className="blog-read-more">Read more →</Link>

                <div className="blog-card-footer">
                    <span>{getAuthorName(blog.author)}</span>
                    <span>{formatDate(blog.publishAt || blog.createdAt)}</span>
                </div>
            </div>
        </article>
    );
}

export default BlogCard;
