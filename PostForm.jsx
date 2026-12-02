import "../../styles/create-blog.css";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import RichEditor from "./RichEditor";
import Seo from "./Seo";
import useCategories from "../utils/useCategories";
import {
    apiRequest,
    checkImage,
    getDefaultScheduleTime,
    getImageUrl,
    getMinScheduleTime,
    getUser,
    isStaff,
    toDateTimeLocal
} from "../utils/helpers";

const NON_TECH_CATEGORIES = [
    "travel",
    "health",
    "food",
    "lifestyle",
    "education"
];

const NON_TECH_TAGS = [
    "healthy living",
    "travel tips",
    "health",
    "travel",
    "food",
    "lifestyle",
    "education"
];

const DEFAULT_TECH_TAGS = [
    "React",
    "JavaScript",
    "AI",
    "Node.js",
    "Programming",
    "Web Development",
    "Cloud Computing",
    "Cybersecurity",
    "Data Science",
    "TypeScript",
    "Docker",
    "DevOps"
];

const emptyForm = {
    title: "",
    content: "",
    excerpt: "",
    category: "",
    tags: "",
    scheduledAt: "",
    isFeatured: false
};

const successMessages = {
    draft: "Saved as a draft.",
    scheduled: "The article is scheduled.",
    published: "The article is published."
};

function isTechCategory(categoryName = "") {
    const normalized = categoryName.trim().toLowerCase();
    return normalized && !NON_TECH_CATEGORIES.includes(normalized);
}

function isTechTag(tagName = "") {
    const normalized = tagName.trim().toLowerCase();
    return normalized && !NON_TECH_TAGS.includes(normalized);
}

function PostForm({ postId }) {
    const navigate = useNavigate();
    const isAdmin = getUser()?.role === "admin";
    const allCategories = useCategories();

    const techCategories = allCategories.filter((cat) =>
        isTechCategory(cat?.name)
    );

    const postsPage = isStaff(getUser()) ? "/admin/posts" : "/my-blogs";

    const [formData, setFormData] = useState(emptyForm);
    const [existingTags, setExistingTags] = useState(DEFAULT_TECH_TAGS);
    const [schedulePost, setSchedulePost] = useState(false);
    const [currentStatus, setCurrentStatus] = useState("");
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState("");
    const [loading, setLoading] = useState(Boolean(postId));
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        apiRequest("/tags")
            .then((tags) => {
                const filteredTags = (tags || [])
                    .map((tag) => tag.name)
                    .filter(isTechTag);

                const merged = Array.from(
                    new Set([...filteredTags, ...DEFAULT_TECH_TAGS])
                );
                setExistingTags(merged);
            })
            .catch(() => setExistingTags(DEFAULT_TECH_TAGS));
    }, []);

    useEffect(() => {
        if (!postId && techCategories.length > 0 && !formData.category) {
            setFormData((old) => ({
                ...old,
                category: old.category || techCategories[0].name
            }));
        }
    }, [postId, techCategories, formData.category]);

    useEffect(() => {
        if (postId) loadPost();
    }, [postId]);

    async function loadPost() {
        try {
            const post = await apiRequest(`/blogs/${postId}/edit`, { auth: true });

            setFormData({
                title: post.title,
                content: post.content,
                excerpt: post.excerpt || "",
                category: isTechCategory(post.category)
                    ? post.category
                    : techCategories[0]?.name || "",
                tags: (post.tags || []).filter(isTechTag).join(", "),
                scheduledAt:
                    post.status === "scheduled"
                        ? toDateTimeLocal(post.publishAt)
                        : "",
                isFeatured: post.isFeatured
            });

            setSchedulePost(post.status === "scheduled");
            setCurrentStatus(post.status);
            setImagePreview(getImageUrl(post.image));
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    function handleChange(event) {
        const { name, value, type, checked } = event.target;
        const newValue = type === "checkbox" ? checked : value;

        setFormData((old) => ({ ...old, [name]: newValue }));
    }

    function handleScheduleToggle(event) {
        const isChecked = event.target.checked;

        setSchedulePost(isChecked);
        setError("");

        if (isChecked && !formData.scheduledAt) {
            setFormData((old) => ({
                ...old,
                scheduledAt: getDefaultScheduleTime()
            }));
        }
    }

    function handleImage(event) {
        const file = event.target.files[0];
        if (!file) return;

        const imageError = checkImage(file);

        if (imageError) {
            setError(imageError);
            return;
        }

        setError("");
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
    }

    function addTag(tag) {
        const list = formData.tags
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean);

        if (list.includes(tag)) return;

        setFormData((old) => ({
            ...old,
            tags: [...list, tag].join(", ")
        }));
    }

    function checkForm(status) {
        if (!formData.title.trim() || !formData.content.trim()) {
            return "Please enter the blog title and content.";
        }

        if (!formData.category) {
            return "Please select a technology category.";
        }

        if (status === "scheduled") {
            if (!formData.scheduledAt) {
                return "Please select a publication date and time.";
            }

            if (
                new Date(formData.scheduledAt) < new Date(getMinScheduleTime())
            ) {
                return "Scheduled time must be at least 1 minute from now. Please pick a later time.";
            }
        }

        return "";
    }

    function buildFormData(status) {
        const tagList = formData.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter((tag) => Boolean(tag) && isTechTag(tag));

        const postData = new FormData();

        postData.append("title", formData.title.trim());
        postData.append("content", formData.content);
        postData.append("excerpt", formData.excerpt);
        postData.append("category", formData.category);
        postData.append("tags", JSON.stringify(tagList));
        postData.append("status", status);

        if (isAdmin) {
            postData.append("isFeatured", formData.isFeatured);
        }

        if (status === "scheduled") {
            postData.append(
                "scheduledAt",
                new Date(formData.scheduledAt).toISOString()
            );
        }

        if (imageFile) {
            postData.append("image", imageFile);
        }

        return postData;
    }

    async function savePost(status) {
        setError("");
        setMessage("");

        const problem = checkForm(status);

        if (problem) {
            setError(problem);
            return;
        }

        try {
            setSaving(true);

            await apiRequest(postId ? `/blogs/${postId}` : "/blogs", {
                method: postId ? "PUT" : "POST",
                body: buildFormData(status),
                auth: true
            });

            setMessage(successMessages[status]);

            setTimeout(() => navigate(postsPage), 1000);
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    function handleSubmit(event) {
        event.preventDefault();
        savePost(schedulePost ? "scheduled" : "published");
    }

    function getPublishButtonText() {
        if (saving) return "Saving...";
        if (schedulePost) return "Schedule Article";

        return currentStatus === "published"
            ? "Update Article"
            : "Publish Article";
    }

    if (loading) {
        return <p className="create-message">Loading article...</p>;
    }

    return (
        <div className="create-blog-page">
            <Seo title={postId ? "Edit tech article" : "New tech article"} noIndex />

            <div className="create-blog-container">
                <div className="create-blog-heading">
                    <div>
                        <span className="create-blog-label">TECH EDITOR</span>
                        <h1>{postId ? "Edit Tech Article" : "Create New Tech Article"}</h1>
                        <p>Share technology tutorials, architecture insights, and engineering stories.</p>
                    </div>

                    <button
                        type="button"
                        className="back-dashboard-btn"
                        onClick={() => navigate(postsPage)}
                    >
                        My Blogs
                    </button>
                </div>

                {error && (
                    <div className="create-message error-message" role="alert">
                        {error}
                    </div>
                )}

                {message && (
                    <div className="create-message success-message">
                        {message}
                    </div>
                )}

                <form className="create-blog-form" onSubmit={handleSubmit}>
                    <div className="create-blog-main">
                        <section className="editor-card">
                            <label className="editor-label" htmlFor="title">
                                Blog Title
                            </label>

                            <input
                                id="title"
                                type="text"
                                name="title"
                                className="blog-title-input"
                                placeholder="Enter a technology blog title (e.g., Building Scalable APIs with Node.js)..."
                                value={formData.title}
                                onChange={handleChange}
                                maxLength={150}
                            />

                            <div className="editor-label content-label">
                                Write Your Tech Story
                            </div>

                            <RichEditor
                                value={formData.content}
                                onChange={(content) =>
                                    setFormData((old) => ({ ...old, content }))
                                }
                                onError={setError}
                            />
                        </section>

                        <section className="editor-card">
                            <h2>Short Description</h2>

                            <textarea
                                name="excerpt"
                                placeholder="Write a concise technical summary of your article..."
                                value={formData.excerpt}
                                onChange={handleChange}
                                rows={3}
                                maxLength={300}
                            />

                            <div className="input-count">
                                {formData.excerpt.length}/300 characters
                            </div>
                        </section>
                    </div>

                    <aside className="create-blog-sidebar">
                        <section className="editor-card">
                            <h2>Publish Settings</h2>

                            <label className="editor-label" htmlFor="category">
                                Technology Category
                            </label>

                            <select
                                id="category"
                                name="category"
                                value={formData.category}
                                onChange={handleChange}
                            >
                                <option value="">Select tech category</option>

                                {techCategories.map((category) => (
                                    <option
                                        key={category._id || category.name}
                                        value={category.name}
                                    >
                                        {category.name}
                                    </option>
                                ))}
                            </select>

                            <label className="editor-label" htmlFor="tags">
                                Tech Tags
                            </label>

                            <input
                                id="tags"
                                type="text"
                                name="tags"
                                placeholder="React, TypeScript, AI, Docker"
                                value={formData.tags}
                                onChange={handleChange}
                            />

                            <p className="field-hint">
                                Separate each tag using a comma.
                            </p>

                            {existingTags.length > 0 && (
                                <div className="tag-suggestions">
                                    {existingTags.slice(0, 12).map((tag) => (
                                        <button
                                            type="button"
                                            key={tag}
                                            onClick={() => addTag(tag)}
                                        >
                                            + {tag}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {isAdmin && (
                                <label className="featured-checkbox">
                                    <input
                                        type="checkbox"
                                        name="isFeatured"
                                        checked={formData.isFeatured}
                                        onChange={handleChange}
                                    />

                                    <span>
                                        <strong>Featured Article</strong>
                                        <small>
                                            Show this article in the Featured section.
                                        </small>
                                    </span>
                                </label>
                            )}
                        </section>

                        <section className="editor-card">
                            <h2>Featured Tech Image</h2>

                            <label
                                htmlFor="featured-image"
                                className="featured-image-upload"
                            >
                                {imagePreview ? (
                                    <img
                                        src={imagePreview}
                                        alt="Featured technology preview"
                                    />
                                ) : (
                                    <div className="upload-placeholder">
                                        <strong>Upload Tech Image</strong>
                                        <small>
                                            JPG, PNG, WebP or GIF, up to 5 MB
                                        </small>
                                    </div>
                                )}
                            </label>

                            <input
                                type="file"
                                id="featured-image"
                                accept="image/jpeg,image/png,image/webp,image/gif"
                                hidden
                                onChange={handleImage}
                            />
                        </section>

                        <section className="editor-card schedule-card">
                            <h2>Publication</h2>

                            <label className="schedule-checkbox">
                                <input
                                    type="checkbox"
                                    checked={schedulePost}
                                    onChange={handleScheduleToggle}
                                />
                                Schedule for later
                            </label>

                            {schedulePost && (
                                <>
                                    <label
                                        className="editor-label"
                                        htmlFor="scheduledAt"
                                    >
                                        Publication Date & Time
                                    </label>

                                    <input
                                        id="scheduledAt"
                                        type="datetime-local"
                                        name="scheduledAt"
                                        value={formData.scheduledAt}
                                        min={getMinScheduleTime()}
                                        onChange={handleChange}
                                    />

                                    <p className="field-hint">
                                        Pick a date and time later than now.
                                    </p>
                                </>
                            )}

                            <div className="publish-actions">
                                <button
                                    type="button"
                                    className="draft-btn"
                                    disabled={saving}
                                    onClick={() => savePost("draft")}
                                >
                                    Save as Draft
                                </button>

                                <button
                                    type="submit"
                                    className="publish-btn"
                                    disabled={saving}
                                >
                                    {getPublishButtonText()}
                                </button>
                            </div>
                        </section>
                    </aside>
                </form>
            </div>
        </div>
    );
}

export default PostForm;