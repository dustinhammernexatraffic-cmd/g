export default function Loading() {
  return (
    <div role="status" aria-label="Loading products">
      <div className="h-52 bg-ivory md:h-60" />
      <div className="wrap grid animate-pulse grid-cols-2 gap-x-4 gap-y-10 py-12 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => <div key={i}><div className="cut aspect-square bg-ivory-200" /><div className="mt-4 h-5 w-3/4 bg-ivory-200" /><div className="mt-2.5 h-4 w-1/2 bg-ivory-200" /></div>)}
      </div>
    </div>
  );
}
