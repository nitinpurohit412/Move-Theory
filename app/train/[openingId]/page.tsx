import { Suspense } from 'react';
import { OPENINGS } from '@/data/openings';
import Trainer from '@/components/Trainer';
import CustomOpeningTrainer from '@/components/CustomOpeningTrainer';
import {
  getOpeningFamily,
  type FamilyVariation,
} from '@/lib/opening-families';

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
        <div className="mx-auto max-w-[1160px] px-3 py-7 text-[#707970] sm:px-6 sm:py-9">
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

    const family = getOpeningFamily(opening.name);
    const familyOpenings = OPENINGS.filter(
      (o) => getOpeningFamily(o.name) === family
    );
    const familyVariations: FamilyVariation[] = familyOpenings.flatMap((o) =>
      o.lines.map((l) => ({
        openingId: o.id,
        openingName: o.name,
        lineId: l.id,
        lineName: l.name,
        side: o.side,
      }))
    );

    return (
      <main className="mx-auto max-w-[1160px] px-3 py-7 pb-10 sm:px-6 sm:py-9">
        <Trainer
          key={`${opening.id}:${focusLineId ?? 'all'}`}
          opening={opening}
          focusLineId={focusLineId}
          familyVariations={familyVariations}
        />
      </main>
    );
  }

  return <CustomOpeningTrainer openingId={openingId} focusLineId={line} />;
}