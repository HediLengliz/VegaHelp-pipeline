import React, { useState } from "react";
import {
  UserCircleIcon,
  LockClosedIcon,
  TrashIcon,
  PencilIcon,
} from "@heroicons/react/24/outline";
import { formatDistanceToNow } from "date-fns";
import commentService from "../../services/commentService";

// Comment Item Component - displays a single comment
const CommentItem = ({ comment, currentUser, onDelete }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(comment.content);
  const [loading, setLoading] = useState(false);

  const isAuthor = currentUser && comment.authorId === currentUser.id;
  const isAgent =
    comment.authorRole &&
    (comment.authorRole.includes("AGENT") ||
      comment.authorRole.includes("ADMIN"));

  // Handle comment deletion
  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this comment?")) {
      return;
    }

    setLoading(true);
    try {
      await commentService.deleteComment(comment.id);
      if (onDelete) {
        onDelete(comment.id);
      }
    } catch (error) {
      console.error("Error deleting comment:", error);
      alert("Failed to delete comment");
    } finally {
      setLoading(false);
    }
  };

  // Handle comment edit
  const handleEdit = async () => {
    if (!editedContent.trim()) {
      alert("Comment cannot be empty");
      return;
    }

    setLoading(true);
    try {
      await commentService.updateComment(comment.id, editedContent.trim());
      comment.content = editedContent.trim();
      comment.editedAt = new Date().toISOString();
      setIsEditing(false);
    } catch (error) {
      console.error("Error updating comment:", error);
      alert("Failed to update comment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`rounded-lg border p-4 transition-colors ${
        comment.isPublic
          ? "border-gray-200 bg-white"
          : "border-yellow-200 bg-yellow-50"
      }`}
    >
      <div className="flex items-start space-x-3">
        {/* Avatar */}
        <div className="flex-shrink-0">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-full font-semibold text-white ${
              isAgent ? "bg-blue-600" : "bg-gray-500"
            }`}
          >
            {comment.authorName ? (
              comment.authorName.charAt(0).toUpperCase()
            ) : (
              <UserCircleIcon className="h-6 w-6" />
            )}
          </div>
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="font-medium text-gray-900">
                {comment.authorName}
              </span>

              {/* Role Badge */}
              {isAgent && (
                <span className="inline-flex items-center rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800">
                  Support Team
                </span>
              )}

              {/* Internal Note Badge */}
              {!comment.isPublic && (
                <span className="inline-flex items-center rounded bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-800">
                  <LockClosedIcon className="mr-1 h-3 w-3" />
                  Internal Note
                </span>
              )}

              {/* Timestamp */}
              <span className="text-sm text-gray-500">
                {formatDistanceToNow(new Date(comment.createdAt), {
                  addSuffix: true,
                })}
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
                  className="text-gray-400 transition-colors hover:text-blue-600"
                  title="Edit comment"
                >
                  <PencilIcon className="h-4 w-4" />
                </button>
                <button
                  onClick={handleDelete}
                  disabled={loading}
                  className="text-gray-400 transition-colors hover:text-red-600"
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
                className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                rows={3}
              />
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleEdit}
                  disabled={loading}
                  className="rounded-md bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700"
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setEditedContent(comment.content);
                  }}
                  className="rounded-md bg-gray-200 px-3 py-1 text-sm text-gray-700 hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-2 whitespace-pre-wrap text-gray-700">
              {comment.content}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CommentItem;
