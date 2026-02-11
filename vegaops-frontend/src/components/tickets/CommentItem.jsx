import React, { useState } from 'react';
import {
  UserCircleIcon,
  LockClosedIcon,
  TrashIcon,
  PencilIcon
} from '@heroicons/react/24/outline';
import { formatDistanceToNow } from 'date-fns';
import commentService from '../../services/commentService';

// Comment Item Component - displays a single comment
const CommentItem = ({ comment, currentUser, onDelete }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(comment.content);
  const [loading, setLoading] = useState(false);

  const isAuthor = currentUser && comment.authorId === currentUser.id;
  const isAgent = comment.authorRole && (comment.authorRole.includes('AGENT') || comment.authorRole.includes('ADMIN'));

  // Handle comment deletion
  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this comment?')) {
      return;
    }

    setLoading(true);
    try {
      await commentService.deleteComment(comment.id);
      if (onDelete) {
        onDelete(comment.id);
      }
    } catch (error) {
      console.error('Error deleting comment:', error);
      alert('Failed to delete comment');
    } finally {
      setLoading(false);
    }
  };

  // Handle comment edit
  const handleEdit = async () => {
    if (!editedContent.trim()) {
      alert('Comment cannot be empty');
      return;
    }

    setLoading(true);
    try {
      await commentService.updateComment(comment.id, editedContent.trim());
      comment.content = editedContent.trim();
      comment.editedAt = new Date().toISOString();
      setIsEditing(false);
    } catch (error) {
      console.error('Error updating comment:', error);
      alert('Failed to update comment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`border rounded-lg p-4 transition-colors ${
        comment.isPublic
          ? 'bg-white border-gray-200'
          : 'bg-yellow-50 border-yellow-200'
      }`}
    >
      <div className="flex items-start space-x-3">
        {/* Avatar */}
        <div className="flex-shrink-0">
          <div
            className={`h-10 w-10 rounded-full flex items-center justify-center text-white font-semibold ${
              isAgent ? 'bg-blue-600' : 'bg-gray-500'
            }`}
          >
            {comment.authorName ? comment.authorName.charAt(0).toUpperCase() : <UserCircleIcon className="h-6 w-6" />}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="font-medium text-gray-900">{comment.authorName}</span>

              {/* Role Badge */}
              {isAgent && (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                  Support Team
                </span>
              )}

              {/* Internal Note Badge */}
              {!comment.isPublic && (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                  <LockClosedIcon className="h-3 w-3 mr-1" />
                  Internal Note
                </span>
              )}

              {/* Timestamp */}
              <span className="text-sm text-gray-500">
                {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
              </span>

              {/* Edited Indicator */}
              {comment.editedAt && (
                <span className="text-xs text-gray-400">(edited)</span>
              )}
            </div>

            {/* Actions (visible only to author) */}
            {isAuthor && !isEditing && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setIsEditing(true)}
                  className="text-gray-400 hover:text-blue-600 transition-colors"
                  title="Edit comment"
                >
                  <PencilIcon className="h-4 w-4" />
                </button>
                <button
                  onClick={handleDelete}
                  disabled={loading}
                  className="text-gray-400 hover:text-red-600 transition-colors"
                  title="Delete comment"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {/* Comment Body */}
          {isEditing ? (
            <div className="mt-2 space-y-2">
              <textarea
                value={editedContent}
                onChange={(e) => setEditedContent(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                rows={3}
              />
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleEdit}
                  disabled={loading}
                  className="px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setEditedContent(comment.content);
                  }}
                  className="px-3 py-1 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-2 text-gray-700 whitespace-pre-wrap">
              {comment.content}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CommentItem;
