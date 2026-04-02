import React, { useState, useEffect } from "react";
import CommentItem from "./CommentItem";
import CommentForm from "./CommentForm";
import commentService from "../../services/commentService";
import { ChatBubbleLeftIcon } from "@heroicons/react/24/outline";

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
      console.error("Error fetching comments:", err);
      setError("Failed to load comments");
    } finally {
      setLoading(false);
    }
  };

  // Handle new comment added
  const handleCommentAdded = (newComment) => {
    setComments((prev) => [...prev, newComment]);
  };

  // Handle comment deleted
  const handleCommentDeleted = (commentId) => {
    setComments((prev) => prev.filter((c) => c.id !== commentId));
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
    ? comments.filter((c) => c.isPublic)
    : showInternalNotes
      ? comments
      : comments.filter((c) => c.isPublic);

  if (loading && comments.length === 0) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="flex items-center text-lg font-semibold text-gray-900">
          <ChatBubbleLeftIcon className="mr-2 h-5 w-5 text-gray-600" />
          Comments ({visibleComments.length})
        </h3>

        {/* Internal Notes Toggle (for agents/admins only) */}
        {!isRequester && (
          <button
            onClick={() => setShowInternalNotes(!showInternalNotes)}
            className={`rounded-md px-3 py-1 text-sm transition-colors ${
              showInternalNotes
                ? "bg-yellow-100 text-yellow-800 hover:bg-yellow-200"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            {showInternalNotes ? "Hide Internal Notes" : "Show Internal Notes"}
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
        <div className="rounded-lg bg-gray-50 py-12 text-center">
          <ChatBubbleLeftIcon className="mx-auto mb-3 h-12 w-12 text-gray-300" />
          <p className="text-gray-600">No comments yet</p>
          <p className="mt-1 text-sm text-gray-500">
            Be the first to add a comment
          </p>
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
