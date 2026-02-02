import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FiSend } from 'react-icons/fi';
import api from '../utils/api';
import { formatDate, getImageUrl } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function MessagesPage() {
  const { userId } = useParams();
  const [conversations, setConversations] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [selectedUser, setSelectedUser] = useState<any>(null);

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (userId) {
      loadMessages(userId);
    }
  }, [userId]);

  const loadConversations = async () => {
    try {
      const response = await api.get('/messages');
      setConversations(response.data);
    } catch (error) {
      console.error('Failed to load conversations');
    }
  };

  const loadMessages = async (otherUserId: string) => {
    try {
      const response = await api.get(`/messages/${otherUserId}`);
      setMessages(response.data.reverse());
      
      const user = conversations.find(c => c.other_user_id === otherUserId);
      if (user) {
        setSelectedUser({
          id: user.other_user_id,
          username: user.username,
          displayName: user.display_name,
          avatarUrl: user.avatar_url,
        });
      }
    } catch (error) {
      console.error('Failed to load messages');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !userId) return;

    try {
      await api.post('/messages', {
        receiverId: userId,
        content: newMessage,
      });
      setNewMessage('');
      loadMessages(userId);
    } catch (error) {
      toast.error('Failed to send message');
    }
  };

  return (
    <div className="flex h-screen">
      <div className="w-80 border-r border-white/10 overflow-y-auto">
        <div className="sticky top-0 glass-dark backdrop-blur-xl border-b border-white/10 p-4 z-10">
          <h1 className="text-xl font-bold">Messages</h1>
        </div>

        <div>
          {conversations.map((conv) => (
            <Link
              key={conv.other_user_id}
              to={`/messages/${conv.other_user_id}`}
              className={`flex items-center space-x-3 p-4 border-b border-white/10 hover:bg-white/5 transition-colors ${
                userId === conv.other_user_id ? 'bg-white/10' : ''
              }`}
            >
              <img
                src={getImageUrl(conv.avatar_url) || '/default-avatar.png'}
                alt={conv.display_name}
                className="w-12 h-12 rounded-full object-cover"
              />
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{conv.display_name}</div>
                <div className="text-sm text-gray-400 truncate">{conv.last_message_content}</div>
              </div>
              {conv.unread_count > 0 && (
                <div className="bg-blue-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center">
                  {conv.unread_count}
                </div>
              )}
            </Link>
          ))}

          {conversations.length === 0 && (
            <div className="text-center text-gray-400 p-8">
              No conversations yet
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        {userId && selectedUser ? (
          <>
            <div className="glass-dark backdrop-blur-xl border-b border-white/10 p-4">
              <div className="flex items-center space-x-3">
                <img
                  src={getImageUrl(selectedUser.avatarUrl) || '/default-avatar.png'}
                  alt={selectedUser.displayName}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div>
                  <div className="font-semibold">{selectedUser.displayName}</div>
                  <div className="text-sm text-gray-400">@{selectedUser.username}</div>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg) => {
                const isSent = msg.sender.username === selectedUser.username;
                return (
                  <div key={msg.id} className={`flex ${isSent ? 'justify-start' : 'justify-end'}`}>
                    <div className={`max-w-xs ${isSent ? 'glass' : 'bg-blue-600'} rounded-2xl p-3`}>
                      <p className="text-white break-words">{msg.content}</p>
                      {msg.audioUrl && (
                        <audio controls className="mt-2 w-full">
                          <source src={getImageUrl(msg.audioUrl)} type="audio/mpeg" />
                        </audio>
                      )}
                      <div className="text-xs text-gray-400 mt-1">
                        {formatDate(msg.createdAt)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleSendMessage} className="border-t border-white/10 p-4">
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 input-field"
                />
                <button type="submit" className="btn-primary">
                  <FiSend size={20} />
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            Select a conversation to start messaging
          </div>
        )}
      </div>
    </div>
  );
}
