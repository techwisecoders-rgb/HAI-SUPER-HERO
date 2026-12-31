import PostCommentsClient from "./PostCommentsClient";

export const metadata = {
  title: "Comments | HAI SUPER HERO",
};

export default function PostCommentsPage({ params }: { params: { id: string } }) {
  return <PostCommentsClient postId={decodeURIComponent(params.id)} />;
}
