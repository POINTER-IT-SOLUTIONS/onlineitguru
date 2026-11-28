export async function triggerRevalidation(paths: string[], tags?: string[]) {
  try {
    for (const path of paths) {
      await fetch(`/api/revalidate?path=${encodeURIComponent(path)}`, { method: 'GET' }).catch(() => {});
    }
    if (tags) {
      for (const tag of tags) {
        await fetch(`/api/revalidate?tag=${encodeURIComponent(tag)}`, { method: 'GET' }).catch(() => {});
      }
    }
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('onlineitguru_cache_bust', Date.now().toString());
      } catch (_) {}
    }
  } catch (e) {
    console.error('[Revalidate] Failed to trigger cache revalidation:', e);
  }
}
