import { useEffect, useMemo, useState } from "react";
import { createDishEventSource, fetchDishes, toggleDish } from "./api";

function DishCard({ dish, isUpdating, onToggle }) {
  return (
    <article className="group overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-card-hover">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <img
          src={dish.imageUrl}
          alt={dish.dishName}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <span
          className={`absolute left-4 top-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold shadow-sm backdrop-blur ${
            dish.isPublished
              ? "bg-emerald-50/95 text-emerald-700"
              : "bg-white/95 text-slate-600"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              dish.isPublished ? "bg-emerald-500" : "bg-slate-400"
            }`}
          />
          {dish.isPublished ? "Published" : "Unpublished"}
        </span>
      </div>

      <div className="p-5">
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-orange-500">
          {dish.dishId}
        </p>
        <h2 className="truncate text-xl font-bold text-slate-900">{dish.dishName}</h2>

        <div className="mt-5 flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <span className="text-sm font-medium text-slate-500">
            {dish.isPublished ? "Visible to customers" : "Hidden from menu"}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={dish.isPublished}
            aria-label={`${dish.isPublished ? "Unpublish" : "Publish"} ${dish.dishName}`}
            disabled={isUpdating}
            onClick={() => onToggle(dish)}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors focus:outline-none focus:ring-4 focus:ring-orange-200 disabled:cursor-wait disabled:opacity-60 ${
              dish.isPublished ? "bg-emerald-500" : "bg-slate-300"
            }`}
          >
            <span
              className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                dish.isPublished ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </div>
    </article>
  );
}

function LoadingCards() {
  return Array.from({ length: 6 }, (_, index) => (
    <div
      key={index}
      className="overflow-hidden rounded-3xl border border-slate-200 bg-white"
    >
      <div className="aspect-[4/3] animate-pulse bg-slate-200" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-20 animate-pulse rounded bg-slate-200" />
        <div className="h-6 w-2/3 animate-pulse rounded bg-slate-200" />
        <div className="h-10 animate-pulse rounded bg-slate-100" />
      </div>
    </div>
  ));
}

export default function App() {
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingIds, setUpdatingIds] = useState(new Set());
  const [liveStatus, setLiveStatus] = useState("connecting");

  const publishedCount = useMemo(
    () => dishes.filter((dish) => dish.isPublished).length,
    [dishes],
  );

  useEffect(() => {
    let active = true;

    fetchDishes()
      .then((data) => {
        if (active) setDishes(data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const eventSource = createDishEventSource();
    eventSource.onopen = () => active && setLiveStatus("connected");
    eventSource.onerror = () => active && setLiveStatus("reconnecting");
    eventSource.addEventListener("dish-updated", (event) => {
      const updatedDish = JSON.parse(event.data);
      if (!active) return;
      setDishes((current) =>
        current.map((dish) =>
          dish.dishId === updatedDish.dishId ? updatedDish : dish,
        ),
      );
    });

    return () => {
      active = false;
      eventSource.close();
    };
  }, []);

  async function handleToggle(dish) {
    const previousStatus = dish.isPublished;
    setError("");
    setUpdatingIds((current) => new Set(current).add(dish.dishId));
    setDishes((current) =>
      current.map((item) =>
        item.dishId === dish.dishId
          ? { ...item, isPublished: !previousStatus }
          : item,
      ),
    );

    try {
      const updatedDish = await toggleDish(dish.dishId);
      setDishes((current) =>
        current.map((item) =>
          item.dishId === updatedDish.dishId ? updatedDish : item,
        ),
      );
    } catch (requestError) {
      setDishes((current) =>
        current.map((item) =>
          item.dishId === dish.dishId
            ? { ...item, isPublished: previousStatus }
            : item,
        ),
      );
      setError(`Could not update ${dish.dishName}: ${requestError.message}`);
    } finally {
      setUpdatingIds((current) => {
        const next = new Set(current);
        next.delete(dish.dishId);
        return next;
      });
    }
  }

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:py-14">
        <header className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-orange-700">
              <span className="text-base">✦</span> Menu control center
            </div>
            <h1 className="font-display text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">
              Dish Dashboard
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-500">
              Publish, unpublish, and monitor your menu from one beautifully simple place.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Live status</p>
              <p className="mt-1 flex items-center gap-2 text-sm font-bold capitalize text-slate-700">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    liveStatus === "connected"
                      ? "bg-emerald-500"
                      : "animate-pulse bg-amber-400"
                  }`}
                />
                {liveStatus}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-950 px-5 py-3 text-white shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Published</p>
              <p className="mt-1 text-sm font-bold">
                {publishedCount} <span className="font-medium text-slate-400">/ {dishes.length}</span>
              </p>
            </div>
          </div>
        </header>

        {error && (
          <div className="mb-6 flex items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
            <span>{error}</span>
            <button onClick={() => setError("")} aria-label="Dismiss error" className="font-bold">×</button>
          </div>
        )}

        <section aria-label="Dishes" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <LoadingCards />
          ) : dishes.length ? (
            dishes.map((dish) => (
              <DishCard
                key={dish.dishId}
                dish={dish}
                isUpdating={updatingIds.has(dish.dishId)}
                onToggle={handleToggle}
              />
            ))
          ) : (
            <div className="col-span-full rounded-3xl border border-dashed border-slate-300 bg-white py-20 text-center">
              <p className="text-lg font-bold text-slate-700">No dishes yet</p>
              <p className="mt-1 text-sm text-slate-500">Run the seed script to fill your menu.</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
