This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Rekognition integration

The main screen now has a server-side Amazon Rekognition lookup flow:

1. MediaPipe detects a face and tracks landmarks in the browser.
2. After the face stays stable with a high detection score for several frames,
   the app crops a face snapshot from the live video.
3. The snapshot is posted to `app/api/rekognition/search/route.ts`, which calls
   Rekognition `SearchFacesByImage` against a configured collection.

### Required configuration

Copy `.env.example` into `.env.local` and set at least:

```bash
AWS_REGION=us-east-1
AWS_REKOGNITION_COLLECTION_ID=your-face-collection-id
```

The route handler uses the standard AWS SDK credential chain on the server. For
local development that usually means `AWS_ACCESS_KEY_ID` and
`AWS_SECRET_ACCESS_KEY` in your shell or `.env.local`, or an AWS profile that
the SDK can resolve.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
