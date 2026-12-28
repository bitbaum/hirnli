import Page from '@/app/(tenant)/operations/page';
import { membersOnly } from '@/lib/auth/require';

export { metadata } from '@/app/(tenant)/operations/page';
export default membersOnly(Page);
