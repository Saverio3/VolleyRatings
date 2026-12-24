import { redirect } from "next/navigation";

// Rankings merged into the player database (ranked by rating). Keep the URL as a
// 301 so old links and SEO carry over to /players.
export default function RankingsPage({ params }: { params: { locale: string } }) {
  redirect(`/${params.locale}/players`);
}
