import Page from '@/app/(tenant)/vision/page';
import { membersOnly } from '@/lib/auth/require';

export { metadata } from '@/app/(tenant)/vision/page';
export default membersOnly(Page);
