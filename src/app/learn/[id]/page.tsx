import { School } from "@/components/learn/school";
export default async function Page({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	return <School view="lesson" id={(await params).id} />;
}
