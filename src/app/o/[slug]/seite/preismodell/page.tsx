import Page from '@/app/(tenant)/preismodell/page';
import { membersOnly } from '@/lib/auth/require';

export { metadata } from '@/app/(tenant)/preismodell/page';
export default membersOnly(Page);
