import DiaryClient from "../../diary/DiaryClient";

export const metadata = {
  title: "AI Diary | HAI SUPER HERO",
};

export default function AiDiaryEntryPage({ params }: { params: { id: string } }) {
  return <DiaryClient initialId={decodeURIComponent(params.id)} />;
}
