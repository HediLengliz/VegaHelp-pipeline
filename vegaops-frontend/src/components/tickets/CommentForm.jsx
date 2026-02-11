import React, { useState } from 'react';
import { PaperAirplaneIcon } from '@heroicons/react/24/solid';
import { LockClosedIcon } from '@heroicons/react/24/outline';
import commentService from '../../services/commentService';

// Comment Form Component - form for adding new comments
const CommentForm = ({ ticketId, ticketNumber, currentUser, isRequester, onCommentAdded }) => {
  const [content, setContent] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!content.trim()) {
      setError('Comment cannot be empty');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const commentData = {
        content: content.trim(),
        isPublic: isRequester ? true : isPublic, // Requesters can only add public comments
        notifyRequester: !isRequester // Notify requester if comment is from agent
      };

      const newComment = await commentService.addCommentByTicketNumber(ticketNumber, commentData);

      // Clear form
      setContent('');
      setIsPublic(true);

      // Notify parent component
      if (onCommentAdded) {
        onCommentAdded(newComment);
      }

      // Show success message
      showToast('Comment added successfully', 'success');
    } catch (err) {
      console.error('Error adding comment:', err);
      setError('Failed to add comment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Show toast notification
  const showToast = (message, type) => {
    // Implement toast notification
    console.log(`[${type}] ${message}`);
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Textarea */}
        <div>
          <label htmlFor="comment" className="sr-only">
            Add a comment
          </label>
          <textarea
            id="comment"
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
            placeholder={isRequester ? "Add a comment..." : "Add a comment or internal note..."}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            disabled={loading}
          />
        </div>

        {/* Error Message */}
        {error && (
          <div className="text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between">
          {/* Visibility Toggle (for agents/admins only) */}
          {!isRequester && (
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setIsPublic(!isPublic)}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors flex items-center ${
                  isPublic
                    ? 'bg-green-100 text-green-800 hover:bg-green-200'
                    : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                }`}
              >
                {isPublic ? (
                  <>
                    Public Comment
                  </>
                ) : (
                  <>
                    <LockClosedIcon className="h-4 w-4 mr-1" />
                    Internal Note
                  </>
                )}
              </button>

              <span className="text-xs text-gray-500">
                {isPublic
                  ? 'Visible to requester'
                  : 'Only visible to support team'}
              </span>
            </div>
          )}

          {isRequester && (
            <div className="text-xs text-gray-500">
              Your comment will be visible to the support team
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || !content.trim()}
            className={`px-4 py-2 text-white rounded-lg font-medium flex items-center transition-colors ${
              loading || !content.trim()
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                Sending...
              </>
            ) : (
              <>
                <PaperAirplaneIcon className="h-4 w-4 mr-2" />
                Send Comment
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CommentForm;
