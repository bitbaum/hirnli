import Page from '@/app/(tenant)/methodik/page';
import { membersOnly } from '@/lib/auth/require';

export { metadata } from '@/app/(tenant)/methodik/page';
export default membersOnly(Page);
