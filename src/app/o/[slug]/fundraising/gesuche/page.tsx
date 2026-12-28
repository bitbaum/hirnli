/**
 * The organisation's own applications, for a member of it.
 *
 * The list runs in the browser (MeineGesucheClient) and reads through the data
 * routes, which ask who is calling. This file is the page so that the same
 * question is asked before anything is sent at all.
 */

import { requireOrgPage } from '@/lib/auth/require';
import MeineGesucheClient from './MeineGesucheClient';

export default async function MeineGesuchePage() {
  await requireOrgPage();
  return <MeineGesucheClient />;
}
