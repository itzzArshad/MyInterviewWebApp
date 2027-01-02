// Only for pages that never call router.refresh(): inside a loading boundary the refreshed page is never shown.
// It also has to sit at the page itself, or moves between two pages inside it hang. Elsewhere NavProgress gives the feedback.
export { PageSkeleton as default } from "@/components/PageSkeleton";
