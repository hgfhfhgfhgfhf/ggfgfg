import { Link } from 'react-router-dom';
import { FiHeart, FiMessageCircle, FiEye, FiTrash2 } from 'react-icons/fi';
import { useEffect, useRef } from 'react';
import { useInView } from 'react-intersection-observer';
import { Post } from '../store/postStore';
import { formatDate, formatNumber, getImageUrl } from '../utils/helpers';
import { useAuthStore } from '../store/authStore';

interface PostCardProps {
  post: Post;
  onLike: (postId: string) => void;
  onDelete: (postId: string) => void;
  onView: (postId: string) => void;
}

export default function PostCard({ post, onLike, onDelete, onView }: PostCardProps) {
  const { user } = useAuthStore();
  const { ref, inView } = useInView({ threshold: 0.5, triggerOnce: true });
  const hasViewed = useRef(false);

  useEffect(() => {
    if (inView && !hasViewed.current && user) {
      hasViewed.current = true;
      onView(post.id);
    }
  }, [inView, post.id, onView, user]);

  const canDelete = user?.id === post.userId || user?.isAdmin;

  return (
    <div ref={ref} className="card border-b border-white/10 rounded-none hover:bg-white/5">
      <div className="flex space-x-3">
        <Link to={`/profile/${post.user.username}`}>
          <img
            src={getImageUrl(post.user.avatarUrl) || '/default-avatar.png'}
            alt={post.user.displayName}
            className="w-12 h-12 rounded-full object-cover"
          />
        </Link>

        <div className="flex-1">
          <div className="flex items-center justify-between">
            <Link to={`/profile/${post.user.username}`} className="hover:underline">
              <div className="flex items-center space-x-2">
                <span className="font-semibold">{post.user.displayName}</span>
                <span className="text-gray-400 text-sm">@{post.user.username}</span>
                <span className="text-gray-400 text-sm">{formatDate(post.createdAt)}</span>
              </div>
            </Link>
            
            {canDelete && (
              <button
                onClick={() => onDelete(post.id)}
                className="text-red-400 hover:text-red-300 transition-colors"
              >
                <FiTrash2 size={18} />
              </button>
            )}
          </div>

          <p className="mt-2 text-white whitespace-pre-wrap break-words">{post.content}</p>

          {post.mediaUrl && post.mediaType === 'image' && (
            <img
              src={getImageUrl(post.mediaUrl)}
              alt="Post media"
              className="mt-3 rounded-xl max-h-96 w-full object-cover"
            />
          )}

          {post.audioUrl && (
            <audio controls className="mt-3 w-full">
              <source src={getImageUrl(post.audioUrl)} type="audio/mpeg" />
            </audio>
          )}

          <div className="flex items-center space-x-6 mt-4 text-gray-400">
            <button
              onClick={() => onLike(post.id)}
              className={`flex items-center space-x-2 transition-colors ${
                post.isLiked ? 'text-red-500' : 'hover:text-red-400'
              }`}
            >
              <FiHeart size={18} fill={post.isLiked ? 'currentColor' : 'none'} />
              <span>{formatNumber(post.likesCount)}</span>
            </button>

            <div className="flex items-center space-x-2">
              <FiMessageCircle size={18} />
              <span>{formatNumber(post.commentsCount)}</span>
            </div>

            <div className="flex items-center space-x-2">
              <FiEye size={18} />
              <span>{formatNumber(post.viewsCount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
