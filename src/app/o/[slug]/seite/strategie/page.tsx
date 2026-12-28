import Page, { generateMetadata as publicMetadata } from '@/app/(tenant)/strategie/page';
import { membersOnly, membersOnlyMetadata } from '@/lib/auth/require';

export const generateMetadata = membersOnlyMetadata(publicMetadata);
export default membersOnly(Page);
