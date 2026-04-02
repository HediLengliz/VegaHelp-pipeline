import api from "./api";

const COMMENTS_API = "/tickets/comments";

export const addComment = async (ticketId, commentData) => {
  const response = await api.post(
    `${COMMENTS_API}/addcomment/${ticketId}`,
    commentData,
  );
  return response.data;
};

export const addCommentByNumber = async (ticketNumber, commentData) => {
  const response = await api.post(
    `${COMMENTS_API}/addcommentbynumber/${ticketNumber}`,
    commentData,
  );
  return response.data;
};

export const getComments = async (ticketId) => {
  const response = await api.get(`${COMMENTS_API}/getcomments/${ticketId}`);
  return response.data;
};

export const getPublicComments = async (ticketId) => {
  const response = await api.get(
    `${COMMENTS_API}/getpubliccomments/${ticketId}`,
  );
  return response.data;
};

export const getComment = async (commentId) => {
  const response = await api.get(`${COMMENTS_API}/getcomment/${commentId}`);
  return response.data;
};

export const updateComment = async (commentId, content) => {
  const response = await api.put(
    `${COMMENTS_API}/updatecomment/${commentId}`,
    null,
    {
      params: { content },
    },
  );
  return response.data;
};

export const deleteComment = async (commentId) => {
  const response = await api.delete(
    `${COMMENTS_API}/deletecomment/${commentId}`,
  );
  return response.data;
};

export const addReaction = async (commentId, emoji) => {
  const response = await api.post(
    `${COMMENTS_API}/addreaction/${commentId}`,
    null,
    {
      params: { emoji },
    },
  );
  return response.data;
};

export const commentService = {
  addComment,
  addCommentByNumber,
  getComments,
  getPublicComments,
  getComment,
  updateComment,
  deleteComment,
  addReaction,
};

export default commentService;
