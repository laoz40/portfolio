import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const projects = defineCollection({
	loader: glob({ pattern: "**/index.mdx", base: "./src/content/projects" }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			subtitle: z.string(),
			description: z.string(),
			seoTitle: z.string(),
			seoDescription: z.string(),
			coverImage: image(),
			coverAlt: z.string(),
			order: z.number(),
			featured: z.boolean().optional(),
		}),
});

const about = defineCollection({
	loader: glob({ pattern: "**/*.md", base: "./src/content/about" }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			image: image().optional(),
			imageAlt: z.string().optional(),
			imageCaption: z.string().optional(),
			imageVariant: z.enum(["taped", "raw"]).default("taped"),
		}),
});

export const collections = {
	projects,
	about,
};
