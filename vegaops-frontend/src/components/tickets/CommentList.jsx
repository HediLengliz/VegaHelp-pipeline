import React, { useState, useEffect } from 'react';
import CommentItem from './CommentItem';
import CommentForm from './CommentForm';
import commentService from '../../services/commentService';
import { ChatBubbleLeftIcon } from '@heroicons/react/24/outline';

// Comment List Component - displays ticket comments
const CommentList = ({ ticketId, ticketNumber, currentUser, isRequester }) => {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showInternalNotes, setShowInternalNotes] = useState(false);

  // Fetch comments
  const fetchComments = async () => {
    try {
      setLoading(true);
      const data = await commentService.getComments(ticketId);
      setComments(data);
    } catch (err) {
      console.error('Error fetching comments:', err);
      setError('Failed to load comments');
    } finally {
      setLoading(false);
    }
  };

  // Handle new comment added
  const handleCommentAdded = (newComment) => {
    setComments(prev => [...prev, newComment]);
  };

  // Handle comment deleted
  const handleCommentDeleted = (commentId) => {
    setComments(prev => prev.filter(c => c.id !== commentId));
  };

  // Auto-refresh comments every 30 seconds
  useEffect(() => {
    fetchComments();

    const interval = setInterval(() => {
      fetchComments();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [ticketId]);

  // Filter comments based on user role and visibility toggle
  const visibleComments = isRequester
    ? comments.filter(c => c.isPublic)
    : showInternalNotes
    ? comments
    : comments.filter(c => c.isPublic);

  if (loading && comments.length === 0) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center">
          <ChatBubbleLeftIcon className="h-5 w-5 mr-2 text-gray-600" />
          Comments ({visibleComments.length})
        </h3>

        {/* Internal Notes Toggle (for agents/admins only) */}
        {!isRequester && (
          <button
            onClick={() => setShowInternalNotes(!showInternalNotes)}
            className={`text-sm px-3 py-1 rounded-md transition-colors ${
              showInternalNotes
                ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {showInternalNotes ? 'Hide Internal Notes' : 'Show Internal Notes'}
          </button>
        )}
      </div>

      {/* Comment Form */}
      <CommentForm
        ticketId={ticketId}
        ticketNumber={ticketNumber}
        currentUser={currentUser}
        isRequester={isRequester}
        onCommentAdded={handleCommentAdded}
      />

      {/* Comments List */}
      {visibleComments.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <ChatBubbleLeftIcon className="h-12 w-12 mx-auto text-gray-300 mb-3" />
          <p className="text-gray-600">No comments yet</p>
          <p className="text-sm text-gray-500 mt-1">Be the first to add a comment</p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleComments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              currentUser={currentUser}
              onDelete={handleCommentDeleted}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default CommentList;
