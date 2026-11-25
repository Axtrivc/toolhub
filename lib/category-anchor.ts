export function categoryAnchor(category: string) {
  return 'category-' + category.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')
}
