import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { Navigate } from 'react-router-dom';
import api from '../utils/api';
import { formatNumber, formatDate } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function AdminPage() {
  const { user } = useAuthStore();
  const [analytics, setAnalytics] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'analytics' | 'users' | 'posts'>('analytics');

  useEffect(() => {
    if (user?.isAdmin) {
      loadAnalytics();
      loadUsers();
      loadPosts();
    }
  }, [user]);

  const loadAnalytics = async () => {
    try {
      const response = await api.get('/admin/analytics');
      setAnalytics(response.data);
    } catch (error) {
      console.error('Failed to load analytics');
    }
  };

  const loadUsers = async () => {
    try {
      const response = await api.get('/admin/users');
      setUsers(response.data.users);
    } catch (error) {
      console.error('Failed to load users');
    }
  };

  const loadPosts = async () => {
    try {
      const response = await api.get('/admin/posts');
      setPosts(response.data.posts);
    } catch (error) {
      console.error('Failed to load posts');
    }
  };

  const handleBlockUser = async (userId: string) => {
    try {
      await api.put(`/admin/users/${userId}/block`);
      toast.success('User blocked');
      loadUsers();
    } catch (error) {
      toast.error('Failed to block user');
    }
  };

  const handleUnblockUser = async (userId: string) => {
    try {
      await api.put(`/admin/users/${userId}/unblock`);
      toast.success('User unblocked');
      loadUsers();
    } catch (error) {
      toast.error('Failed to unblock user');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        await api.delete(`/admin/users/${userId}`);
        toast.success('User deleted');
        loadUsers();
      } catch (error) {
        toast.error('Failed to delete user');
      }
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (window.confirm('Delete this post?')) {
      try {
        await api.delete(`/admin/posts/${postId}`);
        toast.success('Post deleted');
        loadPosts();
      } catch (error) {
        toast.error('Failed to delete post');
      }
    }
  };

  if (!user?.isAdmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <div>
      <div className="sticky top-0 glass-dark backdrop-blur-xl border-b border-white/10 p-4 z-10">
        <h1 className="text-xl font-bold">Admin Dashboard</h1>
      </div>

      <div className="flex border-b border-white/10">
        {['analytics', 'users', 'posts'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={`flex-1 py-4 px-6 font-semibold capitalize transition-colors ${
              activeTab === tab ? 'bg-white/10 border-b-2 border-white' : 'hover:bg-white/5'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="p-4">
        {activeTab === 'analytics' && analytics && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="glass rounded-xl p-6">
                <div className="text-gray-400 text-sm">Total Users</div>
                <div className="text-3xl font-bold mt-2">{formatNumber(analytics.totalUsers)}</div>
              </div>
              
              <div className="glass rounded-xl p-6">
                <div className="text-gray-400 text-sm">Total Posts</div>
                <div className="text-3xl font-bold mt-2">{formatNumber(analytics.totalPosts)}</div>
              </div>
              
              <div className="glass rounded-xl p-6">
                <div className="text-gray-400 text-sm">Online Users</div>
                <div className="text-3xl font-bold mt-2">{formatNumber(analytics.onlineUsers)}</div>
              </div>
              
              <div className="glass rounded-xl p-6">
                <div className="text-gray-400 text-sm">Total Visits</div>
                <div className="text-3xl font-bold mt-2">{formatNumber(analytics.totalVisits)}</div>
              </div>
            </div>

            <div className="glass rounded-xl p-6">
              <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
              <div className="space-y-2">
                {analytics.recentActivity.map((activity: any, index: number) => (
                  <div key={index} className="flex justify-between text-sm">
                    <span>{formatDate(activity.date)}</span>
                    <span className="text-gray-400">{activity.count} posts</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="space-y-2">
            {users.map((user) => (
              <div key={user.id} className="glass rounded-lg p-4 flex items-center justify-between">
                <div>
                  <div className="font-semibold">{user.display_name}</div>
                  <div className="text-sm text-gray-400">
                    @{user.username} | {user.email}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    Joined: {formatDate(user.created_at)} | Posts: {user.posts_count}
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {user.is_blocked ? (
                    <button
                      onClick={() => handleUnblockUser(user.id)}
                      className="px-4 py-2 bg-green-600 rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Unblock
                    </button>
                  ) : (
                    <button
                      onClick={() => handleBlockUser(user.id)}
                      className="px-4 py-2 bg-yellow-600 rounded-lg hover:bg-yellow-700 transition-colors"
                    >
                      Block
                    </button>
                  )}
                  {!user.is_admin && (
                    <button
                      onClick={() => handleDeleteUser(user.id)}
                      className="px-4 py-2 bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'posts' && (
          <div className="space-y-2">
            {posts.map((post) => (
              <div key={post.id} className="glass rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="text-sm text-gray-400 mb-2">
                      By @{post.user.username} | {formatDate(post.createdAt)}
                    </div>
                    <p className="text-white">{post.content}</p>
                    <div className="text-sm text-gray-400 mt-2">
                      Likes: {post.likesCount} | Comments: {post.commentsCount} | Views: {post.viewsCount}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeletePost(post.id)}
                    className="px-4 py-2 bg-red-600 rounded-lg hover:bg-red-700 transition-colors ml-4"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
