import { getAcademyData } from "@/src/service/academy-service";
import { getNotesUserId } from "@/src/config/user.server";
import { AcademyDashboard } from "@/src/ui/academy-dashboard";

export default async function Home() {
  const data = getAcademyData();
  const userId = await getNotesUserId(process.env.NOTES_USER_ID);

  return <AcademyDashboard data={data} userId={userId} />;
}
