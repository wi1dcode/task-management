export function getErrorMessage(error, fallback) {
  return (
    error.response?.data?.errors?.[0]?.message ||
    error.response?.data?.message ||
    fallback
  );
}
