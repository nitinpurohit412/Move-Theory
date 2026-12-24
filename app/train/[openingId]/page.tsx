import { Suspense } from 'react';
import { OPENINGS } from '@/data/openings';
import Trainer from '@/components/Trainer';
import CustomOpeningTrainer from '@/components/CustomOpeningTrainer';

export default function TrainPage({
  params,
  searchParams,
}: {
  params: Promise<{ openingId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1160px] px-6 py-9 text-[#707970]">
          Loading...
        </div>
      }
    >
      <TrainContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function TrainContent({
  params,
  searchParams,
}: {
  params: Promise<{ openingId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { openingId } = await params;
  const search = await searchParams;
  const line = typeof search.line === 'string' ? search.line : undefined;

  const opening = OPENINGS.find((o) => o.id === openingId);

  if (opening) {
    const focusLineId =
      line && opening.lines.some((l) => l.id === line) ? line : undefined;

    return (
      <main className="mx-auto max-w-[1160px] px-6 py-9 pb-22">
        <Trainer
          key={`${opening.id}:${focusLineId ?? 'all'}`}
          opening={opening}
          focusLineId={focusLineId}
        />
      </main>
    );
  }

  return <CustomOpeningTrainer openingId={openingId} focusLineId={line} />;
}