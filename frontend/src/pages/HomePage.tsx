import { useEffect, useCallback } from 'react';
import { usePostStore } from '../store/postStore';
import PostCard from '../components/PostCard';
import CreatePost from '../components/CreatePost';
import toast from 'react-hot-toast';

export default function HomePage() {
  const { posts, isLoading, hasMore, fetchPosts, createPost, deletePost, toggleLike, recordView, clearPosts } = usePostStore();

  useEffect(() => {
    clearPosts();
    fetchPosts(0);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (!isLoading && hasMore) {
      fetchPosts(posts.length);
    }
  }, [isLoading, hasMore, posts.length, fetchPosts]);

  const handleDelete = async (postId: string) => {
    if (window.confirm('Are you sure you want to delete this post?')) {
      try {
        await deletePost(postId);
        toast.success('Post deleted');
      } catch (error) {
        toast.error('Failed to delete post');
      }
    }
  };

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 glass-dark backdrop-blur-xl border-b border-white/10 p-4 z-10">
        <h1 className="text-xl font-bold">Home</h1>
      </div>

      <CreatePost onPost={createPost} />

      <div>
        {posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            onLike={toggleLike}
            onDelete={handleDelete}
            onView={recordView}
          />
        ))}
      </div>

      {isLoading && (
        <div className="flex justify-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-white"></div>
        </div>
      )}

      {!isLoading && hasMore && posts.length > 0 && (
        <div className="flex justify-center p-4">
          <button onClick={handleLoadMore} className="btn-secondary">
            Load More
          </button>
        </div>
      )}

      {!isLoading && posts.length === 0 && (
        <div className="text-center p-8 text-gray-400">
          <p>No posts yet. Be the first to post!</p>
        </div>
      )}
    </div>
  );
}
