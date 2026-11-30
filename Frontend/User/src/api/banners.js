// Leave VITE_API_URL empty in development; the Vite proxy handles /api.
const API_ORIGIN = import.meta.env.VITE_API_URL ?? ''

/** The banners the admin has switched on. */
export async function fetchBanners() {
  const response = await fetch(`${API_ORIGIN}/api/banners`)
  if (!response.ok) throw new Error('Banners could not be loaded')
  const { banners } = await response.json()
  return banners.map((banner) => ({
    ...banner,
    imageUrl: banner.imageUrl && `${API_ORIGIN}${banner.imageUrl}`,
  }))
}
