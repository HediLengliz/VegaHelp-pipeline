export const resolveMediaUrl = (value) => {
  if (!value) return value;
  if (value.startsWith('http://') || value.startsWith('https://')) return value;
  if (value.startsWith('data:') || value.startsWith('blob:')) return value;

  const baseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:8080';
  const path = value.startsWith('/') ? value : `/${value}`;
  return `${baseUrl}${path}`;
};

