import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import BlogCard from "../components/BlogCard";
import { sampleBlog } from "./testUtils";

describe("BlogCard", () => {
    it("shows the title, excerpt, author and reading time", () => {
        render(<MemoryRouter><BlogCard blog={sampleBlog} /></MemoryRouter>);

        expect(screen.getByText("Introduction to React")).toBeInTheDocument();
        expect(screen.getByText("Learn the basics of React.")).toBeInTheDocument();
        expect(screen.getByText("Asha")).toBeInTheDocument();
        expect(screen.getByText("4 min read")).toBeInTheDocument();
    });

    it("links to the slug address and to the category page", () => {
        render(<MemoryRouter><BlogCard blog={sampleBlog} /></MemoryRouter>);

        expect(screen.getByRole("link", { name: "Introduction to React" })).toHaveAttribute("href", "/blog/introduction-to-react");
        expect(screen.getByRole("link", { name: sampleBlog.category })).toHaveAttribute(
            "href",
            "/category/web-development"
        );
    });

    it("has a Read more link to the full article", () => {
        render(<MemoryRouter><BlogCard blog={sampleBlog} /></MemoryRouter>);

        expect(screen.getByRole("link", { name: /Read more/ })).toHaveAttribute("href", "/blog/introduction-to-react");
    });

    it("loads the image lazily when there is one", () => {
        render(<MemoryRouter><BlogCard blog={{ ...sampleBlog, image: "photo.webp" }} /></MemoryRouter>);

        expect(screen.getByAltText("Introduction to React")).toHaveAttribute("loading", "lazy");
    });
});
