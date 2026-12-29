export const usePathname = () => location.pathname;
export const useSearchParams = () => new URLSearchParams(location.search);
export function navigate(path, replace = false) {
  const url = new URL(path, location.href);
  if (url.host !== "app" || url.protocol !== "sitimbang:") return;
  history[replace ? "replaceState" : "pushState"](null, "", url);
  window.dispatchEvent(new Event("popstate"));
  window.scrollTo(0, 0);
  if (url.hash)
    setTimeout(
      () => document.getElementById(url.hash.slice(1))?.scrollIntoView(),
      80,
    );
}
export const useRouter = () => ({
  replace: (path) => navigate(path, true),
  push: navigate,
});
