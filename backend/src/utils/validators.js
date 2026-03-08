/**
 * Reusable Zod validation schemas for RastamanOS Express backend.
 */

const { z } = require('zod');

const contactSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  subject: z.string().min(5).max(200).optional(),
  message: z.string().min(10).max(2000),
});

const projectSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  category: z.enum(['webdev', 'web3', 'ml', 'data', 'tools', 'other']),
  tech_stack: z.array(z.string()),
  live_url: z.string().url().optional(),
  github_url: z.string().url().optional(),
  featured: z.boolean().optional(),
});

const analyticsEventSchema = z.object({
  event_type: z.string().min(1),
  event_data: z.record(z.unknown()).optional(),
  page: z.string().optional(),
  session_id: z.string().min(1),
});

const blogPostSchema = z.object({
  title: z.string().min(1),
  slug: z.string().min(1),
  content: z.string().min(1),
  excerpt: z.string().optional(),
  tags: z.array(z.string()),
  published: z.boolean(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

module.exports = {
  contactSchema,
  projectSchema,
  analyticsEventSchema,
  blogPostSchema,
  loginSchema,
};
