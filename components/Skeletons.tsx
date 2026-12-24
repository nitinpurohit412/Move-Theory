function Bone({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-[#EAECE5] ${className ?? ''}`} />;
}

export function StatCardSkeleton() {
  return (
    <div className="rounded-[14px] border border-[#E3E0D7] bg-white p-[18px] shadow-[0_2px_10px_rgba(48,58,52,0.05)]">
      <Bone className="mb-3 h-[30px] w-[55%]" />
      <Bone className="h-3 w-[75%]" />
    </div>
  );
}

export function OpeningCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-[14px] border border-[#E3E0D7] bg-white p-5 shadow-[0_2px_10px_rgba(48,58,52,0.05)]">
      <div className="flex items-center justify-between gap-2.5">
        <Bone className="h-5 w-[150px] max-w-[60%]" />
        <Bone className="h-[22px] w-16 shrink-0 rounded-full" />
      </div>
      <Bone className="h-[13px] w-full" />
      <Bone className="h-[13px] w-[70%]" />
      <Bone className="h-2 w-full rounded-full" />
      <div className="flex justify-between gap-2.5">
        <Bone className="h-3 w-[110px]" />
        <Bone className="h-3 w-[90px]" />
      </div>
      <div className="mt-1 flex gap-2.5">
        <Bone className="h-[42px] flex-1 rounded-[10px]" />
        <Bone className="h-[42px] w-[84px] rounded-[10px]" />
      </div>
    </div>
  );
}

export function ReviewItemSkeleton() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3.5 rounded-[14px] border border-[#E3E0D7] bg-white px-[17px] py-[15px] shadow-[0_2px_10px_rgba(48,58,52,0.05)]">
      <div className="flex min-w-[240px] flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Bone className="h-[18px] w-[190px] max-w-full" />
          <Bone className="h-[22px] w-[86px] shrink-0 rounded-full" />
        </div>
        <Bone className="h-3 w-[80%]" />
        <Bone className="h-2 w-full rounded-full" />
      </div>
      <Bone className="h-10 w-[110px] rounded-[10px]" />
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <>
      <div className="my-2 grid grid-cols-2 gap-3.5 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>

      <div className="mt-8 mb-3.5 flex items-center gap-2">
        <Bone className="h-[18px] w-[18px]" />
        <Bone className="h-[18px] w-[160px]" />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <OpeningCardSkeleton key={i} />
        ))}
      </div>
    </>
  );
}

export function ReviewSkeleton() {
  return (
    <>
      <div className="my-2 grid grid-cols-2 gap-3.5 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>

      <div className="mt-8 mb-3.5 flex items-center gap-2">
        <Bone className="h-[18px] w-[18px]" />
        <Bone className="h-[18px] w-[150px]" />
      </div>

      <div className="flex flex-col gap-2.5">
        {Array.from({ length: 3 }).map((_, i) => (
          <ReviewItemSkeleton key={i} />
        ))}
      </div>
    </>
  );
}