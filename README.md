# PlacementOS — Bengaluru Placement Tracker

A responsive placement-tracking website designed for GitHub Pages, with Supabase Auth and a hosted PostgreSQL database. Tracker data is saved to the signed-in user's cloud record, not just browser local storage.

## Features

- Email/password sign-up and sign-in
- Private cloud-saved placement data
- Daily study checklist and custom tasks
- Five-week preparation roadmap
- Job application tracker with status, edit, delete, search and job links
- Weekly goals and reflection
- Responsive desktop and mobile layout
- Row Level Security (RLS): users can access only their own tracker row

## 1. Create your Supabase project

1. Open https://supabase.com/ and create a free project.
2. In the Supabase dashboard, open **SQL Editor** → **New query**.
3. Copy all of `supabase-setup.sql` into the editor and run it.
4. Open **Project Settings** → **API** (or **Data API / API Keys**, depending on dashboard version).
5. Copy the **Project URL** and the **anon / publishable public key**. Never use the `service_role` or secret key in frontend code.

## 2. Connect the website to Supabase

Open `app.js` and replace:

```js
const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
```

with your own Project URL and anon/public key.

The anon/public key is designed for browser use when Row Level Security is enabled. The SQL policies in this project restrict each account to its own row. Never publish a Supabase service-role key.

## 3. Put the files in GitHub

1. Create a new GitHub repository, for example `placementos`.
2. Upload `index.html`, `styles.css`, `app.js`, and `supabase-setup.sql` to the repository root. You can also upload this README.
3. Commit the files to the `main` branch.

## 4. Publish with GitHub Pages

1. In the repository, open **Settings** → **Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch `main` and folder `/ (root)`, then click **Save**.
4. Wait for GitHub Pages to publish. Your site URL will look like `https://YOUR-GITHUB-USERNAME.github.io/placementos/`.

## 5. Configure Supabase Auth

1. In Supabase, open **Authentication** → **URL Configuration**.
2. Set **Site URL** to your GitHub Pages URL.
3. Add that same URL to **Redirect URLs**. Include the trailing slash if that is how your Pages URL appears.
4. If email confirmation is enabled, confirm the email after signing up before signing in.

## How data is saved

When you change a task, roadmap item, application, weekly target or reflection, the website upserts your account's data into `public.placement_tracker`. It is stored in Supabase's hosted database and is available after signing in from another browser or device.

## Important notes

- GitHub Pages is a static host; Supabase provides the login and database.
- Anyone can load the website, but they must sign in to see their own tracker.
- Keep the Supabase project active and follow its current free-plan limits and inactivity policies.
- The browser code must contain only the Supabase anon/public key. Do not put database passwords or service-role keys in `app.js`.
- For a custom domain, update the Supabase Site URL and Redirect URLs accordingly.
