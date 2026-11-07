# 🍽️ CraveCart — Food Delivery Platform

A modern, full-stack food delivery web application built with Next.js, TypeScript, Tailwind CSS, and Supabase.

CraveCart brings customers, restaurants, and administrators together through a unified food ordering platform. Customers can discover restaurants, explore menus, manage their carts, place orders, and track their order history. Administrators can manage restaurant operations, menus, orders, and platform activity.

**Live Demo:** [https://cravecart-tan.vercel.app/](https://cravecart-tan.vercel.app/)

---

## Project Overview

CraveCart is a full-stack e-commerce food delivery platform designed with a responsive interface, secure authentication, database-backed functionality, and role-based access control.

The project focuses on building a practical food ordering experience while maintaining a scalable foundation for future enhancements such as restaurant partner management, online payments, and delivery management.

### Project Goals

- Build a complete food delivery web application.
- Implement secure authentication and role-based authorization.
- Integrate a real database using Supabase.
- Create a functional shopping cart and checkout experience.
- Provide administrative tools for managing the platform.
- Develop a responsive and professional user interface.
- Establish a foundation for future restaurant partner capabilities.

---

## Features

### Customer Experience

- User registration, login, and logout.
- Restaurant discovery and menu browsing.
- Food categories and restaurant listings.
- Food item details and pricing.
- Shopping cart with quantity management.
- Cart persistence for authenticated users.
- Delivery address management.
- Checkout with order summary.
- Cash on Delivery (COD) payment option.
- Order confirmation and order history.
- Order status tracking.
- Order cancellation where permitted.
- Restaurant and food item ratings and reviews.
- Promo code support.
- Responsive interface for desktop and mobile devices.

### Administration

- Admin authentication and protected dashboard.
- Restaurant management.
- Menu item management.
- Order management.
- Order status updates.
- Review moderation.
- Platform analytics.
- Image uploads for restaurants and food items.

### Developer Owner Control Center

- Developer Owner access governance.
- Admin access request management.
- Admin approval and rejection.
- Admin access revocation.
- Protected developer management routes.

### Security

- Supabase authentication.
- PostgreSQL database with Row Level Security (RLS).
- Role-based access control.
- Protected administrative routes.
- Server-side checkout validation.
- Restricted database operations through authorized functions.
- Secure environment variable configuration.

---

## Tech Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Full-stack React framework |
| React | User interface |
| TypeScript | Type-safe development |
| Tailwind CSS v4 | Styling and responsive design |
| Supabase | Backend platform |
| PostgreSQL | Relational database |
| Supabase Auth | Authentication and session management |
| Supabase Storage | Restaurant and food image storage |
| Lucide React | Interface icons |
| Vercel | Hosting and deployment |
| Git & GitHub | Version control |

---

## Architecture

CraveCart uses a full-stack architecture with Next.js as the application layer and Supabase as the backend platform.

```text
CraveCart
│
├── Frontend
│   ├── Next.js App Router
│   ├── React Components
│   ├── TypeScript
│   └── Tailwind CSS
│
├── Backend
│   ├── Supabase Authentication
│   ├── PostgreSQL Database
│   ├── Row Level Security
│   ├── Database Functions
│   └── Supabase Storage
│
└── Deployment
    ├── GitHub
    └── Vercel
```

---

## Project Structure

```text
cravecart/
│
├── public/
│   └── static assets
│
├── src/
│   ├── app/
│   │   ├── admin/
│   │   ├── developer/
│   │   ├── login/
│   │   ├── signup/
│   │   ├── my-orders/
│   │   ├── restaurants/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── globals.css
│   │
│   ├── components/
│   │   ├── Navbar.tsx
│   │   └── ...
│   │
│   ├── context/
│   │   ├── AuthContext.tsx
│   │   └── CartContext.tsx
│   │
│   ├── lib/
│   │   ├── data.ts
│   │   ├── storage.ts
│   │   └── ...
│   │
│   └── types/
│       └── database.types.ts
│
├── supabase/
│   ├── migrations/
│   └── config.toml
│
├── .env.local
├── .gitignore
├── next.config.ts
├── package.json
├── tsconfig.json
└── README.md
```

*The structure above is representative. Individual files and routes may evolve as the project develops.*

---

## Getting Started

Follow these steps to run CraveCart locally.

### Prerequisites

Install the following:

- Node.js (LTS version recommended)
- npm
- Git
- A Supabase account

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/cravecart.git
```

Navigate into the project directory:

```bash
cd cravecart
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env.local` file in the project root.

Add your Supabase project credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLIC_KEY
```

Replace the placeholders with your actual Supabase project URL and public anon/publishable key.

Environment variables can be obtained from your Supabase project dashboard.

**Important:** Never commit `.env.local` or expose your Supabase service-role key.

### 4. Configure Supabase

CraveCart uses Supabase for its backend.

Ensure your Supabase project has the required:

- Database schema.
- Database migrations.
- Row Level Security policies.
- Authentication configuration.
- Storage buckets.

The migration files are located in:

```text
supabase/migrations/
```

Use the existing migrations to set up a compatible database. Do not reset an existing production database.

### 5. Run the Development Server

```bash
npm run dev
```

Open your browser:

[http://localhost:3000](http://localhost:3000)

The application should now be running locally.

---

## 🧪 Development & Validation

### TypeScript Validation

```bash
npx tsc --noEmit
```

### Production Build

```bash
npm run build
```

### Run Production Server Locally

```bash
npm run start
```

Run the production build before deploying to identify compilation errors.

---

## Deployment

CraveCart is deployed using Vercel.

### Deployment Workflow

```text
Local Development
       │
       ▼
Git Commit
       │
       ▼
GitHub Repository
       │
       ▼
Vercel Build
       │
       ▼
Production Deployment
```

### Deployment Steps

1. Push the latest code to GitHub.
2. Import the repository into Vercel.
3. Configure the Supabase environment variables.
4. Deploy the application.
5. Verify the production website.

Production environment variables should be configured through Vercel Project Settings.

---

## Environment Variables & Security

CraveCart uses environment variables to configure its connection to Supabase.

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public anon/publishable key |

The `.env.local` file must remain excluded from Git.

Never expose:
- Supabase service-role keys.
- Database passwords.
- Private API keys.
- Authentication secrets.

Public Supabase keys are not a replacement for proper database security. Row Level Security policies must remain enabled and correctly configured.

---

## Future Roadmap

The following improvements are planned for future development:

- [ ] Restaurant partner dashboard.
- [ ] Restaurant partner onboarding and approval workflow.
- [ ] Restaurant-specific menu management.
- [ ] Advanced restaurant and food search.
- [ ] Online payment gateway integration.
- [ ] Delivery management system.
- [ ] Real-time order status updates.
- [ ] Improved analytics and reporting.
- [ ] Email notifications.
- [ ] Enhanced customer experience and UI polish.

---

## Contributing

CraveCart is an evolving project.

Suggestions, bug reports, and feature ideas are welcome.

For major changes, consider opening an issue before submitting a pull request.

---

## License

This project is currently developed for educational and portfolio purposes.

A formal open-source license can be added when the project is ready for public contributions.

---

## Author

**Hirak Pal**

Full-stack development project focused on building a modern food delivery platform.

---

<p align="center">
  <b>CraveCart — Discover. Order. Enjoy.</b>
</p>
