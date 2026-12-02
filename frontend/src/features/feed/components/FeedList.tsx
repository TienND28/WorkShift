import type { FeedPost } from "@/features/feed/types/post.types";
import { PostCard } from "@/features/feed/components/PostCard";
import { useAuthPrompt } from "@/features/auth/hooks/useAuthPrompt";

interface FeedListProps {
  canInteract: boolean;
  posts?: FeedPost[];
}

export function FeedList({ canInteract, posts = [] }: FeedListProps) {
  const { openAuthPrompt } = useAuthPrompt();

  const handleRequireLogin = () => {
    openAuthPrompt({
      message: "Đăng nhập để thích, bình luận và ứng tuyển ca làm.",
    });
  };

  return (
    <div>
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          canInteract={canInteract}
          onRequireLogin={handleRequireLogin}
        />
      ))}
    </div>
  );
}
