import type { Metadata } from 'next';
import { DevelopmentRecords } from '@/components/platform/DevelopmentRecords';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Roadmap' };

export default function Page() {
  return <DevelopmentRecords section="roadmap" />;
}
