# onlineitguru

Production-grade Express API aligned to the existing `itguru` MySQL schema used by the public website.

## Features

- Existing-schema MySQL integration with no custom table requirement
- Public website routes for browsing categories, courses, course details, sections, reviews, pages, and submitting leads
- Admin JWT auth using existing `users`, `roles`, and `user_roles` tables
- Layered architecture with routes, controllers, services, repositories, and validators
- Security middleware, rate limiting, structured logs, health checks, and centralized errors

## Quick Start

1. Use the included `.env` or copy `.env.example`.
2. Install dependencies:

   ```powershell
   npm install
   ```

3. Run the app:

   ```powershell
   npm run dev
   ```

## Route Plan

Public routes, no auth required:

- `GET /api/v1/public/home`
- `GET /api/v1/public/categories`
- `GET /api/v1/public/courses?page=1&limit=12`
- `GET /api/v1/public/master-courses?page=1&limit=12`
- `GET /api/v1/public/blogs?page=1&limit=12`
- `GET /api/v1/public/tutorials?page=1&limit=12`
- `GET /api/v1/public/interview-questions?page=1&limit=12`
- `GET /api/v1/public/reviews?page=1&limit=12`
- `GET /api/v1/public/courses/:slug`
- `GET /api/v1/public/courses/:slug/reviews`
- `GET /api/v1/public/pages/:slug`
- `POST /api/v1/public/leads`

Protected admin routes:

- `POST /api/v1/auth/login`
- `POST /api/v1/auth/user/login`
- `POST /api/v1/auth/admin/login`
- `GET /api/v1/auth/me`
- `GET /api/v1/admin/content/:type`
- `GET /api/v1/admin/content/:type/:id`
- `POST /api/v1/admin/content/:type`
- `PATCH /api/v1/admin/content/:type/:id`
- `DELETE /api/v1/admin/content/:type/:id`
- `POST /api/v1/admin/courses`
- `GET /api/v1/admin/reviews`
- `GET /api/v1/admin/reviews/:id`
- `POST /api/v1/admin/reviews`
- `PATCH /api/v1/admin/reviews/:id`
- `DELETE /api/v1/admin/reviews/:id`
- `GET /api/v1/admin/pending-payments`
- `GET /api/v1/admin/pending-payments/:id`
- `POST /api/v1/admin/pending-payments`
- `PATCH /api/v1/admin/pending-payments/:id`
- `DELETE /api/v1/admin/pending-payments/:id`
- `GET /api/v1/admin/users`
- `GET /api/v1/admin/users/:id`
- `POST /api/v1/admin/users`
- `PATCH /api/v1/admin/users/:id`
- `DELETE /api/v1/admin/users/:id`

## Notes

- The API now uses the existing `users`, `roles`, `user_roles`, `courses`, `categories`, `course_sections`, `course_reviews`, `course_offers`, `pages`, and `leads` tables.
- The homepage aggregator route returns featured master programs, courses, blogs, tutorials, and interview questions in one response.
- Public list routes return one resource type per request with `items` and `pagination`.
- Admin content `:type` supports `posts`, `tutorials`, `interview-questions`, and `pages`.
- The pending-payments admin module is currently mapped onto the existing `leads` schema, with `title` used as course and `custom_values` storing payment metadata/status.
- No new application tables are required.
- `database/init.sql` is now informational only and does not alter the database.
