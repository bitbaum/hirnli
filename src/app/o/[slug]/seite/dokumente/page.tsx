import Page from '@/app/(tenant)/dokumente/page';
import { membersOnly } from '@/lib/auth/require';

export { metadata } from '@/app/(tenant)/dokumente/page';
export default membersOnly(Page);
