import Page from '@/app/(tenant)/wie-wir-arbeiten/page';
import { membersOnly } from '@/lib/auth/require';

export { metadata } from '@/app/(tenant)/wie-wir-arbeiten/page';
export default membersOnly(Page);
