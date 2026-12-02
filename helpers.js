import { API_URL, SERVER_URL } from "../config";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

// The login token is kept by the browser in an httpOnly cookie that JavaScript cannot read.
// Here we only remember the user's name and role, to decide what to show on screen.
export function getUser() {
    try {
        return JSON.parse(localStorage.getItem("user"));
    } catch (error) {
        return null;
    }
}

export function saveLogin(user) {
    localStorage.setItem("user", JSON.stringify(user));
}

export function clearLogin() {
    localStorage.removeItem("user");
}

// Ask the server to remove the cookie, then forget the user on this device
export async function logout() {
    try {
        await apiRequest("/auth/logout", { method: "POST" });
    } catch (error) {
        // Even if the server cannot be reached, the user is logged out on this device
    }

    clearLogin();
}

export function getPostList(data) {
    if (Array.isArray(data)) return data;
    return data.posts || data.blogs || [];
}
export function isPublished(post) {
    return !post.status || post.status === "published";
}

export function getImageUrl(image) {
    if (!image) return "";
    if (image.startsWith("http")) return image;
    if (image.startsWith("/")) return SERVER_URL + image;

    return `${SERVER_URL}/uploads/${image}`;
}

export function formatDate(date, emptyText = "Recently published") {
    if (!date) return emptyText;

    return new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

export function getAuthorName(author, emptyName = "Unknown") {
    if (!author) return emptyName;
    if (typeof author === "string") return author;

    return author.name || author.username || emptyName;
}
export function getShortText(content, length) {
    if (!content) return "";

    const text = content.replace(/<[^>]*>/g, "").trim();

    if (text.length <= length) return text;
    return text.slice(0, length) + "...";
}

export function getTagList(tags) {
    if (Array.isArray(tags)) return tags;
    if (tags) return [tags];
    return [];
}

// Same rules as the backend, so links match the saved slugs
export function makeSlug(text) {
    return String(text || "")
        .toLowerCase()
        .trim()
        .replace(/&/g, " and ")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}
export function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
export function checkImage(file) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        return "Please select a JPG, PNG, WebP or GIF image.";
    }

    if (file.size > MAX_IMAGE_SIZE) {
        return "Image must be below 5 MB.";
    }

    return "";}
export function isStaff(user) {
    return Boolean(user) && ["admin", "editor"].includes(user.role);
}

// Public address of an article
export function getPostUrl(post) {
    return `/blog/${post.slug || post._id}`;
}

// One place for every API call. Returns the JSON or throws an Error with the server message.
// "auth" means the page needs a login: if the server says 401 the visitor is sent to the login page.
export async function apiRequest(path, { method = "GET", body, auth = false } = {}) {
    // This header tells the server the request came from our own website (CSRF protection)
    const headers = { "X-Requested-With": "XMLHttpRequest" };
    let payload = body;

    // FormData (file uploads) must not get a JSON content type
    if (body && !(body instanceof FormData)) {
        headers["Content-Type"] = "application/json";
        payload = JSON.stringify(body);
    }

    const response = await fetch(`${API_URL}${path}`, {
        method,
        headers,
        body: payload,
        credentials: "include" // sends the login cookie
    });
    const data = await response.json().catch(() => ({}));

    if (response.status === 401 && auth) {
        clearLogin();
        window.location.assign("/login");
    }

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}

// Date for <input type="datetime-local"> in the visitor's own time zone
export function toDateTimeLocal(date) {
    const value = new Date(date);
    const offset = value.getTimezoneOffset() * 60000;

    return new Date(value.getTime() - offset).toISOString().slice(0, 16);
}

// The earliest time a post can be scheduled for: one minute from now
export function getMinScheduleTime() {
    return toDateTimeLocal(Date.now() + 60 * 1000);
}

// The time shown when "Schedule for later" is ticked: one hour from now
export function getDefaultScheduleTime() {
    return toDateTimeLocal(Date.now() + 60 * 60 * 1000);
}
