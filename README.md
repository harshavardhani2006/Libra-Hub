# LibraHub — Smart Digital Library Management System

A full-stack library management system built for college environments. LibraHub digitizes the entire library workflow — from book browsing and borrowing to reservations, returns, fine management, and analytics.

---

## Live Demo

> Deployed on Vercel — [librahub.vercel.app](https://librahub.vercel.app)

**Demo Credentials**

| Role | Email | Password |
|---|---|---|
| Librarian (Admin) | admin@librahub.com | LibraHub@Admin2026 |
| Student | student1@gmail.com | *(your test password)* |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS |
| State Management | TanStack React Query |
| Routing | React Router v6 |
| Backend | Supabase (PostgreSQL) |
| Authentication | Supabase Auth (Email + Google OAuth) |
| File Storage | Supabase Storage |
| Real-time | Supabase Realtime |
| Scheduled Jobs | pg_cron (inside PostgreSQL) |
| Charts | Recharts |
| Icons | Lucide React |
| Deployment | Vercel |

---

## Features

### Student Portal
- **Authentication** — Email/password + Google OAuth sign-in
- **Browse Books** — Search by title/author, filter by category, availability toggle
- **Book Detail** — Cover, metadata, reviews, statistics, borrow/reserve actions
- **Borrow Requests** — Request to borrow, view pending request status
- **Reservations** — Join waitlist, live 48-hour countdown timer when book becomes available
- **Return Requests** — Submit return, track "waiting for librarian confirmation" status
- **Rate & Review** — Star rating + written review after returning a book
- **Favorites** — Save books with heart icon, view favorites list
- **Reading History** — Full borrow history with status badges and fine details
- **Due Date Reminders** — Automated notifications at 3 days, 2 days, 1 day, and due day
- **Late Fine Indicator** — Live accruing fine display on overdue books (₹5/day)
- **Unpaid Fine Banner** — Blocks new borrows until fine is cleared
- **Badges & Achievements** — Earn badges for borrowing milestones, reviews, and likes
- **Book Recommendations** — Personalized suggestions based on reading history categories
- **Notifications** — Real-time bell with unread/read tabs
- **Dark Mode** — Full dark theme support
- **Profile** — Edit name, upload profile photo, change password

### Librarian / Admin Portal
- **Dashboard** — Live stats, overdue books table with estimated fines, recent activity
- **Book Management** — Add, edit, delete books with cover image upload
- **Edit Copies** — Directly set total and available copies (for lost/damaged books)
- **Borrow Requests** — Approve or reject student requests with notifications
- **Reservations** — View full queue per book, cancel any reservation
- **Returns** — Three-action system for overdue books:
  - **Notify** — Send fine payment reminder to student
  - **Fine Paid** — Mark cash payment received → confirm return → clear fine
  - **Confirm** — Confirm return and keep fine on student account
- **Students** — View all students, search by name/email, see borrow stats
- **Analytics** — Borrowing trend chart, category distribution, most borrowed books, active students, overdue table with fine column
- **Notifications** — Unread = pending requests, Read = actioned requests
- **Profile** — Edit librarian name and photo

### Automated (pg_cron)
- **Due date reminders** — Runs daily at 8AM UTC, sends notifications at 3d / 2d / 1d / today
- **Reservation expiry** — Runs hourly, expires 48-hour reservation windows automatically

---

## Database Schema

```
profiles              — User profiles (student / librarian role)
books                 — Book catalog with inventory tracking
borrow_requests       — Student borrow requests (pending/approved/rejected)
borrow_transactions   — Active borrows with due dates, fine_amount, fine_paid
reservations          — Book reservation queue with queue_position, expires_at
renewal_requests      — (Legacy) Renewal request tracking
reading_history       — Completed reads per student
book_reviews          — Star ratings + written reviews
book_likes            — Book likes per student
book_views            — Book view tracking for analytics
favorites             — Student saved/favorited books
notifications         — In-app notifications with type and is_read
badges                — Earned achievement badges per student
```

---

## RPCs (Stored Procedures)

| Function | Purpose |
|---|---|
| `approve_borrow_request` | Approves request, creates transaction, notifies student |
| `reject_borrow_request` | Rejects request, notifies student, auto-marks librarian notification as read |
| `confirm_return` | Calculates ₹5/day fine, marks returned, restores inventory, notifies student |
| `notify_fine_payment` | Sends fine payment reminder notification to student |
| `check_borrow_eligibility` | Validates student can borrow (max 3, no overdue, no unpaid fines) |
| `advance_reservation_queue` | Promotes next student in queue, sets 48h expiry, notifies student |
| `recalculate_queue_positions` | Reorders queue after cancellation |
| `check_and_award_badges` | Awards badges based on student activity |
| `send_due_date_reminders` | Sends reminder notifications for books due in 3d/2d/1d/today |
| `handle_new_user` | Trigger — creates profile on new auth user signup |

---

## Project Structure

```
librahub-app/
├── public/
├── src/
│   ├── assets/
│   ├── components/          # Shared UI components
│   │   └── ui/              # Button, Input, Modal, Badge, Toast, etc.
│   ├── contexts/            # AuthContext, NotificationContext, ThemeContext
│   ├── features/
│   │   ├── librarian/       # Sidebar, BookForm, Analytics charts
│   │   ├── public/          # Landing page sections
│   │   └── student/         # Modals, ReviewForm, StudentSidebar
│   ├── hooks/               # useBookActionState, useBookFavorite, useBorrowEligibility, etc.
│   ├── layouts/             # PublicLayout, StudentLayout, LibrarianLayout
│   ├── lib/                 # supabase.ts, dateUtils.ts, storageUrl.ts
│   ├── pages/
│   │   ├── auth/            # Login, Register, LibrarianLogin, ForgotPassword, etc.
│   │   ├── librarian/       # Dashboard, Books, Returns, Reservations, Analytics, etc.
│   │   ├── public/          # LandingPage
│   │   └── student/         # Dashboard, Browse, History, Favorites, Badges, etc.
│   ├── routes/              # AppRouter, ProtectedRoute
│   ├── services/            # borrowService, returnService, renewalService
│   └── types/               # database.types.ts
├── .env.example
├── index.html
├── package.json
├── tailwind.config.js
└── vite.config.ts
```

---

## Getting Started

### Prerequisites
- Node.js 18+
- A Supabase project

### Installation

```bash
git clone https://github.com/yourusername/librahub.git
cd librahub/librahub-app
npm install
```

### Environment Setup

Create a `.env.local` file in the `librahub-app` directory:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Run Locally

```bash
npm run dev
```

Open `http://localhost:5173`

### Build for Production

```bash
npm run build
```

---

## Deployment (Vercel)

1. Push the repo to GitHub
2. Go to [vercel.com](https://vercel.com) → **Add New Project**
3. Import the GitHub repo
4. Set **Root Directory** to `librahub-app`
5. Add environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. Click **Deploy**

After deploy, add your Vercel URL to Supabase:
- Dashboard → Authentication → URL Configuration → Add to Redirect URLs

---

## Fine System

LibraHub implements a ₹5/day late return fine system:

- Fine is calculated automatically when librarian confirms return
- Students are notified with exact fine amount
- Students with unpaid fines cannot borrow new books
- Librarian can send a payment reminder via **Notify** button
- Once student pays cash at counter, librarian clicks **Fine Paid** → fine cleared + return confirmed

---

## Security

- Row Level Security (RLS) enabled on all tables
- All sensitive operations use `SECURITY DEFINER` RPCs
- Anon role cannot execute any sensitive functions
- `.env.local` is gitignored — secrets never pushed to repo
- Role-based route protection (student vs librarian)

---

## Screenshots

> Coming soon

---

## License

MIT License — feel free to use and modify for educational purposes.

---

Built with React, TypeScript, Supabase, and Tailwind CSS.
