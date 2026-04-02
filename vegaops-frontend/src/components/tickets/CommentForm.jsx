import React, { useState } from "react";
import { PaperAirplaneIcon } from "@heroicons/react/24/solid";
import { LockClosedIcon } from "@heroicons/react/24/outline";
import commentService from "../../services/commentService";

// Comment Form Component - form for adding new comments
const CommentForm = ({
  ticketId,
  ticketNumber,
  currentUser,
  isRequester,
  onCommentAdded,
}) => {
  const [content, setContent] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!content.trim()) {
      setError("Comment cannot be empty");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const commentData = {
        content: content.trim(),
        isPublic: isRequester ? true : isPublic, // Requesters can only add public comments
        notifyRequester: !isRequester, // Notify requester if comment is from agent
      };

      const newComment = await commentService.addCommentByTicketNumber(
        ticketNumber,
        commentData,
      );

      // Clear form
      setContent("");
      setIsPublic(true);

      // Notify parent component
      if (onCommentAdded) {
        onCommentAdded(newComment);
      }

      // Show success message
      showToast("Comment added successfully", "success");
    } catch (err) {
      console.error("Error adding comment:", err);
      setError("Failed to add comment. Please try again.");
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
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Textarea */}
        <div>
          <label htmlFor="comment" className="sr-only">
            Add a comment
          </label>
          <textarea
            id="comment"
            rows={4}
            className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
            placeholder={
              isRequester
                ? "Add a comment..."
                : "Add a comment or internal note..."
            }
            value={content}
            onChange={(e) => setContent(e.target.value)}
            disabled={loading}
          />
        </div>

        {/* Error Message */}
        {error && <div className="text-sm text-red-600">{error}</div>}

        {/* Actions */}
        <div className="flex items-center justify-between">
          {/* Visibility Toggle (for agents/admins only) */}
          {!isRequester && (
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setIsPublic(!isPublic)}
                className={`flex items-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  isPublic
                    ? "bg-green-100 text-green-800 hover:bg-green-200"
                    : "bg-yellow-100 text-yellow-800 hover:bg-yellow-200"
                }`}
              >
                {isPublic ? (
                  <>Public Comment</>
                ) : (
                  <>
                    <LockClosedIcon className="mr-1 h-4 w-4" />
                    Internal Note
                  </>
                )}
              </button>

              <span className="text-xs text-gray-500">
                {isPublic
                  ? "Visible to requester"
                  : "Only visible to support team"}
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
            className={`flex items-center rounded-lg px-4 py-2 font-medium text-white transition-colors ${
              loading || !content.trim()
                ? "cursor-not-allowed bg-gray-400"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {loading ? (
              <>
                <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                Sending...
              </>
            ) : (
              <>
                <PaperAirplaneIcon className="mr-2 h-4 w-4" />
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
