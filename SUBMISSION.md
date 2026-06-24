# Dish Dashboard — Submission Note

## What I built

I built a responsive full-stack dish dashboard that lists menu items and lets an operator publish or unpublish each dish. Updates are saved in MongoDB, the interface updates optimistically, failed changes roll back, and external status changes appear without refreshing.

## Tech used and why

- **React + Vite:** a small, fast frontend with straightforward component state.
- **Tailwind CSS:** a responsive, consistent interface without a heavy component library.
- **FastAPI:** typed, beginner-friendly Python APIs with automatic Swagger documentation.
- **MongoDB Atlas:** a flexible document model matching the dish JSON and a free hosted tier.
- **Server-Sent Events:** simple one-way real-time updates with native browser reconnection.
- **Vercel + Render:** easy Git-based deployments with free plans suitable for this assignment.

## How real-time updates work

The frontend maintains an `EventSource` connection to the FastAPI SSE endpoint. FastAPI polls MongoDB every two seconds, compares each snapshot, and sends a `dish-updated` event when a record changes. React merges that dish into the current list, including changes made by the direct status API or in MongoDB Atlas.

## Links

- **GitHub:** [Add GitHub repository link]
- **Live frontend:** [Add Vercel link]
- **Live API docs:** [Add Render `/docs` link]
- **Demo video:** [Add video link]
- **Code walkthrough video:** [Add video link]
