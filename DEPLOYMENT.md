# Deployment Guide

This project deploys cleanly as two services:

- Backend: Render Web Service
- Frontend: Vercel Vite app
- Database/storage: Supabase

## 1. Deploy Backend On Render

Create a new Render Web Service from your GitHub repository.

Use these settings:

- Root Directory: `backend`
- Build Command: `npm install`
- Start Command: `npm start`

Add these Render environment variables:

```env
NODE_ENV=production
PORT=10000
CLIENT_URL=https://your-vercel-app.vercel.app
JWT_SECRET=use-a-long-random-secret
SUPABASE_URL=your-existing-supabase-url
SUPABASE_KEY=your-existing-supabase-key
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-gmail-app-password
MAIL_FROM="Chat App <your-email@gmail.com>"
```

After deploy, copy your backend URL. It will look like:

```txt
https://your-backend-name.onrender.com
```

## 2. Deploy Frontend On Vercel

Create a new Vercel project from the same GitHub repository.

Use these settings:

- Root Directory: `frontend`
- Framework Preset: Vite
- Build Command: `npm run build`
- Output Directory: `dist`

Add these Vercel environment variables:

```env
VITE_API_URL=https://your-backend-name.onrender.com/api
VITE_SOCKET_URL=https://your-backend-name.onrender.com
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_KEY=your-supabase-publishable-key
```

Redeploy the frontend after adding env vars.

## 3. Update Backend CLIENT_URL

After Vercel gives you the final frontend URL, go back to Render and set:

```env
CLIENT_URL=https://your-vercel-app.vercel.app
```

Then redeploy the backend.

## 4. Gmail App Password

If you use Gmail SMTP, create an app password from your Google account security settings. Do not use your normal Gmail password.

## 5. Final Test

Open the Vercel URL and test:

- Register
- Login
- Open two browsers with two users
- Send realtime messages
- Forgot password email
- Image upload

If chat opens but realtime messages do not arrive, check that `VITE_SOCKET_URL` exactly matches the Render backend URL.
